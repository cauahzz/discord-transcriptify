type AnsiStyle = { foreground?: number; background?: number; bold: boolean; underline: boolean };

const PLAIN: AnsiStyle = { foreground: undefined, background: undefined, bold: false, underline: false };

// only the codes the client draws; anything else is dropped
function applyCodes(style: AnsiStyle, codes: string): AnsiStyle {
  const next = { ...style };
  for (const code of (codes || '0').split(';').map(Number)) {
    if (code === 0) Object.assign(next, PLAIN);
    else if (code === 1) next.bold = true;
    else if (code === 4) next.underline = true;
    else if (code >= 30 && code <= 37) next.foreground = code;
    else if (code >= 40 && code <= 47) next.background = code;
  }
  return next;
}

function classesOf(style: AnsiStyle): string {
  return [
    style.foreground && `dmsg-ansi-${style.foreground}`,
    style.background && `dmsg-ansi-${style.background}`,
    style.bold && 'dmsg-ansi-bold',
    style.underline && 'dmsg-ansi-underline',
  ]
    .filter(Boolean)
    .join(' ');
}

/** Splits a code by the terminal colors that are written in it. */
export function parseAnsi(code: string): { text: string; className: string }[] {
  const segments: { text: string; className: string }[] = [];
  let style = PLAIN;
  let last = 0;

  // eslint-disable-next-line no-control-regex -- every ANSI sequence starts with ESC
  for (const match of code.matchAll(/\u001b\[([\d;]*)m/g)) {
    if (match.index > last) segments.push({ text: code.slice(last, match.index), className: classesOf(style) });
    style = applyCodes(style, match[1]);
    last = match.index + match[0].length;
  }
  if (last < code.length) segments.push({ text: code.slice(last), className: classesOf(style) });

  return segments;
}
