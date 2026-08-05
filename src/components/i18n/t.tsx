"use client";

import { useTranslations } from "@/hooks/use-translations";
import type { Messages } from "@/lib/i18n";

// Builds the set of valid dot-paths through Messages, e.g. "nav.stays" —
// used instead of passing a selector function, since functions can't cross
// the Server Component -> Client Component boundary (only serializable
// props like strings can).
type NestedKeyOf<T> = T extends object
  ? { [K in keyof T & string]: T[K] extends string ? K : `${K}.${NestedKeyOf<T[K]>}` }[keyof T & string]
  : never;

export type MessagePath = NestedKeyOf<Messages>;

function getByPath(messages: Messages, path: string): string {
  const value = path.split(".").reduce<unknown>((obj, key) => {
    if (obj && typeof obj === "object" && key in obj) {
      return (obj as Record<string, unknown>)[key];
    }
    return undefined;
  }, messages);
  return typeof value === "string" ? value : path;
}

/** Renders a single translated string, by dot-path, inside an otherwise
 * server-rendered component (e.g. `<T path="nav.stays" />`). */
export function T({ path }: { path: MessagePath }) {
  const messages = useTranslations();
  return <>{getByPath(messages, path)}</>;
}
