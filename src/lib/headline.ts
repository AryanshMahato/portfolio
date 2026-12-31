export interface HeadlineParts {
  lead: string;
  dim: string;
  node: string;
  tail: string;
}

/** Splits a headline into a bright lead (up to the first comma), a dim middle, the node phrase and the tail. */
export function splitHeadline(headline: string, phrase: string): HeadlineParts {
  const at = headline.indexOf(phrase);
  if (at < 0) throw new Error(`headline does not contain "${phrase}"`);
  const before = headline.slice(0, at);
  const comma = before.indexOf(",");
  const cut = comma < 0 ? 0 : comma + 1;
  return {
    lead: before.slice(0, cut),
    dim: before.slice(cut),
    node: phrase,
    tail: headline.slice(at + phrase.length),
  };
}
