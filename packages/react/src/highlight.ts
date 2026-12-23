import hljs from 'highlight.js';
import type { Highlight } from './types.js';

// some languages take a time that grows with the square of a line, and whoever draws the code waits for it
const MAX_LINE_LENGTH = 400;

function hasLongLine(code: string): boolean {
  return code.split('\n').some((line) => line.length > MAX_LINE_LENGTH);
}

/**
 * The colors of the client, by the library it uses. A language that is not known stays plain, as it does there, and so
 * does code with a very long line.
 */
export const highlight: Highlight = (code, language) =>
  hljs.getLanguage(language) && !hasLongLine(code) ? hljs.highlight(code, { language }).value : null;
