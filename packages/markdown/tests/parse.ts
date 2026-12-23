import { EMOJI_NAMES } from '../../../src/static/emojiNames';
// by its own name, so what is tested is what the package exports once built
import { isSafeLinkTarget, parseMarkdown, type MarkdownMode, type MarkdownNode } from 'discord-message-markdown';

let failures = 0;

function check(name: string, actual: unknown, expected: unknown) {
  const ok = actual === expected;
  if (!ok) failures++;
  console.log(`${ok ? '  ok  ' : ' FAIL '} ${name}`);
  if (!ok) console.log(`        expected ${JSON.stringify(expected)}\n        received ${JSON.stringify(actual)}`);
}

/** The tree in one line: `strong[a em[b]]`, with `/` for a line break. */
function shape(nodes: MarkdownNode[]): string {
  return nodes
    .map((node) => {
      switch (node.type) {
        case 'text':
          return node.content;
        case 'br':
          return '/';
        case 'list':
          return `${node.ordered ? `ol${node.start}` : 'ul'}(${node.items.map((item) => `<${shape(item)}>`).join('')})`;
        case 'heading':
          return `h${node.level}[${shape(node.content)}]`;
        case 'inlineCode':
          return `code[${node.content}]`;
        case 'codeBlock':
          return `block:${node.language}[${node.content}]`;
        case 'link':
          return `${node.form}(${node.target})[${shape(node.content)}]`;
        case 'customEmoji':
          return `{${node.animated ? 'a:' : ''}${node.name}:${node.id}}`;
        case 'unicodeEmoji':
          return `{${node.name}}`;
        case 'timestamp':
          return `{t:${node.timestamp}:${node.format ?? ''}}`;
        case 'user':
        case 'role':
        case 'channel':
          return `{${node.type}:${node.id}}`;
        case 'everyone':
        case 'here':
          return `{${node.type}}`;
        case 'slashCommand':
          return `{/${node.fullName}:${node.id}}`;
        case 'guildNavigation':
          return `{${node.navigation}${node.roleId ? `:${node.roleId}` : ''}}`;
        case 'strong':
        case 'em':
        case 'underline':
        case 'strikethrough':
        case 'spoiler':
        case 'blockQuote':
        case 'subtext':
          return `${node.type}[${shape(node.content)}]`;
      }
    })
    .join('');
}

const read = (source: string, mode?: MarkdownMode) => shape(parseMarkdown(source, mode));
const reads = (name: string, source: string, expected: string, mode?: MarkdownMode) =>
  check(name, read(source, mode), expected);

const ID = '123456789012345678';

console.log('\n== styles ==');
reads(
  'bold, italic, underline and strikethrough',
  '**a** *b* _c_ __d__ ~~e~~',
  'strong[a] em[b] em[c] underline[d] strikethrough[e]'
);
reads('one inside the other', '**a *b* c**', 'strong[a em[b] c]');
reads('three marks are italic around bold', '***x***', 'em[strong[x]]');
reads('three underscores are italic around underline', '___x___', 'em[underline[x]]');
reads('the style that goes further holds the other', '***a** b* ***a* b**', 'em[strong[a] b] strong[em[a] b]');
reads('italic inside italic adds nothing', '*a _b_ c*', 'em[a b c]');
reads('an underscore inside a word is text', 'snake_case_name', 'snake_case_name');
reads('a star with spaces around is text', '2 * 3 * 4', '2 * 3 * 4');
reads('a mark that never closes is text', '**a', '**a');
reads('crossed marks lose no character', '**a *b** c*', 'strong[a *b] c*');
reads('a style goes over lines', '**a\nb**', 'strong[a/b]');
reads('a spoiler with a style in it', '||a **b**||', 'spoiler[a strong[b]]');
check('neighbouring texts are one node', parseMarkdown('a_b-c.d').length, 1);
check('no text is no node', parseMarkdown('').length, 0);

console.log('\n== code ==');
reads('styles do not work in code', '`a**b**`', 'code[a**b**]');
reads('two marks hold one', '``a`b``', 'code[a`b]');
reads('the space that keeps a mark apart goes away', '`` `a` ``', 'code[`a`]');
reads('a block with a language', '```js\nx = 1\n```', 'block:js[x = 1]');
reads('a block in one line', '```x```', 'block:[x]');
reads('a language alone is the code', '```js\n```', 'block:[js]');
reads('blank lines around the code go away', '```\n\na\n\nb\n\n```', 'block:[a\n\nb]');
reads('the first words are code when a space follows', '```a b\nc```', 'block:[a b\nc]');
reads('a block that never closes is text', '```js\nx', '```js/x');
reads('a block with nothing in it is text', '``````', '``````');
reads('a list in a block is code', '```\n- a\n```', 'block:[- a]');

console.log('\n== escapes ==');
reads('an escaped mark is text', '\\*a\\*', '*a*');
reads('an escaped emoji is text, whole', '\\📂 \\👨‍👩‍👧 \\❤️', '📂 👨‍👩‍👧 ❤️');
reads('a backslash before a letter stays', 'C:\\dir', 'C:\\dir');
reads('the shrug keeps its arm', '¯\\_(ツ)_/¯', '¯\\_(ツ)_/¯');

console.log('\n== blocks ==');
reads('headings', '# a\n## b\n### c\n#### d', 'h1[a]h2[b]h3[c]#### d');
reads('the empty lines after a heading', '# a\n\n \nb\n\nc', 'h1[a]b//c');
reads('the spaces of the line after a heading', '# a\n\n  b', 'h1[a]  b');
reads('a heading needs the space and the start of a line', '#a\nb # c', '#a/b # c');
reads('small text', 'a\n-# b\nc', 'a/subtext[b]c');
reads('lines quoted one after the other are one quote', '> a\n> b\nc', 'blockQuote[a/b]c');
reads('a blank line at the end of a quote', '> a\n> \nb', 'blockQuote[a/]b');
reads('a quote to the end', '>>> a\nb', 'blockQuote[a/b]');
reads('what is quoted starts a line', '> # a\n> - b', 'blockQuote[h1[a]ul(<b>)]');
reads(
  'small text and headings may hold a list',
  '-# - a\n-# - b\n# - c',
  'subtext[ul(<a>)]subtext[ul(<b>)]h1[ul(<c>)]'
);
reads('every kind of line end, and a tab', 'a\r\n# b\r-\tc', 'a/h1[b]ul(<c>)');
reads('a heading right after a quote', '> a\n### b\n> c', 'blockQuote[a]h3[b]blockQuote[c]');
reads('there is no quote in a quote', '> > a', 'blockQuote[> a]');
reads('a mark in the middle of a line is text', 'a > b', 'a > b');
reads('blank lines stay', 'a\n\nb', 'a//b');

console.log('\n== lists ==');
// the shape of every case below was read from the client
reads('the first bullet decides the kind', 'a\n- b\n  - c\n1. d', 'a/ul(<b/ul(<c>)><d>)');
reads('a numbered list keeps its start', '3. a\n4. b\n   - c\n   1. d\n99. e', 'ol3(<a><b/ul(<c><d>)><e>)');
reads('a blank line ends it', '* a\n\n* b\nc', 'ul(<a>)/ul(<b>)c');
reads('an indented line continues an item', '- a\n  b\nc', 'ul(<a/b>)c');
reads('a dash in a line, or without a space, is text', 'a - b\n-c\n-  d', 'a - b/-c/ul(<d>)');
reads('one space is not enough to nest', '- a\n - b\n  - c\n    - d', 'ul(<a><b/ul(<c/ul(<d>)>)>)');
reads('a heading in an item stays text', '- # a\n- > b\n-# c\n- d', 'ul(<# a><blockQuote[b]>)subtext[c]ul(<d>)');
reads('a list in a quote', '> - a\n> - b\n10. c', 'blockQuote[ul(<a><b>)]ol10(<c>)');

console.log('\n== links ==');
reads('an address', 'see https://a.b/x_y_z.', 'see bare(https://a.b/x_y_z)[https://a.b/x_y_z].');
reads('an address in angle brackets', '<https://a.b>', 'angle(https://a.b)[https://a.b]');
reads('a masked link', '[t **u**](https://a.b)', 'masked(https://a.b)[t strong[u]]');
reads('with the address in angle brackets', '[t](<https://a.b/c d>)', '[t](<bare(https://a.b/c)[https://a.b/c] d>)');
reads('with brackets in the text', '[[1]](https://a.b)', 'masked(https://a.b)[[1]]');
reads('with parentheses in the address', '[t](https://a.b/c_(d))', 'masked(https://a.b/c_(d))[t]');
const titled = parseMarkdown('[t](<https://a.b> "hint")')[0];
check('and a title', titled.type === 'link' && titled.title, 'hint');
reads('a text in brackets before one is text', '[a] [b](https://a.b)', '[a] masked(https://a.b)[b]');
reads('a link without a text or an address is text', '[](x) [a]()', '[](x) [a]()');
reads(
  'one that shows another address is no link',
  '[https://a.b](https://c.d)',
  '[bare(https://a.b)[https://a.b]](bare(https://c.d)[https://c.d])'
);
check(
  'the address is given as written, and has its own check',
  [
    read('[t](javascript:alert)'),
    isSafeLinkTarget('javascript:alert'),
    isSafeLinkTarget('https://a.b'),
    isSafeLinkTarget('discord://a'),
    isSafeLinkTarget('/a'),
    isSafeLinkTarget(undefined),
  ].join(),
  'masked(javascript:alert)[t],false,true,true,false,false'
);

console.log('\n== mentions ==');
reads(
  'people, roles and channels',
  `<@${ID}> <@!${ID}> <@&${ID}> <#${ID}>`,
  `{user:${ID}} {user:${ID}} {role:${ID}} {channel:${ID}}`
);
reads('everyone and here', '@everyone @here @someone', '{everyone} {here} @someone');
reads('an id that is too short is text', '<@1>', '<@1>');
reads('commands', `</ping:${ID}> </admin users ban:${ID}>`, `{/ping:${ID}} {/admin users ban:${ID}}`);
reads('a command without a name is text', `a </:${ID}> b`, `a </:${ID}> b`);
reads(
  'pages of the server',
  '<id:customize> <id:browse> <id:guide> <id:linked-roles>',
  '{customize} {browse} {guide} {linked-roles}'
);
reads('a linked role, and the older form', `<id:linked-roles:${ID}> <${ID}:guide>`, `{linked-roles:${ID}} {guide}`);

console.log('\n== dates ==');
reads(
  'every style',
  '<t:1> <t:-1:R> <t:1:t><t:1:T><t:1:d><t:1:D><t:1:f><t:1:F><t:1:s><t:1:S>',
  '{t:1:} {t:-1:R} {t:1:t}{t:1:T}{t:1:d}{t:1:D}{t:1:f}{t:1:F}{t:1:s}{t:1:S}'
);
reads(
  'a date no calendar has, or a style that is none',
  '<t:99999999999999999> <t:8640000000001> <t:1:x>',
  '<t:99999999999999999> <t:8640000000001> <t:1:x>'
);

console.log('\n== emoji ==');
reads('custom ones', `<:_:${ID}> <a:wow:${ID}>`, `{_:${ID}} {a:wow:${ID}}`);
{
  const names = EMOJI_NAMES.trim()
    .split('\n')
    .map((line) => line.split(' ')[0]);
  const broken = names.filter((name) => read(name) !== `{${name}}` || read(`a ${name} b`) !== `a {${name}} b`);
  check(
    'every emoji of the client is one node, alone and in a text',
    `${names.length > 1900}/${broken.join(' ')}`,
    'true/'
  );
}
reads('a number emoji after a text', 'a 1\uFE0F\u20E3 b', 'a {1\uFE0F\u20E3} b');
reads('skin tones', '👍🏽 🕵🏻‍♂️ 😀🏽', '{👍🏽} {🕵🏻‍♂️} {😀}{🏽}');
reads('letters that make no flag', '🇭🇮🇧🇷', '{🇭}{🇮}{🇧🇷}');
reads('flags one after the other', '🇧🇷🇵🇹', '{🇧🇷}{🇵🇹}');
reads('what is no emoji', '★ 1\uFE0F \u2600\uFE0E © ™ #', '★ 1\uFE0F \u2600\uFE0E © ™ #');
reads('unless it asks to be one', '©\uFE0F', '{©\uFE0F}');

console.log('\n== modes ==');
reads(
  'a reply keeps bullets and masked links as typed',
  '- **a** [b](https://c.d)',
  '- strong[a] [b](bare(https://c.d)[https://c.d])',
  'reply'
);
reads(
  'a title only takes styles and emoji',
  `# **a** \`b\` ||c|| 😀 <@${ID}> https://a.b\n- d`,
  `# strong[a] code[b] spoiler[c] {😀} <@${ID}> https://a.b/- d`,
  'title'
);
reads('and no blocks', '> a ```b```', '> a code[b]', 'title');

console.log('\n== hostile input ==');
{
  const LENGTH = 4096;
  // under 100 ms on a desktop; the machines of the CI are slower, and a stall is counted in seconds
  const LIMIT = 250;
  const fill = (part: string, start = '', end = '') => start + part.repeat(LENGTH / part.length) + end;
  const inputs = [
    ...['*', '_', '`', '[', '<', '~', '|', '\\', '\n', ' ', '(', '#', '>', '-', '1', '@', ':', '🇭', '\u200D'].map((c) =>
      fill(c)
    ),
    ...[
      '**a',
      '_a ',
      '*a **b ',
      '~~*',
      '||',
      '> ',
      '- ',
      '][',
      '[a](',
      '<a:',
      'https://',
      '`a``',
      '\n- ',
      '\n> ',
      '(()',
      '👩\u200D',
    ].map((c) => fill(c)),
    fill('\n', '```'),
    fill('\n', '```js', 'x'),
    fill('`', '', 'a'),
    fill(' ', '[a](', 'x'),
    fill(' ', '[a](x', 'y'),
    fill(' ', '# '),
    fill('()', '[a](', ' x'),
    fill('**', '', 'a') + fill('**'),
    Array.from({ length: 60 }, (_, i) => `${' '.repeat(i * 2)}- a`).join('\n'),
  ];
  const slow: string[] = [];
  const thrown: string[] = [];
  parseMarkdown(fill('*a **b ')); // warm up, so the first input does not pay for the compiler
  for (const input of inputs) {
    for (const mode of ['message', 'reply', 'title'] as const) {
      const started = performance.now();
      try {
        parseMarkdown(input, mode);
      } catch (error) {
        thrown.push(`${input.slice(0, 8)}: ${(error as Error).message}`);
      }
      const took = performance.now() - started;
      if (took > LIMIT) slow.push(`${JSON.stringify(input.slice(0, 8))} ${mode} ${Math.round(took)} ms`);
    }
  }
  check('nothing throws', thrown.join('; '), '');
  check(`and nothing takes more than ${LIMIT} ms`, slow.join('; '), '');
}

if (failures > 0) {
  console.error(`\n${failures} FAILURE(S)`);
  process.exit(1);
}
console.log('\nall passed');
