import { supabase } from "@/integrations/supabase/client";

export type EffluentTank = "B5" | "B6";
export const EFFLUENT_POINTS = [2,4,6,8,10,12,14,16,18,20,22,24,26,28,30,32] as const;
export type EffluentPoint = typeof EFFLUENT_POINTS[number];

export interface EffluentReading {
  id: string;
  user_id: string;
  reading_date: string;
  tank: EffluentTank;
  point_number: EffluentPoint;
  volume_m3: number;
  notes: string | null;
  photo_urls: string[];
  created_at: string;
  updated_at: string;
}

export async function fetchEffluent(): Promise<EffluentReading[]> {
  const { data, error } = await supabase
    .from("effluent_readings")
    .select("*")
    .order("reading_date", { ascending: false })
    .order("tank", { ascending: true })
    .order("point_number", { ascending: true })
    .limit(2000);
  if (error) throw error;
  return data as EffluentReading[];
}

export async function deleteEffluent(id: string, photoPaths: string[]) {
  if (photoPaths.length) {
    await supabase.storage.from("collection-photos").remove(photoPaths);
  }
  const { error } = await supabase.from("effluent_readings").delete().eq("id", id);
  if (error) throw error;
}