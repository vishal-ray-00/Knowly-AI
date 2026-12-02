import { DocIcon } from "../ui/Icons";

const types = [
  "Lecture notes",
  "Research papers",
  "Contracts",
  "Manuals",
  "Textbooks",
  "Reports",
  "Policies",
  "Study guides",
];

function Row({ hidden = false }) {
  return (
    <ul
      className="flex shrink-0 items-center gap-3 pr-3"
      aria-hidden={hidden || undefined}
    >
      {types.map((type) => (
        <li
          key={type}
          className="flex items-center gap-2 whitespace-nowrap rounded-full border border-line bg-white px-5 py-2.5 text-sm text-ink/80"
        >
          <DocIcon width={16} height={16} className="text-brand" />
          {type}
        </li>
      ))}
    </ul>
  );
}

export default function TrustStrip() {
  return (
    <section className="py-10">
      <p className="text-center text-sm text-muted">
        Works with the PDFs you already have
      </p>
      <div className="mt-6 overflow-hidden [mask-image:linear-gradient(to_right,transparent,#000_12%,#000_88%,transparent)]">
        <div className="marquee-track flex w-max">
          <Row />
          <Row hidden />
        </div>
      </div>
    </section>
  );
}
