import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Role, User } from "@/types";
import { DEMO_USERS } from "@/data/mock";

interface AuthState {
  user: User | null;
  online: boolean;
  login: (role: Role) => void;
  logout: () => void;
  setOnline: (online: boolean) => void;
}

export const useAuth = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      online: true,
      login: (role) => set({ user: DEMO_USERS[role] }),
      logout: () => set({ user: null }),
      setOnline: (online) => set({ online }),
    }),
    { name: "agrotify-auth" },
  ),
);
