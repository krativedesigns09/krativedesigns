DROP POLICY IF EXISTS "public reads categories" ON public.resource_categories;
CREATE POLICY "public reads categories"
ON public.resource_categories FOR SELECT TO anon, authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.resources
    WHERE resources.category_id = resource_categories.id
      AND resources.status = 'published'
  )
);

DROP POLICY IF EXISTS "authenticated read site settings" ON public.site_settings;
REVOKE SELECT ON public.site_settings FROM anon;
REVOKE SELECT (id, settings, updated_at) ON public.site_settings FROM anon;
GRANT SELECT ON public.site_settings TO authenticated;

CREATE OR REPLACE VIEW public.public_site_settings
WITH (security_barrier = true) AS
SELECT
  id,
  jsonb_strip_nulls(jsonb_build_object(
    'brand', jsonb_build_object(
      'name', settings #> '{brand,name}',
      'tagline', settings #> '{brand,tagline}'
    ),
    'payment', jsonb_build_object(
      'enabled', settings #> '{payment,enabled}',
      'amount', settings #> '{payment,amount}',
      'currency', settings #> '{payment,currency}',
      'upiId', settings #> '{payment,upiId}',
      'upiLink', settings #> '{payment,upiLink}',
      'qrImageUrl', settings #> '{payment,qrImageUrl}',
      'instructions', settings #> '{payment,instructions}',
      'contactNote', settings #> '{payment,contactNote}'
    ),
    'donation', jsonb_build_object(
      'enabled', settings #> '{donation,enabled}',
      'title', settings #> '{donation,title}',
      'message', settings #> '{donation,message}',
      'buttonText', settings #> '{donation,buttonText}',
      'dismissText', settings #> '{donation,dismissText}',
      'paytmUrl', settings #> '{donation,paytmUrl}',
      'upiId', settings #> '{donation,upiId}',
      'qrImageUrl', settings #> '{donation,qrImageUrl}',
      'frequency', settings #> '{donation,frequency}'
    ),
    'ads', jsonb_build_object(
      'publisherId', settings #> '{ads,publisherId}',
      'autoAdsCode', settings #> '{ads,autoAdsCode}',
      'homepageEnabled', settings #> '{ads,homepageEnabled}',
      'resumeEnabled', settings #> '{ads,resumeEnabled}',
      'footerEnabled', settings #> '{ads,footerEnabled}',
      'mobileEnabled', settings #> '{ads,mobileEnabled}',
      'desktopEnabled', settings #> '{ads,desktopEnabled}',
      'resourcesPageEnabled', settings #> '{ads,resourcesPageEnabled}',
      'faqPageEnabled', settings #> '{ads,faqPageEnabled}',
      'headerAdUnit', settings #> '{ads,headerAdUnit}',
      'inContentAdUnit', settings #> '{ads,inContentAdUnit}',
      'footerAdUnit', settings #> '{ads,footerAdUnit}'
    ),
    'seo', jsonb_build_object(
      'title', settings #> '{seo,title}',
      'description', settings #> '{seo,description}',
      'keywords', settings #> '{seo,keywords}',
      'siteUrl', settings #> '{seo,siteUrl}',
      'ogImage', settings #> '{seo,ogImage}'
    ),
    'organization', jsonb_build_object(
      'name', settings #> '{organization,name}',
      'url', settings #> '{organization,url}',
      'logoUrl', settings #> '{organization,logoUrl}',
      'twitterHandle', settings #> '{organization,twitterHandle}',
      'facebookUrl', settings #> '{organization,facebookUrl}',
      'linkedinUrl', settings #> '{organization,linkedinUrl}'
    ),
    'analytics', jsonb_build_object(
      'googleAnalyticsId', settings #> '{analytics,googleAnalyticsId}'
    ),
    'features', jsonb_build_object(
      'resumeHistory', settings #> '{features,resumeHistory}',
      'autoSave', settings #> '{features,autoSave}',
      'feedback', settings #> '{features,feedback}'
    ),
    'content', jsonb_build_object(
      'about', settings #> '{content,about}',
      'privacy', settings #> '{content,privacy}',
      'terms', settings #> '{content,terms}',
      'disclaimer', settings #> '{content,disclaimer}',
      'contactEmail', settings #> '{content,contactEmail}'
    ),
    'announcement', jsonb_build_object(
      'enabled', settings #> '{announcement,enabled}',
      'message', settings #> '{announcement,message}'
    )
  )) AS settings,
  updated_at
FROM public.site_settings
WHERE id = 1;

GRANT SELECT ON public.public_site_settings TO anon, authenticated;

DROP POLICY IF EXISTS "users read own screenshots" ON storage.objects;
CREATE POLICY "users read own screenshots" ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'payment-assets'
  AND (storage.foldername(name))[1] = 'screenshots'
  AND (storage.foldername(name))[2] = (auth.uid())::text
);