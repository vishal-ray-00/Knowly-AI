import { Router } from "express";
import { protect } from "../middleware/auth.middleware.js";
import { chatUsage } from "../controllers/usage.controller.js";

const router = Router();

router.get("/chat", protect, chatUsage);

export default router;