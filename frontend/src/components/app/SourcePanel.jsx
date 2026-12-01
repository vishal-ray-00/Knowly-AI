import { useContext, useEffect, useRef } from "react";
import { CitationContext } from "./CitationContext";

export default function SourcePanel({ numbers, label, fileUrl }) {
    const { sources, active, toggle, idFor } = useContext(CitationContext);
    const cardRef = useRef(null);
    const activeSource = active ? sources[active - 1] : null;

    // Clicking a marker in the text opens a card further down, so bring it into view
    useEffect(() => {
        if (active) cardRef.current?.scrollIntoView({ block: "nearest" });
    }, [active]);

    if (numbers.length === 0) return null;

    return (
        <div className="mt-4 border-t border-line pt-3">
            <p className="text-xs font-medium uppercase tracking-wide text-muted">
                {label}
            </p>

            <div className="mt-2 flex flex-wrap gap-2">
                {numbers.map((number) => (
                    <button
                        key={number}
                        type="button"
                        onClick={() => toggle(number)}
                        aria-expanded={active === number}
                        className={`rounded-full border px-3 py-1 text-xs transition-colors ${
                            active === number
                                ? "border-brand bg-brand text-white"
                                : "border-line bg-white hover:border-brand/50 hover:bg-lilac-50"
                        }`}
                    >
                        <span className="font-semibold">{number}</span> · Page{" "}
                        {sources[number - 1].pageNumber}
                    </button>
                ))}
            </div>

            {activeSource && (
                <div
                    ref={cardRef}
                    id={idFor(active)}
                    role="region"
                    aria-label={`Source ${active}, page ${activeSource.pageNumber}`}
                    className="rise mt-3 rounded-2xl bg-lilac-50 p-4"
                >
                    <div className="flex items-center justify-between gap-3">
                        <p className="text-sm font-medium">
                            Source {active} · Page {activeSource.pageNumber}
                        </p>
                        {fileUrl && (
                            <a
                                href={`${fileUrl}#page=${activeSource.pageNumber}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="shrink-0 text-xs font-medium text-brand underline underline-offset-2"
                            >
                                Open page
                            </a>
                        )}
                    </div>
                    <p className="mt-2 max-h-48 overflow-y-auto whitespace-pre-wrap text-sm leading-relaxed text-muted">
                        {activeSource.text}
                    </p>
                </div>
            )}
        </div>
    );
}