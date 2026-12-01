import { useContext } from "react";
import { CitationContext } from "./CitationContext";

export default function CitationMarker({ number }) {
    const { sources, streaming, active, toggle, idFor } = useContext(CitationContext);
    const source = sources[number - 1];

    if (!source) {
        // Sources arrive when the answer finishes, so show the marker as plain text until then
        if (streaming) {
            return <span className="mx-0.5 text-xs text-muted">[{number}]</span>;
        }
        return null; // a number with no matching passage
    }

    const open = active === number;

    return (
        <button
            type="button"
            onClick={() => toggle(number)}
            aria-expanded={open}
            aria-controls={open ? idFor(number) : undefined}
            aria-label={`Source ${number}, page ${source.pageNumber}`}
            title={`Page ${source.pageNumber}`}
            className={`mx-0.5 inline-flex min-w-[1.4rem] items-center justify-center rounded-full px-1.5 align-baseline text-xs font-medium leading-5 transition-colors ${
                open
                    ? "bg-brand text-white"
                    : "bg-lilac-100 text-brand hover:bg-lilac-200"
            }`}
        >
            {number}
        </button>
    );
}