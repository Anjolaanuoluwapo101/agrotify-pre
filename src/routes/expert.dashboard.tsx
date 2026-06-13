import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo } from "react";
import { ArrowRight, Microscope, Zap } from "lucide-react";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useScans } from "@/hooks/use-scans";
import { SeverityBadge, timeAgo } from "@/lib/format";

export const Route = createFileRoute("/expert/dashboard")({
  component: ExpertDashboard,
  head: () => ({ meta: [{ title: "Review queue · Agrotify" }] }),
});

function ExpertDashboard() {
  const { scans } = useScans();
  const navigate = useNavigate();

  const cases = useMemo(
    () => scans.filter((s) => s.status === "needs_review" || s.topConfidence < 0.7),
    [scans],
  );

  const stats = [
    { label: "Open cases", value: cases.length, hint: "awaiting review" },
    { label: "Critical", value: cases.filter((c) => c.severity === "critical" || c.severity === "high").length, hint: "high severity" },
    { label: "Avg. response", value: "6m", hint: "last 7 days" },
    { label: "Resolution rate", value: "94%", hint: "expert validated" },
  ];

  return (
    <AppLayout allow={["expert"]} title="Agronomy desk" subtitle="Triage low-confidence diagnoses">
      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label} className="rounded-2xl shadow-soft">
            <CardContent className="p-5">
              <p className="text-xs text-muted-foreground">{s.label}</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums">{s.value}</p>
              <p className="mt-3 text-[11px] text-muted-foreground">{s.hint}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="rounded-2xl shadow-soft">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[110px]">Case</TableHead>
                <TableHead>Crop · AI diagnosis</TableHead>
                <TableHead>Farmer</TableHead>
                <TableHead>Region</TableHead>
                <TableHead>Confidence</TableHead>
                <TableHead>Severity</TableHead>
                <TableHead>Submitted</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {cases.map((c) => (
                <TableRow key={c.id} className="cursor-pointer">
                  <TableCell className="font-mono text-xs">{c.id}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Microscope className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="text-sm">{c.crop} · {c.diagnosis}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm">{c.farmerName}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{c.region}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 w-16 overflow-hidden rounded-full bg-muted">
                        <div
                          className={c.topConfidence < 0.7 ? "h-full bg-warning" : "h-full bg-success"}
                          style={{ width: `${c.topConfidence * 100}%` }}
                        />
                      </div>
                      <span className="text-xs tabular-nums">{(c.topConfidence * 100).toFixed(0)}%</span>
                    </div>
                  </TableCell>
                  <TableCell><SeverityBadge s={c.severity} /></TableCell>
                  <TableCell className="text-xs text-muted-foreground">{timeAgo(c.capturedAt)}</TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-8 rounded-lg"
                      onClick={() => navigate({ to: "/expert/review/$id", params: { id: c.id } })}
                    >
                      Review <ArrowRight className="ml-1 h-3.5 w-3.5" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {cases.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} className="py-12 text-center text-sm text-muted-foreground">
                    <Zap className="mx-auto mb-2 h-5 w-5" />
                    Queue clear. New cases will appear here automatically.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </AppLayout>
  );
}
