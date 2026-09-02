DROP VIEW IF EXISTS public.public_site_settings;

CREATE POLICY "public reads site settings"
ON public.site_settings FOR SELECT TO anon USING (id = 1);

GRANT SELECT (id, settings, updated_at) ON public.site_settings TO anon;