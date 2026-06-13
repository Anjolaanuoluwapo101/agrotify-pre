import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useReducer, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ImageIcon, Inbox, MapPin, RefreshCw, ScanLine, Wifi, WifiOff } from "lucide-react";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useScans } from "@/hooks/use-scans";
import { useAuth } from "@/hooks/use-auth";
import { toast } from "sonner";
import { SyncBadge, timeAgo } from "@/lib/format";

export const Route = createFileRoute("/queue")({
  component: QueuePage,
  head: () => ({ meta: [{ title: "Queue · Agrotify" }] }),
});

function QueuePage() {
  const { user } = useAuth();
  const { scans, updateScan, refetch } = useScans();
  const [online, setOnline] = useState(navigator.onLine);
  const failedImages = useRef(new Set<string>());
  const [, forceUpdate] = useReducer((x) => x + 1, 0);

  useEffect(() => {
    const go = () => setOnline(true);
    const gw = () => setOnline(false);
    window.addEventListener("online", go);
    window.addEventListener("offline", gw);
    return () => {
      window.removeEventListener("online", go);
      window.removeEventListener("offline", gw);
    };
  }, []);

  const queued = scans.filter((s) => s.syncStatus !== "synced");

  const syncAll = async () => {
    if (queued.length === 0) return;
    for (const s of queued) {
      await updateScan(s.id, { syncStatus: "syncing" });
      await new Promise((r) => setTimeout(r, 700 + Math.random() * 600));
      await updateScan(s.id, { syncStatus: "synced" });
    }
    toast.success("Sync complete", { description: `${queued.length} scans uploaded.` });
    refetch();
  };

  const retry = async (id: string) => {
    await updateScan(id, { syncStatus: "syncing" });
    await new Promise((r) => setTimeout(r, 900));
    await updateScan(id, { syncStatus: "synced" });
    toast.success("Retry succeeded");
    refetch();
  };

  return (
    <AppLayout
      allow={["farmer"]}
      title="Pending queue"
      subtitle={online ? "All clear · online" : "Working offline"}
      actions={
        <div className="flex items-center gap-2">
          {online ? (
            <Wifi className="h-4 w-4 text-success" />
          ) : (
            <WifiOff className="h-4 w-4 text-destructive" />
          )}
          <Button size="sm" onClick={syncAll} disabled={queued.length === 0} className="rounded-xl">
            <RefreshCw className="mr-1.5 h-4 w-4" /> Sync all
          </Button>
        </div>
      }
    >
      <div className="mb-4 flex items-center justify-between rounded-xl border bg-surface p-4 shadow-soft">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-success/10 text-success">
            <Inbox className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold">
              {queued.length} scan{queued.length === 1 ? "" : "s"} pending
            </p>
            <p className="text-xs text-muted-foreground">
              {online ? "All scans will sync automatically." : "Reconnect to sync pending scans."}
            </p>
          </div>
        </div>
      </div>

      {scans.length === 0 ? (
        <Card className="rounded-2xl border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <ScanLine className="h-8 w-8 text-muted-foreground" />
            <p className="mt-3 text-sm font-medium">No scans yet</p>
            <p className="mt-1 text-xs text-muted-foreground">Run a new diagnosis to add one.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {scans.map((s, i) => (
            <motion.div
              key={s.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
            >
              <Card className="overflow-hidden rounded-2xl shadow-soft">
                <div className="relative flex h-32 items-center justify-center overflow-hidden" style={{ backgroundColor: s.imageColor }}>
                  {s.imageUrl && !failedImages.current.has(s.imageUrl) ? (
                    <img
                      src={s.imageUrl}
                      alt={s.crop}
                      className="h-full w-full object-cover"
                      onError={() => { failedImages.current.add(s.imageUrl!); forceUpdate(); }}
                    />
                  ) : (
                    <ImageIcon className="h-7 w-7 text-white/80" />
                  )}
                </div>
                <CardContent className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold">{s.crop} · {s.diagnosis}</p>
                      <p className="text-[11px] text-muted-foreground">{timeAgo(s.capturedAt)}</p>
                    </div>
                    <SyncBadge s={s.syncStatus} />
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                    <MapPin className="h-3 w-3" /> {s.gps.lat.toFixed(3)}°N, {s.gps.lng.toFixed(3)}°E
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="tabular-nums text-muted-foreground">
                      {(s.topConfidence * 100).toFixed(0)}% confidence
                    </span>
                    {s.syncStatus === "failed" && (
                      <Button size="sm" variant="outline" className="h-7 rounded-lg text-xs" onClick={() => retry(s.id)}>
                        Retry
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      )}
    </AppLayout>
  );
}
