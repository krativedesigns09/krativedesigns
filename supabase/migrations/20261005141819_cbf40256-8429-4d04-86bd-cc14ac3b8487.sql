CREATE POLICY "admins read site settings"
ON public.site_settings FOR SELECT TO authenticated
USING (private.has_role(auth.uid(), 'admin'::public.app_role));

UPDATE public.site_public_settings AS pub
SET settings = jsonb_set(
  pub.settings,
  '{ads,faqPageEnabled}',
  COALESCE(src.settings #> '{ads,faqPageEnabled}', 'false'::jsonb),
  true
),
updated_at = src.updated_at
FROM public.site_settings AS src
WHERE pub.id = 1 AND src.id = pub.id;