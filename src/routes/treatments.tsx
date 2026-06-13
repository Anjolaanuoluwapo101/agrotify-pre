import { createFileRoute } from "@tanstack/react-router";
import { CheckCircle2, FlaskConical, ListChecks, Wallet } from "lucide-react";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useTreatments } from "@/hooks/use-treatments";

export const Route = createFileRoute("/treatments")({
  component: Treatments,
  head: () => ({ meta: [{ title: "Treatments · Agrotify" }] }),
});

function Treatments() {
  const { treatments, loading } = useTreatments();

  if (loading) {
    return (
      <AppLayout allow={["farmer"]} title="Treatment plans" subtitle="Step-by-step protocols with local inputs">
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-primary border-t-transparent" />
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout allow={["farmer"]} title="Treatment plans" subtitle="Step-by-step protocols with local inputs">
      <div className="grid gap-4 lg:grid-cols-2">
        {treatments.map((t) => (
          <Card key={t.id} className="rounded-2xl shadow-soft">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="text-base">{t.disease}</CardTitle>
                  <p className="mt-1 text-xs text-muted-foreground">{t.crop}</p>
                </div>
                <Badge variant="outline" className="border-accent/30 bg-accent/10 text-accent-foreground">
                  <Wallet className="mr-1 h-3 w-3" /> ₦{t.costNGN.toLocaleString()}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-primary">
                  <ListChecks className="h-3.5 w-3.5" /> Protocol
                </div>
                <ol className="space-y-2">
                  {t.steps.map((s, i) => (
                    <li key={i} className="flex gap-2 text-sm">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[11px] font-semibold text-primary">
                        {i + 1}
                      </span>
                      <span>{s}</span>
                    </li>
                  ))}
                </ol>
              </div>
              <div>
                <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-primary">
                  <FlaskConical className="h-3.5 w-3.5" /> Inputs needed
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {t.inputs.map((i) => (
                    <Badge key={i} variant="outline" className="rounded-md font-normal">
                      <CheckCircle2 className="mr-1 h-3 w-3 text-success" /> {i}
                    </Badge>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </AppLayout>
  );
}
