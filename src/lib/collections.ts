import { supabase } from "@/integrations/supabase/client";

export type Period = "daily" | "weekly" | "monthly";

export interface Collection {
  id: string;
  user_id: string;
  collection_date: string;
  period: Period;
  item_name: string;
  weight_kg: number;
  notes: string | null;
  photo_urls: string[];
  created_at: string;
  updated_at: string;
}

export async function fetchCollections(): Promise<Collection[]> {
  const { data, error } = await supabase
    .from("collections")
    .select("*")
    .order("collection_date", { ascending: false })
    .limit(1000);
  if (error) throw error;
  return data as Collection[];
}

export async function uploadPhotos(userId: string, files: File[]): Promise<string[]> {
  const urls: string[] = [];
  for (const f of files) {
    const ext = f.name.split(".").pop() || "jpg";
    const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
    const { error } = await supabase.storage.from("collection-photos").upload(path, f);
    if (error) throw error;
    urls.push(path);
  }
  return urls;
}

export async function getSignedUrl(path: string): Promise<string> {
  const { data, error } = await supabase.storage
    .from("collection-photos")
    .createSignedUrl(path, 3600);
  if (error) throw error;
  return data.signedUrl;
}

export async function deleteCollection(id: string, photoPaths: string[]) {
  if (photoPaths.length) {
    await supabase.storage.from("collection-photos").remove(photoPaths);
  }
  const { error } = await supabase.from("collections").delete().eq("id", id);
  if (error) throw error;
}