import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { motion } from "framer-motion";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useRegionStats } from "@/hooks/use-region-stats";
import type { RegionStat } from "@/types";

export const Route = createFileRoute("/admin/heatmap")({
  component: HeatmapPage,
  head: () => ({ meta: [{ title: "Outbreak heatmap · Agrotify" }] }),
});

// Approx coords for Nigerian state capitals (normalized for our SVG viewbox 0-100)
const POINTS: Record<string, { x: number; y: number }> = {
  Kano: { x: 55, y: 28 },
  Kaduna: { x: 50, y: 38 },
  Sokoto: { x: 30, y: 22 },
  Borno: { x: 82, y: 25 },
  Enugu: { x: 58, y: 65 },
  Anambra: { x: 53, y: 70 },
  Imo: { x: 56, y: 75 },
  Ogun: { x: 30, y: 75 },
};

function HeatmapPage() {
  const { stats: regionStats, loading } = useRegionStats();
  const [hover, setHover] = useState<string | null>(null);
  const max = Math.max(...regionStats.map((r) => r.cases));

  if (loading) {
    return (
      <AppLayout allow={["admin"]} title="Outbreak heatmap" subtitle="Geospatial intelligence · cluster density">
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-primary border-t-transparent" />
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout
      allow={["admin"]}
      title="Outbreak heatmap"
      subtitle="Geospatial intelligence · cluster density"
    >
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="rounded-2xl shadow-card lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">National view</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="relative h-[460px] overflow-hidden rounded-xl bg-gradient-to-b from-primary/5 to-background grid-bg">
              <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" preserveAspectRatio="none">
                {/* Stylized country outline */}
                <path
                  d="M 12 30 L 22 18 L 38 14 L 58 14 L 78 16 L 92 24 L 92 50 L 86 68 L 74 80 L 56 86 L 36 86 L 22 78 L 14 64 L 8 50 Z"
                  fill="oklch(0.48 0.11 148 / 0.08)"
                  stroke="oklch(0.48 0.11 148 / 0.4)"
                  strokeWidth="0.4"
                />
                {regionStats.map((r) => {
                  const p = POINTS[r.region];
                  if (!p) return null;
                  const intensity = r.cases / max;
                  const radius = 2 + intensity * 6;
                  const color =
                    r.riskScore > 70
                      ? "oklch(0.59 0.22 27)"
                      : r.riskScore > 50
                        ? "oklch(0.66 0.16 52)"
                        : "oklch(0.62 0.15 152)";
                  return (
                    <g
                      key={r.region}
                      onMouseEnter={() => setHover(r.region)}
                      onMouseLeave={() => setHover(null)}
                      style={{ cursor: "pointer" }}
                    >
                      <motion.circle
                        cx={p.x}
                        cy={p.y}
                        r={radius * 2.2}
                        fill={color}
                        opacity={0.18}
                        animate={{ opacity: [0.18, 0.32, 0.18] }}
                        transition={{ duration: 2.4, repeat: Infinity }}
                      />
                      <circle cx={p.x} cy={p.y} r={radius} fill={color} opacity={0.85} />
                      <text x={p.x + radius + 1} y={p.y + 1} fontSize="2.2" fill="oklch(0.21 0.03 260)">
                        {r.region}
                      </text>
                    </g>
                  );
                })}
              </svg>
              {hover && (() => {
                const r = regionStats.find((x: RegionStat) => x.region === hover);
                if (!r) return null;
                return (
                  <div className="absolute bottom-4 left-4 rounded-xl border bg-surface p-3 shadow-pop">
                    <p className="text-xs font-semibold">{r.region}</p>
                    <p className="text-[11px] text-muted-foreground">{r.topDisease}</p>
                    <div className="mt-2 flex gap-4 text-xs">
                      <div><span className="text-muted-foreground">Cases:</span> <span className="font-semibold tabular-nums">{r.cases}</span></div>
                      <div><span className="text-muted-foreground">Risk:</span> <span className="font-semibold tabular-nums">{r.riskScore}</span></div>
                    </div>
                  </div>
                );
              })()}
              <div className="absolute right-4 top-4 rounded-xl border bg-surface p-3 text-[11px] shadow-soft">
                <p className="mb-1.5 font-semibold">Severity</p>
                <div className="space-y-1">
                  <div className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-success" /> Low (&lt;50)</div>
                  <div className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-warning" /> Moderate (50-70)</div>
                  <div className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-destructive" /> High (&gt;70)</div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-2xl shadow-soft">
          <CardHeader>
            <CardTitle className="text-base">Cluster intelligence</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {[...regionStats].sort((a, b) => b.riskScore - a.riskScore).slice(0, 6).map((r) => (
              <div key={r.region} className="rounded-xl border p-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold">{r.region}</p>
                  <Badge
                    variant="outline"
                    className={
                      r.riskScore > 70
                        ? "border-destructive/30 bg-destructive/10 text-destructive"
                        : r.riskScore > 50
                          ? "border-warning/30 bg-warning/10 text-warning"
                          : "border-success/30 bg-success/10 text-success"
                    }
                  >
                    Risk {r.riskScore}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{r.topDisease}</p>
                <p className="mt-1.5 text-[11px] text-muted-foreground tabular-nums">{r.cases} active cases</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
