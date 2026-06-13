import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, CheckCircle2, MapPin, Shield, Search, MapPin as MapPinIcon, ShoppingCart, FlaskConical, Sparkles, ZoomIn } from "lucide-react";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { useScans } from "@/hooks/use-scans";
import type { Disease } from "@/types";
import { SeverityBadge, timeAgo } from "@/lib/format";
import { toast } from "sonner";

const SOP_ICONS = { protection: Shield, assessment: Search, containment: MapPinIcon, procurement: ShoppingCart, methodology: FlaskConical } as const;
const SOP_LABELS = { protection: "Protection", assessment: "Assessment", containment: "Containment", procurement: "Procurement", methodology: "Methodology" } as const;

export const Route = createFileRoute("/expert/review/$id")({
  component: ReviewPage,
  head: () => ({ meta: [{ title: "Case review · Agrotify" }] }),
});

const DISEASES: Disease[] = [
  "Fall Armyworm",
  "Cassava Mosaic Disease",
  "Potassium Deficiency",
  "Tomato Leaf Miner",
  "Northern Leaf Blight",
  "Healthy",
];

function ReviewPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const { scans, updateScan } = useScans();
  const scan = scans.find((x) => x.id === id);
  const [override, setOverride] = useState<Disease>(scan?.diagnosis ?? "Healthy");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!scan) {
    return (
      <AppLayout allow={["expert"]} title="Case not found">
        <Button variant="outline" onClick={() => navigate({ to: "/expert/dashboard" })}>
          <ArrowLeft className="mr-1.5 h-4 w-4" /> Back to queue
        </Button>
      </AppLayout>
    );
  }

  const resolve = async (): Promise<void> => {
    setSubmitting(true);
    await updateScan(scan.id, { diagnosis: override, status: "resolved", expertNotes: notes });
    toast.success("Case resolved", { description: `${override} confirmed for ${scan.farmerName}.` });
    setSubmitting(false);
    navigate({ to: "/expert/dashboard" });
  };

  return (
    <AppLayout
      allow={["expert"]}
      title={`Case ${scan.id}`}
      subtitle={`${scan.crop} · ${scan.farmerName} · ${scan.region}`}
      actions={
        <Button size="sm" variant="ghost" onClick={() => navigate({ to: "/expert/dashboard" })}>
          <ArrowLeft className="mr-1.5 h-4 w-4" /> Back
        </Button>
      }
    >
      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="rounded-2xl shadow-soft lg:col-span-3">
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle className="text-base">Field image</CardTitle>
            <Button size="sm" variant="ghost" className="h-8 rounded-lg">
              <ZoomIn className="mr-1.5 h-3.5 w-3.5" /> Zoom
            </Button>
          </CardHeader>
          <CardContent>
            <div
              className="flex h-96 items-center justify-center rounded-xl"
              style={{ backgroundColor: scan.imageColor }}
            >
              <Sparkles className="h-12 w-12 text-white/70" />
            </div>
            <div className="mt-3 grid grid-cols-3 gap-3 text-xs">
              <div>
                <p className="text-muted-foreground">Captured</p>
                <p className="font-medium">{timeAgo(scan.capturedAt)}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Severity</p>
                <div className="mt-1"><SeverityBadge s={scan.severity} /></div>
              </div>
              <div>
                <p className="text-muted-foreground">GPS</p>
                <p className="flex items-center gap-1 font-medium">
                  <MapPin className="h-3 w-3" /> {scan.gps.lat.toFixed(2)}°N
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4 lg:col-span-2">
          <Card className="rounded-2xl shadow-soft">
            <CardHeader>
              <CardTitle className="text-base">AI suggestions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {scan.predictions.map((p, i) => (
                <div key={p.disease}>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className={i === 0 ? "font-semibold" : ""}>{p.disease}</span>
                    <span className="tabular-nums text-muted-foreground">{(p.confidence * 100).toFixed(1)}%</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                    <div className={i === 0 ? "h-full bg-primary" : "h-full bg-muted-foreground/40"} style={{ width: `${p.confidence * 100}%` }} />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {(() => {
            const sop = scan.sop;
            if (!sop) return null;
            return (
              <Card className="rounded-2xl shadow-soft">
                <CardHeader>
                  <CardTitle className="text-base">AI‑generated SOP</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {(Object.keys(SOP_LABELS) as Array<keyof typeof SOP_LABELS>).map((key) => {
                    const Icon = SOP_ICONS[key];
                    return (
                      <div key={key} className="rounded-lg border bg-muted/30 p-2.5">
                        <div className="flex items-start gap-2">
                          <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                            <Icon className="h-3 w-3" />
                          </div>
                          <div>
                            <p className="text-[11px] font-semibold text-primary">{SOP_LABELS[key]}</p>
                            <p className="text-[11px] leading-relaxed text-foreground/80">{sop[key]}</p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            );
          })()}

          <Card className="rounded-2xl shadow-soft">
            <CardHeader>
              <CardTitle className="text-base">Expert decision</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <Label className="text-xs">Confirmed diagnosis</Label>
                <Select value={override} onValueChange={(v) => setOverride(v as Disease)}>
                  <SelectTrigger className="mt-1.5 rounded-lg">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {DISEASES.map((d) => (
                      <SelectItem key={d} value={d}>{d}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Notes for the farmer</Label>
                <Textarea
                  placeholder="Add context, override rationale, or follow-up instructions…"
                  className="mt-1.5 min-h-[100px] rounded-lg"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
              <Button onClick={resolve} disabled={submitting} className="w-full rounded-xl">
                {submitting ? "Submitting…" : (
                  <>
                    <CheckCircle2 className="mr-1.5 h-4 w-4" /> Approve & resolve
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}
