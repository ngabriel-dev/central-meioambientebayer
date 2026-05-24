
CREATE TYPE public.period_type AS ENUM ('daily', 'weekly', 'monthly');

CREATE TABLE public.collections (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  collection_date DATE NOT NULL DEFAULT CURRENT_DATE,
  period period_type NOT NULL DEFAULT 'daily',
  item_name TEXT NOT NULL,
  weight_kg NUMERIC(12,3) NOT NULL DEFAULT 0,
  notes TEXT,
  photo_urls TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX collections_user_date_idx ON public.collections (user_id, collection_date DESC);

ALTER TABLE public.collections ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users select own collections" ON public.collections
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users insert own collections" ON public.collections
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own collections" ON public.collections
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users delete own collections" ON public.collections
  FOR DELETE USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

CREATE TRIGGER collections_updated_at
  BEFORE UPDATE ON public.collections
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Storage bucket for photos
INSERT INTO storage.buckets (id, name, public)
VALUES ('collection-photos', 'collection-photos', false)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Users read own photos" ON storage.objects
  FOR SELECT USING (bucket_id = 'collection-photos' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users upload own photos" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'collection-photos' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users update own photos" ON storage.objects
  FOR UPDATE USING (bucket_id = 'collection-photos' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users delete own photos" ON storage.objects
  FOR DELETE USING (bucket_id = 'collection-photos' AND auth.uid()::text = (storage.foldername(name))[1]);
