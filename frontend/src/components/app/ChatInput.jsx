import { useEffect, useLayoutEffect, useRef } from "react";
import { ArrowUpIcon } from "../ui/Icons";

const MAX_LENGTH = 500;
const MIN_LENGTH = 3;
const MAX_HEIGHT_PX = 160;
const COUNTER_FROM = 400;

export default function ChatInput({
  value,
  onChange,
  onSubmit,
  onStop,
  streaming,
}) {
  const ref = useRef(null);

  // Grow with the text, up to a limit, and shrink back when cleared
  useLayoutEffect(() => {
    const el = ref.current;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, MAX_HEIGHT_PX)}px`;
  }, [value]);

  // Only on devices with a real pointer: on a phone this would pop the keyboard open
  useEffect(() => {
    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      ref.current?.focus();
    }
  }, []);

  const canSend = value.trim().length >= MIN_LENGTH && !streaming;

  const submit = () => {
    if (!canSend) return;
    onSubmit();
    ref.current?.focus();
  };

  const handleKeyDown = (event) => {
    // While composing (Hindi, Japanese, Chinese input), Enter confirms a character
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      submit();
    }
  };

  return (
    <div>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
        className="flex items-end gap-1 rounded-[28px] border border-line bg-white p-1.5 shadow-[0_8px_28px_rgba(30,70,170,0.08)] focus-within:ring-2 focus-within:ring-brand/40"
      >
        <textarea
          ref={ref}
          rows={1}
          value={value}
          maxLength={MAX_LENGTH}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={handleKeyDown}
          aria-label="Your question"
          placeholder="Ask a question about this document"
          className="min-h-[44px] flex-1 resize-none bg-transparent px-4 py-3 text-base sm:text-[15px] outline-none placeholder:text-muted"
        />

        {streaming ? (
          <button
            type="button"
            onClick={onStop}
            aria-label="Stop generating"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-ink text-white transition-transform active:scale-95"
          >
            <span className="h-3 w-3 rounded-[3px] bg-current" />
          </button>
        ) : (
          <button
            type="submit"
            disabled={!canSend}
            aria-label="Send question"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand text-white transition-all active:scale-95 disabled:opacity-40"
          >
            <ArrowUpIcon />
          </button>
        )}
      </form>

      {value.length >= COUNTER_FROM && (
        <p className="mt-1 pr-4 text-right text-xs text-muted">
          {value.length}/{MAX_LENGTH}
        </p>
      )}
    </div>
  );
}
