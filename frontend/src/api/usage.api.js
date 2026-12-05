import api from "./axios";

export const getChatUsage = async () => {
    const { data } = await api.get("/usage/chat");
    return data.usage;
};