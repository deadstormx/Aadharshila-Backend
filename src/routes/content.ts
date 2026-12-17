import express, { Router } from "express";
import { model, Schema } from "mongoose";
import { isAdminRequest, requireAdmin } from "./auth.js";

const Content = model(
  "Content",
  new Schema({ _id: String, data: Schema.Types.Mixed }, { minimize: false }),
);

// Visitors never receive unpublished items
const visible = (data: unknown) =>
  Array.isArray(data)
    ? data.filter(
        (item) => (!item?.publishStatus || item.publishStatus === "Published") && item?.status !== "Draft",
      )
    : data;

const router = Router();

router.get("/", async (req, res) => {
  const isAdmin = await isAdminRequest(req);
  const docs = await Content.find().lean();
  const content = Object.fromEntries(
    docs.map((doc) => [doc._id, isAdmin ? doc.data : visible(doc.data)]),
  );
  res.json({ isAdmin, content });
});

router.put("/:key", requireAdmin, express.json({ limit: "2mb" }), async (req, res) => {
  const key = String(req.params.key);
  if (!/^aadharshila-[a-z-]+$/.test(key) || req.body?.data === undefined) {
    res.status(400).json({ message: "Invalid content" });
    return;
  }
  await Content.findByIdAndUpdate(key, { data: req.body.data }, { upsert: true });
  res.json({ ok: true });
});

export default router;