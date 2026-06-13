import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ArrowDownRight, ArrowUpRight, Globe2, ShieldCheck, TrendingUp, TriangleAlert } from "lucide-react";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DISEASE_BREAKDOWN, REGION_STATS, TREND_30D } from "@/data/mock";
import { useAlerts } from "@/hooks/use-alerts";
import { useRegionStats } from "@/hooks/use-region-stats";
import { Badge } from "@/components/ui/badge";
import { SeverityBadge, timeAgo } from "@/lib/format";

export const Route = createFileRoute("/admin/dashboard")({
  component: AdminDashboard,
  head: () => ({ meta: [{ title: "National command · Agrotify" }] }),
});

const PIE_COLORS = [
  "oklch(0.48 0.11 148)",
  "oklch(0.78 0.13 82)",
  "oklch(0.59 0.22 27)",
  "oklch(0.55 0.12 220)",
  "oklch(0.66 0.16 52)",
];

function AdminDashboard() {
  const { alerts } = useAlerts();
  const { stats: regionStats } = useRegionStats();
  const totalCases = regionStats.reduce((a, b) => a + b.cases, 0);
  const interventions = 47;

  return (
    <AppLayout
      allow={["admin"]}
      title="National command center"
      subtitle="Real-time disease surveillance · 36 states"
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Active cases", value: totalCases, icon: Globe2, trend: "+12%" },
          { label: "States affected", value: REGION_STATS.length, icon: ShieldCheck, trend: "stable" },
          { label: "Open interventions", value: interventions, icon: TrendingUp, trend: "+5" },
          { label: "Critical alerts", value: 4, icon: TriangleAlert, trend: "+2 today" },
        ].map((s) => (
          <Card key={s.label} className="rounded-2xl shadow-soft">
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">{s.label}</p>
                  <p className="mt-1 text-2xl font-semibold tabular-nums">{s.value}</p>
                </div>
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <s.icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 text-[11px] text-muted-foreground">{s.trend}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Card className="rounded-2xl shadow-soft lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Outbreak trend · 30 days</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={TREND_30D}>
                <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.92 0.005 257)" />
                <XAxis dataKey="day" tick={{ fontSize: 11 }} stroke="oklch(0.55 0.025 257)" />
                <YAxis tick={{ fontSize: 11 }} stroke="oklch(0.55 0.025 257)" />
                <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid oklch(0.92 0.005 257)", fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line type="monotone" dataKey="cases" stroke="oklch(0.59 0.22 27)" strokeWidth={2.5} dot={false} />
                <Line type="monotone" dataKey="resolved" stroke="oklch(0.48 0.11 148)" strokeWidth={2.5} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="rounded-2xl shadow-soft">
          <CardHeader>
            <CardTitle className="text-base">Disease mix</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={DISEASE_BREAKDOWN}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={2}
                >
                  {DISEASE_BREAKDOWN.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid oklch(0.92 0.005 257)", fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="mt-2 grid grid-cols-1 gap-1.5 text-[11px]">
              {DISEASE_BREAKDOWN.map((d, i) => (
                <div key={d.name} className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: PIE_COLORS[i] }} />
                    {d.name}
                  </span>
                  <span className="tabular-nums text-muted-foreground">{d.value}%</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Card className="rounded-2xl shadow-soft lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle className="text-base">Regional risk ranking</CardTitle>
            <Link to="/admin/heatmap" className="text-xs text-primary hover:underline">
              Open heatmap <ArrowUpRight className="ml-0.5 inline h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent className="space-y-2">
            {regionStats.map((r) => (
              <div
                key={r.region}
                className="flex items-center gap-4 rounded-xl border bg-background p-3"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-sm font-semibold text-primary">
                  {r.region.slice(0, 2).toUpperCase()}
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold">{r.region}</p>
                    <span className="text-xs text-muted-foreground">{r.topDisease}</span>
                  </div>
                  <div className="mt-1.5 flex items-center gap-3">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                      <div
                        className={r.riskScore > 70 ? "h-full bg-destructive" : r.riskScore > 50 ? "h-full bg-warning" : "h-full bg-success"}
                        style={{ width: `${r.riskScore}%` }}
                      />
                    </div>
                    <span className="text-xs tabular-nums text-muted-foreground">{r.riskScore}</span>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold tabular-nums">{r.cases}</p>
                  <span className={`flex items-center justify-end text-[11px] ${r.trend > 0 ? "text-destructive" : "text-success"}`}>
                    {r.trend > 0 ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                    {Math.abs(r.trend)}%
                  </span>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="rounded-2xl shadow-soft">
          <CardHeader>
            <CardTitle className="text-base">Predictive alert feed</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {alerts.map((a) => (
              <div key={a.id} className="rounded-xl border p-3">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-medium leading-tight">{a.title}</p>
                  <SeverityBadge s={a.severity} />
                </div>
                <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{a.message}</p>
                <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground">
                  <span>{a.region}</span>
                  <span>{timeAgo(a.createdAt)}</span>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card className="mt-6 rounded-2xl shadow-soft">
        <CardHeader>
          <CardTitle className="text-base">Active interventions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 md:grid-cols-3">
            {[
              { region: "Kaduna", action: "Emamectin distribution to 240 farms", status: "in progress", pct: 62 },
              { region: "Enugu", action: "Resistant cassava cuttings airlift", status: "in progress", pct: 41 },
              { region: "Ogun", action: "Mancozeb spray brigades — 18 LGAs", status: "scheduled", pct: 12 },
            ].map((i) => (
              <div key={i.region} className="rounded-xl border p-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold">{i.region}</p>
                  <Badge variant="outline" className="text-[10px] capitalize">{i.status}</Badge>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{i.action}</p>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted">
                  <div className="h-full bg-primary" style={{ width: `${i.pct}%` }} />
                </div>
                <p className="mt-1.5 text-[11px] tabular-nums text-muted-foreground">{i.pct}% complete</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card className="mt-6 rounded-2xl shadow-soft">
        <CardHeader>
          <CardTitle className="text-base">Cases by region</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={REGION_STATS}>
              <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.92 0.005 257)" />
              <XAxis dataKey="region" tick={{ fontSize: 11 }} stroke="oklch(0.55 0.025 257)" />
              <YAxis tick={{ fontSize: 11 }} stroke="oklch(0.55 0.025 257)" />
              <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid oklch(0.92 0.005 257)", fontSize: 12 }} />
              <Bar dataKey="cases" fill="oklch(0.48 0.11 148)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </AppLayout>
  );
}
