import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { motion } from "framer-motion";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Activity,
  ArrowUpRight,
  CloudRain,
  ImageIcon,
  Inbox,
  ScanLine,
  Sparkles,
  ThermometerSun,
  TriangleAlert,
} from "lucide-react";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useScans } from "@/hooks/use-scans";
import { useAuth } from "@/hooks/use-auth";
import { useAlerts } from "@/hooks/use-alerts";
import { TREND_30D } from "@/data/mock";
import { SeverityBadge, timeAgo } from "@/lib/format";

export const Route = createFileRoute("/dashboard")({
  component: FarmerDashboard,
  head: () => ({ meta: [{ title: "Dashboard · Agrotify" }] }),
});

function FarmerDashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { scans } = useScans();
  const { alerts } = useAlerts();
  const total = scans.length;
  const queued = scans.filter((s) => s.syncStatus === "queued").length;
  const aiResolved = scans.filter((s) => s.status === "diagnosed").length;
  const expertReviewed = scans.filter((s) => s.status === "resolved").length;

  const greet = (() => {
    const h = new Date().getHours();
    return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
  })();

  const stats = [
    { label: "Total scans", value: total, icon: ScanLine, hint: "+4 this week" },
    { label: "Pending sync", value: queued, icon: Inbox, hint: "Will upload when online" },
    { label: "AI-resolved", value: aiResolved, icon: Sparkles, hint: "High-confidence" },
    { label: "Expert-reviewed", value: expertReviewed, icon: Activity, hint: "Validated by agronomist" },
  ];

  return (
    <AppLayout
      allow={["farmer"]}
      title="Field dashboard"
      subtitle={user ? `${user.region}` : undefined}
      actions={
        <Link to="/scan">
          <Button size="sm" className="rounded-xl">
            <ScanLine className="mr-1.5 h-4 w-4" /> New scan
          </Button>
        </Link>
      }
    >
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="space-y-6"
      >
        <div className="rounded-2xl border bg-gradient-to-br from-primary to-primary-dark p-6 text-primary-foreground shadow-card">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-sm opacity-80">{greet},</p>
              <h2 className="text-2xl font-semibold tracking-tight">{user?.name.split(" ")[0]}</h2>
              <p className="mt-1 max-w-md text-sm opacity-80">
                Three new predictive alerts touch your area this week. Run a scan today to keep your field history
                current.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-4 rounded-xl bg-white/10 p-4 text-sm">
              <div>
                <div className="flex items-center gap-1.5 text-xs opacity-80">
                  <ThermometerSun className="h-3.5 w-3.5" /> Temp
                </div>
                <div className="mt-1 text-xl font-semibold">31°C</div>
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-xs opacity-80">
                  <CloudRain className="h-3.5 w-3.5" /> Humidity
                </div>
                <div className="mt-1 text-xl font-semibold">78%</div>
              </div>
              <div className="col-span-2 rounded-lg bg-white/10 px-3 py-2 text-xs">
                <span className="font-semibold">Risk: high.</span> Conditions favor Fall Armyworm in maize.
              </div>
            </div>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((s) => (
            <Card key={s.label} className="rounded-2xl border shadow-soft">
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
                <p className="mt-3 text-[11px] text-muted-foreground">{s.hint}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="rounded-2xl shadow-soft lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-base">Disease pressure · last 30 days</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={240}>
                <AreaChart data={TREND_30D}>
                  <defs>
                    <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="oklch(0.48 0.11 148)" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="oklch(0.48 0.11 148)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.92 0.005 257)" />
                  <XAxis dataKey="day" tick={{ fontSize: 11 }} stroke="oklch(0.55 0.025 257)" />
                  <YAxis tick={{ fontSize: 11 }} stroke="oklch(0.55 0.025 257)" />
                  <Tooltip
                    contentStyle={{ borderRadius: 12, border: "1px solid oklch(0.92 0.005 257)", fontSize: 12 }}
                  />
                  <Area type="monotone" dataKey="cases" stroke="oklch(0.48 0.11 148)" fill="url(#g1)" strokeWidth={2} />
                  <Area type="monotone" dataKey="resolved" stroke="oklch(0.78 0.13 82)" fill="transparent" strokeWidth={2} strokeDasharray="4 4" />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card className="rounded-2xl shadow-soft">
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle className="text-base">Recent alerts</CardTitle>
              <Link to="/alerts" className="text-xs text-primary hover:underline">
                View all <ArrowUpRight className="ml-0.5 inline h-3 w-3" />
              </Link>
            </CardHeader>
            <CardContent className="space-y-3">
              {alerts.slice(0, 3).map((a) => (
                <div key={a.id} className="flex gap-3 rounded-xl border p-3">
                  <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-warning/10 text-warning">
                    <TriangleAlert className="h-3.5 w-3.5" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium leading-tight">{a.title}</p>
                      <SeverityBadge s={a.severity} />
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{a.message}</p>
                    <p className="mt-1.5 text-[11px] text-muted-foreground">{a.region} · {timeAgo(a.createdAt)}</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        <Card className="rounded-2xl shadow-soft">
          <CardHeader>
            <CardTitle className="text-base">Recommended actions</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="grid gap-3 md:grid-cols-3">
              {[
                "Scout 5 maize rows for Fall Armyworm larvae before sundown.",
                "Sync 2 pending scans next time you reach a network.",
                "Apply Spinosad to tomato plot — your last treatment was 9 days ago.",
              ].map((t, i) => (
                <li key={i} className="rounded-xl border bg-background p-4 text-sm">
                  <div className="text-xs font-semibold text-primary">Action {i + 1}</div>
                  <p className="mt-1.5 text-foreground">{t}</p>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        {scans.length > 0 && (
          <Card className="rounded-2xl shadow-soft">
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle className="text-base">Recent scans</CardTitle>
              <Link to="/queue" className="text-xs text-primary hover:underline">
                View all <ArrowUpRight className="ml-0.5 inline h-3 w-3" />
              </Link>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
                {scans.slice(0, 6).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => navigate({ to: "/queue" })}
                    className="group relative aspect-square overflow-hidden rounded-xl border bg-muted transition-shadow hover:shadow-md"
                  >
                    {s.imageUrl ? (
                      <img src={s.imageUrl} alt={s.crop} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center" style={{ backgroundColor: s.imageColor }}>
                        <ImageIcon className="h-5 w-5 text-white/60" />
                      </div>
                    )}
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent p-2 pt-6">
                      <p className="text-[11px] font-medium text-white truncate">{s.crop}</p>
                      <p className="text-[10px] text-white/70 truncate">{s.diagnosis}</p>
                    </div>
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </motion.div>
    </AppLayout>
  );
}
