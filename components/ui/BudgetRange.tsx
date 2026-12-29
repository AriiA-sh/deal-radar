import { formatPrice } from "@/lib/format";

/**
 * Renders a budget range as separate non-breaking pieces so a line break can
 * only happen between the two amounts, never between a number and its
 * currency symbol.
 */
export function formatPriceRangeParts(min: number, max: number): string[] {
  if (!min && !max) return ["—"];
  if (!min) return [formatPrice(max)];
  if (!max) return [formatPrice(min)];
  return [`${formatPrice(min)} –`, formatPrice(max)];
}

export default function BudgetRange({
  min,
  max,
  className = "",
}: {
  min: number;
  max: number;
  className?: string;
}) {
  const parts = formatPriceRangeParts(min, max);
  return (
    <span className={className}>
      {parts.map((part, i) => (
        <span key={i} className="whitespace-nowrap">
          {i > 0 ? ` ${part}` : part}
        </span>
      ))}
    </span>
  );
}
