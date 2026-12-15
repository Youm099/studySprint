import "dotenv/config";
import express from "express";
import cookieParser from "cookie-parser";
import prisma from "./lib/prisma.js";
import authRoutes from "./src/routes/auth.js";
import roomRoutes from "./src/routes/room.js";
import taskRoutes from "./src/routes/tasks.js";
import tidyRooms from "./src/lib/tidyRooms.js";

if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET is missing from .env");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(express.json());
app.use(cookieParser());

app.get("/", (req, res) => {
  res.send("Welcome to StudySprint API!");
});

app.get("/api/health/db", async (req, res) => {
  await prisma.$queryRaw`SELECT 1`;
  res.json({ message: "MySQL connection successful!" });
});

app.use("/api/auth", authRoutes);
app.use("/api/rooms", roomRoutes);
app.use("/api/tasks", taskRoutes);

// Express 5 sends errors from async handlers here
app.use((error, req, res, next) => {
  const status = error.status || 500;
  if (status === 500) console.error(error);
  res.status(status).json({
    message: status === 500 ? "Something went wrong" : "Invalid request",
  });
});

setInterval(() => tidyRooms().catch(console.error), 15_000);

app.listen(PORT, () => {
  console.log(`StudySprint API running on port ${PORT}`);
});