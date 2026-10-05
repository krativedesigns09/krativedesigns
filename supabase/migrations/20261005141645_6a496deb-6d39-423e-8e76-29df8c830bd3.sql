DROP VIEW IF EXISTS public.public_site_settings;

CREATE OR REPLACE FUNCTION public.get_public_site_settings()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT jsonb_strip_nulls(jsonb_build_object(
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
  ))
  FROM public.site_settings
  WHERE id = 1;
$$;

REVOKE ALL ON FUNCTION public.get_public_site_settings() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_site_settings() TO anon, authenticated;