
CREATE TABLE IF NOT EXISTS public.resource_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  display_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.resources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  excerpt TEXT NOT NULL DEFAULT '',
  content TEXT NOT NULL DEFAULT '',
  category_id UUID REFERENCES public.resource_categories(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','scheduled')),
  published_at TIMESTAMPTZ,
  meta_title TEXT NOT NULL DEFAULT '',
  meta_description TEXT NOT NULL DEFAULT '',
  builder_context TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- If resources existed already (from a prior partial run), make sure builder_context exists
ALTER TABLE public.resources ADD COLUMN IF NOT EXISTS builder_context TEXT;

CREATE TABLE IF NOT EXISTS public.faqs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'General',
  page_context TEXT NOT NULL DEFAULT 'homepage',
  display_order INT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Rebuild the page_context CHECK constraint to include the new builder contexts
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'faqs_page_context_check' AND conrelid = 'public.faqs'::regclass
  ) THEN
    ALTER TABLE public.faqs DROP CONSTRAINT faqs_page_context_check;
  END IF;
END $$;

ALTER TABLE public.faqs
  ADD CONSTRAINT faqs_page_context_check
  CHECK (page_context IN ('homepage','faq','resources','all','sections_builder','summary_builder'));

-- Indexes
CREATE INDEX IF NOT EXISTS resources_slug_idx ON public.resources(slug);
CREATE INDEX IF NOT EXISTS resources_status_idx ON public.resources(status);
CREATE INDEX IF NOT EXISTS resources_category_idx ON public.resources(category_id);
CREATE INDEX IF NOT EXISTS resources_published_idx ON public.resources(published_at DESC);
CREATE INDEX IF NOT EXISTS resources_builder_ctx_idx ON public.resources(builder_context);
CREATE INDEX IF NOT EXISTS faqs_context_idx ON public.faqs(page_context);
CREATE INDEX IF NOT EXISTS faqs_order_idx ON public.faqs(display_order);

-- Grants
GRANT SELECT ON public.resource_categories TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.resource_categories TO authenticated;
GRANT ALL ON public.resource_categories TO service_role;

GRANT SELECT ON public.resources TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.resources TO authenticated;
GRANT ALL ON public.resources TO service_role;

GRANT SELECT ON public.faqs TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.faqs TO authenticated;
GRANT ALL ON public.faqs TO service_role;

-- RLS
ALTER TABLE public.resource_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.faqs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public reads categories" ON public.resource_categories;
DROP POLICY IF EXISTS "admins manage categories" ON public.resource_categories;
DROP POLICY IF EXISTS "public reads published resources" ON public.resources;
DROP POLICY IF EXISTS "admins manage resources" ON public.resources;
DROP POLICY IF EXISTS "public reads active faqs" ON public.faqs;
DROP POLICY IF EXISTS "admins manage faqs" ON public.faqs;

CREATE POLICY "public reads categories"
  ON public.resource_categories FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "admins manage categories"
  ON public.resource_categories FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "public reads published resources"
  ON public.resources FOR SELECT TO anon, authenticated
  USING (status = 'published');
CREATE POLICY "admins manage resources"
  ON public.resources FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "public reads active faqs"
  ON public.faqs FOR SELECT TO anon, authenticated
  USING (is_active = true);
CREATE POLICY "admins manage faqs"
  ON public.faqs FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

-- Ensure touch_updated_at function exists (fall back if not)
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$ LANGUAGE plpgsql SET search_path = public;

DROP TRIGGER IF EXISTS resource_categories_touch ON public.resource_categories;
DROP TRIGGER IF EXISTS resources_touch_updated ON public.resources;
DROP TRIGGER IF EXISTS faqs_touch ON public.faqs;

CREATE TRIGGER resource_categories_touch
  BEFORE UPDATE ON public.resource_categories
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER resources_touch_updated
  BEFORE UPDATE ON public.resources
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER faqs_touch
  BEFORE UPDATE ON public.faqs
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
