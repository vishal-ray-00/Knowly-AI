import { z } from "zod";
import { findOwnedDocument } from "../services/document.service.js";
import {
    findChat,
    getMessagesPage,
    clearChatMessages,
} from "../services/chat.service.js";

const historyQuerySchema = z.object({
    limit: z.coerce.number().int().min(1).max(50).default(30),
    before: z
        .string()
        .regex(/^[0-9a-fA-F]{24}$/)
        .optional(),
});

const notFound = (res) =>
    res.status(404).json({ success: false, message: "Document not found" });

export const getMessages = async (req, res) => {
    try {
        const parsed = historyQuerySchema.safeParse(req.query);
        if (!parsed.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid limit or cursor",
            });
        }
        const { limit, before } = parsed.data;

        const document = await findOwnedDocument(req.params.id, req.user._id);
        if (!document) return notFound(res);

        const chat = await findChat(req.user._id, document._id);
        if (!chat) {
            return res.status(200).json({
                success: true,
                messages: [],
                hasMore: false,
                nextCursor: null,
            });
        }

        const page = await getMessagesPage({
            chatId: chat._id,
            userId: req.user._id,
            limit,
            before,
        });

        res.status(200).json({ success: true, ...page });
    } catch (error) {
        console.error("Get messages error:", error);
        res.status(500).json({
            success: false,
            message: "Failed to load the conversation",
        });
    }
};

export const clearMessages = async (req, res) => {
    try {
        const document = await findOwnedDocument(req.params.id, req.user._id);
        if (!document) return notFound(res);

        const chat = await findChat(req.user._id, document._id);
        const deleted = chat ? await clearChatMessages(chat._id, req.user._id) : 0;

        res.status(200).json({
            success: true,
            message: "Conversation cleared",
            deleted,
        });
    } catch (error) {
        console.error("Clear messages error:", error);
        res.status(500).json({
            success: false,
            message: "Failed to clear the conversation",
        });
    }
};