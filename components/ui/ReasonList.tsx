import { humanizeDetail } from "@/lib/format";

/**
 * Renders scoring reasons as compact dot-separated units. Each unit wraps as a
 * whole (keeping its leading dot), so narrow screens never strand a separator
 * or a unit like "(>= 110)" on a line of its own.
 */
export default function ReasonList({
  items,
  className = "",
}: {
  items: string[];
  className?: string;
}) {
  if (items.length === 0) return null;
  return (
    <p
      className={`mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-[11px] leading-5 text-gray-500 ${className}`}
    >
      {items.map((item, i) => (
        <span key={i} className="inline-flex max-w-full items-baseline">
          {i > 0 && (
            <span className="mr-1.5 text-gray-300" aria-hidden="true">
              ·
            </span>
          )}
          <span className="min-w-0">{humanizeDetail(item)}</span>
        </span>
      ))}
    </p>
  );
}
