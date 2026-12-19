import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { isValidObjectId } from "mongoose";
import { z } from "zod";
import { Inquiry } from "../models/Inquiry.js";
import { checkEmailDomain } from "../utils/emailCheck.js";
import { sendCustomerConfirmation, sendInquiryEmail } from "../utils/mailer.js";
import { requireAdmin } from "./auth.js";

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

  const emailCheck = await checkEmailDomain(parsed.data.email);
  if (!emailCheck.ok) {
    res.status(400).json({ message: emailCheck.message });
    return;
  }

  await Inquiry.create(parsed.data);

  // The lead is already saved, so email problems must not fail the request
  sendInquiryEmail(parsed.data).catch((err) => console.error("Email failed:", err));
  sendCustomerConfirmation(parsed.data).catch((err) => console.error("Customer email failed:", err));

  res.status(201).json({ message: "Inquiry received" });
});

router.get("/", requireAdmin, async (_req, res) => {
  res.json(await Inquiry.find().sort({ createdAt: -1 }).lean());
});

router.patch("/:id", requireAdmin, async (req, res) => {
  const status = z
    .enum(["New", "Contacted", "In Discussion", "Completed", "Archived"])
    .safeParse(req.body?.status);
  if (!isValidObjectId(req.params.id) || !status.success) {
    res.status(400).json({ message: "Invalid request" });
    return;
  }
  await Inquiry.findByIdAndUpdate(req.params.id, { status: status.data });
  res.json({ ok: true });
});

router.delete("/:id", requireAdmin, async (req, res) => {
  if (!isValidObjectId(req.params.id)) {
    res.status(400).json({ message: "Invalid request" });
    return;
  }
  await Inquiry.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
});

export default router;