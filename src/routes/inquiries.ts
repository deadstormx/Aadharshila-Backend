import { Router } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { Inquiry } from "../models/Inquiry.js";
import { sendInquiryEmail } from "../utils/mailer.js";

const router = Router();

const inquiryInput = z.object({
  customerName: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(150),
  phone: z.string().trim().max(30).refine((v) => v.replace(/\D/g, "").length >= 7),
  service: z.string().trim().min(1).max(100),
  location: z.string().trim().min(2).max(150),
  budget: z.string().trim().max(60).default("Prefer to discuss"),
  message: z.string().trim().min(10).max(3000),
});

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 5 });

router.post("/", limiter, async (req, res) => {
  const parsed = inquiryInput.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: "Please check the form fields" });
    return;
  }

  await Inquiry.create(parsed.data);

  // The lead is already saved, so an email failure shouldn't fail the request
  sendInquiryEmail(parsed.data).catch((err) => console.error("Email failed:", err));

  res.status(201).json({ message: "Inquiry received" });
});

export default router;