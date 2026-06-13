import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Camera, CheckCircle2, Loader2, ScanLine, Sparkles,
  UploadCloud, AlertTriangle, X, Shield, Search, MapPin,
  ShoppingCart, FlaskConical, BookOpen,
} from "lucide-react";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/hooks/use-auth";
import { useScans } from "@/hooks/use-scans";
import { plantvillage } from "@/lib/plantvillage-service";
import { uploadScanImage } from "@/lib/storage";
import { generateSOP, sopToMarkdown } from "@/lib/deepseek-service";
import { PlantVillageError } from "@/plantvillage-llm";
import type { Crop, Disease, Scan, ScanStatus, SOP } from "@/types";
import { toast } from "sonner";
import { SeverityBadge } from "@/lib/format";

export const Route = createFileRoute("/scan")({
  component: ScanPage,
  head: () => ({ meta: [{ title: "Scan · Agrotify" }] }),
});

const DISEASE_CROP: Record<string, Crop> = {
  "Cassava Mosaic Disease": "Cassava",
  "Fall Armyworm": "Maize",
  "Tomato Leaf Miner": "Tomato",
  "Potassium Deficiency": "Tomato",
  "Northern Leaf Blight": "Maize",
};

function detectCrop(diagnosis: Disease): Crop {
  return DISEASE_CROP[diagnosis] ?? "Maize";
}

type Phase = "idle" | "uploading" | "preprocessing" | "inferring" | "scoring" | "formulating" | "done";

const PHASES: { key: Phase; label: string }[] = [
  { key: "uploading", label: "Capturing image" },
  { key: "preprocessing", label: "Preprocessing tensor" },
  { key: "inferring", label: "Running edge inference" },
  { key: "scoring", label: "Scoring confidence" },
  { key: "formulating", label: "Formulating treatment plan" },
];

const SOP_ICONS = {
  protection: Shield,
  assessment: Search,
  containment: MapPin,
  procurement: ShoppingCart,
  methodology: FlaskConical,
} as const;

const SOP_LABELS = {
  protection: "Protection of unaffected crops",
  assessment: "Assessment of affected crops",
  containment: "Containment of spread",
  procurement: "Procurement of treatment",
  methodology: "Methodology to apply treatment",
} as const;

function ScanPage() {
  const { user } = useAuth();
  const { addScan } = useScans();
  const navigate = useNavigate();
  const [phase, setPhase] = useState<Phase>("idle");
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<Scan | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const run = async (): Promise<void> => {
    setResult(null);
    setProgress(0);

    try {
      setPhase("uploading");
      await plantvillage.ensureSession();
      setProgress(30);

      setPhase("preprocessing");
      setProgress(50);

      setPhase("inferring");
      const analysis = await plantvillage.analyzeCrop(selectedFile ?? undefined);
      setProgress(80);

      setPhase("scoring");
      const storedUrl = selectedFile && user
        ? await uploadScanImage(user.id, selectedFile)
        : undefined;
      const imageUrl = storedUrl ?? undefined;
      const scanStatus: ScanStatus = analysis.confidence >= 0.7 ? "diagnosed" : "needs_review";
      const crop = detectCrop(analysis.diagnosis);

      setProgress(90);

      setPhase("formulating");
      const sop = await generateSOP(analysis.diagnosis, crop, analysis.analysis);
      setProgress(100);

      const scan: Scan = {
        id: `scan-${Date.now()}`,
        farmerId: user?.id ?? "anon",
        farmerName: user?.name ?? "Farmer",
        region: user?.region ?? "Unknown",
        crop,
        capturedAt: new Date().toISOString(),
        gps: { lat: 9 + Math.random() * 4, lng: 5 + Math.random() * 5 },
        imageColor: "#2E6F40",
        imageUrl,
        predictions: analysis.predictions,
        topConfidence: analysis.confidence,
        diagnosis: analysis.diagnosis,
        severity: analysis.severity,
        syncStatus: "synced",
        status: scanStatus,
        aiAnalysis: sopToMarkdown(sop),
        sop,
      };

      setPhase("done");
      setResult(scan);
      addScan(scan);

      if (scan.topConfidence >= 0.7) {
        toast.success("Diagnosis ready", {
          description: `${scan.diagnosis} · ${(scan.topConfidence * 100).toFixed(1)}% confidence`,
        });
      } else {
        toast.warning("Queued for expert review", {
          description: `Low confidence (${(scan.topConfidence * 100).toFixed(1)}%) — agronomist will validate.`,
        });
      }
    } catch (err) {
      const message = err instanceof PlantVillageError
        ? err.message
        : err instanceof Error
          ? err.message
          : "Unable to complete diagnosis. Please try again.";
      toast.error("Diagnosis failed", { description: message });
      setPhase("idle");
      setProgress(0);
    }
  };

  const reset = (): void => {
    setPhase("idle");
    setProgress(0);
    setResult(null);
  };

  useEffect(() => {
    plantvillage.ensureSession().catch((err) => {
      console.error("PlantVillage session error:", err);
    });
  }, []);

  useEffect(() => {
    if (!selectedFile) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(selectedFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [selectedFile]);

  return (
    <AppLayout allow={["farmer"]} title="Scan plant" subtitle="Capture a leaf · diagnose in seconds">
      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="rounded-2xl shadow-card lg:col-span-3">
          <CardHeader>
            <CardTitle className="text-base">Capture</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="relative flex h-72 items-center justify-center overflow-hidden rounded-xl border bg-gradient-to-br from-primary/15 via-accent/10 to-primary-dark/15">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) setSelectedFile(file);
                }}
              />
              {phase === "idle" && (
                selectedFile && previewUrl ? (
                  <div className="group relative h-full w-full cursor-pointer" onClick={() => fileInputRef.current?.click()}>
                    <img src={previewUrl} alt="Leaf" className="h-full w-full object-cover" />
                    <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
                      <p className="text-sm font-medium text-white">Tap to change photo</p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); setSelectedFile(null); }}
                      className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-black/50 text-white hover:bg-black/70"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="cursor-pointer text-center" onClick={() => fileInputRef.current?.click()}>
                    <UploadCloud className="mx-auto h-10 w-10 text-primary/60" />
                    <p className="mt-3 text-sm font-medium">Drop a photo or use the camera</p>
                    <p className="mt-1 text-xs text-muted-foreground">Best results: well-lit, leaf fills the frame.</p>
                  </div>
                )
              )}
              {phase !== "idle" && phase !== "done" && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex flex-col items-center gap-3"
                >
                  <div className="relative h-24 w-24">
                    <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                      <circle cx="50" cy="50" r="42" stroke="oklch(0.92 0.005 257)" strokeWidth="8" fill="none" />
                      <circle
                        cx="50"
                        cy="50"
                        r="42"
                        stroke="oklch(0.48 0.11 148)"
                        strokeWidth="8"
                        fill="none"
                        strokeDasharray={264}
                        strokeDashoffset={264 - (264 * progress) / 100}
                        strokeLinecap="round"
                        style={{ transition: "stroke-dashoffset 0.1s linear" }}
                      />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center text-sm font-semibold tabular-nums">
                      {Math.round(progress)}%
                    </div>
                  </div>
                  <div className="text-sm font-medium">{PHASES.find((p) => p.key === phase)?.label}…</div>
                </motion.div>
              )}
              {phase === "done" && result && (
                previewUrl ? (
                  <img src={previewUrl} alt="Scanned leaf" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center" style={{ backgroundColor: result.imageColor }}>
                    <ScanLine className="h-12 w-12 text-white/80" />
                  </div>
                )
              )}
            </div>

            <div className="mt-4 space-y-1.5">
              {PHASES.map((p, i) => {
                const idx = PHASES.findIndex((x) => x.key === phase);
                const done = phase === "done" || (idx > -1 && i < idx);
                const active = phase === p.key;
                return (
                  <div key={p.key} className="flex items-center gap-2 text-xs">
                    {done ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                    ) : active ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                    ) : (
                      <div className="h-3.5 w-3.5 rounded-full border" />
                    )}
                    <span className={done || active ? "text-foreground" : "text-muted-foreground"}>{p.label}</span>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 flex gap-2">
              {phase === "idle" && (
                <Button onClick={run} disabled={!selectedFile} className="rounded-xl">
                  <Camera className="mr-1.5 h-4 w-4" /> Run diagnosis
                </Button>
              )}
              {phase === "done" && (
                <>
                  <Button onClick={reset} variant="outline" className="rounded-xl">
                    Scan another
                  </Button>
                  <Button onClick={() => navigate({ to: "/queue" })} className="rounded-xl">
                    View in queue
                  </Button>
                </>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-2xl shadow-card lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Result</CardTitle>
          </CardHeader>
          <CardContent>
            <AnimatePresence mode="wait">
              {!result ? (
                <motion.div key="empty" exit={{ opacity: 0 }} className="rounded-xl border border-dashed p-8 text-center">
                  <Sparkles className="mx-auto h-6 w-6 text-muted-foreground" />
                  <p className="mt-2 text-sm font-medium">No diagnosis yet</p>
                  <p className="mt-1 text-xs text-muted-foreground">Results appear here after inference.</p>
                </motion.div>
              ) : (
                <motion.div key="result" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
                  <div className="rounded-xl border p-4">
                    <div className="flex items-center justify-between">
                      <div className="text-xs text-muted-foreground">Top diagnosis</div>
                      <SeverityBadge s={result.severity} />
                    </div>
                    <div className="mt-1 text-xl font-semibold tracking-tight">{result.diagnosis}</div>
                    <div className="mt-2 text-xs text-muted-foreground">
                      {(result.topConfidence * 100).toFixed(1)}% confidence ·{" "}
                      {result.topConfidence < 0.7 ? "queued for expert review" : "auto-resolved"}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-muted-foreground">Probability breakdown</div>
                    {result.predictions.map((p) => (
                      <div key={p.disease}>
                        <div className="mb-1 flex justify-between text-xs">
                          <span>{p.disease}</span>
                          <span className="tabular-nums text-muted-foreground">{(p.confidence * 100).toFixed(1)}%</span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full bg-primary"
                            style={{ width: `${Math.min(100, p.confidence * 100)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  {result.sop && (
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                        <BookOpen className="h-3.5 w-3.5" />
                        Treatment SOP
                      </div>
                      {(Object.keys(SOP_LABELS) as Array<keyof typeof SOP_LABELS>).map((key) => {
                        const Icon = SOP_ICONS[key];
                        const content = result.sop![key];
                        return (
                          <div key={key} className="rounded-xl border bg-card p-3 shadow-soft">
                            <div className="flex items-start gap-2.5">
                              <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                <Icon className="h-3.5 w-3.5" />
                              </div>
                              <div className="flex-1 space-y-1">
                                <p className="text-xs font-semibold text-primary">{SOP_LABELS[key]}</p>
                                <p className="text-xs leading-relaxed text-foreground/80">{content}</p>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {result.topConfidence < 0.7 && (
                    <div className="flex gap-2 rounded-xl border border-warning/30 bg-warning/5 p-3 text-xs text-warning">
                      <AlertTriangle className="h-4 w-4 shrink-0" />
                      Routed to agronomy desk. Average review time: 6 minutes.
                    </div>
                  )}
                  <Link to="/treatments" className="block">
                    <Button variant="outline" className="w-full rounded-xl">
                      View treatment recommendations
                    </Button>
                  </Link>
                </motion.div>
              )}
            </AnimatePresence>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
