import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { motion } from "framer-motion";
import { Leaf, Sprout, Microscope, ShieldCheck, ArrowRight, Loader2, Mail, Lock, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/use-auth";
import type { Role } from "@/types";
import { toast } from "sonner";

export const Route = createFileRoute("/login")({
  component: LoginPage,
  head: () => ({ meta: [{ title: "Sign in · Agrotify" }] }),
});

const ROLES: { role: Role; icon: typeof Leaf; title: string; sub: string; landing: string }[] = [
  { role: "farmer", icon: Sprout, title: "Farmer", sub: "Scan crops, follow treatments", landing: "/dashboard" },
  { role: "expert", icon: Microscope, title: "Agronomist", sub: "Review AI cases, override diagnoses", landing: "/expert/dashboard" },
  { role: "admin", icon: ShieldCheck, title: "Government", sub: "Monitor outbreaks nationally", landing: "/admin/dashboard" },
];

function LoginPage() {
  const navigate = useNavigate();
  const { signIn, signUp, refreshUser } = useAuth();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [selectedRole, setSelectedRole] = useState<Role>("farmer");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [region, setRegion] = useState("");
  const [pending, setPending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPending(true);
    try {
      if (mode === "signin") {
        const { error } = await signIn(email, password);
        if (error) throw error;
        const freshUser = await refreshUser();
        if (freshUser) {
          const target = ROLES.find((r) => r.role === freshUser.role)!.landing;
          navigate({ to: target });
        }
      } else {
        const { error } = await signUp(email, password, name, selectedRole, region);
        if (error) throw error;
        const freshUser = await refreshUser();
        if (freshUser) {
          toast.success("Account created!");
          navigate({ to: ROLES.find((r) => r.role === selectedRole)!.landing });
        } else {
          toast.success("Account created! Check your email for confirmation.");
          setMode("signin");
        }
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="grid min-h-screen md:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-primary text-primary-foreground md:block">
        <div className="absolute inset-0 grid-bg opacity-20" />
        <div className="relative flex h-full flex-col justify-between p-10">
          <Link to="/" className="flex items-center gap-2 text-sm font-semibold">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15">
              <Leaf className="h-4 w-4" />
            </div>
            Agrotify
          </Link>
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <p className="text-sm uppercase tracking-wider opacity-70">Field intelligence</p>
            <h2 className="mt-3 text-3xl font-semibold leading-tight">
              The eyes of every farmer.<br />The reach of every ministry.
            </h2>
            <p className="mt-4 max-w-md text-sm opacity-80">
              Sign in to access real-time crop disease surveillance, expert review, and national outbreak intelligence.
            </p>
          </motion.div>
          <div className="text-xs opacity-70">
            Agrotify · Real authentication powered by Supabase
          </div>
        </div>
      </div>
      <div className="flex items-center justify-center bg-background p-6">
        <div className="w-full max-w-md">
          <div className="mb-6">
            <h1 className="text-2xl font-semibold tracking-tight">{mode === "signin" ? "Welcome back" : "Create account"}</h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              {mode === "signin" ? "Sign in to access your dashboard" : "Choose your role and create an account"}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "signup" && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="col-span-2">
                    <Label htmlFor="name" className="text-xs">Full name</Label>
                    <Input
                      id="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="John Doe"
                      required
                      disabled={pending}
                    />
                  </div>
                  <div>
                    <Label htmlFor="role" className="text-xs">Role</Label>
                    <select
                      id="role"
                      value={selectedRole}
                      onChange={(e) => setSelectedRole(e.target.value as Role)}
                      className="mt-1.5 w-full rounded-lg border bg-background px-3 py-2 text-sm"
                      disabled={pending}
                    >
                      {ROLES.map((r) => (
                        <option key={r.role} value={r.role}>{r.title}</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-span-2">
                    <Label htmlFor="region" className="text-xs">Region</Label>
                    <Input
                      id="region"
                      value={region}
                      onChange={(e) => setRegion(e.target.value)}
                      placeholder="Kano — Dawakin Tofa"
                      required
                      disabled={pending}
                    />
                  </div>
                </div>
              </div>
            )}
            <div>
              <Label htmlFor="email" className="text-xs">Email</Label>
              <div className="mt-1.5 relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  disabled={pending}
                  className="pl-10"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="password" className="text-xs">Password</Label>
              <div className="mt-1.5 relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  disabled={pending}
                  className="pl-10"
                />
              </div>
            </div>

            <Button type="submit" className="w-full rounded-xl" disabled={pending}>
              {pending ? <Loader2 className="mx-auto h-4 w-4 animate-spin" /> : mode === "signin" ? "Sign in" : "Create account"}
            </Button>
          </form>

          <p className="mt-4 text-center text-xs text-muted-foreground">
            {mode === "signin" ? "Don't have an account?" : "Already have an account?"}{" "}
            <button
              type="button"
              onClick={() => setMode((m) => (m === "signin" ? "signup" : "signin"))}
              className="text-primary hover:underline font-medium"
            >
              {mode === "signin" ? "Sign up" : "Sign in"}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}