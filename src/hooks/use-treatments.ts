import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import type { Treatment } from "@/types";

export function useTreatments() {
  const { data: treatments = [], isLoading } = useQuery({
    queryKey: ["treatments"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("treatments")
        .select("*");
      if (error) throw error;
      return (data ?? []).map(
        (t: any): Treatment => ({
          id: t.id,
          disease: t.disease,
          crop: t.crop as Treatment["crop"],
          steps: t.steps,
          inputs: t.inputs,
          costNGN: t.cost_ngn,
        })
      );
    },
  });

  return { treatments, loading: isLoading };
}
