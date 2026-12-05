import { Router } from "express";
import { registerUser, loginUser, getMe } from "../controllers/auth.controller.js";
import { protect } from "../middleware/auth.middleware.js";
import { loginLimiter, registerLimiter } from "../middleware/limits.middleware.js";

const router = Router();

router.post("/register", registerLimiter, registerUser);
router.post("/login", loginLimiter, loginUser);
router.get("/me", protect, getMe);

export default router;