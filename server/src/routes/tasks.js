import { Router } from "express";
import prisma from "../../lib/prisma.js";
import requireAuth from "../middleware/requireAuth.js";

const router = Router();
router.use(requireAuth);

// You can only update your own task, while you are in its room
router.patch("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const isCompleted = req.body?.isCompleted;
  if (!Number.isInteger(id) || id < 1 || typeof isCompleted !== "boolean") {
    return res.status(400).json({ message: "Invalid task update" });
  }

  const { count } = await prisma.task.updateMany({
    where: {
      id,
      userId: req.userId,
      room: {
        members: {
          some: { userId: req.userId, lastSeenAt: { gt: new Date(Date.now() - 60_000) } },
        },
      },
    },
    data: { isCompleted },
  });
  if (count === 0) return res.status(404).json({ message: "Task not found" });
  res.status(204).end();
});

export default router;