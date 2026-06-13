
CREATE TYPE public.effluent_tank AS ENUM ('B5', 'B6');

CREATE TABLE public.effluent_readings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  reading_date date NOT NULL DEFAULT CURRENT_DATE,
  tank public.effluent_tank NOT NULL,
  point_number smallint NOT NULL,
  volume_m3 numeric NOT NULL DEFAULT 0,
  notes text,
  photo_urls text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT effluent_point_valid CHECK (point_number IN (2,4,6,8,10,12,14,16,18,20,22,24,26,28,30,32))
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.effluent_readings TO authenticated;
GRANT ALL ON public.effluent_readings TO service_role;

ALTER TABLE public.effluent_readings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view all effluent" ON public.effluent_readings
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admins can insert effluent" ON public.effluent_readings
  FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin') AND auth.uid() = user_id);

CREATE POLICY "Admins can update effluent" ON public.effluent_readings
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete effluent" ON public.effluent_readings
  FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER set_updated_at_effluent
  BEFORE UPDATE ON public.effluent_readings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX idx_effluent_date ON public.effluent_readings (reading_date DESC);
CREATE INDEX idx_effluent_tank_point ON public.effluent_readings (tank, point_number);
