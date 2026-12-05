import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import useChat from "../../hooks/useChat";
import MessageBubble from "./MessageBubble";
import ChatInput from "./ChatInput";
import { ChevronIcon, XIcon } from "../ui/Icons";
import { getChatUsage } from "../../api/usage.api";

const NEAR_BOTTOM_PX = 80;

const SUGGESTIONS = [
    "What is this document about?",
    "What are the main points?",
    "Explain the key terms.",
];

function LoadingSkeleton() {
    return (
        <div className="space-y-4" aria-hidden="true">
            <div className="ml-auto h-12 w-2/3 animate-pulse rounded-[24px] bg-tint-100" />
            <div className="h-28 w-4/5 animate-pulse rounded-[24px] bg-tint-100/70" />
            <div className="ml-auto h-12 w-1/2 animate-pulse rounded-[24px] bg-tint-100" />
        </div>
    );
}

export default function ChatWindow({ documentId, fileUrl }) {
    const chat = useChat(documentId);
    const [draft, setDraft] = useState("");
    const [showJump, setShowJump] = useState(false);
    const [confirmingClear, setConfirmingClear] = useState(false);
    const [usage, setUsage] = useState(null);

    const refreshUsage = useCallback(async () => {
        try{
            setUsage(await getChatUsage());
        } catch {

        } 
    }, []);

    useEffect(() => {
        refreshUsage();
    }, [refreshUsage]);

    const scrollRef = useRef(null);
    const stickRef = useRef(true); // follow new content while the user is at the bottom
    const anchorRef = useRef(null); // remembers the position while older messages load

    const handleScroll = () => {
        const el = scrollRef.current;
        const near = el.scrollHeight - el.scrollTop - el.clientHeight < NEAR_BOTTOM_PX;
        stickRef.current = near;
        setShowJump(!near);
    };

    // Runs after the DOM updates but before paint, so there is no visible jump
    useLayoutEffect(() => {
        const el = scrollRef.current;
        if (!el) return;

        const anchor = anchorRef.current;
        if (anchor) {
            if (chat.messages[0]?.id !== anchor.firstId) {
                // Older messages were added above: keep what the user was reading in place
                el.scrollTop = anchor.top + (el.scrollHeight - anchor.height);
                anchorRef.current = null;
            } else if (!chat.loadingMore) {
                anchorRef.current = null; // loading ended without new messages (it failed)
            }
            return;
        }

        if (stickRef.current) el.scrollTop = el.scrollHeight;
    }, [chat.messages, chat.loading, chat.loadingMore]);

    // Stay pinned to the bottom when the container resizes (composer grows, keyboard opens)
    useEffect(() => {
        const el = scrollRef.current;
        const observer = new ResizeObserver(() => {
            if (stickRef.current) el.scrollTop = el.scrollHeight;
        });
        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    const handleLoadMore = () => {
        const el = scrollRef.current;
        anchorRef.current = {
            height: el.scrollHeight,
            top: el.scrollTop,
            firstId: chat.messages[0]?.id,
        };
        chat.loadMore();
    };

    const jumpToLatest = () => {
        const el = scrollRef.current;
        stickRef.current = true;
        el.scrollTop = el.scrollHeight;
        setShowJump(false);
    };

    const sendQuestion = async (text) => {
        stickRef.current = true; // the user expects to see what they just sent
        setShowJump(false);

        const result = await chat.send(text);
        // Only restore the text if the user hasn't started typing something new
        if (result.restore) setDraft((current) => current || result.restore);
    };

    const submitDraft = () => {
        const text = draft.trim();
        if (!text) return;
        setDraft("");
        sendQuestion(text);
    };

    const confirmClear = async () => {
        await chat.clear();
        setConfirmingClear(false);
    };

    const empty = !chat.loading && !chat.loadError && chat.messages.length === 0;

    return (
        <div className="flex min-h-0 flex-1 flex-col">
            <div className="relative min-h-0 flex-1">
                <div
                    ref={scrollRef}
                    onScroll={handleScroll}
                    role="log"
                    aria-label="Conversation"
                    aria-busy={chat.streaming}
                    className="h-full overflow-y-auto px-4 py-6 [overflow-anchor:none] sm:px-8"
                >
                    <div className="mx-auto flex max-w-3xl flex-col gap-5">
                        {chat.hasMore && (
                            <button
                                onClick={handleLoadMore}
                                disabled={chat.loadingMore}
                                className="self-center rounded-full border border-line bg-white px-4 py-1.5 text-sm text-muted transition-colors hover:text-ink disabled:opacity-60"
                            >
                                {chat.loadingMore ? "Loading…" : "Load earlier messages"}
                            </button>
                        )}

                        {chat.loading && <LoadingSkeleton />}

                        {chat.loadError && (
                            <div className="rounded-2xl bg-red-50 p-4 text-sm text-red-600">
                                <p>{chat.loadError}</p>
                                <button
                                    onClick={chat.retryLoad}
                                    className="mt-2 font-medium underline underline-offset-2"
                                >
                                    Try again
                                </button>
                            </div>
                        )}

                        {empty && (
                            <div className="grid place-items-center py-10 text-center">
                                <div className="orb h-16 w-16" />
                                <h3 className="mt-6 font-serif text-3xl tracking-[-0.02em]">
                                    Ask this document anything
                                </h3>
                                <p className="mt-2 max-w-sm text-muted">
                                    Answers come with the pages they were found on.
                                </p>
                                <div className="mt-6 flex flex-wrap justify-center gap-2">
                                    {SUGGESTIONS.map((suggestion) => (
                                        <button
                                            key={suggestion}
                                            onClick={() => sendQuestion(suggestion)}
                                            className="rounded-full border border-line bg-white px-4 py-2 text-sm transition-colors hover:border-brand/50 hover:bg-tint-50"
                                        >
                                            {suggestion}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        {chat.messages.map((message) => (
                            <MessageBubble key={message.id} message={message} fileUrl={fileUrl} />
                        ))}
                    </div>
                </div>

                {showJump && (
                    <button
                        onClick={jumpToLatest}
                        className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-sm text-white shadow-lg transition-transform active:scale-95"
                    >
                        <ChevronIcon width={16} height={16} /> Latest
                    </button>
                )}
            </div>

            <div className="shrink-0 px-4 pb-4 sm:px-8">
                <div className="mx-auto max-w-3xl">
                    {chat.error && (
                        <div
                            role="alert"
                            className="mb-3 flex items-start justify-between gap-3 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-600"
                        >
                            <span>{chat.error}</span>
                            <button
                                onClick={chat.dismissError}
                                aria-label="Dismiss"
                                className="shrink-0"
                            >
                                <XIcon width={16} height={16} />
                            </button>
                        </div>
                    )}

                    <ChatInput
                        value={draft}
                        onChange={setDraft}
                        onSubmit={submitDraft}
                        onStop={chat.stop}
                        streaming={chat.streaming}
                    />
                    <div className="mt-2 flex items-center justify-between gap-4 text-xs text-muted">
                        {usage && (
                            <p
                                className={`mb-1 ${usage.remaining <= 2 ? "text-amber-600" : ""}`}
                                title={`Resets at ${new Date(usage.resetsAt).toLocaleTimeString([], {
                                    hour: "numeric",
                                    minute: "2-digit",
                                })} your time`}
                            >
                                {usage.remaining} of {usage.limit} questions left today
                            </p>
                        )}
                        <p>
                            Answers come only from this document and may still contain
                            mistakes. Check the cited pages.
                        </p>

                        {chat.messages.length > 0 &&
                            (confirmingClear ? (
                                <span className="flex shrink-0 items-center gap-2">
                                    Clear this chat?
                                    <button
                                        onClick={confirmClear}
                                        className="font-medium text-ink underline underline-offset-2"
                                    >
                                        Yes
                                    </button>
                                    <button
                                        onClick={() => setConfirmingClear(false)}
                                        className="underline underline-offset-2"
                                    >
                                        No
                                    </button>
                                </span>
                            ) : (
                                <button
                                    onClick={() => setConfirmingClear(true)}
                                    disabled={chat.streaming}
                                    className="shrink-0 underline underline-offset-2 hover:text-ink disabled:opacity-50"
                                >
                                    Clear chat
                                </button>
                            ))}
                    </div>
                </div>
            </div>
        </div>
    );
}