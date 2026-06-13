import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import type { Alert } from "@/types";

export function useAlerts() {
  const { data: alerts = [], isLoading } = useQuery({
    queryKey: ["alerts"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("alerts")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []).map(
        (a: any): Alert => ({
          id: a.id,
          title: a.title,
          region: a.region,
          severity: a.severity as Alert["severity"],
          createdAt: a.created_at,
          message: a.message,
          predicted: a.predicted,
        })
      );
    },
  });

  return { alerts, loading: isLoading };
}
