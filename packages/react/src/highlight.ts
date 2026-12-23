import hljs from 'highlight.js';
import type { Highlight } from './types.js';

/** The colors of the client, by the library it uses. A language that is not known stays plain, as it does there. */
export const highlight: Highlight = (code, language) =>
  hljs.getLanguage(language) ? hljs.highlight(code, { language }).value : null;
