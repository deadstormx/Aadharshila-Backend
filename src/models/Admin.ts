import { Schema, model } from "mongoose";

const adminSchema = new Schema({
  _id: { type: String, default: "admin" },
  passwordHash: { type: String, required: true },
  tokenVersion: { type: Number, default: 0 },
  otpHash: String,
  otpExpires: Date,
  otpAttempts: { type: Number, default: 0 },
  resetTokenHash: String,
  resetExpires: Date,
});

export const Admin = model("Admin", adminSchema);