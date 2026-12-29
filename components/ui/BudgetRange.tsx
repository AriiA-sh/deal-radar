import { formatNumber, formatToman } from "@/lib/format";

/**
 * Renders a budget range as separate non-breaking pieces so a line break can
 * only happen between the two amounts, never between a number and "Toman".
 */
export function formatTomanRangeParts(min: number, max: number): string[] {
  if (!min && !max) return ["—"];
  if (!min) return [formatToman(max)];
  if (!max) return [formatToman(min)];
  return [`${formatNumber(min)} –`, `${formatNumber(max)} Toman`];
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
  const parts = formatTomanRangeParts(min, max);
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
