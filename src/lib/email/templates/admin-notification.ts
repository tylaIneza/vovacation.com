import { renderEmailLayout, renderEmailButton } from "@/lib/email/templates/layout";

export interface AdminNotificationProps {
  title: string;
  message: string;
  actionUrl?: string;
  actionLabel?: string;
}

export function adminNotificationEmail(props: AdminNotificationProps) {
  const subject = props.title;

  const bodyHtml = `
    <p style="margin:0 0 16px;font-weight:600;">${props.title}</p>
    <p style="margin:0 0 16px;">${props.message}</p>
    ${props.actionUrl ? renderEmailButton(props.actionLabel ?? "View", props.actionUrl) : ""}
  `;

  const text = [props.title, "", props.message, props.actionUrl ? `\n${props.actionLabel ?? "View"}: ${props.actionUrl}` : ""]
    .filter(Boolean)
    .join("\n");

  return { subject, html: renderEmailLayout({ previewText: subject, bodyHtml }), text };
}
