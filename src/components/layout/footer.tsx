import Link from "next/link";
import { X } from "lucide-react";
import { LogoIcon } from "@/components/brand/logo-icon";
import { siteConfig } from "@/config/site";
import { InstagramGlyph, FacebookGlyph, LinkedinGlyph } from "./social-icons";
import { T, type MessagePath } from "@/components/i18n/t";

const columns: { headingPath: MessagePath; links: { labelPath: MessagePath; href: string }[] }[] = [
  {
    headingPath: "footer.companyHeading",
    links: [
      { labelPath: "footer.aboutLink", href: "/about" },
      { labelPath: "footer.careersLink", href: "/careers" },
      { labelPath: "footer.pressLink", href: "/press" },
    ],
  },
  {
    headingPath: "footer.supportHeading",
    links: [
      { labelPath: "footer.helpCenterLink", href: "/help" },
      { labelPath: "footer.safetyLink", href: "/help/safety" },
      { labelPath: "footer.cancellationLink", href: "/help/cancellation" },
      { labelPath: "footer.contactLink", href: "/contact" },
    ],
  },
  {
    headingPath: "footer.partnersHeading",
    links: [
      { labelPath: "footer.listPropertyLink", href: "/partner" },
      { labelPath: "footer.partnerHelpLink", href: "/partner/help" },
    ],
  },
  {
    headingPath: "footer.legalHeading",
    links: [
      { labelPath: "footer.privacyLink", href: "/legal/privacy" },
      { labelPath: "footer.termsLink", href: "/legal/terms" },
    ],
  },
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
              <T path="footer.tagline" />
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

          {columns.map((column, columnIndex) => (
            <div key={columnIndex}>
              {/* h2, not h3: the footer is a global component, so it can't
                  assume every page has its own h2 directly above it (e.g.
                  the search page's filter headings are hidden on mobile) —
                  using h3 there produced a real h1->h3 level skip. Footer
                  sections are top-level siblings of the page content, so h2
                  is the correct level regardless of what precedes them. */}
              <h2 className="text-sm font-semibold text-foreground">
                <T path={column.headingPath} />
              </h2>
              <ul className="mt-3 space-y-2">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                    >
                      <T path={link.labelPath} />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-border pt-6 text-sm text-muted-foreground sm:flex-row">
          <p>© {new Date().getFullYear()} VOVACATION. All rights reserved.</p>
          <p>
            <T path="footer.madeFor" />
          </p>
        </div>
      </div>
    </footer>
  );
}
