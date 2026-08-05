import { cn } from "@/lib/utils/cn";

type Tone = "green" | "gray" | "yellow" | "red" | "blue" | "purple";

const tones: Record<Tone, string> = {
  green: "bg-brand-soft text-brand border-brand/30",
  gray: "bg-surface-2 text-ink-muted border-border",
  yellow: "bg-warning-soft text-warning border-warning/30",
  red: "bg-danger-soft text-danger border-danger/30",
  blue: "bg-info-soft text-info border-info/30",
  purple: "bg-purple-500/10 text-purple-300 border-purple-400/30",
};

export function Badge({
  tone = "gray",
  className,
  children,
}: {
  tone?: Tone;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}
