CREATE SCHEMA IF NOT EXISTS private;
GRANT USAGE ON SCHEMA private TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION private.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

REVOKE ALL ON FUNCTION private.has_role(uuid, public.app_role) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.has_role(uuid, public.app_role) TO anon, authenticated, service_role;

DROP POLICY "admins read all profiles" ON public.profiles;
CREATE POLICY "admins read all profiles" ON public.profiles FOR SELECT TO authenticated
USING (private.has_role(auth.uid(), 'admin'));

DROP POLICY "admins read all resumes" ON public.resumes;
CREATE POLICY "admins read all resumes" ON public.resumes FOR SELECT TO authenticated
USING (private.has_role(auth.uid(), 'admin'));

DROP POLICY "admins update site settings" ON public.site_settings;
CREATE POLICY "admins update site settings" ON public.site_settings FOR UPDATE TO authenticated
USING (private.has_role(auth.uid(), 'admin'));

DROP POLICY "admins insert site settings" ON public.site_settings;
CREATE POLICY "admins insert site settings" ON public.site_settings FOR INSERT TO authenticated
WITH CHECK (private.has_role(auth.uid(), 'admin'));

DROP POLICY "users read own payment requests" ON public.payment_requests;
CREATE POLICY "users read own payment requests" ON public.payment_requests FOR SELECT TO authenticated
USING (user_id = auth.uid() OR private.has_role(auth.uid(), 'admin'));

DROP POLICY "admins update payment requests" ON public.payment_requests;
CREATE POLICY "admins update payment requests" ON public.payment_requests FOR UPDATE TO authenticated
USING (private.has_role(auth.uid(), 'admin'))
WITH CHECK (private.has_role(auth.uid(), 'admin'));

DROP POLICY "admins manage categories" ON public.resource_categories;
CREATE POLICY "admins manage categories" ON public.resource_categories FOR ALL TO authenticated
USING (private.has_role(auth.uid(), 'admin'))
WITH CHECK (private.has_role(auth.uid(), 'admin'));

DROP POLICY "admins manage resources" ON public.resources;
CREATE POLICY "admins manage resources" ON public.resources FOR ALL TO authenticated
USING (private.has_role(auth.uid(), 'admin'))
WITH CHECK (private.has_role(auth.uid(), 'admin'));

DROP POLICY "admins manage faqs" ON public.faqs;
CREATE POLICY "admins manage faqs" ON public.faqs FOR ALL TO authenticated
USING (private.has_role(auth.uid(), 'admin'))
WITH CHECK (private.has_role(auth.uid(), 'admin'));

DROP POLICY "users read own screenshots" ON storage.objects;
CREATE POLICY "users read own screenshots" ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'payment-assets'
  AND (
    ((storage.foldername(name))[1] = 'screenshots' AND (storage.foldername(name))[2] = (auth.uid())::text)
    OR (storage.foldername(name))[1] = 'qr'
    OR private.has_role(auth.uid(), 'admin')
  )
);

DROP POLICY "admins manage qr" ON storage.objects;
CREATE POLICY "admins manage qr" ON storage.objects FOR ALL TO authenticated
USING (bucket_id = 'payment-assets' AND private.has_role(auth.uid(), 'admin'))
WITH CHECK (bucket_id = 'payment-assets' AND private.has_role(auth.uid(), 'admin'));

DROP FUNCTION IF EXISTS public.has_role(uuid, public.app_role);