import { Logo } from "@/components/layout/Logo";
import { APP_NAME } from "@/lib/config";

export function Footer() {
  return (
    <footer className="border-t border-border bg-base-raised">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 px-4 py-10 sm:px-6 md:flex-row">
        <div className="flex flex-col items-center gap-3 md:items-start">
          <Logo />
          <p className="max-w-xs text-center text-xs text-ink-muted md:text-left">
            A simple, secure escrow platform for eFootball wagers. USDT (BEP20)
            only. All payouts require manual admin approval.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-10 text-sm">
          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-ink-faint">
              Product
            </p>
            <ul className="space-y-2 text-ink-muted">
              <li><a href="/#how" className="hover:text-brand">How it works</a></li>
              <li><a href="/#features" className="hover:text-brand">Features</a></li>
              <li><a href="/#faq" className="hover:text-brand">FAQ</a></li>
            </ul>
          </div>
          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-ink-faint">
              Account
            </p>
            <ul className="space-y-2 text-ink-muted">
              <li><a href="/register" className="hover:text-brand">Register</a></li>
              <li><a href="/login" className="hover:text-brand">Login</a></li>
              <li><a href="/dashboard" className="hover:text-brand">Dashboard</a></li>
            </ul>
          </div>
        </div>
      </div>

      <div className="border-t border-border py-4">
        <p className="text-center text-xs text-ink-faint">
          © {new Date().getFullYear()} {APP_NAME}. Not affiliated with Konami or
          eFootball. Play responsibly.
        </p>
      </div>
    </footer>
  );
}
