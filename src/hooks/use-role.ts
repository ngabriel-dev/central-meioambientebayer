import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export type AppRole = "admin" | "viewer";

export function useRole() {
  const [role, setRole] = useState<AppRole | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) { if (active) { setRole(null); setLoading(false); } return; }
      const { data } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", u.user.id);
      if (!active) return;
      const roles = (data ?? []).map((r: any) => r.role as AppRole);
      setRole(roles.includes("admin") ? "admin" : "viewer");
      setLoading(false);
    }
    void load();
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const { data: sub } = supabase.auth.onAuthStateChange(() => {
      // Supabase callbacks run while its auth lock is held; defer getUser()
      // so session restoration cannot leave the whole page waiting forever.
      const timer = setTimeout(() => {
        timers.delete(timer);
        void load();
      }, 0);
      timers.add(timer);
    });
    return () => {
      active = false;
      timers.forEach(clearTimeout);
      sub.subscription.unsubscribe();
    };
  }, []);

  return { role, isAdmin: role === "admin", loading };
}