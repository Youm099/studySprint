import prisma from "../../lib/prisma.js";

// Deletes expired rooms and hands ownership on when the owner is offline
export default async function tidyRooms() {
  await prisma.room.deleteMany({ where: { expiresAt: { lt: new Date() } } });

  const online = { lastSeenAt: { gt: new Date(Date.now() - 60_000) } };
  const rooms = await prisma.room.findMany({
    include: { members: { where: online, orderBy: { presentSince: "asc" } } },
  });

  for (const room of rooms) {
    const [oldest] = room.members;
    if (oldest && !room.members.some((m) => m.userId === room.ownerId)) {
      await prisma.room.updateMany({ where: { id: room.id }, data: { ownerId: oldest.userId } });
    }
  }
}