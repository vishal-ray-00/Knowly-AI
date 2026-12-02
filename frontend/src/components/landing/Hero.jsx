import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import useTypewriter from "../../hooks/useTypewriter";
import Button from "../ui/Button";
import Logo from "../ui/Logo";
import Reveal from "../ui/Reveal";
import { ArrowRightIcon, CheckIcon, DocIcon } from "../ui/Icons";

const ANSWER =
  "Four conditions must hold at once: mutual exclusion, hold and wait, no preemption, and circular wait.";

function HeroMockup() {
  const typed = useTypewriter(ANSWER, { speed: 24, delay: 900 });
  const done = typed.length === ANSWER.length;

  return (
    <div className="relative mx-auto mt-14 max-w-6xl px-2 sm:mt-20">
      <div
        aria-hidden="true"
        className="absolute inset-x-10 -bottom-6 top-10 -z-10 rounded-[48px] bg-gradient-to-r from-[rgb(var(--wash-sky)/0.7)] via-[rgb(var(--wash-indigo)/0.45)] to-[rgb(var(--wash-ice)/0.7)] blur-3xl"
      />

      <div
        aria-hidden="true"
        className="float absolute -left-3 top-28 z-10 hidden items-center gap-3 rounded-2xl border border-line bg-white px-4 py-3 text-sm shadow-[0_16px_48px_rgba(30,70,170,0.18)] lg:flex"
      >
        <span className="grid h-8 w-8 place-items-center rounded-full bg-emerald-50 text-emerald-600">
          <CheckIcon width={15} height={15} />
        </span>
        <span>
          <span className="block font-medium leading-tight">Cited source</span>
          <span className="text-xs text-muted">Page 14</span>
        </span>
      </div>

      <div
        aria-hidden="true"
        className="float absolute -right-3 bottom-24 z-10 hidden items-center gap-3 rounded-2xl border border-line bg-white px-4 py-3 text-sm shadow-[0_16px_48px_rgba(30,70,170,0.18)] lg:flex"
        style={{ animationDelay: "-3s" }}
      >
        <span className="orb h-8 w-8" />
        <span className="font-medium">4 passages retrieved</span>
      </div>

      <div className="overflow-hidden rounded-[28px] border border-line bg-white text-left shadow-[0_40px_120px_rgba(30,70,170,0.28)]">
        <div className="flex items-center gap-2 border-b border-line bg-field-soft px-4 py-3">
          <span className="flex gap-1.5" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <span key={i} className="h-2.5 w-2.5 rounded-full bg-tint-200" />
            ))}
          </span>
          <span className="mx-auto rounded-full bg-white px-4 py-1 text-xs text-muted">
            knowly.ai/app
          </span>
          <span className="w-10" />
        </div>

        <div className="grid min-h-[430px] md:grid-cols-[210px_1fr] lg:grid-cols-[210px_1fr_320px]">
          <aside className="hidden border-r border-line p-4 md:block">
            <Logo size="sm" />
            <div className="mt-5 rounded-full bg-ink py-2 text-center text-xs font-medium text-white">
              + Upload PDF
            </div>
            <p className="mt-6 text-[10px] font-medium uppercase tracking-wide text-muted">
              Documents
            </p>
            <ul className="mt-2 space-y-1 text-sm">
              <li className="flex items-center gap-2 rounded-xl bg-tint-100 px-3 py-2 font-medium">
                <DocIcon
                  width={15}
                  height={15}
                  className="shrink-0 text-brand"
                />
                <span className="truncate">OS Notes</span>
              </li>
              <li className="flex items-center gap-2 px-3 py-2 text-muted">
                <DocIcon width={15} height={15} className="shrink-0" />
                <span className="truncate">Thesis draft</span>
              </li>
              <li className="flex items-center gap-2 px-3 py-2 text-muted">
                <span className="h-3.5 w-3.5 shrink-0 animate-spin rounded-full border-2 border-brand/30 border-t-brand motion-reduce:animate-none" />
                <span className="truncate">Lease.pdf</span>
              </li>
            </ul>
          </aside>

          <div className="flex flex-col p-5 sm:p-7">
            <div className="flex justify-end">
              <p className="rounded-[22px] rounded-br-md bg-tint-100 px-4 py-2.5 text-sm text-bubble-ink">
                What are the conditions for deadlock?
              </p>
            </div>

            <div className="mt-4 flex items-start gap-3">
              <span className="orb mt-1 h-7 w-7 shrink-0" />
              <div
                className="min-w-0 rounded-[22px] rounded-tl-md border border-line bg-white px-4 py-3 text-sm leading-relaxed shadow-[0_8px_28px_rgba(30,70,170,0.08)]"
                aria-label={ANSWER}
              >
                <div className="relative">
                  <p className="invisible" aria-hidden="true">
                    {ANSWER}
                  </p>
                  <p className={`absolute inset-0 ${done ? "" : "caret"}`} aria-hidden="true">
                    {typed}
                  </p>
                  <span className="sr-only">{ANSWER}</span>
                </div>
                <div className="mt-3 flex min-h-[28px] gap-2">
                  {done && (
                    <>
                      <span className="rise rounded-full bg-tint-100 px-3 py-1 text-xs font-medium text-brand">
                        1 · Page 14
                      </span>
                      <span
                        className="rise rounded-full bg-tint-100 px-3 py-1 text-xs font-medium text-brand"
                        style={{ animationDelay: "150ms" }}
                      >
                        2 · Page 15
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-auto flex items-center gap-2 rounded-full border border-line bg-white p-1.5 pl-5 text-sm text-muted">
              <span className="flex-1 truncate">
                Ask a question about this document
              </span>
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand text-white">
                <ArrowRightIcon
                  width={16}
                  height={16}
                  className="-rotate-90"
                />
              </span>
            </div>
          </div>

          <aside className="hidden border-l border-line bg-field-soft p-5 lg:block">
            <p className="text-xs font-medium text-muted">Page 14</p>
            <div className="mt-3 space-y-2 rounded-2xl border border-line bg-white p-5 shadow-sm">
              <div className="h-2 w-2/3 rounded bg-field" />
              <div className="h-2 w-full rounded bg-field" />
              <div className="h-2 w-5/6 rounded bg-field" />
              <div
                className={`rounded-lg border-l-4 px-3 py-2 text-[11px] leading-relaxed transition-all duration-700 ${
                  done
                    ? "border-brand bg-brand/10 text-ink"
                    : "border-transparent text-muted"
                }`}
              >
                The four necessary conditions are mutual exclusion, hold and
                wait, no preemption, and circular wait.
              </div>
              <div className="h-2 w-full rounded bg-field" />
              <div className="h-2 w-3/4 rounded bg-field" />
              <div className="h-2 w-5/6 rounded bg-field" />
            </div>
            <p className="mt-3 text-xs text-muted">
              The passage the answer came from
            </p>
          </aside>
        </div>
      </div>
    </div>
  );
}

export default function Hero() {
  const { user } = useAuth();

  return (
    <section className="relative isolate overflow-hidden pb-16 pt-10 sm:pt-12">
      <div className="mx-auto max-w-[1200px] px-4 text-center sm:px-8">
        <Reveal>
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-white/80 px-4 py-1.5 text-sm backdrop-blur">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Free to use · No credit card
          </span>
        </Reveal>

        <Reveal delay={80}>
          <h1 className="mx-auto mt-6 max-w-4xl text-balance font-serif text-[40px] leading-[1.05] tracking-[-0.03em] sm:text-[56px] lg:text-[68px]">
            <div>Your documents.</div>
            <div>Your answers.</div>
            <div className="text-brand">Every Page cited.</div>
          </h1>
        </Reveal>

        <Reveal delay={160}>
          <p className="mx-auto mt-6 max-w-xl text-lg text-muted sm:text-xl">
            Upload a PDF, ask in plain language, and check every answer against
            its page.
          </p>
        </Reveal>

        <Reveal
          delay={240}
          className="mt-9 flex flex-wrap justify-center gap-3"
        >
          <Button
            as={Link}
            to={user ? "/app" : "/signup"}
            className="!px-7 !py-3.5 text-base"
          >
            {user ? "Open dashboard" : "Try it free"}
            <ArrowRightIcon width={18} height={18} />
          </Button>
          <Button
            as="a"
            href="#how-it-works"
            variant="light"
            className="!px-7 !py-3.5 text-base"
          >
            See how it works
          </Button>
        </Reveal>

        <Reveal delay={320}>
          <ul className="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-muted">
            {[
              "Page-level citations",
              "Answers stream live",
              "Your files, your account",
            ].map((item) => (
              <li key={item} className="flex items-center gap-1.5">
                <CheckIcon width={16} height={16} className="text-brand" />
                {item}
              </li>
            ))}
          </ul>
        </Reveal>
      </div>

      <Reveal delay={400}>
        <HeroMockup />
      </Reveal>
    </section>
  );
}
