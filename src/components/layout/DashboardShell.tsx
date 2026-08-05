"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  PlusCircle,
  ArrowDownToLine,
  ArrowUpFromLine,
  Swords,
  User,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { Logo } from "@/components/layout/Logo";
import { SignOutButton } from "@/components/layout/SignOutButton";
import { NotificationsBell } from "@/components/shared/NotificationsBell";
import { formatUsdt } from "@/lib/utils/format";

export function DashboardShell({
  username,
  isAdmin,
  balance,
  children,
}: {
  username: string;
  isAdmin: boolean;
  balance?: number;
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  const tabs = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/matches", label: "Matches", icon: Swords },
    { href: "/deposit", label: "Deposit", icon: ArrowDownToLine },
    { href: "/withdraw", label: "Withdraw", icon: ArrowUpFromLine },
    { href: "/profile", label: "Profile", icon: User },
    ...(isAdmin ? [{ href: "/admin", label: "Admin", icon: ShieldCheck }] : []),
  ];

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-border bg-base/80 backdrop-blur-lg">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Logo />
            <span className="hidden rounded-lg bg-surface-2 px-2.5 py-1 text-xs font-medium text-ink-muted sm:block">
              @{username}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {balance !== undefined && (
              <span className="mr-1 hidden items-center gap-1.5 rounded-xl border border-brand/30 bg-brand-soft px-3 py-1.5 text-xs font-semibold text-brand lg:flex">
                <PlusCircle className="size-3.5" /> {formatUsdt(balance)}
              </span>
            )}
            <NotificationsBell />
            <SignOutButton />
          </div>
        </div>
      </header>

      <nav className="sticky top-16 z-30 border-b border-border bg-base-raised">
        <div className="mx-auto flex max-w-6xl items-center gap-1 overflow-x-auto px-4 sm:px-6">
          {tabs.map((t) => {
            const active =
              pathname === t.href || pathname.startsWith(`${t.href}/`);
            return (
              <Link
                key={t.href}
                href={t.href}
                className={cn(
                  "relative flex shrink-0 items-center gap-1.5 px-3.5 py-3.5 text-sm font-medium transition",
                  active ? "text-brand" : "text-ink-muted hover:text-ink"
                )}
              >
                <t.icon className="size-4" />
                {t.label}
                {active && (
                  <span className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-brand" />
                )}
              </Link>
            );
          })}
        </div>
      </nav>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
