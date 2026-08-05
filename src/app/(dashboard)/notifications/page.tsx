import { redirect } from "next/navigation";
import Link from "next/link";
import { Bell } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { MarkAllReadButton } from "@/components/notifications/MarkAllReadButton";
import { timeAgo } from "@/lib/utils/format";
import type { Notification } from "@/types";

export default async function NotificationsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
  const notifications = (data as Notification[]) ?? [];

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink">Notifications</h1>
          <p className="text-sm text-ink-muted">
            Deposit, withdrawal, match and payout updates.
          </p>
        </div>
        <MarkAllReadButton />
      </div>

      <Card>
        {notifications.length === 0 ? (
          <EmptyState
            icon={Bell}
            title="No notifications"
            description="You'll be notified about deposits, matches, and payouts here."
          />
        ) : (
          <div className="divide-y divide-border/60">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={`flex items-start justify-between gap-4 px-5 py-4 ${
                  !n.read ? "bg-brand-soft/30" : ""
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-ink">{n.title}</p>
                    {!n.read && (
                      <span className="size-1.5 shrink-0 rounded-full bg-brand" />
                    )}
                  </div>
                  {n.body && (
                    <p className="mt-1 text-sm text-ink-muted">{n.body}</p>
                  )}
                  <p className="mt-1 text-xs text-ink-faint">{timeAgo(n.created_at)}</p>
                </div>
                {n.link && (
                  <Link
                    href={n.link}
                    className="shrink-0 text-xs font-medium text-brand hover:underline"
                  >
                    View →
                  </Link>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
