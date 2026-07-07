
-- Remove hardcoded admin email and stop auto-granting viewer role on signup
CREATE OR REPLACE FUNCTION public.handle_new_user_role()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  -- New signups get no role by default. Admins must grant access explicitly.
  RETURN NEW;
END;
$function$;

-- Tighten SELECT policies so only users with an assigned role (viewer/admin) can read data
DROP POLICY IF EXISTS "Authenticated can view all collections" ON public.collections;
CREATE POLICY "Users with a role can view collections"
ON public.collections FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'viewer'::app_role));

DROP POLICY IF EXISTS "Authenticated can view all effluent" ON public.effluent_readings;
CREATE POLICY "Users with a role can view effluent"
ON public.effluent_readings FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'viewer'::app_role));
