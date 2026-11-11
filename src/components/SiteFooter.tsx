import { Link } from "@tanstack/react-router";
import { useSiteSettings } from "@/components/SiteSettingsProvider";
import { AdSlot } from "@/components/AdSlot";

export function SiteFooter() {
  const { settings } = useSiteSettings();
  return (
    <footer className="mt-12 border-t border-border/70 bg-card/35">
      <AdSlot slot="footer" className="border-b border-border/60 py-2" />
      <div className="mx-auto max-w-6xl px-5 py-12 sm:px-8">
        <div className="grid gap-10 sm:grid-cols-[1.3fr_1fr_1fr]">
          <div>
            <p className="font-semibold tracking-tight">{settings.brand.name}</p>
            <p className="mt-2 max-w-xs text-sm leading-6 text-muted-foreground">{settings.brand.tagline}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">
              Product
            </p>
            <ul className="mt-2 space-y-1 text-sm">
              <li><Link to="/" className="hover:underline">Home</Link></li>
              <li><Link to="/services" className="hover:underline">Services</Link></li>
              <li><Link to="/build/sections" className="hover:underline">Build Resume</Link></li>
              <li><Link to="/resources" className="hover:underline">Resources</Link></li>
              <li><Link to="/faq" className="hover:underline">FAQ</Link></li>
            </ul>
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">
              Legal
            </p>
            <ul className="mt-2 space-y-1 text-sm">
              <li><Link to="/about" className="hover:underline">About</Link></li>
              <li><Link to="/contact" className="hover:underline">Contact</Link></li>
              <li><Link to="/privacy" className="hover:underline">Privacy</Link></li>
              <li><Link to="/terms" className="hover:underline">Terms</Link></li>
              <li><Link to="/disclaimer" className="hover:underline">Disclaimer</Link></li>
            </ul>
          </div>
        </div>
        <p className="mt-10 border-t border-border/60 pt-6 text-xs text-muted-foreground">
          © {new Date().getFullYear()} {settings.brand.name}. All rights reserved.
        </p>
      </div>
    </footer>
  );
}