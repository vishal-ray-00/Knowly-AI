import OpenAI from "openai";

export const LLM_MODEL = process.env.LLM_MODEL || "nvidia/nemotron-3-ultra-550b-a55b:free";

const BASE_URL = process.env.LLM_BASE_URL || "https://openrouter.ai/api/v1";

let client;

// Created on first use, so the server still starts if the key isn't set yet
export const getLlmClient = () => {
    if (client) return client;

    const apiKey = process.env.LLM_API_KEY || process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
        throw new Error(
            "LLM API key is missing. Set OPENROUTER_API_KEY (or LLM_API_KEY) in .env"
        );
    }

    client = new OpenAI({
        baseURL: BASE_URL,
        apiKey,
        // Never retry silently: failed free-model requests still count toward the daily limit
        maxRetries: 0,
        timeout: 60_000,
        defaultHeaders: { "X-Title": "Knowly AI" },
    });

    return client;
};