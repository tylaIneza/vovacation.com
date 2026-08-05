import enMessages, { type Messages } from "./messages/en";

export type { Messages };

// One dynamic import per language code keeps unused languages out of the
// client bundle. Falls back to English for any code without a file yet
// (or if a chunk fails to load) rather than throwing.
export async function loadMessages(code: string): Promise<Messages> {
  if (code === "en") return enMessages;

  try {
    const mod = (await import(`./messages/${code}`)) as unknown as { default: Messages };
    return mod.default;
  } catch {
    return enMessages;
  }
}

export { enMessages };
