import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { DashboardShell } from "@/components/layout/DashboardShell";

/**
 * Admin layout - every /admin page passes through here.
 * Enforces the is_admin role (defense in depth alongside middleware).
 */
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const admin = createAdminClient();
  const { data: profile } = await admin
    .from("profiles")
    .select("username, is_admin")
    .eq("id", user.id)
    .single();
  if (!profile?.is_admin) redirect("/dashboard");

  const { data: balance } = await admin
    .from("balances")
    .select("available")
    .eq("user_id", user.id)
    .maybeSingle();

  return (
    <DashboardShell
      username={profile.username}
      isAdmin
      balance={Number(balance?.available ?? 0)}
    >
      {children}
    </DashboardShell>
  );
}
