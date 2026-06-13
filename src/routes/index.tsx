import { createFileRoute, Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Leaf, ScanLine, Wifi, ShieldCheck, ArrowRight, Activity, MapPin, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/")({
  component: Landing,
  head: () => ({
    meta: [
      { title: "Agrotify — Offline-first crop disease surveillance" },
      {
        name: "description",
        content:
          "AI-powered crop diagnosis, expert agronomist review, and national outbreak intelligence built for low-connectivity African farms.",
      },
    ],
  }),
});

function Landing() {
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-20 border-b bg-surface/80 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4">
          <Link to="/" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Leaf className="h-4 w-4" />
            </div>
            <span className="text-sm font-semibold tracking-tight">Agrotify</span>
            <Badge variant="outline" className="ml-1 text-[10px]">demo</Badge>
          </Link>
          <nav className="hidden items-center gap-6 text-sm text-muted-foreground md:flex">
            <a href="#workflow" className="hover:text-foreground">Workflow</a>
            <a href="#stakeholders" className="hover:text-foreground">For teams</a>
            <a href="#impact" className="hover:text-foreground">Impact</a>
          </nav>
          <Link to="/login">
            <Button size="sm" className="rounded-xl">Launch demo <ArrowRight className="ml-1 h-3.5 w-3.5" /></Button>
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden border-b">
        <div className="absolute inset-0 grid-bg opacity-40" />
        <div className="relative mx-auto grid max-w-7xl gap-12 px-4 py-20 md:grid-cols-12 md:py-28">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="md:col-span-7"
          >
            <Badge className="mb-5 rounded-full bg-primary/10 text-primary hover:bg-primary/10">
              <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-primary" /> Operational pilot · Q3
            </Badge>
            <h1 className="text-4xl font-bold leading-[1.05] tracking-tight md:text-6xl">
              Catch crop disease<br />before it catches the harvest.
            </h1>
            <p className="mt-5 max-w-xl text-base text-muted-foreground md:text-lg">
              Agrotify is an offline-first AI surveillance platform that puts diagnostic intelligence in the hands of
              every farmer — and connects them to expert agronomists and national response teams the moment a network
              returns.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/login">
                <Button size="lg" className="rounded-xl">
                  Open demo console <ArrowRight className="ml-1.5 h-4 w-4" />
                </Button>
              </Link>
              <a href="#workflow">
                <Button size="lg" variant="outline" className="rounded-xl">
                  See the workflow
                </Button>
              </a>
            </div>
            <dl className="mt-10 grid max-w-lg grid-cols-3 gap-6 border-t pt-6">
              {[
                { k: "23M+", v: "smallholder farms" },
                { k: "40%", v: "preventable yield loss" },
                { k: "<3s", v: "on-device inference" },
              ].map((s) => (
                <div key={s.v}>
                  <dt className="text-2xl font-semibold tracking-tight">{s.k}</dt>
                  <dd className="text-xs text-muted-foreground">{s.v}</dd>
                </div>
              ))}
            </dl>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.15 }}
            className="md:col-span-5"
          >
            <div className="rounded-2xl border bg-surface p-3 shadow-card">
              <div className="rounded-xl border bg-background p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="inline-flex h-2 w-2 rounded-full bg-success" />
                    Live diagnosis · Maize, Kaduna
                  </div>
                  <Badge variant="outline" className="text-[10px]">edge inference</Badge>
                </div>
                <div className="mt-3 flex h-44 items-center justify-center rounded-lg bg-gradient-to-br from-primary/30 via-accent/20 to-primary-dark/30">
                  <ScanLine className="h-10 w-10 text-primary-foreground/80" />
                </div>
                <div className="mt-4 space-y-2">
                  {[
                    { d: "Fall Armyworm", c: 0.87, color: "bg-destructive" },
                    { d: "Northern Leaf Blight", c: 0.09, color: "bg-warning" },
                    { d: "Healthy", c: 0.04, color: "bg-success" },
                  ].map((p) => (
                    <div key={p.d} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium">{p.d}</span>
                        <span className="tabular-nums text-muted-foreground">{(p.c * 100).toFixed(1)}%</span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                        <div className={`h-full ${p.color}`} style={{ width: `${p.c * 100}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex items-center justify-between rounded-lg bg-muted/60 p-2.5 text-xs">
                  <span className="flex items-center gap-1.5 text-muted-foreground">
                    <MapPin className="h-3 w-3" /> 11.0061°N, 7.4892°E
                  </span>
                  <span className="font-medium text-success">Synced · 2s ago</span>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Workflow */}
      <section id="workflow" className="border-b py-20">
        <div className="mx-auto max-w-7xl px-4">
          <div className="mb-12 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">The workflow</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">
              From a leaf in the field to a national response.
            </h2>
            <p className="mt-3 text-muted-foreground">
              Every signal is captured offline, validated by humans, and aggregated into the intelligence that
              ministries and NGOs need to deploy resources where they matter.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-4">
            {[
              { i: ScanLine, t: "1 · Scan", d: "Farmer photographs a symptomatic leaf. AI runs locally — no network needed." },
              { i: Wifi, t: "2 · Queue & sync", d: "Scans persist on-device, then store-and-forward when connectivity returns." },
              { i: Users, t: "3 · Expert review", d: "Low-confidence cases route to agronomists with override and notes." },
              { i: ShieldCheck, t: "4 · National response", d: "Outbreaks roll up to government dashboards with intervention triggers." },
            ].map((s) => (
              <div key={s.t} className="rounded-2xl border bg-surface p-5 shadow-soft">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <s.i className="h-4 w-4" />
                </div>
                <h3 className="mt-4 text-base font-semibold">{s.t}</h3>
                <p className="mt-1.5 text-sm text-muted-foreground">{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Stakeholders */}
      <section id="stakeholders" className="border-b py-20">
        <div className="mx-auto max-w-7xl px-4">
          <div className="mb-12 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">For three teams, one truth</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">
              The right surface for every responder.
            </h2>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {[
              { t: "Farmers", c: "bg-primary/10 text-primary", d: "Scan, queue offline, follow guided treatment plans in local context. Costs in NGN, inputs sourced locally." },
              { t: "Agronomists", c: "bg-accent/20 text-accent-foreground", d: "Triage low-confidence scans, override AI when needed, and document the rationale that improves the next model." },
              { t: "Government", c: "bg-destructive/10 text-destructive", d: "Watch outbreaks unfold across LGAs in real time. Trigger interventions before yields are lost." },
            ].map((s) => (
              <div key={s.t} className="rounded-2xl border bg-surface p-6 shadow-soft">
                <div className={`inline-flex rounded-lg px-2.5 py-1 text-xs font-semibold ${s.c}`}>{s.t}</div>
                <p className="mt-4 text-sm text-muted-foreground">{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section id="impact" className="py-20">
        <div className="mx-auto max-w-4xl px-4 text-center">
          <Activity className="mx-auto h-8 w-8 text-primary" />
          <h2 className="mt-4 text-3xl font-bold tracking-tight md:text-4xl">
            Built for the bandwidth reality of rural Africa.
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-muted-foreground">
            Walk through a complete operational scenario — from a farmer in Kano scanning a maize leaf to a federal
            outbreak response — in under five minutes.
          </p>
          <Link to="/login" className="mt-8 inline-block">
            <Button size="lg" className="rounded-xl">
              Launch the demo console <ArrowRight className="ml-1.5 h-4 w-4" />
            </Button>
          </Link>
        </div>
      </section>

      <footer className="border-t py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 text-xs text-muted-foreground md:flex-row">
          <div className="flex items-center gap-2">
            <Leaf className="h-3.5 w-3.5 text-primary" />
            <span>Agrotify · Crop intelligence for the next billion farmers</span>
          </div>
          <div>© {new Date().getFullYear()} · Demonstration build</div>
        </div>
      </footer>
    </div>
  );
}
