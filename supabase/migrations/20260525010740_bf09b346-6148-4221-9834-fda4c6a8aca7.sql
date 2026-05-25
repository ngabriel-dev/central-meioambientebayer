-- Roles enum and table
CREATE TYPE public.app_role AS ENUM ('admin', 'viewer');

CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Security definer to avoid RLS recursion
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role
  )
$$;

-- Policies on user_roles
CREATE POLICY "Users can view their own roles"
  ON public.user_roles FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all roles"
  ON public.user_roles FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can manage roles"
  ON public.user_roles FOR ALL
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Auto-assign role on signup: admin for the configured email, viewer otherwise
CREATE OR REPLACE FUNCTION public.handle_new_user_role()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF lower(NEW.email) = 'nickolas.oliveira@rcrambiental.com.br' THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin')
    ON CONFLICT DO NOTHING;
  ELSE
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'viewer')
    ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created_assign_role
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_role();

-- Backfill: existing users get viewer; configured email becomes admin
INSERT INTO public.user_roles (user_id, role)
SELECT id, 'viewer'::public.app_role FROM auth.users
ON CONFLICT DO NOTHING;

INSERT INTO public.user_roles (user_id, role)
SELECT id, 'admin'::public.app_role FROM auth.users
WHERE lower(email) = 'nickolas.oliveira@rcrambiental.com.br'
ON CONFLICT DO NOTHING;

-- Update collections RLS: all authenticated can SELECT; only admin writes
DROP POLICY IF EXISTS "Users select own collections" ON public.collections;
DROP POLICY IF EXISTS "Users insert own collections" ON public.collections;
DROP POLICY IF EXISTS "Users update own collections" ON public.collections;
DROP POLICY IF EXISTS "Users delete own collections" ON public.collections;

CREATE POLICY "Authenticated can view all collections"
  ON public.collections FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can insert collections"
  ON public.collections FOR INSERT
  TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin') AND auth.uid() = user_id);

CREATE POLICY "Admins can update collections"
  ON public.collections FOR UPDATE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete collections"
  ON public.collections FOR DELETE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- Storage: all authenticated can view photos; only admin can upload/delete
DROP POLICY IF EXISTS "Users can view their own collection photos" ON storage.objects;
DROP POLICY IF EXISTS "Users can upload their own collection photos" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their own collection photos" ON storage.objects;

CREATE POLICY "Authenticated can view collection photos"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (bucket_id = 'collection-photos');

CREATE POLICY "Admins can upload collection photos"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'collection-photos' AND public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete collection photos"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'collection-photos' AND public.has_role(auth.uid(), 'admin'));
