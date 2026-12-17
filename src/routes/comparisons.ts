import { Router } from "express";
import { v2 as cloudinary } from "cloudinary";
import multer from "multer";
import { isValidObjectId, model, Schema } from "mongoose";
import { z } from "zod";
import { requireAdmin } from "./auth.js";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const imageSchema = new Schema(
  { id: String, url: String, caption: String, isCover: Boolean, publicId: String },
  { _id: false },
);
const Comparison = model(
  "Comparison",
  new Schema({
    title: String, location: String, description: String, projectSlug: String,
    designImage: imageSchema, completedImage: imageSchema,
    publishStatus: String, order: Number, verifiedPair: Boolean, demonstration: Boolean,
  }),
);

const image = z.object({
  id: z.string(),
  url: z.string().startsWith("https://res.cloudinary.com/"),
  caption: z.string().max(200),
  isCover: z.boolean(),
  publicId: z.string().optional(),
});
const input = z.object({
  title: z.string().trim().min(1).max(150),
  location: z.string().max(150),
  description: z.string().max(2000),
  projectSlug: z.string().max(150),
  designImage: image,
  completedImage: image,
  publishStatus: z.enum(["Draft", "Published"]),
  order: z.number(),
  verifiedPair: z.boolean(),
  demonstration: z.boolean(),
});

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, done) => done(null, /^image\/(jpeg|png|webp)$/.test(file.mimetype)),
});

const list = async (filter: object) =>
  (await Comparison.find(filter).sort({ order: 1 }).lean()).map(({ _id, ...item }) => ({ ...item, id: String(_id) }));

const router = Router();

router.get("/", async (_req, res) => {
  res.json(await list({ publishStatus: "Published" }));
});
router.get("/all", requireAdmin, async (_req, res) => {
  res.json(await list({}));
});

router.post("/image", requireAdmin, upload.single("image"), (req, res, next) => {
  if (!req.file) {
    res.status(400).json({ message: "Choose a JPG, PNG or WebP image" });
    return;
  }
  cloudinary.uploader
    .upload_stream({ folder: "aadharshila" }, (err, result) => {
      if (err || !result) return next(err);
      res.json({ url: result.secure_url, publicId: result.public_id });
    })
    .end(req.file.buffer);
});

router.post("/", requireAdmin, async (req, res) => {
  const data = input.safeParse(req.body);
  if (!data.success) {
    res.status(400).json({ message: "Add a title and both images" });
    return;
  }
  await Comparison.create(data.data);
  res.status(201).json({ ok: true });
});

router.put("/:id", requireAdmin, async (req, res) => {
  const data = input.safeParse(req.body);
  if (!data.success || !isValidObjectId(req.params.id)) {
    res.status(400).json({ message: "Add a title and both images" });
    return;
  }
  await Comparison.findByIdAndUpdate(req.params.id, data.data);
  res.json({ ok: true });
});

router.delete("/:id", requireAdmin, async (req, res) => {
  if (!isValidObjectId(req.params.id)) {
    res.status(400).json({ message: "Invalid request" });
    return;
  }
  const item = await Comparison.findByIdAndDelete(req.params.id);
  for (const picture of [item?.designImage, item?.completedImage]) {
    if (picture?.publicId) await cloudinary.uploader.destroy(picture.publicId);
  }
  res.json({ ok: true });
});

export default router;