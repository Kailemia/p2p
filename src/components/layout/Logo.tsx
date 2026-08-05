import Link from "next/link";
import { cn } from "@/lib/utils/cn";

export function Logo({ className }: { className?: string }) {
  return (
    <Link href="/" className={cn("group flex items-center gap-2.5", className)}>
      <span className="flex size-8 items-center justify-center rounded-xl bg-brand text-sm font-black text-[#04120c] shadow-glow">
        P
      </span>
      <span className="text-lg font-extrabold tracking-tight text-ink">
        P2P<span className="text-brand">GAMER</span>
      </span>
    </Link>
  );
}
