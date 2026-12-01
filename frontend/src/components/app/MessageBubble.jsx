import { memo, useCallback, useMemo, useState } from "react";
import ReactMarkdown from "react-markdown";
import { CitationContext } from "./CitationContext";
import CitationMarker from "./CitationMarker";
import SourcePanel from "./SourcePanel";
import { citedNumbers, linkCitations } from "../../utils/citation.util";

const NO_SOURCES = [];

// Defined outside the component so its identity never changes between renders
const markdownComponents = {
    p: ({ children }) => <p className="my-2 first:mt-0 last:mb-0">{children}</p>,
    ul: ({ children }) => <ul className="my-2 list-disc space-y-1 pl-5">{children}</ul>,
    ol: ({ children }) => <ol className="my-2 list-decimal space-y-1 pl-5">{children}</ol>,
    li: ({ children }) => <li className="pl-1">{children}</li>,
    strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
    h1: ({ children }) => <h3 className="mb-1 mt-4 font-serif text-xl">{children}</h3>,
    h2: ({ children }) => <h3 className="mb-1 mt-4 font-serif text-xl">{children}</h3>,
    h3: ({ children }) => <h3 className="mb-1 mt-4 font-serif text-lg">{children}</h3>,
    blockquote: ({ children }) => (
        <blockquote className="my-2 border-l-2 border-lilac-200 pl-4 text-muted">
            {children}
        </blockquote>
    ),
    a: ({ href, children }) =>
        href?.startsWith("#cite-") ? (
            <CitationMarker number={Number(href.slice(6))} />
        ) : (
            <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-brand underline underline-offset-2"
            >
                {children}
            </a>
        ),
    // Images are never shown: loading one could leak text through its URL
    img: () => null,
    pre: ({ children }) => (
        <pre className="my-3 overflow-x-auto rounded-2xl bg-night p-4 text-sm text-white [&_code]:bg-transparent [&_code]:p-0">
            {children}
        </pre>
    ),
    code: ({ children }) => (
        <code className="rounded bg-lilac-100 px-1.5 py-0.5 text-[0.9em]">{children}</code>
    ),
};

function TypingDots() {
    return (
        <span className="inline-flex items-center gap-1 py-1" role="status" aria-label="Thinking">
            {[0, 1, 2].map((i) => (
                <span
                    key={i}
                    className="h-2 w-2 animate-bounce rounded-full bg-brand/60 motion-reduce:animate-none"
                    style={{ animationDelay: `${i * 150}ms` }}
                />
            ))}
        </span>
    );
}

function UserBubble({ message }) {
    return (
        <div className="flex justify-end">
            <p className="max-w-[85%] whitespace-pre-wrap break-words rounded-[24px] rounded-br-md bg-lilac-100 px-5 py-3 text-[15px] leading-relaxed text-[#3b2a63]">
                {message.content}
            </p>
        </div>
    );
}

function AssistantBubble({ message, fileUrl }) {
    const sources = message.sources || NO_SOURCES;
    const streaming = Boolean(message.streaming);
    const [active, setActive] = useState(null);

    const toggle = useCallback(
        (number) => setActive((current) => (current === number ? null : number)),
        []
    );
    const idFor = useCallback((number) => `${message.id}-source-${number}`, [message.id]);

    const text = useMemo(() => linkCitations(message.content), [message.content]);
    const cited = useMemo(
        () => citedNumbers(message.content, sources.length),
        [message.content, sources.length]
    );

    const context = useMemo(
        () => ({ sources, streaming, active, toggle, idFor }),
        [sources, streaming, active, toggle, idFor]
    );

    const showSources = !streaming && sources.length > 0;
    const numbers = cited.length > 0 ? cited : sources.map((_, i) => i + 1);

    const [copied, setCopied] = useState(false);

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(message.content);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        } catch {
            // clipboard blocked (insecure page or no permission): nothing to do
        }
    };

    return (
        <div className="flex items-start gap-3">
            <span className="orb mt-1 h-8 w-8 shrink-0" aria-hidden="true" />
            <div className="min-w-0 max-w-[92%] rounded-[24px] rounded-tl-md border border-line bg-white px-5 py-4 shadow-[0_8px_28px_rgba(70,30,140,0.08)]">
                <CitationContext.Provider value={context}>
                    {message.content ? (
                        <div className="break-words text-[15px] leading-relaxed">
                            <ReactMarkdown components={markdownComponents}>{text}</ReactMarkdown>
                        </div>
                    ) : (
                        <TypingDots />
                    )}

                    {message.status === "stopped" && (
                        <p className="mt-3 text-xs text-muted">
                            Answer stopped before it finished.
                        </p>
                    )}

                    {!streaming && message.content && (
                        <div className="mt-3 flex justify-end">
                            <button
                                type="button"
                                onClick={copy}
                                className="text-xs text-muted underline underline-offset-2 hover:text-ink"
                            >
                                <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
                            </button>
                        </div>
                    )}

                    {showSources && (
                        <SourcePanel
                            numbers={numbers}
                            label={cited.length > 0 ? "Sources" : "Related passages"}
                            fileUrl={fileUrl}
                        />
                    )}
                </CitationContext.Provider>
            </div>
        </div>
    );
}

function MessageBubble({ message, fileUrl }) {
    return message.role === "user" ? (
        <UserBubble message={message} />
    ) : (
        <AssistantBubble message={message} fileUrl={fileUrl} />
    );
}

// Skips re-rendering when the message object is unchanged
export default memo(MessageBubble);