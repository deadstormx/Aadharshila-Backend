import { Schema, model } from "mongoose";

const inquirySchema = new Schema(
  {
    customerName: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String, required: true },
    service: { type: String, required: true },
    location: { type: String, required: true },
    budget: { type: String, default: "Prefer to discuss" },
    message: { type: String, required: true },
    status: {
      type: String,
      enum: ["New", "Contacted", "In Discussion", "Completed", "Archived"],
      default: "New",
    },
  },
  { timestamps: true },
);

export const Inquiry = model("Inquiry", inquirySchema);