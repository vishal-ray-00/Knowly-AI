import mongoose from "mongoose";

const usageSchema = new mongoose.Schema({
    // e.g. "chat:user:<id>:2026-12-05" or "chat:global:2026-12-05"
    key: { type: String, required: true, unique: true },
    count: { type: Number },
    expiresAt: { type: Date, required: true },
});

// MongoDB deletes each counter automatically once expiresAt has passed
usageSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model("Usage", usageSchema);