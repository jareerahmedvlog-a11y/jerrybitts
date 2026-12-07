import { formatPKR } from "@/lib/format";

export function PriceTag({
  price,
  regular,
  from = false,
  size = "md",
  className = "",
}: {
  price: number;
  regular?: number | null;
  from?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const main = size === "lg" ? "text-3xl sm:text-4xl" : size === "md" ? "text-2xl" : "text-lg";
  return (
    <span className={`inline-flex items-baseline gap-2 ${className}`}>
      {from && <span className="text-[0.7rem] font-bold uppercase tracking-widest opacity-60">from</span>}
      <span className={`display ${main} tracking-wide`}>{formatPKR(price)}</span>
      {regular != null && regular > price && (
        <span className="text-sm font-semibold line-through opacity-50">{formatPKR(regular)}</span>
      )}
    </span>
  );
}
