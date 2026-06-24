import { useEffect, useRef } from "react";
import { useSiteSettings } from "@/components/SiteSettingsProvider";

type AdSlotName = "homepage" | "resources" | "faq" | "footer" | "resume";

interface AdSlotProps {
  slot: AdSlotName;
  className?: string;
}

export function AdSlot({ slot, className = "" }: AdSlotProps) {
  const { settings } = useSiteSettings();
  const ref = useRef<HTMLDivElement>(null);

  const { ads } = settings;

  const slotEnabled =
    slot === "homepage" ? ads.homepageEnabled :
    slot === "resources" ? ads.resourcesPageEnabled :
    slot === "faq" ? ads.faqPageEnabled :
    slot === "footer" ? ads.footerEnabled :
    slot === "resume" ? ads.resumeEnabled :
    false;

  const isMobile = typeof window !== "undefined" && window.innerWidth < 768;
  const deviceEnabled = isMobile ? ads.mobileEnabled : ads.desktopEnabled;

  const publisherId = ads.publisherId;

  // Determine which ad unit to use based on slot
  const adUnit =
    slot === "footer" ? ads.footerAdUnit :
    ads.headerAdUnit;

  useEffect(() => {
    if (!slotEnabled || !deviceEnabled || !publisherId) return;
    try {
      // Push to adsbygoogle queue if available
      if (typeof window !== "undefined" && (window as unknown as { adsbygoogle?: unknown[] }).adsbygoogle) {
        ((window as unknown as { adsbygoogle: unknown[] }).adsbygoogle).push({});
      }
    } catch {
      // adsbygoogle not loaded yet, no-op
    }
  }, [slotEnabled, deviceEnabled, publisherId]);

  if (!slotEnabled || !deviceEnabled || !publisherId) return null;

  return (
    <div ref={ref} className={`overflow-hidden text-center ${className}`} aria-label="Advertisement">
      <ins
        className="adsbygoogle"
        style={{ display: "block" }}
        data-ad-client={publisherId}
        data-ad-slot={adUnit || undefined}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </div>
  );
}
