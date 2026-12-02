import Reveal from "../ui/Reveal";
import { CheckIcon, DocIcon, LockIcon, SearchIcon } from "../ui/Icons";

const variants = {
  white:
    "border border-line bg-white hover:shadow-[0_24px_60px_rgba(30,70,170,0.12)]",
  grain: "grain-frame text-white",
  night: "bg-night text-white",
};

function Tile({
  variant = "white",
  title,
  text,
  className = "",
  delay = 0,
  children,
}) {
  const muted = variant === "white" ? "text-muted" : "text-white/75";

  return (
    <Reveal
      delay={delay}
      className={`relative flex flex-col overflow-hidden rounded-[32px] p-6 transition-transform duration-300 hover:-translate-y-1 sm:p-8 ${variants[variant]} ${className}`}
    >
      <h3 className="font-serif text-2xl tracking-[-0.02em] sm:text-[28px]">
        {title}
      </h3>
      <p className={`mt-2 max-w-sm ${muted}`}>{text}</p>
      <div className="mt-auto pt-8">{children}</div>
    </Reveal>
  );
}

function Chip({ n }) {
  return (
    <span className="mx-0.5 inline-flex min-w-[1.4rem] items-center justify-center rounded-full bg-tint-100 px-1.5 align-baseline text-xs font-medium leading-5 text-brand">
      {n}
    </span>
  );
}

export default function Bento() {
  return (
    <section
      id="features"
      className="mx-auto max-w-[1200px] scroll-mt-28 px-4 py-20 sm:px-8"
    >
      <Reveal className="mx-auto max-w-2xl text-center">
        <p className="text-sm font-medium uppercase tracking-wide text-brand">
          Features
        </p>
        <h2 className="mt-3 text-balance font-serif text-4xl tracking-[-0.03em] sm:text-5xl">
          Everything you need to trust an answer
        </h2>
      </Reveal>

      <div className="mt-14 grid gap-4 md:grid-cols-6">
        <Tile
          variant="grain"
          className="md:col-span-4"
          title="Every answer cites its page"
          text="Click a citation to read the exact passage."
        >
          <div className="rounded-[24px] bg-white p-5 text-ink shadow-[0_20px_60px_rgba(10,30,100,0.25)]">
            <p className="font-serif text-lg leading-relaxed">
              A deadlock needs four conditions at once. <Chip n="1" /> Removing
              any one prevents it. <Chip n="2" />
            </p>
            <div className="mt-4 flex items-start gap-3 rounded-2xl bg-tint-50 p-4">
              <span className="shrink-0 rounded-full bg-brand px-2.5 py-1 text-xs font-medium text-white">
                Page 14
              </span>
              <p className="text-sm text-muted">
                “A deadlock occurs when two or more processes are blocked
                forever…”
              </p>
            </div>
          </div>
        </Tile>

        <Tile
          className="md:col-span-2"
          delay={80}
          title="Streams as it writes"
          text="Words appear as they are generated."
        >
          <div className="rounded-2xl border border-line bg-field-soft p-4 text-sm">
            <p className="caret leading-relaxed">
              A deadlock occurs when processes wait on each other
            </p>
            <div className="mt-3 space-y-2">
              <div className="h-2 w-5/6 animate-pulse rounded bg-tint-200 motion-reduce:animate-none" />
              <div className="h-2 w-2/3 animate-pulse rounded bg-tint-200 motion-reduce:animate-none" />
            </div>
          </div>
        </Tile>

        <Tile
          className="md:col-span-2"
          title="Finds meaning, not keywords"
          text="Ask in your own words."
        >
          <div className="space-y-2 text-sm">
            <div className="flex items-center gap-2 rounded-full bg-tint-100 px-4 py-2 text-bubble-ink">
              <SearchIcon width={16} height={16} className="shrink-0" />
              <span className="truncate">Why do processes get stuck?</span>
            </div>
            <div className="flex items-start gap-2 rounded-2xl border border-line bg-white p-3 text-muted">
              <CheckIcon
                width={16}
                height={16}
                className="mt-0.5 shrink-0 text-emerald-600"
              />
              “…blocked forever, each waiting for a resource…”
            </div>
          </div>
        </Tile>

        <Tile
          variant="night"
          className="md:col-span-2"
          delay={80}
          title="Private to your account"
          text="Every search is filtered by your user ID."
        >
          <div className="relative mx-auto grid h-28 w-28 place-items-center">
            <span className="absolute inset-0 rounded-full border border-white/10" />
            <span className="absolute inset-3 rounded-full border border-white/15" />
            <span className="absolute inset-6 rounded-full border border-white/20" />
            <span className="pulse-ring relative grid h-12 w-12 place-items-center rounded-full bg-brand text-white">
              <LockIcon />
            </span>
          </div>
        </Tile>

        <Tile
          className="md:col-span-2"
          delay={160}
          title="One chat per document"
          text="Pick up where you left off."
        >
          <div className="relative mx-auto h-28 max-w-[260px]">
            {["Lease agreement", "Thesis draft", "Lecture notes"].map(
              (name, i) => (
                <div
                  key={name}
                  className="absolute inset-x-0 flex origin-top items-center gap-2 rounded-2xl border border-line bg-white px-4 py-3 text-sm shadow-sm"
                  style={{
                    top: i * 24,
                    zIndex: i,
                    transform: `scale(${0.9 + i * 0.05})`,
                  }}
                >
                  <DocIcon
                    width={16}
                    height={16}
                    className="shrink-0 text-brand"
                  />
                  <span className="truncate">{name}</span>
                </div>
              ),
            )}
          </div>
        </Tile>
      </div>
    </section>
  );
}
