import Link from "next/link";
import { X } from "lucide-react";
import { LogoIcon } from "@/components/brand/logo-icon";
import { siteConfig } from "@/config/site";
import { InstagramGlyph, FacebookGlyph, LinkedinGlyph } from "./social-icons";

const columns = [
  { title: "Company", links: siteConfig.footerLinks.company },
  { title: "Support", links: siteConfig.footerLinks.support },
  { title: "Partners", links: siteConfig.footerLinks.partners },
  { title: "Legal", links: siteConfig.footerLinks.legal },
];

const SOCIAL_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  Instagram: InstagramGlyph,
  Facebook: FacebookGlyph,
  X: X,
  LinkedIn: LinkedinGlyph,
};

export function Footer() {
  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-6">
          <div className="col-span-2">
            <div className="flex items-center gap-2">
              <LogoIcon className="h-8 w-8" />
              <span className="font-display text-lg font-bold">vovacation</span>
            </div>
            <p className="mt-3 max-w-xs text-sm text-muted-foreground">
              {siteConfig.tagline} Premium stays, honest prices, worldwide.
            </p>
            <div className="mt-4 flex items-center gap-3">
              {siteConfig.social.map((item) => {
                const Icon = SOCIAL_ICONS[item.label];
                return (
                  <a
                    key={item.label}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={item.label}
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-muted text-muted-foreground transition-colors hover:bg-primary-50 hover:text-primary"
                  >
                    {Icon ? <Icon className="h-4 w-4" /> : null}
                  </a>
                );
              })}
            </div>
          </div>

          {columns.map((column) => (
            <div key={column.title}>
              <h3 className="text-sm font-semibold text-foreground">{column.title}</h3>
              <ul className="mt-3 space-y-2">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-sm text-muted-foreground hover:text-foreground"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-border pt-6 text-sm text-muted-foreground sm:flex-row">
          <p>© {new Date().getFullYear()} VOVACATION. All rights reserved.</p>
          <p>Made for travelers, everywhere.</p>
        </div>
      </div>
    </footer>
  );
}
