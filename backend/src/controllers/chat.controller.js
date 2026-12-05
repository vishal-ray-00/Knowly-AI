import { questionSchema } from "../schemas/question.schema.js";
import { findOwnedDocument } from "../services/document.service.js";
import { searchChunks } from "../services/search.service.js";
import { getOrCreateChat, loadHistory, saveTurn,toClientMessage, } from "../services/chat.service.js";
import { NOT_FOUND_MESSAGE, buildMessages, buildSearchQuery, } from "../services/prompt.service.js";
import { streamAnswer } from "../services/llm.service.js";
import { consumeChatBudget } from "../services/usage.service.js";

const parsedMinScore = Number.parseFloat(process.env.SEARCH_MIN_SCORE);
const MIN_SCORE = Number.isFinite(parsedMinScore) ? parsedMinScore : 0.77;
const HEARTBEAT_MS = 15_000;

const openStream = (res) => {
    res.status(200).set({
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no",
    });
    res.flushHeaders();
};

const send = (res, event) => {
    if (res.writableEnded || res.destroyed) return;
    res.write(`data: ${JSON.stringify(event)}\n\n`);
};

export const chatWithDocument = async (req, res) => {
    const askedAt = new Date();
    let chat, history, question, passages, answerable;

    // PHASE 1: everything that can still fail with a normal HTTP status
    try {
        const parsed = questionSchema.safeParse(req.body ?? {});
        if (!parsed.success) {
            return res.status(400).json({
                success: false,
                message: parsed.error.issues[0].message,
            });
        }
        question = parsed.data.question;

        const document = await findOwnedDocument(req.params.id, req.user._id);
        if (!document) {
            return res.status(404).json({
                success: false,
                message: "Document not found",
            });
        }
        if (document.status !== "ready") {
            return res.status(409).json({
                success: false,
                message: "This document is not ready yet",
            });
        }

        chat = await getOrCreateChat(req.user._id, document._id);
        history = await loadHistory(chat._id);

        const searchQuery = buildSearchQuery(question, history);
        passages = await searchChunks({
            userId: req.user._id,
            documentId: document._id,
            question: searchQuery,
        });

        console.log(
            `[chat] search "${searchQuery.slice(0, 70)}" -> top score ${(passages[0]?.score ?? 0).toFixed(3)} (minimum ${MIN_SCORE})`
        );
        answerable = (passages[0]?.score ?? 0) >= MIN_SCORE;

        if (answerable) {
            // Only real model calls cost budget: "not found" answers from the gate are free
            const budget = await consumeChatBudget(req.user._id);

            if (!budget.ok) {
                const retryAfter = Math.max(1, Math.ceil((budget.resetsAt - Date.now()) / 1000));
                res.set("Retry-After", String(retryAfter));

                return res.status(429).json({
                    success: false,
                    code: budget.reason === "user" ? "DAILY_LIMIT" : "BUDGET_EXHAUSTED",
                    message:
                        budget.reason === "user"
                            ? `You've used all ${budget.limit} questions for today. They reset at midnight UTC.`
                            : "Knowly has reached its free daily limit for AI answers. Please try again tomorrow.",
                    resetsAt: budget.resetsAt,
                });
            }
        }
    } catch (error) {
        console.error("Chat setup error:", error);
        const status = error.userMessage ? 503 : 500;
        return res.status(status).json({
            success: false,
            message: error.userMessage || "Chat failed",
        });
    }

    // PHASE 2: the status is now locked at 200, so errors become events
    openStream(res);

    // "close" also fires after a normal end, so only abort if we hadn't finished
    const controller = new AbortController();
    res.on("close", () => {
        if (!res.writableFinished) controller.abort();
    });

    const heartbeat = setInterval(() => {
        if (!res.writableEnded && !res.destroyed) res.write(": keepalive\n\n");
    }, HEARTBEAT_MS);

    let answer = "";
    let status = "complete";
    let failure = null;

    try {
        if (!answerable) {
            // Nothing close enough: answer ourselves and skip the model call
            answer = NOT_FOUND_MESSAGE;
            send(res, { type: "token", text: answer });
        } else {
            const messages = buildMessages({ question, passages, history });

            for await (const piece of streamAnswer(messages, {
                signal: controller.signal,
            })) {
                answer += piece;
                send(res, { type: "token", text: piece });
            }

            if (controller.signal.aborted) status = "stopped";
        }
    } catch (error) {
        failure = error;
        console.error("Chat stream error:", error);
        if (answer) status = "stopped";
    } finally {
        clearInterval(heartbeat);
    }

    // Citations only make sense for a real answer
    const grounded = answerable && !answer.trim().startsWith(NOT_FOUND_MESSAGE);
    let saved = null;

    if (answer.trim()) {
        try {
            saved = await saveTurn({
                chat,
                userId: req.user._id,
                question,
                askedAt,
                answer,
                sources: grounded ? passages : [],
                status,
            });
        } catch (error) {
            console.error("Could not save chat turn:", error);
            failure ??= error;
        }
    }

    if (failure) {
        send(res, {
            type: "error",
            message: failure.userMessage || "Something went wrong while answering.",
        });
    } else if (saved) {
        send(res, {
            type: "done",
            message: toClientMessage(saved),
        });
    }

    res.end();
};