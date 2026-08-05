import { Badge } from "@/components/ui/Badge";
import { MATCH_STATUS_LABELS, type MatchStatus } from "@/types";

const toneMap: Record<MatchStatus, "green" | "gray" | "yellow" | "red" | "blue" | "purple"> = {
  waiting: "blue",
  accepted: "purple",
  in_progress: "yellow",
  waiting_screenshots: "yellow",
  ai_reviewing: "blue",
  pending_admin: "yellow",
  completed: "green",
  cancelled: "gray",
  disputed: "red",
};

export function MatchStatusBadge({ status }: { status: MatchStatus }) {
  return <Badge tone={toneMap[status]}>{MATCH_STATUS_LABELS[status]}</Badge>;
}
