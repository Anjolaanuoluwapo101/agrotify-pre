import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import type { RegionStat } from "@/types";

export function useRegionStats() {
  const { data: stats = [], isLoading } = useQuery({
    queryKey: ["region_stats"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("region_stats")
        .select("*");
      if (error) throw error;
      return (data ?? []).map(
        (r: any): RegionStat => ({
          region: r.region,
          cases: r.cases,
          trend: r.trend,
          topDisease: r.top_disease as RegionStat["topDisease"],
          riskScore: r.risk_score,
        })
      );
    },
  });

  return { stats, loading: isLoading };
}
