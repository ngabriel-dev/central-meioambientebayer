import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export function useBIRealtime(enabled: boolean) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!enabled) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refresh = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        void queryClient.invalidateQueries({ queryKey: ["bi-data"] });
      }, 400);
    };
    const outgoing = supabase
      .channel("bi-outgoing-status")
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "residuos_mtr" }, refresh)
      .subscribe();
    const destinations = supabase
      .channel("bi-destination-status")
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "destinacao_registros" }, refresh)
      .subscribe();
    return () => {
      if (timer) clearTimeout(timer);
      void supabase.removeChannel(outgoing);
      void supabase.removeChannel(destinations);
    };
  }, [enabled, queryClient]);
}
