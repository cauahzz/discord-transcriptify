import { matchEmoji } from './emoji.js';
import { matchMaskedLink, pairBrackets } from './links.js';
import type { GuildNavigationNode, HeadingNode, MarkdownMode, MarkdownNode, TimestampStyle } from './types.js';

type State = {
  mode: MarkdownMode;
  depth: number;
  /** whether the text being read starts a line, where headings, quotes and lists may be */
  atLineStart: boolean;
  inQuote: boolean;
  inList: boolean;
  inEmphasis: boolean;
  inLink: boolean;
};

/** The brackets of the text being read, paired the first time one shows up. */
type Brackets = () => Map<number, number>;

type Match = { nodes: MarkdownNode[]; end: number };

// deeper than anyone writes, and shallow enough for whoever walks the tree with a recursive function
const MAX_DEPTH = 32;

// the latest date a calendar of JavaScript has, in seconds
const LAST_DATE = 8.64e12;

const EM =
  /_((?:__|\\[\s\S]|[^\\_])+?)_\b|\*(?=\S)((?:\*\*|\\[\s\S]|\s+(?:\\[\s\S]|[^\s*\\]|\*\*)|[^\s*\\])+?)\*(?!\*)/y;
const STRONG = /\*\*((?:\\[\s\S]|[^\\])+?)\*\*(?!\*)/y;
const UNDERLINE = /__((?:\\[\s\S]|[^\\])+?)__(?!_)/y;
const STRIKETHROUGH = /~~([\s\S]+?)~~(?!_)/y;
const SPOILER = /\|\|([\s\S]+?)\|\|/y;
const ESCAPE = /\\([^0-9A-Za-z\s])/uy;
const SHRUG = '¯\\_(ツ)_/¯';

// the client leaves out the empty lines after a heading, and only there
const HEADING = /(#{1,3}) +([^ \n][^\n]*)(?:\n(?: *\n)*)?/y;
const SUBTEXT = /-# +([^ \n][^\n]*)\n?/y;
const QUOTE_TO_END = / *>>> /y;
const QUOTED_LINE = / *> ([^\n]*)(?:\n|$)/y;
const LIST_START = / *(?:[-*]|\d{1,10}\.) +\S/y;
const LIST_ITEM = /^( *)([-*]|\d{1,10}\.) +(?=\S)(.*)$/;
// an item this much deeper than the list belongs to a list inside it
const NESTED_INDENT = 2;

const CODE_LANGUAGE = /^([a-z0-9_+\-.#]+)\n/i;
// the spaces that only keep a mark of the code apart from the ones around it
const CODE_PADDING = /^ (?= *`)|(` *) $/g;

const URL_BARE = /https?:\/\/[^\s<]+[^<.,:;"')\]\s]/y;
const URL_ANGLE = /<([^: >]+:\/[^ >]+)>/y;
const USER = /<@!?(\d{17,20})>/y;
const ROLE = /<@&(\d{17,20})>/y;
const CHANNEL = /<#(\d{17,20})>/y;
const CUSTOM_EMOJI = /<(a)?:(\w{1,32}):(\d{1,21})>/y;
const TIMESTAMP = /<t:(-?\d{1,14})(?::([tTdDfFsSR]))?>/y;
const COMMAND_NAME = "[-_'\\p{L}\\p{N}\\p{sc=Deva}\\p{sc=Thai}]{1,32}";
const SLASH_COMMAND = new RegExp(`<\\/(${COMMAND_NAME}(?: ${COMMAND_NAME}){0,2}):(\\d{17,21})>`, 'uy');
const GUILD_NAVIGATION = /<(?:id|\d{17,20}):(?:(customize|browse|guide)|(linked-roles)(?::(\d{17,20}))?)>/y;

// the expressions are shared with whatever is parsed inside a match, so an end is counted from the match and never
// read from their `lastIndex`
function matchAt(expression: RegExp, source: string, at: number): RegExpExecArray | null {
  expression.lastIndex = at;
  return expression.exec(source);
}

function one(node: MarkdownNode, end: number): Match {
  return { nodes: [node], end };
}

function matchEmphasis(source: string, at: number, state: State): Match | null {
  const em = matchAt(EM, source, at);
  const strong = matchAt(STRONG, source, at);
  const underline = matchAt(UNDERLINE, source, at);
  // where more than one fits, the client takes the one that goes further
  const [best] = [em, strong, underline].filter((match) => match !== null).sort((a, b) => b[0].length - a[0].length);
  if (!best) return null;

  const end = at + best[0].length;
  if (best !== em) {
    return one({ type: best === strong ? 'strong' : 'underline', content: parse(best[1], state) }, end);
  }
  const content = parse(best[1] ?? best[2], { ...state, inEmphasis: true });
  return state.inEmphasis ? { nodes: content, end } : one({ type: 'em', content }, end);
}

function trimLines(text: string): string {
  let start = 0;
  let end = text.length;
  while (text[start] === '\n') start++;
  while (end > start && text[end - 1] === '\n') end--;
  return text.slice(start, end);
}

function matchCodeBlock(source: string, at: number): Match | null {
  if (!source.startsWith('```', at)) return null;
  const close = source.indexOf('```', at + 4);
  if (close === -1) return null;

  const body = source.slice(at + 3, close);
  const language = CODE_LANGUAGE.exec(body);
  const code = language ? trimLines(body.slice(language[0].length)) : '';
  // a word alone in the block is the code
  return code
    ? one({ type: 'codeBlock', language: language![1], content: code }, close + 3)
    : one({ type: 'codeBlock', language: '', content: trimLines(body) }, close + 3);
}

function matchInlineCode(source: string, at: number): Match {
  const markEnd = (from: number) => {
    while (source[from] === '`') from++;
    return from;
  };

  const opening = markEnd(at) - at;
  // where the first closing mark of each length starts
  const closings = new Map<number, number>();
  for (let i = source.indexOf('`', at + opening); i !== -1 && !closings.has(opening);) {
    const end = markEnd(i);
    if (!closings.has(end - i)) closings.set(end - i, i);
    i = source.indexOf('`', end);
  }

  // when no mark is as long as this one, the first ones of it are code
  for (let length = opening; length > 0; length--) {
    const close = closings.get(length);
    if (close === undefined) continue;
    const content = source.slice(at + length, close).replace(CODE_PADDING, '$1');
    return one({ type: 'inlineCode', content }, close + length);
  }
  // no mark further into this one can close either
  return one({ type: 'text', content: source.slice(at, at + opening) }, at + opening);
}

function matchAngle(source: string, at: number, state: State): Match | null {
  const user = matchAt(USER, source, at);
  if (user) return one({ type: 'user', id: user[1] }, at + user[0].length);

  const role = matchAt(ROLE, source, at);
  if (role) return one({ type: 'role', id: role[1] }, at + role[0].length);

  const channel = matchAt(CHANNEL, source, at);
  if (channel) return one({ type: 'channel', id: channel[1] }, at + channel[0].length);

  const timestamp = matchAt(TIMESTAMP, source, at);
  if (timestamp) {
    const seconds = Number(timestamp[1]);
    if (Math.abs(seconds) > LAST_DATE) return null;
    const format = timestamp[2] as TimestampStyle | undefined;
    return one({ type: 'timestamp', timestamp: seconds, ...(format && { format }) }, at + timestamp[0].length);
  }

  const command = matchAt(SLASH_COMMAND, source, at);
  if (command) return one({ type: 'slashCommand', id: command[2], fullName: command[1] }, at + command[0].length);

  const navigation = matchAt(GUILD_NAVIGATION, source, at);
  if (navigation) {
    const [, page, linkedRoles, roleId] = navigation;
    const name = (page ?? linkedRoles) as GuildNavigationNode['navigation'];
    return one({ type: 'guildNavigation', navigation: name, ...(roleId && { roleId }) }, at + navigation[0].length);
  }

  const address = state.inLink ? null : matchAt(URL_ANGLE, source, at);
  if (!address) return null;
  const content: MarkdownNode[] = [{ type: 'text', content: address[1] }];
  return one({ type: 'link', target: address[1], content, form: 'angle' }, at + address[0].length);
}

function matchBareUrl(source: string, at: number): Match | null {
  const match = matchAt(URL_BARE, source, at);
  if (!match) return null;
  // the text of a masked link that was refused, which ends before the address it hid
  const target = match[0].split('](')[0];
  return one({ type: 'link', target, content: [{ type: 'text', content: target }], form: 'bare' }, at + target.length);
}

/** What only counts at the start of a line. */
function matchBlock(source: string, at: number, state: State): Match | null {
  if (!state.inQuote) {
    const inside: State = { ...state, inQuote: true, atLineStart: true };
    const toEnd = matchAt(QUOTE_TO_END, source, at);
    if (toEnd) {
      return one({ type: 'blockQuote', content: parse(source.slice(at + toEnd[0].length), inside) }, source.length);
    }

    const lines: string[] = [];
    let end = at;
    while (end < source.length) {
      const line = matchAt(QUOTED_LINE, source, end);
      if (!line) break;
      lines.push(line[1]);
      end += line[0].length;
    }
    if (lines.length > 0) return one({ type: 'blockQuote', content: parse(lines.join('\n'), inside) }, end);
  }

  if (!state.inList) {
    // what follows the mark starts a line as well: "-# - a" is how bots write a small list
    const heading = matchAt(HEADING, source, at);
    if (heading) {
      const level = heading[1].length as HeadingNode['level'];
      return one({ type: 'heading', level, content: parse(heading[2], state) }, at + heading[0].length);
    }

    const subtext = matchAt(SUBTEXT, source, at);
    if (subtext) {
      return one({ type: 'subtext', content: parse(subtext[1], state) }, at + subtext[0].length);
    }
  }

  return state.mode === 'message' && matchAt(LIST_START, source, at) ? matchList(source, at, state) : null;
}

/** A list as the client reads it: the first bullet decides the kind, and a number after it only counts on. */
function matchList(source: string, at: number, state: State): Match {
  const lines: string[] = [];
  let end = at;
  while (end < source.length) {
    const lineEnd = source.indexOf('\n', end);
    const line = source.slice(end, lineEnd === -1 ? source.length : lineEnd);
    // an indented line goes on with the item above it
    if (!LIST_ITEM.test(line) && !(lines.length > 0 && /^ +\S/.test(line))) break;
    lines.push(line);
    end = lineEnd === -1 ? source.length : lineEnd + 1;
  }

  const [, indent, bullet] = LIST_ITEM.exec(lines[0])!;
  const items: string[][] = [];
  for (const line of lines) {
    const item = LIST_ITEM.exec(line);
    if (!item) items[items.length - 1].push(line.trimStart());
    else if (items.length > 0 && item[1].length >= indent.length + NESTED_INDENT) items[items.length - 1].push(line);
    else items.push([item[3]]);
  }

  const ordered = bullet.length > 1;
  const inside: State = { ...state, inList: true, atLineStart: true };
  return one(
    {
      type: 'list',
      ordered,
      start: ordered ? Number.parseInt(bullet, 10) : null,
      items: items.map((item) => parse(item.join('\n'), inside)),
    },
    end
  );
}

function matchWrapper(
  type: 'strikethrough' | 'spoiler',
  expression: RegExp,
  source: string,
  at: number,
  state: State
): Match | null {
  const match = matchAt(expression, source, at);
  return match && one({ type, content: parse(match[1], state) }, at + match[0].length);
}

/** What starts at `at`, by the only rules its first character can belong to. */
function matchInline(source: string, at: number, state: State, brackets: Brackets): Match | null {
  const isTitle = state.mode === 'title';

  switch (source[at]) {
    case '\n':
      return one({ type: 'br' }, at + 1);

    case '\\': {
      const emoji = at + 1 < source.length ? matchEmoji(source, at + 1) : null;
      if (emoji) return one({ type: 'text', content: emoji }, at + 1 + emoji.length);
      const escaped = matchAt(ESCAPE, source, at);
      return escaped && one({ type: 'text', content: escaped[1] }, at + escaped[0].length);
    }

    case '¯':
      return source.startsWith(SHRUG, at) ? one({ type: 'text', content: SHRUG }, at + SHRUG.length) : null;

    case '`':
      return (isTitle ? null : matchCodeBlock(source, at)) ?? matchInlineCode(source, at);

    case '_':
      return matchEmphasis(source, at, state);

    case '~':
      return matchWrapper('strikethrough', STRIKETHROUGH, source, at, state);

    case '|':
      return matchWrapper('spoiler', SPOILER, source, at, state);

    case '@': {
      const type = (['everyone', 'here'] as const).find((name) => source.startsWith(name, at + 1));
      return type && !isTitle ? one({ type }, at + 1 + type.length) : null;
    }

    case 'h':
      return isTitle || state.inLink ? null : matchBareUrl(source, at);

    case '[': {
      if (state.mode !== 'message' || state.inLink) return null;
      const link = matchMaskedLink(source, at, brackets().get(at));
      if (!link) return null;
      const content = parse(link.label, { ...state, inLink: true, atLineStart: false });
      const { target, title, end } = link;
      return one({ type: 'link', target, ...(title && { title }), content, form: 'masked' }, end);
    }

    case '<': {
      const custom = matchAt(CUSTOM_EMOJI, source, at);
      if (custom) {
        const [, animated, name, id] = custom;
        return one({ type: 'customEmoji', id, name, animated: animated === 'a' }, at + custom[0].length);
      }
      return isTitle ? null : matchAngle(source, at, state);
    }

    default: {
      const emoji = matchEmoji(source, at);
      if (emoji) return one({ type: 'unicodeEmoji', name: emoji }, at + emoji.length);
      return source[at] === '*' ? matchEmphasis(source, at, state) : null;
    }
  }
}

function parse(source: string, outer: State): MarkdownNode[] {
  if (source === '') return [];
  if (outer.depth >= MAX_DEPTH) return [{ type: 'text', content: source }];

  const nodes: MarkdownNode[] = [];
  let text = '';
  const flush = () => {
    if (text !== '') nodes.push({ type: 'text', content: text });
    text = '';
  };

  let pairs: Map<number, number> | undefined;
  const brackets = () => (pairs ??= pairBrackets(source));

  let at = 0;
  while (at < source.length) {
    const atLineStart = at === 0 ? outer.atLineStart : source[at - 1] === '\n';
    const state: State = { ...outer, depth: outer.depth + 1, atLineStart };
    const match =
      (atLineStart && state.mode !== 'title' && matchBlock(source, at, state)) ||
      matchInline(source, at, state, brackets);
    if (!match) {
      text += source[at++];
      continue;
    }

    for (const node of match.nodes) {
      if (node.type === 'text') {
        text += node.content;
      } else {
        flush();
        nodes.push(node);
      }
    }
    at = match.end;
  }
  flush();
  return nodes;
}

/**
 * Reads the markdown of Discord. It never throws: what is no markdown, or is nested deeper than anyone writes, is
 * text.
 */
export function parseMarkdown(source: string, mode: MarkdownMode = 'message'): MarkdownNode[] {
  // the client does the same before it reads anything
  const text = source.replace(/\r\n?/g, '\n').replace(/\t/g, '    ');
  return parse(text, {
    mode,
    depth: 0,
    atLineStart: true,
    inQuote: false,
    inList: false,
    inEmphasis: false,
    inLink: false,
  });
}
