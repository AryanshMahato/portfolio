const EM_DASH = "\u2014";

export function findEmDashes(text: string): number {
  return text.split(EM_DASH).length - 1;
}

export function collectStrings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(collectStrings);
  if (value !== null && typeof value === "object") {
    return Object.values(value).flatMap(collectStrings);
  }
  return [];
}
