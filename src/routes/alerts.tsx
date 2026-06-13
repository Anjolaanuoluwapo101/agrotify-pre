import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Sparkles, TriangleAlert } from "lucide-react";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAlerts } from "@/hooks/use-alerts";
import { SeverityBadge, timeAgo } from "@/lib/format";

export const Route = createFileRoute("/alerts")({
  component: Alerts,
  head: () => ({ meta: [{ title: "Alerts · Agrotify" }] }),
});

function Alerts() {
  const { alerts, loading } = useAlerts();
  const [tab, setTab] = useState<"all" | "predicted" | "confirmed">("all");
  const filtered = alerts.filter((a) =>
    tab === "all" ? true : tab === "predicted" ? a.predicted : !a.predicted,
  );

  if (loading) {
    return (
      <AppLayout allow={["farmer"]} title="Alert center" subtitle="Predictive + confirmed outbreak signals">
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-primary border-t-transparent" />
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout allow={["farmer"]} title="Alert center" subtitle="Predictive + confirmed outbreak signals">
      <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)} className="mb-4">
        <TabsList className="rounded-xl">
          <TabsTrigger value="all" className="rounded-lg">All</TabsTrigger>
          <TabsTrigger value="predicted" className="rounded-lg">Predicted</TabsTrigger>
          <TabsTrigger value="confirmed" className="rounded-lg">Confirmed</TabsTrigger>
        </TabsList>
      </Tabs>
      <div className="space-y-3">
        {filtered.map((a) => (
          <Card key={a.id} className="rounded-2xl shadow-soft">
            <CardContent className="flex gap-4 p-5">
              <div className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${a.predicted ? "bg-accent/20 text-accent-foreground" : "bg-destructive/10 text-destructive"}`}>
                {a.predicted ? <Sparkles className="h-4 w-4" /> : <TriangleAlert className="h-4 w-4" />}
              </div>
              <div className="flex-1">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold">{a.title}</p>
                    <p className="text-[11px] text-muted-foreground">{a.region} · {timeAgo(a.createdAt)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {a.predicted && (
                      <span className="rounded-md bg-accent/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-accent-foreground">
                        Predicted
                      </span>
                    )}
                    <SeverityBadge s={a.severity} />
                  </div>
                </div>
                <p className="mt-2 text-sm text-muted-foreground">{a.message}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </AppLayout>
  );
}
