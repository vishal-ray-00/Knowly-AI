import { useCallback, useEffect, useRef, useState } from "react";
import { clearMessages, getMessages } from "../api/chat.api";
import { streamChat } from "../api/chat.stream";
import { getErrorMessage, getFetchErrorMessage } from "../utils/error.util";

const DEFAULT_PAGE_SIZE = 30;

// Always render the component that uses this hook with key={documentId},
// so switching documents starts from a clean state.
export default function useChat(documentId, { pageSize = DEFAULT_PAGE_SIZE } = {}) {
    const [messages, setMessages] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState(null);
    const [hasMore, setHasMore] = useState(false);
    const [nextCursor, setNextCursor] = useState(null);
    const [loadingMore, setLoadingMore] = useState(false);
    const [streaming, setStreaming] = useState(false);
    const [error, setError] = useState(null);
    const [failedQuestion, setFailedQuestion] = useState(null);

    const mountedRef = useRef(false);
    const streamingRef = useRef(false);
    const abortRef = useRef(null);

    // Stop any running stream when the component goes away
    useEffect(() => {
        mountedRef.current = true;
        return () => {
            mountedRef.current = false;
            // eslint-disable-next-line react-hooks/exhaustive-deps
            abortRef.current?.abort();
        };
    }, []);

    const loadLatest = useCallback(async () => {
        try {
            const page = await getMessages(documentId, { limit: pageSize });
            if (!mountedRef.current) return;
            setMessages(page.messages);
            setHasMore(page.hasMore);
            setNextCursor(page.nextCursor);
        } catch (err) {
            if (mountedRef.current) {
                setLoadError(getErrorMessage(err, "Could not load the conversation"));
            }
        } finally {
            if (mountedRef.current) setLoading(false);
        }
    }, [documentId, pageSize]);

    useEffect(() => {
        loadLatest();
    }, [loadLatest]);

    const retryLoad = useCallback(() => {
        setLoadError(null);
        setLoading(true);
        loadLatest();
    }, [loadLatest]);

    const loadMore = useCallback(async () => {
        if (!hasMore || !nextCursor || loadingMore) return;

        setLoadingMore(true);
        try {
            const page = await getMessages(documentId, {
                before: nextCursor,
                limit: pageSize,
            });
            if (!mountedRef.current) return;
            setMessages((prev) => [...page.messages, ...prev]);
            setHasMore(page.hasMore);
            setNextCursor(page.nextCursor);
        } catch (err) {
            if (mountedRef.current) {
                setError(getErrorMessage(err, "Could not load earlier messages"));
            }
        } finally {
            if (mountedRef.current) setLoadingMore(false);
        }
    }, [documentId, pageSize, hasMore, nextCursor, loadingMore]);

    // Returns true when the answer completed normally
    const send = useCallback(
        async (rawQuestion) => {
            const question = rawQuestion.trim();
            if (!question || streamingRef.current) return false;

            streamingRef.current = true;
            setStreaming(true);
            setError(null);
            setFailedQuestion(null);

            const userMessage = {
                id: crypto.randomUUID(),
                role: "user",
                content: question,
                sources: [],
                status: "complete",
                createdAt: new Date().toISOString(),
            };
            const placeholder = {
                id: crypto.randomUUID(),
                role: "assistant",
                content: "",
                sources: [],
                status: "complete",
                createdAt: new Date().toISOString(),
                streaming: true,
            };
            setMessages((prev) => [...prev, userMessage, placeholder]);

            const controller = new AbortController();
            abortRef.current = controller;

            // Tokens collect here and reach React at most once per frame
            let pending = "";
            let frame = null;
            let received = "";

            const flush = () => {
                frame = null;
                if (!pending) return;
                const text = pending;
                pending = "";
                setMessages((prev) =>
                    prev.map((m) =>
                        m.id === placeholder.id ? { ...m, content: m.content + text } : m
                    )
                );
            };
            const scheduleFlush = () => {
                if (frame === null) frame = requestAnimationFrame(flush);
            };
            const flushNow = () => {
                if (frame !== null) cancelAnimationFrame(frame);
                flush();
            };

            let finished = false;
            let aborted = false;
            let failure = null;

            try {
                await streamChat({
                    documentId,
                    question,
                    signal: controller.signal,
                    onEvent: (event) => {
                        if (event.type === "token") {
                            received += event.text;
                            pending += event.text;
                            scheduleFlush();
                        } else if (event.type === "done") {
                            finished = true;
                            flushNow();
                            setMessages((prev) =>
                                prev.map((m) =>
                                    m.id === placeholder.id
                                        ? { ...event.message, streaming: false }
                                        : m
                                )
                            );
                        } else if (event.type === "error") {
                            finished = true;
                            failure = event.message;
                        }
                    },
                });

                if (!finished) {
                    failure = "The connection was interrupted before the answer finished.";
                }
            } catch (err) {
                if (err.name === "AbortError") aborted = true;
                else failure = getFetchErrorMessage(err, "Could not send your question");
            }

            flushNow();

            if (failure || aborted) {
                if (received) {
                    // Some text was shown, and the server kept it as "stopped"
                    setMessages((prev) =>
                        prev.map((m) =>
                            m.id === placeholder.id
                                ? { ...m, streaming: false, status: "stopped" }
                                : m
                        )
                    );
                } else {
                    // Nothing was saved, so remove the turn and hand the question back
                    setMessages((prev) =>
                        prev.filter((m) => m.id !== userMessage.id && m.id !== placeholder.id)
                    );
                    setFailedQuestion(question);
                }
                if (failure) setError(failure);
            }

            streamingRef.current = false;
            abortRef.current = null;
            setStreaming(false);

            return !failure && !aborted;
        },
        [documentId]
    );

    const stop = useCallback(() => {
        abortRef.current?.abort();
    }, []);

    const clear = useCallback(async () => {
        if (streamingRef.current) return false;

        try {
            await clearMessages(documentId);
            setMessages([]);
            setHasMore(false);
            setNextCursor(null);
            setError(null);
            setFailedQuestion(null);
            return true;
        } catch (err) {
            setError(getErrorMessage(err, "Could not clear the conversation"));
            return false;
        }
    }, [documentId]);

    const dismissError = useCallback(() => setError(null), []);

    return {
        messages,
        loading,
        loadError,
        retryLoad,
        hasMore,
        loadingMore,
        loadMore,
        streaming,
        error,
        dismissError,
        failedQuestion,
        send,
        stop,
        clear,
    };
}