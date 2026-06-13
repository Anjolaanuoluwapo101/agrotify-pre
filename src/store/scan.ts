import { create } from "zustand";
import type { Scan } from "@/types";
import { MOCK_SCANS } from "@/data/mock";

interface ScanState {
  scans: Scan[];
  addScan: (scan: Scan) => void;
  updateScan: (id: string, patch: Partial<Scan>) => void;
}

export const useScans = create<ScanState>((set) => ({
  scans: MOCK_SCANS,
  addScan: (scan) => set((s) => ({ scans: [scan, ...s.scans] })),
  updateScan: (id, patch) =>
    set((s) => ({ scans: s.scans.map((x) => (x.id === id ? { ...x, ...patch } : x)) })),
}));
