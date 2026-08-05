import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { DashboardShell } from "@/components/layout/DashboardShell";

/**
 * Layout for all authenticated (non-admin) dashboard pages.
 * Fetches the profile + balance once and passes them to the shell.
 */
export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data: profile }, { data: balance }] = await Promise.all([
    supabase
      .from("profiles")
      .select("username, is_admin")
      .eq("id", user.id)
      .single(),
    supabase
      .from("balances")
      .select("available")
      .eq("user_id", user.id)
      .single(),
  ]);

  return (
    <DashboardShell
      username={profile?.username ?? user.email ?? "player"}
      isAdmin={profile?.is_admin ?? false}
      balance={Number(balance?.available ?? 0)}
    >
      {children}
    </DashboardShell>
  );
}
