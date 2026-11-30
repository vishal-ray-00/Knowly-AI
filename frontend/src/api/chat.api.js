import api from "./axios";

export const getMessages = async (documentId, { before, limit } = {}) => {
    const { data } = await api.get(`/documents/${documentId}/messages`, {
        params: { before, limit },
    });

    return {
        messages: data.messages,
        hasMore: data.hasMore,
        nextCursor: data.nextCursor,
    };
};

export const clearMessages = async (documentId) => {
    await api.delete(`/documents/${documentId}/messages`);
};