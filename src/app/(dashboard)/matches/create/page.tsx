import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { CreateMatchForm } from "@/components/matches/CreateMatchForm";
import { formatUsdt } from "@/lib/utils/format";

export default async function CreateMatchPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: balance } = await supabase
    .from("balances")
    .select("available")
    .eq("user_id", user.id)
    .maybeSingle();

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-ink">Create a match</h1>
        <p className="text-sm text-ink-muted">
          Your stake is reserved immediately. The opponent&apos;s stake is
          locked when they accept.
        </p>
      </div>

      <Card>
        <CardHeader
          title="Challenge a player"
          subtitle={`Available balance: ${formatUsdt(Number(balance?.available ?? 0))}`}
        />
        <CardBody>
          <CreateMatchForm available={Number(balance?.available ?? 0)} />
        </CardBody>
      </Card>
    </div>
  );
}
