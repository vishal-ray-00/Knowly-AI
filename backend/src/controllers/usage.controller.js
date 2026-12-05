import { getChatUsage } from "../services/usage.service.js";

export const chatUsage = async (req, res) => {
    try {
        const usage = await getChatUsage(req.user._id);
        res.status(200).json({ success: true, usage });
    } catch (error) {
        console.error("Usage error:", error);
        res.status(500).json({ success: false, message: "Failed to load usage" });
    }
};