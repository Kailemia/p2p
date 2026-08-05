"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { createClient } from "@/lib/supabase/client";

export function MarkAllReadButton() {
  const router = useRouter();

  const markAll = async () => {
    const supabase = createClient();
    const { error } = await supabase
      .from("notifications")
      .update({ read: true })
      .eq("read", false);
    if (error) {
      toast.error("Failed to update notifications.");
      return;
    }
    router.refresh();
  };

  return (
    <Button variant="secondary" size="sm" onClick={markAll}>
      Mark all as read
    </Button>
  );
}
