import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { useAuth } from "./use-auth";
import { parseSOP } from "@/lib/deepseek-service";
import type { Scan, ScanStatus, SyncStatus } from "@/types";

function tryParseSOP(raw: string | null | undefined) {
  if (!raw) return undefined;
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && "protection" in parsed) {
      return parsed;
    }
  } catch {
    // not JSON — check if it's bracketed SOP text
  }
  const bracketed = parseSOP(raw);
  if (bracketed.protection) return bracketed;
  return undefined;
}

const mapScan = (row: {
  id: string;
  farmer_id: string;
  crop: string;
  image_url: string | null;
  image_color: string;
  gps_lat: number;
  gps_lng: number;
  predictions: { disease: string; confidence: number }[];
  top_confidence: number;
  diagnosis: string;
  severity: string;
  sync_status: string;
  status: string;
  expert_notes: string | null;
  ai_analysis: string | null;
  captured_at: string;
  created_at: string;
  profiles?: { name: string; region: string };
}): Scan => ({
  id: row.id,
  farmerId: row.farmer_id,
  farmerName: row.profiles?.name ?? "Farmer",
  region: row.profiles?.region ?? "Unknown",
  crop: row.crop as Scan["crop"],
  capturedAt: row.captured_at,
  gps: { lat: row.gps_lat, lng: row.gps_lng },
  imageColor: row.image_color,
  imageUrl: row.image_url ?? undefined,
  predictions: row.predictions as Scan["predictions"],
  topConfidence: row.top_confidence,
  diagnosis: row.diagnosis as Scan["diagnosis"],
  severity: row.severity as Scan["severity"],
  syncStatus: row.sync_status as SyncStatus,
  status: row.status as ScanStatus,
  expertNotes: row.expert_notes ?? undefined,
  aiAnalysis: row.ai_analysis ?? undefined,
  sop: tryParseSOP(row.ai_analysis),
});

export function useScans() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: scans = [], isLoading, refetch } = useQuery({
    queryKey: ["scans", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("scans")
        .select("*, profiles!farmer_id(name, region)")
        .eq("farmer_id", user.id)
        .order("captured_at", { ascending: false });
      if (error) throw error;
      return (data ?? []).map(mapScan);
    },
    enabled: !!user,
  });

  const addScanMutation = useMutation({
    mutationFn: async (scan: Omit<Scan, "id" | "created_at">) => {
      if (!user) return null;
      const { data, error } = await supabase
        .from("scans")
        .insert({
          farmer_id: user.id,
          crop: scan.crop,
          image_url: scan.imageUrl ?? null,
          image_color: scan.imageColor,
          gps_lat: scan.gps.lat,
          gps_lng: scan.gps.lng,
          predictions: scan.predictions,
          top_confidence: scan.topConfidence,
          diagnosis: scan.diagnosis,
          severity: scan.severity,
          sync_status: scan.syncStatus,
          status: scan.status,
          expert_notes: scan.expertNotes,
          ai_analysis: scan.aiAnalysis ?? null,
          captured_at: scan.capturedAt,
        })
        .select("*, profiles!farmer_id(name, region)")
        .single();
      if (error) throw error;
      return mapScan(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["scans"] });
    },
  });

  const updateScanMutation = useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Partial<Scan> }) => {
      const updates: Record<string, unknown> = {};
      if (patch.diagnosis) updates.diagnosis = patch.diagnosis;
      if (patch.severity) updates.severity = patch.severity;
      if (patch.status) updates.status = patch.status;
      if (patch.syncStatus) updates.sync_status = patch.syncStatus;
      if (patch.expertNotes !== undefined) updates.expert_notes = patch.expertNotes;
      if (patch.predictions) updates.predictions = patch.predictions;
      if (patch.topConfidence !== undefined) updates.top_confidence = patch.topConfidence;

      const { error } = await supabase.from("scans").update(updates).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["scans"] });
    },
  });

  const addScan = async (scan: Omit<Scan, "id" | "created_at">): Promise<Scan | null> => {
    try {
      return (await addScanMutation.mutateAsync(scan)) ?? null;
    } catch {
      return null;
    }
  };

  const updateScan = async (id: string, patch: Partial<Scan>) => {
    await updateScanMutation.mutateAsync({ id, patch });
  };

  return { scans, loading: isLoading, addScan, updateScan, refetch: () => refetch() };
}
