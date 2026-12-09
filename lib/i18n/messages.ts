export type Messages = Readonly<Record<string, string>>;

export const LABEL_ATTRIBUTES = ["aria-label", "aria-description", "title", "placeholder", "alt"] as const;

export function messageKey(text: string) {
  return text.trim().replace(/\s+/g, " ");
}

export function translateLabel(messages: Messages, original: string) {
  const key = messageKey(original);
  if (!Object.hasOwn(messages, key)) return original;
  return original.replace(/\S(?:[\s\S]*\S)?/, () => messages[key]);
}
