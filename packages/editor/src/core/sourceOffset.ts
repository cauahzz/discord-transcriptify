// what is skipped at once in the source: the address of a link, at most
const REACH = 200;

/**
 * Where someone who clicked on a drawn text is in its source. The drawn text is the source without its marks, so each
 * of its letters is looked for in order; one that is not there, as in the name of a mention, is passed over.
 * @param before - the drawn text before the click
 */
export function sourceOffset(source: string, before: string): number {
  let offset = 0;
  for (const letter of before) {
    if (/\s/.test(letter)) {
      // a break may be drawn as one, or not be there at all
      if (/\s/.test(source[offset] ?? '')) offset++;
      continue;
    }
    const found = source.indexOf(letter, offset);
    if (found >= 0 && found - offset <= REACH) offset = found + letter.length;
  }
  return offset;
}
