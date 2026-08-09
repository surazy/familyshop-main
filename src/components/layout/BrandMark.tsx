import { cn } from "@/lib/utils";

/**
 * Brand monogram for የቤተሰብ ሱቅ — indigo-on-midnight seal.
 */
export function BrandMark({ className, size = "md" }: { className?: string; size?: "sm" | "md" | "lg" }) {
  const dims = size === "lg" ? "h-12 w-12 text-base" : size === "sm" ? "h-8 w-8 text-[11px]" : "h-10 w-10 text-sm";
  return (
    <span
      aria-hidden
      className={cn(
        "relative grid place-items-center shrink-0 rounded-xl font-display font-bold",
        "bg-primary text-primary-foreground ring-1 ring-accent/50",
        dims,
        className,
      )}
    >
      <span className="absolute inset-[3px] rounded-lg border border-accent/40" />
      <span className="relative text-accent leading-none">የቤ</span>
    </span>
  );
}
