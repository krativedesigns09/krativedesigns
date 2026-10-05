DROP FUNCTION IF EXISTS public.get_public_site_settings();

CREATE TABLE public.site_public_settings (
  id integer PRIMARY KEY,
  settings jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.site_public_settings TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.site_public_settings TO authenticated;
GRANT ALL ON public.site_public_settings TO service_role;
ALTER TABLE public.site_public_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public reads site public settings"
ON public.site_public_settings FOR SELECT TO anon, authenticated USING (id = 1);
CREATE POLICY "admins manage site public settings"
ON public.site_public_settings FOR ALL TO authenticated
USING (private.has_role(auth.uid(), 'admin'::public.app_role))
WITH CHECK (private.has_role(auth.uid(), 'admin'::public.app_role));

CREATE OR REPLACE FUNCTION public.sync_public_site_settings()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  public_settings jsonb;
BEGIN
  public_settings := jsonb_strip_nulls(jsonb_build_object(
    'brand', jsonb_build_object(
      'name', NEW.settings #> '{brand,name}',
      'tagline', NEW.settings #> '{brand,tagline}'
    ),
    'payment', jsonb_build_object(
      'enabled', NEW.settings #> '{payment,enabled}',
      'amount', NEW.settings #> '{payment,amount}',
      'currency', NEW.settings #> '{payment,currency}',
      'upiId', NEW.settings #> '{payment,upiId}',
      'upiLink', NEW.settings #> '{payment,upiLink}',
      'qrImageUrl', NEW.settings #> '{payment,qrImageUrl}',
      'instructions', NEW.settings #> '{payment,instructions}',
      'contactNote', NEW.settings #> '{payment,contactNote}'
    ),
    'donation', jsonb_build_object(
      'enabled', NEW.settings #> '{donation,enabled}',
      'title', NEW.settings #> '{donation,title}',
      'message', NEW.settings #> '{donation,message}',
      'buttonText', NEW.settings #> '{donation,buttonText}',
      'dismissText', NEW.settings #> '{donation,dismissText}',
      'paytmUrl', NEW.settings #> '{donation,paytmUrl}',
      'upiId', NEW.settings #> '{donation,upiId}',
      'qrImageUrl', NEW.settings #> '{donation,qrImageUrl}',
      'frequency', NEW.settings #> '{donation,frequency}'
    ),
    'ads', jsonb_build_object(
      'publisherId', NEW.settings #> '{ads,publisherId}',
      'autoAdsCode', NEW.settings #> '{ads,autoAdsCode}',
      'homepageEnabled', NEW.settings #> '{ads,homepageEnabled}',
      'resumeEnabled', NEW.settings #> '{ads,resumeEnabled}',
      'footerEnabled', NEW.settings #> '{ads,footerEnabled}',
      'mobileEnabled', NEW.settings #> '{ads,mobileEnabled}',
      'desktopEnabled', NEW.settings #> '{ads,desktopEnabled}',
      'resourcesPageEnabled', NEW.settings #> '{ads,resourcesPageEnabled}',
      'faqPageEnabled', NEW.settings #> '{ads,faqPageEnabled}',
      'headerAdUnit', NEW.settings #> '{ads,headerAdUnit}',
      'inContentAdUnit', NEW.settings #> '{ads,inContentAdUnit}',
      'footerAdUnit', NEW.settings #> '{ads,footerAdUnit}'
    ),
    'seo', jsonb_build_object(
      'title', NEW.settings #> '{seo,title}',
      'description', NEW.settings #> '{seo,description}',
      'keywords', NEW.settings #> '{seo,keywords}',
      'siteUrl', NEW.settings #> '{seo,siteUrl}',
      'ogImage', NEW.settings #> '{seo,ogImage}'
    ),
    'organization', jsonb_build_object(
      'name', NEW.settings #> '{organization,name}',
      'url', NEW.settings #> '{organization,url}',
      'logoUrl', NEW.settings #> '{organization,logoUrl}',
      'twitterHandle', NEW.settings #> '{organization,twitterHandle}',
      'facebookUrl', NEW.settings #> '{organization,facebookUrl}',
      'linkedinUrl', NEW.settings #> '{organization,linkedinUrl}'
    ),
    'analytics', jsonb_build_object(
      'googleAnalyticsId', NEW.settings #> '{analytics,googleAnalyticsId}'
    ),
    'features', jsonb_build_object(
      'resumeHistory', NEW.settings #> '{features,resumeHistory}',
      'autoSave', NEW.settings #> '{features,autoSave}',
      'feedback', NEW.settings #> '{features,feedback}'
    ),
    'content', jsonb_build_object(
      'about', NEW.settings #> '{content,about}',
      'privacy', NEW.settings #> '{content,privacy}',
      'terms', NEW.settings #> '{content,terms}',
      'disclaimer', NEW.settings #> '{content,disclaimer}',
      'contactEmail', NEW.settings #> '{content,contactEmail}'
    ),
    'announcement', jsonb_build_object(
      'enabled', NEW.settings #> '{announcement,enabled}',
      'message', NEW.settings #> '{announcement,message}'
    )
  ));

  INSERT INTO public.site_public_settings (id, settings, updated_at)
  VALUES (NEW.id, public_settings, NEW.updated_at)
  ON CONFLICT (id) DO UPDATE
    SET settings = EXCLUDED.settings, updated_at = EXCLUDED.updated_at;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS site_settings_sync_public ON public.site_settings;
CREATE TRIGGER site_settings_sync_public
AFTER INSERT OR UPDATE OF settings ON public.site_settings
FOR EACH ROW EXECUTE FUNCTION public.sync_public_site_settings();

INSERT INTO public.site_public_settings (id, settings, updated_at)
SELECT id, jsonb_strip_nulls(jsonb_build_object(
    'brand', jsonb_build_object('name', settings #> '{brand,name}', 'tagline', settings #> '{brand,tagline}'),
    'payment', jsonb_build_object('enabled', settings #> '{payment,enabled}', 'amount', settings #> '{payment,amount}', 'currency', settings #> '{payment,currency}', 'upiId', settings #> '{payment,upiId}', 'upiLink', settings #> '{payment,upiLink}', 'qrImageUrl', settings #> '{payment,qrImageUrl}', 'instructions', settings #> '{payment,instructions}', 'contactNote', settings #> '{payment,contactNote}'),
    'donation', jsonb_build_object('enabled', settings #> '{donation,enabled}', 'title', settings #> '{donation,title}', 'message', settings #> '{donation,message}', 'buttonText', settings #> '{donation,buttonText}', 'dismissText', settings #> '{donation,dismissText}', 'paytmUrl', settings #> '{donation,paytmUrl}', 'upiId', settings #> '{donation,upiId}', 'qrImageUrl', settings #> '{donation,qrImageUrl}', 'frequency', settings #> '{donation,frequency}'),
    'ads', jsonb_build_object('publisherId', settings #> '{ads,publisherId}', 'autoAdsCode', settings #> '{ads,autoAdsCode}', 'homepageEnabled', settings #> '{ads,homepageEnabled}', 'resumeEnabled', settings #> '{ads,resumeEnabled}', 'footerEnabled', settings #> '{ads,footerEnabled}', 'mobileEnabled', settings #> '{ads,mobileEnabled}', 'desktopEnabled', settings #> '{ads,desktopEnabled}', 'resourcesPageEnabled', settings #> '{ads,resourcesPageEnabled}', 'faqPageEnabled', settings #> '{ads/faqPageEnabled}', 'headerAdUnit', settings #> '{ads,headerAdUnit}', 'inContentAdUnit', settings #> '{ads,inContentAdUnit}', 'footerAdUnit', settings #> '{ads,footerAdUnit}'),
    'seo', jsonb_build_object('title', settings #> '{seo,title}', 'description', settings #> '{seo,description}', 'keywords', settings #> '{seo,keywords}', 'siteUrl', settings #> '{seo,siteUrl}', 'ogImage', settings #> '{seo,ogImage}'),
    'organization', jsonb_build_object('name', settings #> '{organization,name}', 'url', settings #> '{organization,url}', 'logoUrl', settings #> '{organization,logoUrl}', 'twitterHandle', settings #> '{organization,twitterHandle}', 'facebookUrl', settings #> '{organization,facebookUrl}', 'linkedinUrl', settings #> '{organization,linkedinUrl}'),
    'analytics', jsonb_build_object('googleAnalyticsId', settings #> '{analytics,googleAnalyticsId}'),
    'features', jsonb_build_object('resumeHistory', settings #> '{features,resumeHistory}', 'autoSave', settings #> '{features,autoSave}', 'feedback', settings #> '{features,feedback}'),
    'content', jsonb_build_object('about', settings #> '{content,about}', 'privacy', settings #> '{content,privacy}', 'terms', settings #> '{content,terms}', 'disclaimer', settings #> '{content,disclaimer}', 'contactEmail', settings #> '{content,contactEmail}'),
    'announcement', jsonb_build_object('enabled', settings #> '{announcement,enabled}', 'message', settings #> '{announcement,message}')
  )), updated_at
FROM public.site_settings
WHERE id = 1
ON CONFLICT (id) DO UPDATE
SET settings = EXCLUDED.settings, updated_at = EXCLUDED.updated_at;