/// <reference types="node" />
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { EmbedType, type APIEmbed } from 'discord-api-types/v10';
import React from 'react';
import { renderToStaticMarkup, renderToString } from 'react-dom/server';
// by its own name, so what is tested is what the package exports once built
import {
  browserScript,
  DiscordProvider,
  Embed,
  emojiUrl,
  findReferences,
  formatTimestamp,
  isBareEmbed,
  Markdown,
  styles,
  type DiscordProviderProps,
} from 'discord-message-react';
import type * as Package from 'discord-message-react';
import { highlight } from 'discord-message-react/highlight';

let failures = 0;

function check(name: string, actual: unknown, expected: unknown) {
  const ok = actual === expected;
  if (!ok) failures++;
  console.log(`${ok ? '  ok  ' : ' FAIL '} ${name}`);
  if (!ok) console.log(`        expected ${JSON.stringify(expected)}\n        received ${JSON.stringify(actual)}`);
}

function draw(element: React.ReactElement, settings: DiscordProviderProps = {}): string {
  return renderToStaticMarkup(<DiscordProvider {...settings}>{element}</DiscordProvider>);
}

/** The text drawn, without the element around it. */
function text(content: string, settings?: DiscordProviderProps, mode?: 'message' | 'reply' | 'title'): string {
  return draw(<Markdown content={content} mode={mode} />, settings)
    .replace(/^(<link [^>]*>)+/, '') // React asks for the images before
    .replace(/^<span class="[^"]*">/, '')
    .replace(/<\/span>$/, '');
}

console.log('text');
check('plain', draw(<Markdown content="hi" />), '<span class="dmsg-markdown">hi</span>');
check('what could be markup of the page', text('<b>&'), '&lt;b&gt;&amp;');
check(
  'styles inside each other',
  text('**a *b* __c__ ~~d~~**'),
  '<strong class="dmsg-strong">a <em class="dmsg-em">b</em> <u class="dmsg-underline">c</u> <s class="dmsg-strikethrough">d</s></strong>'
);
check('a line break', text('a\nb'), 'a<br/>b');
check(
  'a link',
  text('[a](https://b.test "c")'),
  '<a class="dmsg-link" href="https://b.test" title="c" target="_blank" rel="noopener noreferrer">a</a>'
);
check('a link that would run a script stays as text', text('[a](javascript:alert(1))').includes('<a'), false);
check(
  'a heading that starts and ends its text',
  text('# a'),
  '<h1 class="dmsg-heading dmsg-heading--1 dmsg-heading--first dmsg-heading--last">a</h1>'
);
check('a heading after a text', text('x\n## a\ny').includes('<h2 class="dmsg-heading dmsg-heading--2">a</h2>'), true);
check('a subtext', text('-# a'), '<small class="dmsg-subtext">a</small>');
check(
  'a quote that ends in a blank line shows it',
  text('> a\n> '),
  '<div class="dmsg-quote"><div class="dmsg-quote-bar"></div><blockquote class="dmsg-quote-text">a<br/><br/></blockquote></div>'
);
check('bullets', text('- a'), '<ul class="dmsg-list"><li class="dmsg-list-item">a</li></ul>');
check(
  'numbers make room for the longest',
  text('9. a\n10. b').startsWith('<ol class="dmsg-list dmsg-list--ordered" start="9" style="margin-left:1.6em">'),
  true
);

console.log('code');
check('in a line', text('`a<b`'), '<code class="dmsg-inline-code">a&lt;b</code>');
check(
  'a block without a highlighter',
  text('```js\nconst a = "<b>"\n```'),
  '<pre class="dmsg-code-block" data-language="js"><code>const a = &quot;&lt;b&gt;&quot;</code></pre>'
);
check(
  'a block with one, still escaped',
  text('```js\nconst a = "<b>"\n```', { highlight }),
  '<pre class="dmsg-code-block" data-language="js"><code><span class="hljs-keyword">const</span> a = <span class="hljs-string">&quot;&lt;b&gt;&quot;</span></code></pre>'
);
check(
  'a language that does not exist stays plain',
  text('```nope\n<a>\n```', { highlight }).includes('&lt;a&gt;'),
  true
);
check(
  'terminal colors',
  text('```ansi\n\u001b[1;31ma\u001b[0mb\n```'),
  '<pre class="dmsg-code-block"><code><span class="dmsg-ansi-31 dmsg-ansi-bold">a</span>b</code></pre>'
);

console.log('mentions');
const data = {
  users: { '100000000000000001': { name: 'Mia' } },
  roles: {
    '100000000000000002': { name: 'Staff', color: 0x00ff7f },
    '100000000000000003': { name: 'Plain', color: 0 },
  },
  channels: { '100000000000000004': { name: 'general' }, '100000000000000005': { name: 'Lounge', type: 2 } },
};
check(
  'a user',
  text('<@100000000000000001>', { data }),
  '<span class="dmsg-mention" data-user-id="100000000000000001">@Mia</span>'
);
check(
  'a role with a color',
  text('<@&100000000000000002>', { data }),
  '<span class="dmsg-mention dmsg-mention--colored" style="color:#00ff7f;background-color:#00ff7f1a" data-role-id="100000000000000002">@Staff</span>'
);
check(
  'a role without one',
  text('<@&100000000000000003>', { data }),
  '<span class="dmsg-mention" data-role-id="100000000000000003">@Plain</span>'
);
check('no color above a reply', text('<@&100000000000000002>', { data }, 'reply').includes('style'), false);
check('a channel has its mark', /<svg.*<\/svg>general<\/span>$/.test(text('<#100000000000000004>', { data })), true);
check('and one of voice another', text('<#100000000000000005>', { data }).includes('M12 3a1'), true);
check(
  'someone unknown is a code',
  text('<@100000000000000009> <@&100000000000000009> <#100000000000000009>').replace(/<[^>]*>/g, ''),
  '@&lt;@100000000000000009&gt; @&lt;@&amp;100000000000000009&gt; &lt;#100000000000000009&gt;'
);
check('everyone', text('@everyone'), '<span class="dmsg-mention">@everyone</span>');
check('a command', text('</ping:100000000000000001>'), '<span class="dmsg-mention">/ping</span>');
check(
  'the words of the client can be replaced',
  text('<id:browse>', { labels: { browseChannels: 'Ver canais' } }).includes('Ver canais'),
  true
);
check(
  'a provider keeps what the one around it said',
  draw(
    <DiscordProvider labels={{ serverGuide: 'Guia' }}>
      <Markdown content="<@100000000000000001> <id:guide>" />
    </DiscordProvider>,
    { data }
  ).replace(/<[^>]*>/g, ''),
  '@Mia Guia'
);

console.log('emoji');
check(
  'a custom one',
  text('a <:gg:123>'),
  'a <img class="dmsg-emoji" src="https://cdn.discordapp.com/emojis/123.png" alt=":gg:" title=":gg:" draggable="false"/>'
);
check(
  'alone they are large',
  draw(<Markdown content={'<a:gg:123>\n😀'} />).includes('dmsg-markdown--large-emoji'),
  true
);
check('with a text they are not', draw(<Markdown content="a 😀" />).includes('large-emoji'), false);
check('nor in a title', draw(<Markdown content="😀" mode="title" />).includes('large-emoji'), false);
check('nothing is not only emoji', draw(<Markdown content="" />).includes('large-emoji'), false);
check('joined ones name their selectors', emojiUrl({ name: '❤️‍🔥' }).endsWith('/2764-fe0f-200d-1f525.svg'), true);
check('others do not', emojiUrl({ name: '❤️' }).endsWith('/2764.svg'), true);
check(
  'one that is left out is its name',
  text('a <:gg:123>', { data: { media: { 'https://cdn.discordapp.com/emojis/123.png': null } } }),
  'a :gg:'
);

console.log('spoilers');
check(
  'hidden',
  text('||a||'),
  '<span class="dmsg-spoiler dmsg-spoiler--hidden" role="button" tabindex="0" aria-label="Spoiler" aria-expanded="false">a</span>'
);

console.log('dates');
const when = 1618953630;
check(
  'a server writes one that any browser draws first',
  text(`<t:${when}:R>`),
  '<time class="dmsg-time" dateTime="2021-04-20T21:20:30.000Z" data-dmsg-format="R" title="Tuesday, April 20, 2021 at 9:20 PM">April 20, 2021 at 9:20 PM</time>'
);
check(
  'in the language and the time zone of the provider',
  text(`<t:${when}>`, { locale: 'pt-BR', timeZone: 'America/Sao_Paulo' }).replace(/<[^>]*>/g, ''),
  '20 de abril de 2021 às 18:20'
);
check(
  'every style',
  (['t', 'T', 'd', 'D', 'f', 'F', 's', 'S'] as const)
    .map((style) => formatTimestamp(when, style, 'en-GB', 'UTC'))
    .join(' | '),
  '21:20 | 21:20:30 | 20/04/2021 | 20 April 2021 | 20 April 2021 at 21:20 | Tuesday, 20 April 2021 at 21:20 | 20/04/2021, 21:20 | 20/04/2021, 21:20:30'
);
const now = Date.now() / 1000;
const ago = (seconds: number, locale: string) => formatTimestamp(now - seconds, 'R', locale);
check(
  'how long ago, in the words of the client',
  [10, 60, 7200, 86400, 30 * 86400, 400 * 86400].map((seconds) => ago(seconds, 'en-US')).join(', '),
  'a few seconds ago, a minute ago, 2 hours ago, a day ago, a month ago, a year ago'
);
check('and in Portuguese', [30 * 86400, -3600].map((seconds) => ago(seconds, 'pt-BR')).join(), 'há um mês,em uma hora');
check('and in any other language', ago(86400, 'de'), 'vor 1 Tag');
check(
  'a language or a time zone that does not exist does not stop the page',
  typeof formatTimestamp(when, 'f', 'nope_nope', 'Mars/Base'),
  'string'
);
check('nor does a date that does not', formatTimestamp(1e20), '100000000000000000000');

const sent = (seconds: number, locale: string) =>
  formatTimestamp(seconds, 'message', locale, 'UTC').replace(/\d+:\d+.*/, '');
check('a message of today', sent(now, 'en-US'), 'Today at ');
check('and of yesterday, in Portuguese', sent(now - 86400, 'pt-BR'), 'Ontem às ');
check('and an old one', formatTimestamp(when, 'message', 'pt-BR', 'UTC'), '20/04/2021, 21:20');

console.log('above a reply');
check(
  'everything stays in one line',
  text('# a\n> b\n-# c\n```js\nd\n```', {}, 'reply').replace(/<\/?(span|code)[^>]*>/g, ''),
  text('# a\n> b\n-# c\n```js\nd\n```', {}, 'reply').replace(/<[^>]*>/g, '')
);

console.log('references');
const found = findReferences({
  content:
    '<@100000000000000001> <@100000000000000001> - <@&100000000000000002>\n- <#100000000000000003> **<id:linked-roles:100000000000000004>** ||<:gg:5>|| `<@100000000000000006>`',
});
check(
  'each one once, at any depth, and none in a code',
  JSON.stringify(found),
  '{"users":["100000000000000001"],"roles":["100000000000000002","100000000000000004"],"channels":["100000000000000003"],"media":[],"emojis":["https://cdn.discordapp.com/emojis/5.png"]}'
);
check('a message without a text', findReferences({}).users.length, 0);

console.log('embeds');
const embed = (value: APIEmbed, settings?: DiscordProviderProps) =>
  draw(<Embed embed={value} />, settings).replace(/^(<link [^>]*>)+/, '');
const full: APIEmbed = {
  color: 0xff,
  provider: { name: 'Provider', url: 'https://p.test' },
  author: {
    name: 'Author',
    url: 'https://a.test',
    icon_url: 'https://a.test/i.png',
    proxy_icon_url: 'https://m.test/i.png',
  },
  title: '**Title**',
  url: 'https://t.test',
  description: 'Text <@100000000000000001>',
  fields: [{ name: 'Name <:gg:5>', value: '`value`', inline: true }],
  image: { url: 'https://b.test/large.png', width: 800, height: 400 },
  thumbnail: { url: 'https://b.test/small.png' },
  footer: { text: 'Footer', icon_url: 'https://f.test/i.png' },
  timestamp: '2021-04-20T21:20:30.000Z',
};
const drawn = embed(full);
check(
  'the parts in the order of the client',
  [...drawn.matchAll(/class="dmsg-embed-(provider|author|title|description|fields|media|thumbnail|footer)"/g)]
    .map(([, part]) => part)
    .join(),
  'provider,author,title,description,fields,media,thumbnail,footer'
);
check('its color', drawn.includes('border-inline-start-color:#0000ff'), true);
check('black is a color too', embed({ title: 'a', color: 0 }).includes('#000000'), true);
check('as wide as its image', drawn.includes('--dmsg-embed-width:432px'), true);
check('the served address of an icon', drawn.includes('src="https://m.test/i.png"'), true);
check('the date after the text', /Footer<span[^>]*>•<\/span><time [^>]*>/.test(drawn), true);
check('only the date', embed({ timestamp: full.timestamp }).includes('•'), false);
check('a date that is not one', embed({ title: 'a', timestamp: 'soon' }).includes('footer'), false);
check('an empty one', embed({}), '<article class="dmsg-embed"><div class="dmsg-embed-grid"></div></article>');
const inline = (...values: boolean[]) =>
  [
    ...embed({ fields: values.map((value) => ({ name: 'n', value: 'v', inline: value })) }).matchAll(
      /grid-column:([^"]*)/g
    ),
  ]
    .map(([, column]) => column.replace(/ /g, ''))
    .join();
check('three fields share a line', inline(true, true, true, true), '1/5,5/9,9/13,1/13');
check('two do as well', inline(true, true, false, true), '1/7,7/13,1/13,1/13');
const unsafe = embed({
  title: 'a',
  url: 'javascript:alert(1)',
  author: { name: 'b', url: 'javascript:alert(1)' },
  provider: { name: 'c', url: 'data:text/html,x' },
  video: { url: 'javascript:alert(1)' },
});
check('no address that would run a script', /href|javascript|data:/.test(unsafe), false);
const media = Object.fromEntries(findReferences({ embeds: [full] }).media.map(({ url }) => [url, null]));
check('every image is among the references', Object.keys(media).length, 4);
check(
  'and without them the rest stays',
  embed(full, { data: { media } })
    .match(/<img|dmsg-embed-title"|footer"/g)
    ?.join(),
  'dmsg-embed-title",<img,footer"'
);
check(
  'the text of an embed is among the references',
  [findReferences({ embeds: [full] })].map(({ users, emojis }) => users.length + emojis.length).join(),
  '2'
);
const saved = embed(full, { data: { media: { 'https://b.test/large.png': 'data:image/png;base64,AA' } } });
check('a saved image takes the place of its address', saved.includes('src="data:image/png;base64,AA"'), true);

const gif: APIEmbed = {
  type: EmbedType.GIFV,
  url: 'https://g.test',
  thumbnail: { url: 'https://g.test/a.png', width: 10, height: 10 },
  video: { url: 'https://g.test/a.mp4' },
};
check('a GIF is only its media', isBareEmbed(gif) && embed(gif).startsWith('<div class="dmsg-embed-bare"'), true);
check('and plays by itself', /<video [^>]*src="https:\/\/g.test\/a.mp4"[^>]*autoPlay/.test(embed(gif)), true);
const site: APIEmbed = {
  type: EmbedType.Video,
  title: 'Clip',
  description: 'about it',
  url: 'https://site.test/watch',
  thumbnail: { url: 'https://site.test/a.png' },
  video: { url: 'https://site.test/frame' },
};
check(
  'a video of a site leads there',
  embed(site).includes('class="dmsg-embed-video" href="https://site.test/watch"'),
  true
);
check('and does not tell what it says of itself', embed(site).includes('about it'), false);
check(
  'a video Discord serves has a player',
  /<video [^>]*src="https:\/\/m.test\/v.mp4"[^>]*controls/.test(
    embed({ ...site, video: { url: 'x', proxy_url: 'https://m.test/v.mp4' } })
  ),
  true
);

console.log('a name that every object has');
check(
  'is not an entry',
  text('<@100000000000000001>', { data: { users: Object.create({ '100000000000000001': { name: 'x' } }) } }).includes(
    '@x'
  ),
  false
);

console.log('the package');
const dist = join(__dirname, '..', 'dist');
const selectors = styles
  .replace(/\/\*[^]*?\*\//g, '')
  .split('}')
  .flatMap((rule) => rule.split('{')[0].split(/,(?![^(]*\))/))
  .map((selector) => selector.trim())
  .filter((selector) => selector && !selector.startsWith('@'));
check(
  'no style reaches the page around it',
  selectors.filter((s) => !/^(\.dmsg-|:where\(:root\)$)/.test(s)).join(),
  ''
);
check('the stylesheet is the same as a file', readFileSync(join(dist, 'styles.css'), 'utf8').trim(), styles.trim());
const sources = readdirSync(join(__dirname, '..', 'src')).map((file) =>
  readFileSync(join(__dirname, '..', 'src', file), 'utf8')
);
check(
  'nothing of discord.js',
  sources.some((source) => /from '(discord\.js|node:)/.test(source)),
  false
);
const classes = new Set(sources.join('\n').match(/(?<!data-)dmsg-[a-z]+(-{1,2}[a-z]+)*/g));
const styled = new Set(styles.match(/dmsg-[a-z]+(-{1,2}[a-z]+)*/g));
check(
  'every class that is drawn has a style',
  [...classes].filter((name) => !styled.has(name) && !/^dmsg-(ansi|heading--|heading--last)/.test(name)).join(),
  ''
);
check('the script of a page without React is one', typeof new Function(browserScript), 'function');

async function main() {
  // the build for a browser, which Node loads as it is
  const load = new Function('path', 'return import(path)') as (path: string) => Promise<typeof Package>;
  const esm = await load(`file:///${join(dist, 'esm', 'index.js').replace(/\\/g, '/')}`);
  const sample = '# a\n**b** <@100000000000000001> ||c|| `d` <t:1:R>';
  check(
    'both builds draw the same',
    renderToString(<esm.Markdown content={sample} />),
    renderToString(<Markdown content={sample} />)
  );

  console.log(failures === 0 ? '\nall checks passed' : `\n${failures} check(s) failed`);
  process.exit(failures === 0 ? 0 : 1);
}

void main();
