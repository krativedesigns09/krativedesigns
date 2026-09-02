REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM anon, authenticated, PUBLIC;

CREATE POLICY "users delete own screenshots"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'payment-assets'
  AND (storage.foldername(name))[1] = 'screenshots'
  AND (storage.foldername(name))[2] = (auth.uid())::text
);

DROP POLICY IF EXISTS "anyone reads site settings" ON public.site_settings;
CREATE POLICY "authenticated read site settings"
ON public.site_settings FOR SELECT TO authenticated USING (true);
REVOKE SELECT ON public.site_settings FROM anon;

CREATE OR REPLACE VIEW public.public_site_settings
WITH (security_invoker = off) AS
SELECT id, settings, updated_at FROM public.site_settings WHERE id = 1;

GRANT SELECT ON public.public_site_settings TO anon, authenticated;