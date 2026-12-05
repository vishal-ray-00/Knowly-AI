import Router from "express";
import { protect } from "../middleware/auth.middleware.js";
import { uploadDocument,getDocument,getDocuments,deleteDocument } from "../controllers/document.controller.js";
import { uploadpdfFile } from "../middleware/upload.middleware.js";
import { searchDocument } from "../controllers/search.controller.js";
import { chatWithDocument } from "../controllers/chat.controller.js";
import { getMessages, clearMessages } from "../controllers/history.controller.js";
import { uploadLimiter, chatLimiter } from "../middleware/limits.middleware.js";

const router = Router();

router.use(protect);

router.post("/upload", uploadLimiter, uploadpdfFile, uploadDocument);
router.get("/",getDocuments);
router.get("/:id", getDocument);
router.post("/:id/search", searchDocument);
router.delete("/:id", deleteDocument);
router.post("/:id/chat", chatLimiter, chatWithDocument);
router.get("/:id/messages", getMessages);
router.delete("/:id/messages", clearMessages);

export default router;