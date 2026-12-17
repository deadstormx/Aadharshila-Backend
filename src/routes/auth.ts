import { Router, type RequestHandler } from "express";
import { rateLimit } from "express-rate-limit";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const router = Router();

const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
};

export const requireAdmin: RequestHandler = (req, res, next) => {
  try {
    jwt.verify(req.cookies.admin_token, process.env.JWT_SECRET!);
    next();
  } catch {
    res.status(401).json({ message: "Please sign in" });
  }
};

router.post("/login", rateLimit({ windowMs: 15 * 60 * 1000, limit: 10 }), async (req, res) => {
  const { email, password, remember } = req.body ?? {};
  const { ADMIN_EMAIL, ADMIN_PASSWORD_HASH, JWT_SECRET } = process.env;

  const valid =
    typeof email === "string" &&
    typeof password === "string" &&
    email.trim().toLowerCase() === ADMIN_EMAIL?.toLowerCase() &&
    (await bcrypt.compare(password, ADMIN_PASSWORD_HASH!));

  if (!valid) {
    res.status(401).json({ message: "Wrong email or password" });
    return;
  }

  const token = jwt.sign({ role: "admin" }, JWT_SECRET!, { expiresIn: "7d" });
  res.cookie("admin_token", token, {
    ...cookieOptions,
    ...(remember ? { maxAge: 7 * 24 * 60 * 60 * 1000 } : {}),
  });
  res.json({ ok: true });
});

router.post("/logout", (_req, res) => {
  res.clearCookie("admin_token", cookieOptions);
  res.json({ ok: true });
});

export default router;