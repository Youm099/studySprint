import { Router } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import prisma from "../../lib/prisma.js";
import requireAuth from "../middleware/requireAuth.js";

const router = Router();
const WEEK = 7 * 24 * 60 * 60 * 1000;

const cookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
};

const publicUser = ({ id, username, email }) => ({ id, username, email });

const clean = (value) => (typeof value === "string" ? value.trim() : "");

function setTokenCookie(res, userId) {
  const token = jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: "7d" });
  res.cookie("token", token, { ...cookieOptions, maxAge: WEEK });
}

router.post("/register", async (req, res) => {
  const username = clean(req.body?.username);
  const email = clean(req.body?.email).toLowerCase();
  const password = req.body?.password;

  if (username.length < 2 || username.length > 30) {
    return res.status(400).json({ message: "Username must be 2 to 30 characters" });
  }
  if (email.length > 190 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ message: "Enter a valid email" });
  }
  // bcrypt only reads the first 72 bytes
  if (typeof password !== "string" || password.length < 8 || Buffer.byteLength(password) > 72) {
    return res.status(400).json({ message: "Password must be 8 to 72 characters" });
  }

  const passwordHash = await bcrypt.hash(password, 12);

  try {
    const user = await prisma.user.create({ data: { username, email, passwordHash } });
    setTokenCookie(res, user.id);
    res.status(201).json({ user: publicUser(user) });
  } catch (error) {
    if (error.code === "P2002") {
      return res.status(409).json({ message: "Email is already registered" });
    }
    throw error;
  }
});

router.post("/login", async (req, res) => {
  const email = clean(req.body?.email).toLowerCase();
  const password = req.body?.password;

  const user = email ? await prisma.user.findUnique({ where: { email } }) : null;
  const valid =
    user && typeof password === "string" && (await bcrypt.compare(password, user.passwordHash));

  if (!valid) {
    return res.status(401).json({ message: "Wrong email or password" });
  }

  setTokenCookie(res, user.id);
  res.json({ user: publicUser(user) });
});

router.post("/logout", (req, res) => {
  res.clearCookie("token", cookieOptions);
  res.status(204).end();
});

router.get("/me", requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.userId } });
  if (!user) return res.status(401).json({ message: "Please log in" });
  res.json({ user: publicUser(user) });
});

export default router;