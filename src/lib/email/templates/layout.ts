import { siteConfig } from "@/config/site";

const BRAND_COLOR = "#0f6e73";

/**
 * Shared table-based layout every template renders its body into — the
 * only markup pattern that reliably renders consistently across email
 * clients (Outlook in particular ignores most modern CSS, hence tables and
 * inline styles instead of flex/grid). Single 600px column, so it's
 * responsive by simply never being wider than a phone screen.
 */
export function renderEmailLayout(options: { previewText: string; bodyHtml: string }): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${siteConfig.name}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f2f5f6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
    <span style="display:none;font-size:1px;color:#f2f5f6;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;">${options.previewText}</span>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f2f5f6;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background-color:#ffffff;border-radius:12px;overflow:hidden;">
            <tr>
              <td style="background-color:${BRAND_COLOR};padding:24px 32px;">
                <span style="color:#ffffff;font-size:20px;font-weight:700;font-family:Georgia,serif;">${siteConfig.name}</span>
              </td>
            </tr>
            <tr>
              <td style="padding:32px;color:#131f28;font-size:15px;line-height:1.6;">
                ${options.bodyHtml}
              </td>
            </tr>
            <tr>
              <td style="padding:20px 32px;border-top:1px solid #e5e5e5;color:#7a8a97;font-size:12px;">
                ${siteConfig.name} &middot; ${siteConfig.tagline}
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export function renderEmailButton(label: string, url: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px 0;">
    <tr>
      <td style="border-radius:8px;background-color:${BRAND_COLOR};">
        <a href="${url}" style="display:inline-block;padding:12px 24px;color:#ffffff;font-weight:600;text-decoration:none;font-size:15px;">${label}</a>
      </td>
    </tr>
  </table>`;
}
