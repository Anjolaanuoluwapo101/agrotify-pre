import type { Severity, SyncStatus } from "@/types";
import { Badge } from "@/components/ui/badge";

export const sevColor = (s: Severity): string => ({
  low: "bg-success/10 text-success border-success/20",
  moderate: "bg-warning/10 text-warning border-warning/20",
  high: "bg-destructive/10 text-destructive border-destructive/20",
  critical: "bg-destructive text-destructive-foreground border-destructive",
}[s]);

export function SeverityBadge({ s }: { s: Severity }) {
  return (
    <Badge variant="outline" className={`capitalize ${sevColor(s)}`}>
      {s}
    </Badge>
  );
}

export function SyncBadge({ s }: { s: SyncStatus }) {
  const map: Record<SyncStatus, string> = {
    queued: "bg-muted text-muted-foreground border-border",
    syncing: "bg-primary/10 text-primary border-primary/20",
    synced: "bg-success/10 text-success border-success/20",
    failed: "bg-destructive/10 text-destructive border-destructive/20",
  };
  return (
    <Badge variant="outline" className={`capitalize ${map[s]}`}>
      {s}
    </Badge>
  );
}

export function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return `${d}d ago`;
}
