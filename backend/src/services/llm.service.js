import { getLlmClient, LLM_MODEL } from "../config/llm.config.js";

const TEMPERATURE = 0.2;
const MAX_OUTPUT_TOKENS = 700;

const withUserMessage = (error) => {
    let userMessage = "The AI service had a problem. Please try again.";

    if(error?.status === 429) {
        userMessage = "The AI model is busy, or today's free limit has been reached. Please try again later.";
    }
    else if(error?.status === 402) {
        userMessage = "The AI service is unavailable right now.";
    }

    return Object.assign(error, { userMessage });
}

export async function* streamAnswer(messages, { signal } = {}) {
    let produced = false;

    try {
        const stream = await getLlmClient().chat.completions.create(
            {
                model: LLM_MODEL,
                messages,
                stream: true,
                temperature: TEMPERATURE,
                max_tokens: MAX_OUTPUT_TOKENS,
            },
            { signal }
        );

        for await (const chunk of stream) {
            // Errors can arrive in the middle of a stream that already started
            if (chunk.error) {
                throw new Error(chunk.error.message || "The model returned an error");
            }

            const choice = chunk.choices?.[0];
            if (choice?.finish_reason === "error") {
                throw new Error("The model stopped with an error");
            }

            const text = choice?.delta?.content;
            if (text) {
                produced = true;
                yield text;
            }
        }
    } catch (error) {
        if (signal?.aborted) return; // the user pressed Stop: not an error
        throw withUserMessage(error);
    }

    if (!produced && !signal?.aborted) {
        throw Object.assign(new Error("The model returned an empty response"), {
            userMessage: "The model did not return an answer. Please try again.",
        });
    }
}