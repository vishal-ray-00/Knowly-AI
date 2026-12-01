import Button from "../ui/Button";
import ChatWindow from "./ChatWindow";
import { formatDate, pluralize } from "../../utils/format.util";
import { useEffect } from "react";

export default function DocumentPanel({ document }) {
    useEffect(() => {
        // `document` here is the prop (our document), so use window.document for the page
        const previous = window.document.title;
        window.document.title = `${document.title} · Knowly`;
        return () => {
            window.document.title = previous;
        };
    }, [document.title]);

    return (
        <div className="flex h-full flex-col">
            <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4 sm:px-8">
                <div className="min-w-0">
                    <h2 className="truncate font-serif text-2xl tracking-[-0.02em] sm:text-3xl">
                        {document.title}
                    </h2>
                    <p className="mt-0.5 text-sm text-muted">
                        {pluralize(document.pageCount, "page")} ·{" "}
                        {pluralize(document.chunkCount, "passage")} · Uploaded{" "}
                        {formatDate(document.createdAt)}
                    </p>
                </div>
                {document.fileUrl && (
                    <Button
                        as="a"
                        href={document.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        variant="light"
                        className="!px-4 !py-2"
                    >
                        Open PDF
                    </Button>
                )}
            </header>

            <ChatWindow documentId={document._id} fileUrl={document.fileUrl} />
        </div>
    );
}