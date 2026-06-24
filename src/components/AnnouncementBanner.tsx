import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { useSiteSettings } from "@/components/SiteSettingsProvider";

export function AnnouncementBanner() {
  const { settings } = useSiteSettings();
  const [dismissed, setDismissed] = useState(true); // start hidden, check after mount

  useEffect(() => {
    if (!settings.announcement.enabled || !settings.announcement.message) {
      setDismissed(true);
      return;
    }
    const key = `announcement-dismissed-${btoa(settings.announcement.message).slice(0, 16)}`;
    const wasDismissed = sessionStorage.getItem(key) === "1";
    setDismissed(wasDismissed);
  }, [settings.announcement.enabled, settings.announcement.message]);

  const dismiss = () => {
    const key = `announcement-dismissed-${btoa(settings.announcement.message).slice(0, 16)}`;
    sessionStorage.setItem(key, "1");
    setDismissed(true);
  };

  if (dismissed || !settings.announcement.enabled || !settings.announcement.message) {
    return null;
  }

  return (
    <div className="relative z-50 bg-primary text-primary-foreground">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-2 sm:px-6">
        <p className="flex-1 text-center text-sm font-medium">
          {settings.announcement.message}
        </p>
        <button
          onClick={dismiss}
          className="shrink-0 rounded p-0.5 opacity-80 hover:opacity-100"
          aria-label="Dismiss"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
