import { createFileRoute } from "@tanstack/react-router";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useRegionStats } from "@/hooks/use-region-stats";
import { Badge } from "@/components/ui/badge";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";

export const Route = createFileRoute("/admin/analytics")({
  component: Analytics,
  head: () => ({ meta: [{ title: "Regional analytics · Agrotify" }] }),
});

function Analytics() {
  const { stats: regionStats, loading } = useRegionStats();

  if (loading) {
    return (
      <AppLayout allow={["admin"]} title="Regional analytics" subtitle="Comparative outbreak intelligence">
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-primary border-t-transparent" />
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout allow={["admin"]} title="Regional analytics" subtitle="Comparative outbreak intelligence">
      <Card className="rounded-2xl shadow-soft">
        <CardHeader>
          <CardTitle className="text-base">Risk score by region</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={regionStats} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.92 0.005 257)" />
              <XAxis type="number" tick={{ fontSize: 11 }} stroke="oklch(0.55 0.025 257)" />
              <YAxis dataKey="region" type="category" tick={{ fontSize: 11 }} stroke="oklch(0.55 0.025 257)" width={80} />
              <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid oklch(0.92 0.005 257)", fontSize: 12 }} />
              <Bar dataKey="riskScore" fill="oklch(0.48 0.11 148)" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card className="mt-6 rounded-2xl shadow-soft">
        <CardHeader>
          <CardTitle className="text-base">Detail</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Region</TableHead>
                <TableHead>Top disease</TableHead>
                <TableHead className="text-right">Cases</TableHead>
                <TableHead className="text-right">Trend</TableHead>
                <TableHead className="text-right">Risk score</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {regionStats.map((r) => (
                <TableRow key={r.region}>
                  <TableCell className="font-medium">{r.region}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{r.topDisease}</TableCell>
                  <TableCell className="text-right tabular-nums">{r.cases}</TableCell>
                  <TableCell className="text-right">
                    <span className={`inline-flex items-center text-xs ${r.trend > 0 ? "text-destructive" : "text-success"}`}>
                      {r.trend > 0 ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                      {Math.abs(r.trend)}%
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    <Badge variant="outline" className={r.riskScore > 70 ? "border-destructive/30 bg-destructive/10 text-destructive" : r.riskScore > 50 ? "border-warning/30 bg-warning/10 text-warning" : "border-success/30 bg-success/10 text-success"}>
                      {r.riskScore}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </AppLayout>
  );
}
