const SAFE_LINK_PROTOCOLS = new Set(['http:', 'https:', 'mailto:', 'discord:']);

/**
 * Whether an address can go in an `href`. A message can carry any scheme, `javascript:` included, and the parser
 * gives every address as it was typed.
 */
export function isSafeLinkTarget(target: unknown): target is string {
  if (typeof target !== 'string') return false;
  try {
    return SAFE_LINK_PROTOCOLS.has(new URL(target).protocol);
  } catch {
    return false;
  }
}

export type MaskedLink = { label: string; target: string; title?: string; end: number };

const ESCAPED = /\\([^0-9A-Za-z\s])/g;

// an expression for every character of an address is what makes a long one slow
function isSpace(source: string, at: number): boolean {
  const code = source.charCodeAt(at);
  return code < 0xa0 ? code === 0x20 || (code >= 0x09 && code <= 0x0d) : /\s/.test(source[at]);
}

function skipSpaces(source: string, at: number): number {
  while (at < source.length && isSpace(source, at)) at++;
  return at;
}

/** Which bracket closes each one that opens. Worked out once for a text, since a search from every bracket adds up. */
export function pairBrackets(source: string): Map<number, number> {
  const pairs = new Map<number, number>();
  const open: number[] = [];
  for (let i = 0; i < source.length; i++) {
    if (source[i] === '\\') i++;
    else if (source[i] === '[') open.push(i);
    else if (source[i] === ']' && open.length > 0) pairs.set(open.pop()!, i);
  }
  return pairs;
}

/** The end of an address: a space, or a parenthesis that none in it opened. */
function addressEnd(source: string, at: number): number {
  let depth = 0;
  let i = at;
  for (; i < source.length && !isSpace(source, i); i++) {
    if (source[i] === '\\') i++;
    else if (source[i] === '(') depth++;
    else if (source[i] === ')' && depth-- === 0) break;
  }
  return Math.min(i, source.length);
}

/**
 * Reads `[label](address "title")`, where the label goes from `at` to `labelEnd`. A scan and not an expression, which
 * a crafted message could stall.
 */
export function matchMaskedLink(source: string, at: number, labelEnd: number | undefined): MaskedLink | null {
  if (labelEnd === undefined || source[labelEnd + 1] !== '(') return null;

  const label = source.slice(at + 1, labelEnd);
  // a text that shows one address and opens another is how people get tricked, and the client refuses it
  if (label.trim() === '' || /https?:\/\//i.test(label)) return null;

  let i = skipSpaces(source, labelEnd + 2);
  const start = source[i] === '<' ? i + 1 : i;
  i = addressEnd(source, start);
  const target = source.slice(start, source[start - 1] === '<' && source[i - 1] === '>' ? i - 1 : i);
  if (target === '') return null;

  let title: string | undefined;
  const next = skipSpaces(source, i);
  if (next > i && (source[next] === '"' || source[next] === "'")) {
    const close = source.indexOf(source[next], next + 1);
    if (close === -1) return null;
    title = source.slice(next + 1, close);
    i = skipSpaces(source, close + 1);
  } else {
    i = next;
  }
  if (source[i] !== ')') return null;

  return { label, target: target.replace(ESCAPED, '$1'), title, end: i + 1 };
}
