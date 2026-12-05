import Chat from "../models/chat.model.js";
import Message from "../models/message.model.js";

// Finds the chat for a document, or creates it on the first message.
export const getOrCreateChat = async (userId, documentId) => {
    const filter = { user: userId, document: documentId };

    try {
        return await Chat.findOneAndUpdate(
            filter,
            { $setOnInsert: filter },
            { upsert: true, returnDocument: "after" }
        );
    } catch (error) {
        // Two first messages at the same instant can race. The unique index
        // rejects the loser, who simply reads the winner's chat.
        if (error.code === 11000) return Chat.findOne(filter);
        throw error;
    }
};

export const deleteChatsForDocument = async (documentId) => {
    const chats = await Chat.find({ document: documentId }).select("_id").lean();
    if (chats.length === 0) return;

    await Message.deleteMany({ chat: { $in: chats.map((chat) => chat._id) } });
    await Chat.deleteMany({ document: documentId });
};

// The last messages of a chat, oldest first, as [{ role, content }]
export const loadHistory = async (chatId, limit = 8) => {
    const messages = await Message.find({ chat: chatId })
        .sort({ createdAt: -1, _id: -1 })
        .limit(limit)
        .select("role content")
        .lean();

    return messages.reverse();
};

// Saves a question and its answer together
export const saveTurn = async ({
    chat,
    userId,
    question,
    askedAt,
    answer,
    sources,
    status,
}) => {
    await Message.create({
        chat: chat._id,
        user: userId,
        role: "user",
        content: question,
        createdAt: askedAt,
    });

    return Message.create({
        chat: chat._id,
        user: userId,
        role: "assistant",
        content: answer,
        sources: sources?.length ? sources : undefined,
        status,
    });
};

// One shape for every message that leaves the server
export const toClientMessage = (message) => ({
    id: message._id,
    role: message.role,
    content: message.content,
    sources: message.sources ?? [],
    status: message.status,
    createdAt: message.createdAt,
});

// Read-only lookup: reading a conversation must never create one
export const findChat = (userId, documentId) =>
    Chat.findOne({ user: userId, document: documentId }).select("_id").lean();

// Messages older than the cursor, returned oldest first
export const getMessagesPage = async ({ chatId, userId, limit, before }) => {
    const filter = { chat: chatId, user: userId };
    if (before) filter._id = { $lt: before };

    // One extra row tells us whether older messages exist
    const rows = await Message.find(filter)
        .sort({ _id: -1 })
        .limit(limit + 1)
        .select("role content sources status createdAt")
        .lean();

    const hasMore = rows.length > limit;
    const page = rows.slice(0, limit).reverse();

    return {
        messages: page.map(toClientMessage),
        hasMore,
        nextCursor: hasMore ? page[0]._id : null,
    };
};

export const clearChatMessages = async (chatId, userId) => {
    const result = await Message.deleteMany({ chat: chatId, user: userId });
    return result.deletedCount;
};