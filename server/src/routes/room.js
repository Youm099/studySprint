import { Router } from "express";
import prisma from "../../lib/prisma.js";
import requireAuth from "../middleware/requireAuth.js";
import tidyRooms from "../lib/tidyRooms.js";

const router = Router();
router.use(requireAuth);

const ONLINE_MS = 60_000; // silent for longer than this = offline
const GRACE_MS = 60_000; // how long an empty room survives

const fromNow = (ms) => new Date(Date.now() + ms);
const onlineSince = () => fromNow(-ONLINE_MS);
const clean = (value) => (typeof value === "string" ? value.trim() : "");

// Locks the room row so two requests can't change its members at once
const lockRoom = (tx, roomId) => tx.$queryRaw`SELECT id FROM Room WHERE id = ${roomId} FOR UPDATE`;

router.param("id", (req, res, next, value) => {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1 || id > 2147483647) {
    return res.status(400).json({ message: "Invalid room id" });
  }
  req.roomId = id;
  next();
});

router.get("/", async (req, res) => {
  const rooms = await prisma.room.findMany({
    where: { expiresAt: { gt: new Date() } },
    include: { _count: { select: { members: { where: { lastSeenAt: { gt: onlineSince() } } } } } },
    orderBy: { createdAt: "desc" },
  });
  res.json({
    rooms: rooms.map(({ _count, expiresAt, ...room }) => ({ ...room, present: _count.members })),
  });
});

router.post("/", async (req, res) => {
  const name = clean(req.body?.name);
  const description = clean(req.body?.description);
  const goal = clean(req.body?.goal);
  const capacity = req.body?.capacity;

  if ([name, description, goal].some((text) => !text || text.length > 190)) {
    return res.status(400).json({ message: "Name, description and goal are required (max 190 characters)" });
  }
  if (!Number.isInteger(capacity) || capacity < 2 || capacity > 50) {
    return res.status(400).json({ message: "Capacity must be a whole number from 2 to 50" });
  }

  const room = await prisma.room.create({
    data: {
      name,
      description,
      goal,
      capacity,
      ownerId: req.userId,
      expiresAt: fromNow(ONLINE_MS + GRACE_MS),
      members: { create: { userId: req.userId, lastSeenAt: new Date() } },
    },
  });
  res.status(201).json({ room });
});

router.post("/:id/join", async (req, res) => {
  const { roomId, userId } = req;

  const [status, message] = await prisma.$transaction(async (tx) => {
    await lockRoom(tx, roomId);

    const room = await tx.room.findUnique({ where: { id: roomId } });
    if (!room || room.expiresAt <= new Date()) return [404, "Room not found"];

    const key = { roomId_userId: { roomId, userId } };
    const member = await tx.roomMember.findUnique({ where: key });
    if (member?.removedAt) return [403, "You were removed from this room"];

    const alreadyHere = member?.lastSeenAt > onlineSince();
    if (!alreadyHere) {
      const present = await tx.roomMember.count({
        where: { roomId, lastSeenAt: { gt: onlineSince() } },
      });
      if (present >= room.capacity) return [409, "Room is full"];
    }

    const now = new Date();
    await tx.roomMember.upsert({
      where: key,
      create: { roomId, userId, presentSince: now, lastSeenAt: now },
      update: { lastSeenAt: now, ...(alreadyHere ? {} : { presentSince: now }) },
    });
    await tx.room.update({
      where: { id: roomId },
      data: { expiresAt: fromNow(ONLINE_MS + GRACE_MS) },
    });
    return [200, "Joined"];
  });

  res.status(status).json({ message });
});

router.post("/:id/heartbeat", async (req, res) => {
  const { roomId, userId } = req;

  const stillHere = await prisma.$transaction(async (tx) => {
    await lockRoom(tx, roomId);

    const { count } = await tx.roomMember.updateMany({
      where: { roomId, userId, removedAt: null, lastSeenAt: { gt: onlineSince() } },
      data: { lastSeenAt: new Date() },
    });
    if (count === 0) return false;

    await tx.room.update({
      where: { id: roomId },
      data: { expiresAt: fromNow(ONLINE_MS + GRACE_MS) },
    });
    return true;
  });

  if (!stillHere) return res.status(409).json({ message: "You are no longer in this room" });
  res.status(204).end();
});

router.post("/:id/leave", async (req, res) => {
  const { roomId, userId } = req;

  await prisma.$transaction(async (tx) => {
    await lockRoom(tx, roomId);

    const { count } = await tx.roomMember.updateMany({
      where: { roomId, userId, lastSeenAt: { gt: onlineSince() } },
      data: { lastSeenAt: null },
    });
    if (count === 0) return;

    const others = await tx.roomMember.count({
      where: { roomId, lastSeenAt: { gt: onlineSince() } },
    });
    if (others === 0) {
      await tx.room.update({ where: { id: roomId }, data: { expiresAt: fromNow(GRACE_MS) } });
    }
  });

  res.status(204).end();
});

// Room page: who is here and what they are working on
router.get("/:id", async (req, res) => {
  const { roomId, userId } = req;
  await tidyRooms();

  const room = await prisma.room.findUnique({
    where: { id: roomId },
    include: {
      members: {
        where: { lastSeenAt: { gt: onlineSince() } },
        orderBy: { presentSince: "asc" },
        include: { user: { select: { id: true, username: true } } },
      },
      tasks: { orderBy: { createdAt: "asc" } },
    },
  });
  if (!room) return res.status(404).json({ message: "Room not found" });
  if (!room.members.some((m) => m.userId === userId)) {
    return res.status(403).json({ message: "Join the room first" });
  }

  const { members, tasks, expiresAt, ...details } = room;
  res.json({
    room: details,
    members: members.map(({ user }) => ({
      ...user,
      tasks: tasks.filter((task) => task.userId === user.id),
    })),
  });
});

router.delete("/:id/members/:userId", async (req, res) => {
  const { roomId, userId } = req;
  const targetId = Number(req.params.userId);
  if (!Number.isInteger(targetId) || targetId < 1 || targetId === userId) {
    return res.status(400).json({ message: "Invalid member" });
  }
  await tidyRooms();

  const owned = await prisma.room.findFirst({
    where: {
      id: roomId,
      ownerId: userId,
      members: { some: { userId, lastSeenAt: { gt: onlineSince() } } },
    },
  });
  if (!owned) return res.status(403).json({ message: "Only the room owner can do that" });

  const { count } = await prisma.roomMember.updateMany({
    where: { roomId, userId: targetId },
    data: { removedAt: new Date(), lastSeenAt: null },
  });
  if (count === 0) return res.status(404).json({ message: "Member not found" });
  res.status(204).end();
});

router.post("/:id/tasks", async (req, res) => {
  const { roomId, userId } = req;
  const title = clean(req.body?.title);
  const description = clean(req.body?.description) || null;
  if (!title || title.length > 190 || description?.length > 190) {
    return res.status(400).json({ message: "A title is required (max 190 characters)" });
  }

  const present = await prisma.roomMember.findFirst({
    where: { roomId, userId, lastSeenAt: { gt: onlineSince() } },
  });
  if (!present) return res.status(403).json({ message: "Join the room first" });

  const task = await prisma.task.create({ data: { roomId, userId, title, description } });
  res.status(201).json({ task });
});

export default router;