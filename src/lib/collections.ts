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
  // Compress + upload in parallel for much faster mobile uploads
  const tasks = files.map(async (f) => {
    const compressed = await compressImage(f).catch(() => f);
    const ext = (compressed.type.split("/")[1] || "jpg").split("+")[0];
    const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
    const { error } = await supabase.storage
      .from("collection-photos")
      .upload(path, compressed, { contentType: compressed.type, cacheControl: "3600" });
    if (error) throw error;
    return path;
  });
  return Promise.all(tasks);
}

async function compressImage(file: File, maxDim = 1024, quality = 0.55): Promise<File> {
  if (!file.type.startsWith("image/") || file.type === "image/gif") return file;
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return file;
  const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return file;
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close?.();
  const blob: Blob | null = await new Promise((res) => canvas.toBlob(res, "image/jpeg", quality));
  if (!blob || blob.size >= file.size) return file;
  return new File([blob], file.name.replace(/\.[^.]+$/, ".jpg"), { type: "image/jpeg" });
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