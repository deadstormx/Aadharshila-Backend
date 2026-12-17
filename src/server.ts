import "dotenv/config";
import { setServers } from "node:dns";
import express, { type ErrorRequestHandler } from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import mongoose from "mongoose";
import authRoutes from "./routes/auth.js";
import inquiryRoutes from "./routes/inquiries.js";
import comparisonRoutes from "./routes/comparisons.js";
import contentRoutes from "./routes/content.js";

setServers(["8.8.8.8", "1.1.1.1"]);
const { PORT = "5000", MONGODB_URI, CLIENT_ORIGIN } = process.env;
if (!MONGODB_URI || !CLIENT_ORIGIN) {
  throw new Error("MONGODB_URI and CLIENT_ORIGIN are required");
}

const app = express();
app.set("trust proxy", 1); // for hosting behind one proxy
app.use(helmet());
app.use(cors({ origin: CLIENT_ORIGIN, credentials: true }));
app.use(cookieParser());
app.use("/api/content", contentRoutes);
app.use(express.json({ limit: "20kb" }));
app.use("/api/comparisons", comparisonRoutes);

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});
app.use("/api/auth", authRoutes);
app.use("/api/inquiries", inquiryRoutes);

const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  console.error(err);
  res.status(err.status ?? 500).json({ message: "Something went wrong" });
};
app.use(errorHandler);

await mongoose.connect(MONGODB_URI);
app.listen(Number(PORT), () => console.log(`API running on port ${PORT}`));