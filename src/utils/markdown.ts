import { rules, rulesExtended } from 'discord-markdown-parser';
import SimpleMarkdown, { type Capture, type Parser, type SingleASTNode, type State } from 'simple-markdown';

// the rules this file touches, loosely typed because the parser package bundles its own copy of simple-markdown
type Rule = {
  order: number;
  match: (source: string, state: State, previous: string) => Capture | null;
  parse: (capture: Capture, parse: Parser, state: State) => unknown;
};
type Rules = Record<string, Rule>;

const LIST_ITEM = /^( *)([-*]|\d{1,10}\.) +(?=\S)(.*)$/;
// an item this much deeper than the list belongs to a list inside it
const NESTED_INDENT = 2;

function atLineStart(previous: string) {
  return previous === '' || previous.endsWith('\n');
}

/** The lines from the start of `source` that make up a list: its items, and the indented lines that continue them. */
function matchList(source: string): string | null {
  if (!LIST_ITEM.test(source.slice(0, (source.indexOf('\n') + 1 || source.length + 1) - 1))) return null;
  let end = 0;
  for (const line of source.split('\n')) {
    if (!LIST_ITEM.test(line) && !(end > 0 && /^ +\S/.test(line))) break;
    end += line.length + 1;
  }
  return source.slice(0, end);
}

// lists as the client reads them: the first bullet decides the kind, and a number after it only counts on
const list: Rule = {
  order: SimpleMarkdown.defaultRules.list.order,
  match: (source, _state, previous) => {
    const block = atLineStart(previous) ? matchList(source) : null;
    // the rules for headings and subtext look at the last group to know whether a line starts
    return block === null ? null : [block, block.endsWith('\n') ? '\n' : ''];
  },
  parse: ([block], parse, state) => {
    const lines = block.replace(/\n$/, '').split('\n');
    const [, indent, bullet] = LIST_ITEM.exec(lines[0])!;
    const items: string[][] = [];
    for (const line of lines) {
      const item = LIST_ITEM.exec(line);
      if (!item) items[items.length - 1].push(line.trimStart());
      else if (items.length > 0 && item[1].length >= indent.length + NESTED_INDENT) items[items.length - 1].push(line);
      else items.push([item[3]]);
    }
    return {
      type: 'list',
      ordered: bullet.length > 1,
      start: Number.parseInt(bullet, 10),
      items: items.map((item) => parse(item.join('\n'), { ...state, prevCapture: null, inList: true })),
    };
  },
};

// the package only takes the id of a server where Discord writes the word "id"
const guildNavigation: Rule = {
  order: rules.guildNavigation.order,
  match: (source) => /^<(?:id|\d{17,20}):(?:(customize|browse|guide)|(linked-roles)(?::(\d{17,20}))?)>/.exec(source),
  parse: ([, page, linkedRoles, roleId]) => ({ navigation: page ?? linkedRoles, roleId: roleId ?? null }),
};

// the package wants two letters in the name of an emoji, and some servers call theirs "_"
const emoji: Rule = {
  ...(rules.emoji as unknown as Rule),
  match: (source) => /^<(a)?:(\w+):(\d+)>/.exec(source),
};

const baseTwemoji = rules.twemoji as unknown as Rule;

// the package leaves the variation selector of some emoji behind, and draws it as an emoji of its own
const twemoji: Rule = {
  ...baseTwemoji,
  match: (source, state, previous) => {
    const eyeInBubble = /^\u{1F441}\uFE0F?\u200D\u{1F5E8}\uFE0F?/u.exec(source);
    if (eyeInBubble) return eyeInBubble;
    const emoji = baseTwemoji.match(source, state, previous);
    // a selector after something that is no emoji is invisible, not an image without a name
    if (emoji?.[0] === '\uFE0F') return null;
    return emoji && source.startsWith('\uFE0F', emoji[0].length) ? [emoji[0] + '\uFE0F'] : emoji;
  },
};

function withDiscordRules(base: Rules, extra: Rules = {}): Rules {
  const outsideLists = (rule: Rule): Rule => ({
    ...rule,
    match: (source, state, previous) => (state.inList ? null : rule.match(source, state, previous)),
  });
  return {
    ...base,
    ...extra,
    guildNavigation,
    emoji,
    twemoji,
    heading: outsideLists(base.heading),
    subtext: outsideLists(base.subtext),
    blockQuote: {
      ...base.blockQuote,
      // what is quoted starts a line of its own
      parse: (capture, parse, state) => base.blockQuote.parse(capture, parse, { ...state, prevCapture: null }),
    },
  };
}

const parseExtended = SimpleMarkdown.parserFor(withDiscordRules(rulesExtended as unknown as Rules, { list }) as never);
// a reply preview is one line, where the client keeps the bullets as they were typed
const parsePreview = SimpleMarkdown.parserFor(withDiscordRules(rules as unknown as Rules) as never);

// in the title of an embed and the name of a field the client only reads styles and emojis, and nothing that is a block or a link
const TITLE_RULES = [
  'escape',
  'em',
  'strong',
  'underline',
  'strikethrough',
  'inlineCode',
  'spoiler',
  'emoji',
  'twemoji',
  'emoticon',
  'br',
  'text',
];
const parseTitle = SimpleMarkdown.parserFor(
  Object.fromEntries(
    Object.entries(withDiscordRules(rules as unknown as Rules)).filter(([name]) => TITLE_RULES.includes(name))
  ) as never
);

const PARSERS = { full: parseExtended, preview: parsePreview, title: parseTitle };

/** Throws on some input, such as `</:id>` with no command name. */
export function parseMarkdown(content: string, as: keyof typeof PARSERS = 'full'): SingleASTNode[] {
  return PARSERS[as](content, { inline: true });
}
