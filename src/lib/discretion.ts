export const DISCRETION_PHRASES = [
  "open to work",
  "open to opportunities",
  "open to new",
  "available for",
  "i'm available",
  "seeking",
  "looking for",
  "hiring",
  "hire me",
] as const;

export function findDiscretionLeaks(text: string): string[] {
  const normalized = text.toLowerCase().replace(/[‘’]/g, "'");
  return DISCRETION_PHRASES.filter((phrase) => normalized.includes(phrase));
}
