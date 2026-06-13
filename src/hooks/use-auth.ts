import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { AuthChangeEvent, Session } from "@supabase/supabase-js";
import type { Role, User } from "@/types";

interface AuthState {
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUp: (email: string, password: string, name: string, role: Role, region: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<User | null>;
}

const mapProfile = (profile: {
  id: string; name: string; role: string; region: string; avatar_url: string | null;
}): User => ({
  id: profile.id, name: profile.name, role: profile.role as Role,
  region: profile.region, avatar: profile.avatar_url ?? undefined,
});

let singletonUser: User | null = null;
let singletonLoading = true;
let listeners: Array<() => void> = [];
let subscription: { unsubscribe: () => void } | null = null;

function notify() {
  listeners.forEach((l) => l());
}

async function fetchProfile(session: Session) {
  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", session.user.id)
    .single();
  if (profile) {
    const mapped = mapProfile(profile);
    const changed = !singletonUser ||
      singletonUser.id !== mapped.id ||
      singletonUser.name !== mapped.name ||
      singletonUser.role !== mapped.role ||
      singletonUser.region !== mapped.region;
    if (changed) {
      singletonUser = mapped;
      notify();
    }
  }
}

function ensureSubscription() {
  if (subscription) return;
  const { data: sub } = supabase.auth.onAuthStateChange(async (_event: AuthChangeEvent, session: Session | null) => {
    if (session && (_event === "INITIAL_SESSION" || _event === "SIGNED_IN")) {
      await fetchProfile(session);
    }
    if (!session || _event !== "TOKEN_REFRESHED") {
      if (!session) singletonUser = null;
      singletonLoading = false;
      notify();
    }
  });
  subscription = sub.subscription;
}

export function useAuth(): AuthState {
  const [, forceUpdate] = useState(0);
  ensureSubscription();

  useEffect(() => {
    const cb = () => forceUpdate((n) => n + 1);
    listeners.push(cb);
    return () => {
      listeners = listeners.filter((l) => l !== cb);
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error: error ? new Error(error.message) : null };
  };

  const signUp = async (email: string, password: string, name: string, role: Role, region: string) => {
    const { error } = await supabase.auth.signUp({
      email, password,
      options: { data: { name, role, region } },
    });
    return { error: error ? new Error(error.message) : null };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    singletonUser = null;
    notify();
  };

  const refreshUser = async (): Promise<User | null> => {
    const { data: { session } } = await supabase.auth.getSession();
    if (session) {
      await fetchProfile(session);
      notify();
    }
    return singletonUser;
  };

  return { user: singletonUser, loading: singletonLoading, signIn, signUp, signOut, refreshUser };
}
