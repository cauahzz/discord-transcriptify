/// <reference types="node" />
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { EmbedType, type APIEmbed, type APIMessageTopLevelComponent } from 'discord-api-types/v10';
import React from 'react';
import { renderToStaticMarkup, renderToString } from 'react-dom/server';
// by its own name, so what is tested is what the package exports once built
import {
  browserScript,
  menuScript,
  Components,
  DiscordProvider,
  EditingProvider,
  Embed,
  FileCard,
  emojiUrl,
  findReferences,
  formatTimestamp,
  isBareEmbed,
  DEFAULT_LABELS,
  Label,
  labelScript,
  ptBR,
  useLabelAttributes,
  Markdown,
  Message,
  styles,
  SystemMessage,
  type DiscordProviderProps,
  type DrawnMessage,
  type MessageAttachment,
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

console.log('labels');
{
  const names = (labels: object) => Object.keys(labels).sort().join();
  const places = (labels: object) =>
    Object.entries(labels).map(([name, words]) => name + ((words as string).match(/\{\w+\}/g) ?? []).sort().join('')).sort().join(); // prettier-ignore
  check('Portuguese has all of them', names(ptBR), names(DEFAULT_LABELS));
  check('with the same places for a value', places(ptBR), places(DEFAULT_LABELS));

  const labels = { greet: 'Hi {who}, {count} times' } as DiscordProviderProps['labels'];
  const Greeting = () => <Label name="greet" values={{ who: <b>{'<you>'}</b>, count: 1234 }} />;
  check('a value goes in its place', draw(<Greeting />, { labels }), 'Hi <b>&lt;you&gt;</b>, 1,234 times');
  check(
    'a number is written in the language',
    draw(<Greeting />, { labels, locale: 'pt-BR' }),
    'Hi <b>&lt;you&gt;</b>, 1.234 times'
  );
  check('a locale that is not one does not break the message', draw(<Greeting />, { labels, locale: 'pt_BR' }), draw(<Greeting />, { labels })); // prettier-ignore
  check('one without its value shows the place', draw(<Label name="greet" />, { labels }), 'Hi {who}, {count} times');
  check(
    'marked, for the script to write it again',
    draw(<Greeting />, { labels, markLabels: true }),
    '<span data-dmsg-label="greet">Hi <span data-dmsg-slot="who"><b>&lt;you&gt;</b></span>, ' +
      '<span data-dmsg-slot="count" data-dmsg-number="1234">1,234</span> times</span>'
  );
  const Titled = () => <i {...useLabelAttributes({ title: ['greet', { who: '"x"', count: 2 }], lang: undefined })} />;
  check('in an attribute', draw(<Titled />, { labels }), '<i title="Hi &quot;x&quot;, 2 times"></i>');
  check(
    'marked as well',
    draw(<Titled />, { labels, markLabels: true }),
    '<i title="Hi &quot;x&quot;, 2 times" ' +
      'data-dmsg-attributes="{&quot;title&quot;:[&quot;greet&quot;,{&quot;who&quot;:&quot;\\&quot;x\\&quot;&quot;,&quot;count&quot;:2}]}"></i>'
  );
  check('nothing is marked unless asked', draw(<Label name="edited" />), '(edited)'); // prettier-ignore

  type Chosen = { language: string; locale?: string; write: (name: string, values?: object) => string };
  const choose = (script: string, languages: string[] | undefined): Chosen => {
    const page: { $discordLabels?: Chosen } = {};
    const doc = { readyState: 'loading', addEventListener() {} };
    new Function('window', 'document', 'navigator', script)(page, doc, { languages, language: languages?.[0] });
    return page.$discordLabels!;
  };
  const script = labelScript({ en: { a: 'en', b: '{n} b' }, pt: { a: 'pt' }, 'pt-PT': { a: 'pt-PT' } });
  const told = (languages: string[] | undefined) => {
    const { language, locale, write } = choose(script, languages);
    return [language, locale, write('a'), write('b', { n: 1234.5 })].join(' ');
  };
  check('the language of the browser', told(['pt-BR', 'en']), 'pt pt-BR pt 1.234,5 b');
  check('a longer tag wins', told(['pt-PT']), 'pt-pt pt-PT pt-PT 1234,5 b');
  check('one without labels keeps its dates and numbers', told(['de-DE']), 'en de-DE en 1.234,5 b');
  check('a browser that says none', told(undefined).split(' ')[0], 'en');
  check('or an empty list', choose(script, []).language, 'en');
  const dated = draw(<Markdown content="<t:0:D>" />, { locale: 'pt-BR', timeZone: 'UTC' });
  const written = (attributes: Record<string, string>, reader?: string) => {
    const given: Record<string, string> = {
      datetime: '1970-01-01T00:00:00.000Z',
      'data-dmsg-format': 'D',
      ...attributes,
    };
    const time = { textContent: '', getAttribute: (name: string) => given[name] ?? null, hasAttribute: () => false };
    const doc = {
      readyState: 'complete',
      addEventListener() {},
      querySelector: () => null,
      querySelectorAll: () => [time],
    };
    new Function('window', 'document', browserScript)({ $discordLabels: { locale: reader } }, doc);
    return time.textContent;
  };
  const inTokyo = { 'data-dmsg-locale': 'pt-BR', 'data-dmsg-zone': 'Asia/Tokyo' };
  check('the script writes a date in the language it says', written(inTokyo, 'de'), '1 de janeiro de 1970');
  const inNewYork = { 'data-dmsg-locale': 'en', 'data-dmsg-zone': 'America/New_York' };
  check('and in its time zone', written(inNewYork), 'December 31, 1969');
  check('without a language, in the one of the reader', written({ 'data-dmsg-zone': 'UTC' }, 'de'), '1. Januar 1970');
  check(
    'a date says its language and its time zone',
    /data-dmsg-locale="pt-BR" data-dmsg-zone="UTC"/.test(dated),
    true
  );
  check(
    'one that is asked for does not follow it',
    choose(labelScript({ pt: { a: 'x' } }, 'pt'), ['de']).write('a'),
    'x'
  );
  check('a label cannot end the script', labelScript({ en: { a: '</script>' } }).includes('</script>'), false);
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
  'who is unknown has the words of the client',
  text('<@100000000000000009> <@&100000000000000009> <#100000000000000009>').replace(/<[^>]*>/g, ''),
  '@unknown-user @unknown role unknown'
);
check(
  'an unknown role is only text',
  text('<@&100000000000000009>', { data }),
  '<span data-role-id="100000000000000009">@unknown role</span>'
);
check(
  'and an unknown channel is slanted',
  /<\/svg><em>desconhecido<\/em><\/span>$/.test(
    text('<#100000000000000009>', { data, labels: { unknownChannel: 'desconhecido' } })
  ),
  true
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

const sent = (seconds: number, locale: string, style: 'message' | 'calendar' = 'message') =>
  formatTimestamp(seconds, style, locale, 'UTC').replace(/\d+:\d+.*/, '');
check('a message of today only has the hour', sent(now, 'en-US'), '');
check('and an embed says that it is today', sent(now, 'en-US', 'calendar'), 'Today at ');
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
  '{"users":["100000000000000001"],"roles":["100000000000000002","100000000000000004"],"channels":["100000000000000003"],"media":[],"emojis":["https://cdn.discordapp.com/emojis/5.png"],"invites":[]}'
);
check('a message without a text', findReferences({}).users.length, 0);
check(
  'an image used twice has the size of the larger',
  JSON.stringify(
    findReferences({
      embeds: [
        { author: { name: 'a', icon_url: 'https://a.test/i' }, thumbnail: { url: 'https://a.test/i', width: 512 } },
      ],
    } as unknown as DrawnMessage).media
  ),
  '[{"url":"https://a.test/i","width":512}]'
);
check(
  'a mention that only the text in one line has',
  [undefined, 'reply' as const]
    .map((mode) => findReferences({ content: '[x](http://a<@123456789012345678>)' }, mode).users.length)
    .join(),
  '0,1'
);
check(
  'nothing of what a video says of itself',
  findReferences({ embeds: [{ type: EmbedType.Video, description: '<@123456789012345678>' }] }).users.length,
  0
);
check(
  'lists that are not there yet',
  findReferences({ content: null, embeds: null, components: null }).users.length,
  0
);

console.log('what someone is still writing');
check('no text', draw(<Markdown content={null} />), '<span class="dmsg-markdown"></span>');
check(
  'fields without a name, a value or anything',
  [null, [{}]].map((fields) => typeof draw(<Embed embed={{ title: 'a', fields } as unknown as APIEmbed} />)).join(),
  'string,string'
);
check(
  'a size and a color that are not numbers',
  /url\(|evil/.test(
    draw(
      <Embed
        embed={
          {
            color: 'red;evil',
            image: { url: 'https://a.test', width: '1;url(//evil)', height: 1 },
          } as unknown as APIEmbed
        }
      />
    )
  ),
  false
);
check(
  'a heading inside another',
  text('# # a'),
  '<h1 class="dmsg-heading dmsg-heading--1 dmsg-heading--first dmsg-heading--last"><span class="dmsg-heading dmsg-heading--1 dmsg-heading--first dmsg-heading--last">a</span></h1>'
);
check('code with an endless line stays plain', highlight('a'.repeat(5000), 'java'), null);
check(
  'the script of the page is text once built',
  readFileSync(join(__dirname, '../dist/esm/browserScript.js'), 'utf8').includes('toString()'),
  false
);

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

console.log('components');
const parts = (components: unknown[], settings?: DiscordProviderProps, attachments?: MessageAttachment[]) =>
  draw(
    <Components components={components as APIMessageTopLevelComponent[]} attachments={attachments} />,
    settings
  ).replace(/^(<link [^>]*>)+/, '');
const row = (...components: unknown[]) => ({ type: 1, components });
const buttons = parts([
  row(
    { type: 2, style: 1, label: 'Go', custom_id: 'a' },
    { type: 2, style: 5, label: 'Site', url: 'https://a.test' },
    { type: 2, style: 5, label: 'Off', url: 'https://a.test', disabled: true },
    { type: 2, style: 5, label: 'Bad', url: 'javascript:alert(1)' },
    { type: 2, style: 6, sku_id: '1' },
    { type: 2, style: 99, label: 'New' }
  ),
]);
check('only a link that works is a link', buttons.match(/href="[^"]*"/g)?.join(), 'href="https://a.test"');
check(
  'the look of each style',
  [...buttons.matchAll(/dmsg-button--(\w+)/g)].map(([, name]) => name).join(),
  'primary,secondary,secondary,disabled,secondary,primary,secondary'
);
check('what is sold has a name', buttons.includes('>Shop<'), true);
check('rows of buttons are not a column of V2', buttons.startsWith('<div class="dmsg-components">'), true);

const menus = (component: Record<string, unknown>, settings?: DiscordProviderProps) =>
  parts([row({ custom_id: 'a', ...component })], settings);
const people: DiscordProviderProps = {
  data: {
    users: { '1': { name: 'Mia', avatarUrl: 'https://a.test/mia.png' } },
    roles: { '2': { name: 'Staff', color: 0x2ecc71 } },
  },
};
check('an empty menu says what it is for', menus({ type: 6 }).includes('>Select Role<'), true);
check('and does not open', menus({ type: 6 }).includes('<details'), false);
const string = menus({
  type: 3,
  options: [
    { label: 'One', value: '1', description: 'first', emoji: { name: '😀' } },
    { label: 'Two', value: '2', default: true },
  ],
});
check('one with options does', /<details class="dmsg-select"><summary/.test(string), true);
check('and shows the one that is chosen', /dmsg-select-value">Two</.test(string.replace(/<!-- -->/g, '')), true);
check(
  'a menu that is off does not open',
  menus({ type: 3, disabled: true, options: [{ label: 'a', value: 'a' }] }).includes('<details'),
  false
);
const chosen = menus(
  {
    type: 7,
    max_values: 3,
    default_values: [
      { id: '1', type: 'user' },
      { id: '2', type: 'role' },
      { id: 'constructor', type: 'user' },
    ],
  },
  people
);
check('many values are a pill each', chosen.match(/class="dmsg-select-pill"/g)?.length, 3);
check('with a picture', chosen.includes('src="https://a.test/mia.png"') && chosen.includes('fill="#2ecc71"'), true);
check('and the code of who is not known', chosen.includes('&lt;@constructor&gt;'), true);

const several = (isChosen: boolean) =>
  menus({
    type: 3,
    max_values: 2,
    options: [
      { label: 'A', value: 'a', default: isChosen, emoji: { name: '✅' } },
      { label: 'B', value: 'b', default: isChosen },
    ],
  });
const tags = /<ul class="dmsg-select-pills">.*?<\/ul>/.exec(several(true))?.[0] ?? '';
check('and so are the options of a menu of its own', tags.match(/<span>[^<]*/g)?.join(), '<span>A,<span>B');
check('with their emoji', tags.includes('dmsg-select-emoji'), true);
check('that nobody can take out', tags.includes('dmsg-select-remove'), false);
check('none chosen, the line of any other', several(false).includes('class="dmsg-select-control"'), true);
check(
  'a menu of many people is taller while it is empty',
  menus({ type: 5, max_values: 2 }).includes('dmsg-select-control--multiple'),
  true
);

const image = (n: number) => ({ media: { url: `https://a.test/${n}.png`, width: 10, height: 20 } });
const gallery = (count: number, settings?: DiscordProviderProps) =>
  parts([{ type: 12, items: Array.from({ length: count }, (_, n) => image(n)) }], settings);
const shape = (html: string) =>
  `${/dmsg-gallery--(\w+)/.exec(html)?.[1]} ${html.match(/<img/g)?.length} ${html.match(/item--(full|half)/g)?.length ?? 0}`;
check(
  'the shape of a gallery',
  [1, 2, 3, 4, 5, 6, 7, 10, 12].map((count) => shape(gallery(count))).join(', '),
  'one 1 0, rows 2 2, three 3 0, four 4 0, rows 5 2, rows 6 0, rows 7 1, rows 10 1, rows 10 1'
);
check(
  'follows the images that are left',
  shape(gallery(5, { data: { media: { 'https://a.test/1.png': null } } })),
  'four 4 0'
);
check(
  'and is gone with the last',
  parts([{ type: 12, items: [image(1)] }], { data: { media: { 'https://a.test/1.png': null } } }).includes('gallery'),
  false
);

const files: MessageAttachment[] = [
  { filename: 'a b.pdf', url: 'https://cdn.test/a%20b.pdf', size: 2048 },
  { filename: 'clip.mp4', url: 'https://cdn.test/clip.mp4', content_type: 'video/mp4' },
];
const file = (url: string, more = {}) => parts([{ type: 13, file: { url }, ...more }], undefined, files);
check(
  'a file of the message',
  /href="https:\/\/cdn.test\/a%20b.pdf"[^>]*>a b.pdf<.*>2 KB</.test(file('attachment://a b.pdf')),
  true
);
check('one that did not come with it', file('attachment://gone.txt', { name: 'gone.txt' }).includes('href'), false);
check('has the name it will come with', file('attachment://my notes (1).txt').includes('>my notes (1).txt<'), true);
check('one that is a script', file('javascript:alert(1)').includes('href'), false);
check(
  'a video of a gallery has a player',
  /<video [^>]*src="https:\/\/cdn.test\/clip.mp4"[^>]*controls/.test(
    parts([{ type: 12, items: [{ media: { url: 'attachment://clip.mp4' } }] }], undefined, files)
  ),
  true
);

const named = {
  author: { id: '1', username: 'a' },
  attachments: [
    { filename: 'cover.png', url: 'https://cdn.test/cover.png', content_type: 'image/png', width: 800, height: 400 },
    { filename: 'other.png', url: 'https://cdn.test/other.png', content_type: 'image/png' },
  ],
  embeds: [
    { title: 't', image: { url: 'attachment://cover.png' }, footer: { text: 'f', icon_url: 'attachment://gone.png' } },
  ],
} as unknown as DrawnMessage;
const withFile = draw(<Message message={named} />);
check(
  'an embed with a file of the message',
  /dmsg-embed-image" src="https:\/\/cdn.test\/cover.png/.test(withFile),
  true
);
check('which is not shown again on its own', withFile.match(/<img [^>]*cover.png/g)?.length, 1);
check('unlike the others', withFile.includes('https://cdn.test/other.png'), true);
check('and one that did not come', withFile.includes('attachment://'), false);
check('part of a name is another name', file('attachment://a', { name: 'a' }).includes('href'), false);
check('no name is no file', file('attachment://').includes('href'), false);
check(
  'what has to be there to draw it',
  findReferences(named)
    .media.map(({ url }) => url)
    .join(),
  'https://cdn.test/cover.png,https://cdn.test/other.png'
);

const container = parts([
  {
    type: 17,
    accent_color: 0xff,
    spoiler: true,
    components: [
      {
        type: 9,
        components: [{ type: 10, content: '# Hi' }],
        accessory: { type: 11, media: { url: 'https://a.test/t.png' } },
      },
      { type: 14, spacing: 2 },
      { type: 14, divider: false },
      { type: 999 },
      row({ type: 2, style: 4, label: 'No', custom_id: 'b' }),
    ],
  },
]);
check('a container has its color', container.includes('--dmsg-accent:#0000ff'), true);
check(
  'and its spoiler a label that is no text',
  /class="dmsg-spoiler dmsg-spoiler--block dmsg-spoiler--hidden"[^>]*data-label="Spoiler"/.test(container) &&
    !container.includes('>Spoiler<'),
  true
);
check(
  'the two sizes of a separator',
  container.match(/class="dmsg-separator[^"]*"/g)?.join(),
  'class="dmsg-separator dmsg-separator--large dmsg-separator--divider",class="dmsg-separator"'
);
check('what is not known does not take the rest with it', container.includes('dmsg-button--danger'), true);
check(
  'odd JSON is not an error',
  parts([
    { type: 17 },
    { type: 9 },
    { type: 1 },
    { type: 12 },
    { type: 13 },
    { type: 10 },
    { type: 12, items: [{}] },
  ]).includes('dmsg-container'),
  true
);
const inside = findReferences({
  attachments: files,
  components: [
    {
      type: 17,
      components: [
        { type: 10, content: '<@100000000000000001>' },
        { type: 12, items: [image(1), { media: { url: 'attachment://clip.mp4' } }] },
      ],
    },
    { type: 9, components: [], accessory: { type: 11, media: { url: 'https://a.test/t.png' } } },
    row({ type: 8, custom_id: 'a', default_values: [{ id: '3', type: 'channel' }] }),
  ] as unknown as APIMessageTopLevelComponent[],
});
check(
  'what components refer to',
  [inside.users, inside.channels, inside.media.map(({ url, height }) => `${url} ${height}`)].join(),
  '100000000000000001,3,https://a.test/1.png 20,https://a.test/t.png undefined'
);

const page = (...components: unknown[]) => parts(components).replace(/<!-- -->/g, '');
const display = (content: string) => ({ type: 10, content });
const item = (label: string, rest: Record<string, unknown> = {}) => ({ type: 26, label, custom_id: label, ...rest });
const collapsible = {
  type: 24,
  items: [
    { label: 'Open', expanded: true, components: [display('**in it** <@100000000000000001>')] },
    { label: '**Plain**', description: 'What <b>', components: [{ type: 12, items: [image(1)] }] },
  ],
};
const items = page(collapsible);
check(
  'the items of a collapsible open on their own, and start as they say',
  items.match(/<details [^>]*>/g)?.join(),
  '<details class="dmsg-collapsible-item" open="">,<details class="dmsg-collapsible-item">'
);
check('with a label that is not markdown', items.includes('dmsg-collapsible-label">**Plain**<'), true);
check('and a description', items.includes('dmsg-collapsible-description">What &lt;b&gt;<'), true);
check('and components inside', /<strong class="dmsg-strong">in it<[^]*dmsg-gallery/.test(items), true);
check('one in a container too', page({ type: 17, components: [collapsible] }).split('<details').length - 1, 2);
check(
  'one that is still empty',
  page({ type: 24 }),
  '<div class="dmsg-components dmsg-components--v2"><div class="dmsg-collapsible"></div></div>'
);

const overflow = {
  type: 25,
  groups: [
    { label: 'Actions', components: [item('Kick'), item('Ban', { style: 2, description: 'For good' })] },
    {
      components: [
        item('Site', { style: 3, url: 'https://a.test' }),
        item('Bad', { style: 3, url: 'javascript:alert(1)' }),
        item('Off', { style: 3, url: 'https://off.test', disabled: true, emoji: { name: '🔥' } }),
      ],
    },
  ],
};
const actions = page(row(overflow));
check(
  'the actions of an overflow menu can be read',
  [...actions.matchAll(/<span>(\w+)<\/span>/g)].map(([, label]) => label).join(),
  'Kick,Ban,Site,Bad,Off'
);
check(
  'in their groups, and with their style',
  ['role="group"', 'dmsg-overflow-heading">Actions<', 'item--danger', 'item--disabled', 'description">For good<']
    .map((part) => actions.split(part).length - 1)
    .join(),
  '2,1,1,1,1'
);
check('only a link that works is a link there', actions.match(/href="[^"]*"/g)?.join(), 'href="https://a.test"');
check(
  'the button of the menu has a name, which can be changed',
  parts([row(overflow)], { labels: { moreActions: 'Mais' } }).includes('aria-label="Mais"'),
  true
);
check('one without actions does not open', page(row({ type: 25, groups: [] })).includes('<details'), false);
const section = (accessory: unknown, ...texts: string[]) =>
  page({ type: 9, components: texts.map(display), accessory });
check('it can be beside a text', section(overflow, 'a').includes('dmsg-accessory--control"><details'), true);

const picture = (size?: number) => ({ type: 11, media: { url: 'https://a.test/t.png' }, size });
check(
  'the sizes of a thumbnail',
  [undefined, 0, 1, 2, 3, 4, 9].map((size) => /<img class="([^"]*)"/.exec(section(picture(size), 'a'))?.[1]).join(),
  'dmsg-thumbnail,dmsg-thumbnail,dmsg-thumbnail dmsg-thumbnail--large,' +
    'dmsg-thumbnail dmsg-thumbnail--medium-responsive,dmsg-thumbnail dmsg-thumbnail--medium,' +
    'dmsg-thumbnail dmsg-thumbnail--small,dmsg-thumbnail'
);
const button = { type: 2, style: 2, label: 'Go', custom_id: 'a' };
const long = 'word '.repeat(60);
check(
  'only a text taller than what is beside it goes on under it',
  [
    section(button, 'short'),
    section(button, 'one\ntwo\nthree\nfour'),
    section(button, `[a](https://a.test/${'x'.repeat(200)}) <:${'e'.repeat(30)}:100000000000000001>`),
    section(button, long),
    section(picture(), long.slice(0, 200)),
    section(picture(4), long.slice(0, 200)),
    section(undefined, long),
  ]
    .map((html) => html.includes('dmsg-section--wrapped'))
    .join(),
  'false,false,false,true,false,true,false'
);
{
  const started = Date.now();
  section(button, `${']('.repeat(100_000)}${'<@'.repeat(2)}`);
  check('a very long text does not hold the page', Date.now() - started < 5000, true);
}
const nested = findReferences({
  embeds: [{ components: [{ type: 17, components: [{ type: 12, items: [image(2)] }] }] }],
  components: [{ type: 17, components: [collapsible] }],
} as unknown as DrawnMessage);
check(
  'what is in a collapsible and in an embed is found',
  [nested.users, nested.media.map(({ url }) => url)].join(),
  '100000000000000001,https://a.test/1.png,https://a.test/2.png'
);
const audioEmbed = embed({
  type: 'audio',
  url: 'https://a.test/a.mp3',
  audio: { url: 'https://a.test/a.mp3', proxy_url: 'https://m.test/a.mp3' },
} as unknown as APIEmbed);
check('the player of an audio link', /<audio [^>]*src="https:\/\/m\.test\/a\.mp3" controls/.test(audioEmbed), true);
const componentEmbed = embed({
  type: 'components',
  url: 'https://a.test',
  components: [{ type: 17, components: [display('from a page')] }],
} as unknown as APIEmbed);
check(
  'an embed made of components is only them',
  componentEmbed.startsWith('<div class="dmsg-components dmsg-components--v2"><div class="dmsg-container">'),
  true
);

console.log('messages');
const author = { id: '100000000000000001', username: 'mia', global_name: 'Mia' };
const said = (
  value: Omit<DrawnMessage, 'author'> & { author?: DrawnMessage['author'] },
  settings?: DiscordProviderProps
) => draw(<Message message={{ author, ...value }} />, settings).replace(/^(<link [^>]*>)+/, '');
check(
  'a name, and a face for who has none',
  /embed\/avatars\/\d\.png.*dmsg-message-author">Mia</.test(said({ content: 'Hi' })),
  true
);
check('an app says so', said({ author: { ...author, bot: true } }).includes('dmsg-app-tag">APP<'), true);
check(
  'the name and the color the page knows',
  /style="color:#2ecc71">Boss</.test(
    said({}, { data: { users: { '100000000000000001': { name: 'Boss', color: 0x2ecc71 } } } })
  ),
  true
);
check('an id that is not one', said({ author: { id: 'preview', username: 'x' } }).includes('avatars/0.png'), true);
check(
  'an image in the place of its link',
  said({ content: 'https://g.test', embeds: [gif] }).includes('dmsg-message-content'),
  false
);
check(
  'V2 has nothing of the rest',
  said({ flags: 1 << 15, content: 'old', components: [row()] as unknown as APIMessageTopLevelComponent[] }).includes(
    'old'
  ),
  false
);

const other = { id: '100000000000000002', username: 'leo' };
const copied = { data: { media: { 'https://a.test/f': 'data:text/plain;base64,aGk=' } } };
const upload = (name: string, type: string, more = {}) => ({
  id: name,
  filename: name,
  size: 2048,
  url: `https://a.test/${name}`,
  proxy_url: '',
  content_type: type,
  ...more,
});
const count = (html: string, part: string) => html.split(part).length - 1;

const replied = {
  message_reference: { type: 0, channel_id: '1' },
  referenced_message: { author: other, content: '**hey**\nthere' },
  mentions: [other],
} as unknown as DrawnMessage;
check('a reply says to whom, and that it notified them', said(replied).includes('dmsg-reply-author">@leo<'), true);
check(
  'in one line',
  said(replied).includes('dmsg-reply-text"><span class="dmsg-markdown dmsg-markdown--inline"><strong'),
  true
);
check(
  'a reply to a message that is gone',
  said({ message_reference: { type: 0 }, referenced_message: null } as unknown as DrawnMessage).includes(
    'could not be loaded'
  ),
  true
);
check(
  'a pin refers to a message without answering it',
  said({ message_reference: { type: 0 } } as unknown as DrawnMessage).includes('dmsg-reply'),
  false
);
check(
  'the answer to a command says who used it',
  /dmsg-reply-author">leo<.* used .*dmsg-command.*play</.test(
    said({ interaction: { id: '1', type: 2, name: 'play', user: other } } as unknown as DrawnMessage)
  ),
  true
);
check(
  'images and videos go together, and the rest under them',
  [
    said({
      attachments: [upload('a.pdf', 'application/pdf'), upload('b.png', 'image/png'), upload('c.mp4', 'video/mp4')],
    }),
  ].map((html) =>
    [
      count(html, 'dmsg-gallery-item '),
      html.indexOf('dmsg-gallery ') < html.indexOf('dmsg-attachment-files'),
      count(html, 'dmsg-file"'),
    ].join()
  )[0],
  '2,true,1'
);
check(
  'an image that no browser shows gets a card, unless it was converted',
  [
    said({ attachments: [upload('a.psd', 'image/vnd.adobe.photoshop')] }),
    said(
      { attachments: [upload('a.psd', 'image/vnd.adobe.photoshop')] },
      { data: { media: { 'https://a.test/a.psd': 'data:image/webp;base64,AA' } } }
    ),
  ]
    .map((html) => html.includes('dmsg-gallery'))
    .join(),
  'false,true'
);
check(
  'a file that hides itself',
  said({ attachments: [upload('SPOILER_a.png', 'image/png')] }).includes('dmsg-spoiler--hidden'),
  true
);
check(
  'a file left out leaves nothing',
  said({ attachments: [upload('a.png', 'image/png')] }, { data: { media: { 'https://a.test/a.png': null } } }).includes(
    'dmsg-gallery'
  ),
  false
);
check(
  'audio has a player',
  said({ attachments: [upload('a.mp3', 'audio/mpeg')] }).includes('<audio class="dmsg-file-player"'),
  true
);
const listing = said(
  { attachments: [upload('a.txt', 'text/plain')] },
  { data: { textFiles: { 'https://a.test/a.txt': { text: Array(120).fill('x').join('\n'), bytesLeft: 0 } } } }
);
check(
  'a text file shows its start',
  [listing.includes('(20 lines left)'), listing.includes('Expand (120 lines)')].join(),
  'true,true'
);
const voice = said({
  flags: 1 << 13,
  attachments: [upload('v.ogg', 'audio/ogg', { waveform: '/wA=', duration_secs: 65 })],
});
check(
  'a recording',
  [voice.includes('1:05'), count(voice, 'dmsg-voice-waveform-bar') > 30, voice.includes('height:24px')].join(),
  'true,true,true'
);
check(
  'with a waveform that is not one',
  said({
    flags: 1 << 13,
    attachments: [upload('v.ogg', 'audio/ogg', { waveform: '%', duration_secs: null })],
  }).includes('dmsg-voice-waveform-bar'),
  true
);
const poll = {
  question: { text: 'Tea?' },
  answers: [
    { answer_id: 1, poll_media: { text: 'Yes', emoji: { name: '🍵' } } },
    { answer_id: 2, poll_media: { text: 'No' } },
  ],
  expiry: null,
  allow_multiselect: false,
  layout_type: 1,
  results: {
    is_finalized: true,
    answer_counts: [
      { id: 1, count: 3, me_voted: false },
      { id: 2, count: 1, me_voted: false },
    ],
  },
};
const voted = said({ poll } as unknown as DrawnMessage);
check(
  'a poll that ended',
  [voted.includes('75% (3)'), count(voted, 'dmsg-poll-answer--winner'), voted.includes('Final results')].join(),
  'true,1,true'
);
check(
  'a poll nobody answered has no winner',
  said({ poll: { ...poll, results: { is_finalized: true, answer_counts: [] } } } as unknown as DrawnMessage).includes(
    '--winner'
  ),
  false
);
{
  const warnings: unknown[] = [];
  const original = console.error;
  console.error = (...args: unknown[]) => warnings.push(args[0]);
  const answers = ['yes', 'no'].map((answer) => ({ poll_media: { text: answer } }));
  const drawn = said({ poll: { question: { text: 'a?' }, answers } } as unknown as DrawnMessage);
  console.error = original;
  check(
    'a poll that is still to be sent, whose answers have no id',
    `${drawn.includes('yes')} ${drawn.includes('no')} ${warnings.length}`,
    'true true 0'
  );
}
const forwarded = said({
  message_reference: { type: 1 },
  message_snapshots: [
    {
      message: {
        content: 'from there',
        embeds: [],
        attachments: [upload('b.png', 'image/png')],
        timestamp: '2024-01-01T00:00:00Z',
      },
    },
  ],
} as unknown as DrawnMessage);
check('a forwarded message', /dmsg-forwarded.*Forwarded.*from there.*dmsg-gallery/.test(forwarded), true);
check('is not a reply', forwarded.includes('dmsg-reply'), false);
check(
  'reactions',
  said({ reactions: [{ emoji: { id: '5', name: 'gg' }, count: 2 }] } as unknown as DrawnMessage).includes(
    'emojis/5.png'
  ),
  true
);
check(
  'a sticker, and one that only a player shows',
  said({
    sticker_items: [
      { id: '7', name: 'wave', format_type: 1 },
      { id: '8', name: 'lot', format_type: 3 },
    ],
  }).replace(/.*stickers\/(\d).*dmsg-sticker-name">(\w+).*/, '$1,$2'),
  '7,lot'
);
check(
  'a thread',
  said({ thread: { id: '1', name: 'Help', message_count: 1 } } as unknown as DrawnMessage).includes('1 Message ›'),
  true
);
check(
  'the tag of a server',
  said({
    author: { ...author, primary_guild: { identity_enabled: true, identity_guild_id: '1', tag: 'NYOX', badge: 'b' } },
  }).includes('guild-tag-badges/1/b.png'),
  true
);
check(
  'one after another of the same author still says who, for the scripts of a page',
  /dmsg-message--continuation.*dmsg-message-author/.test(
    draw(<Message message={{ author, content: 'x' }} isContinuation />)
  ),
  true
);
const guild = { id: '100000000000000000', name: "Ana's Shop", icon: null, description: null, features: [] };
const invited = (invites: Record<string, unknown>) =>
  said({ content: 'discord.gg/abc discord.gg/gone discord.gg/unknown' }, {
    data: { invites },
  } as unknown as DiscordProviderProps);
const cards = invited({ abc: { code: 'abc', guild }, gone: null });
check(
  'an invite has a card, and one that ended says so',
  [count(cards, 'class="dmsg-invite"'), count(cards, 'Invalid Invite'), cards.includes('>AS<')].join(),
  '1,1,true'
);
check(
  'an invite whose server has an id that is not one',
  invited({ abc: { code: 'abc', guild: { ...guild, id: 'x' } } }).includes('Est.'),
  false
);
const whole = findReferences({
  ...replied,
  author,
  content: 'discord.gg/abc',
  attachments: [upload('a.png', 'image/png'), upload('b.pdf', 'application/pdf')],
});
check(
  'all that a message needs',
  [whole.users.join('+'), whole.invites.join(), whole.media.map(({ url }) => url).join()].join(' '),
  '100000000000000001+100000000000000002 abc https://a.test/a.png'
);
check(
  'a card of a saved file links to the copy',
  draw(<FileCard url="https://a.test/f" name="f" />, copied).includes('href="data:text/plain'),
  true
);
check(
  'a line about the channel',
  draw(
    <SystemMessage icon="join" timestamp="2024-01-01T00:00:00Z">
      <strong>Leo</strong> joined
    </SystemMessage>
  ).includes('Leo</strong> joined<time'),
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
check(
  'the scripts of a page are some',
  [browserScript, menuScript, labelScript({ en: DEFAULT_LABELS })].map((script) => typeof new Function(script)).join(),
  'function,function,function'
);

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

  console.log('for an editor');
  {
    const message = {
      author: { id: '1', username: 'a' },
      content: 'hi [x](https://a.b)',
      embeds: [
        {
          title: '',
          description: 'd ||s||',
          url: 'https://a.b',
          author: { name: 'n' },
          image: { url: '' },
          thumbnail: { url: '' },
          fields: [{ name: 'f', value: 'v' }],
          footer: { text: 't' },
        },
        { type: 'components', components: [{ type: 14 }] },
      ],
      components: [
        { type: 1, components: [{ type: 2, style: 5, label: '', url: 'https://a.b' }] },
        {
          type: 17,
          spoiler: true,
          components: [
            { type: 9, components: [{ type: 10, content: '' }], accessory: { type: 11, media: { url: '' } } },
            { type: 12, items: [{ media: { url: 'https://a.b/1.png' } }, { media: { url: '' } }] },
            { type: 13, file: { url: 'attachment://a.pdf' } },
            { type: 14 },
            { type: 1, components: [{ type: 3, custom_id: 'm', options: [{ label: 'o', value: 'o' }] }] },
            { type: 99 },
          ],
        },
        { type: 17, components: [] },
        { type: 24, items: [{ label: '', description: 'd', components: [] }] },
      ],
    } as unknown as DrawnMessage;
    const texts: string[] = [];
    const blanks: string[] = [];
    const edited = draw(
      <EditingProvider
        value={{
          renderText: ({ path, value, drawn }) => (texts.push(`${path}=${value}`), drawn),
          renderBlank: ({ path, kind }) => (blanks.push(`${path}=${kind}`), (<i>{kind}</i>)),
        }}
      >
        <Message message={message} />
      </EditingProvider>
    );
    check(
      'every part says where it is',
      [...edited.matchAll(/data-dmsg-path="([^"]*)"/g)].map(([, path]) => path).join(' '),
      'content embeds.0 embeds.0.author.name embeds.0.title embeds.0.description embeds.0.fields.0 embeds.0.fields.0.name ' +
        'embeds.0.fields.0.value embeds.0.image.url embeds.0.thumbnail.url embeds.0.footer.text ' +
        'embeds.1 embeds.1.components.0 components.0 ' +
        'components.0.components.0 components.1 components.1.components.0 components.1.components.0.accessory ' +
        'components.1.components.0.components.0 components.1.components.1 components.1.components.1.items.0 ' +
        'components.1.components.1.items.1 components.1.components.2 components.1.components.3 components.1.components.4 ' +
        'components.1.components.4.components.0 components.1.components.5 components.2 components.3 components.3.items.0 ' +
        'components.3.items.0.label components.3.items.0.description'
    );
    check(
      'and each text, the empty ones too',
      texts.join(' | '),
      'content=hi [x](https://a.b) | embeds.0.author.name=n | embeds.0.title= | embeds.0.description=d ||s|| | ' +
        'embeds.0.fields.0.name=f | embeds.0.fields.0.value=v | embeds.0.footer.text=t | ' +
        'components.0.components.0.label= | components.1.components.0.components.0.content= | ' +
        'components.3.items.0.label= | components.3.items.0.description=d'
    );
    check(
      'and what is blank',
      blanks.join(' '),
      'embeds.0.image.url=image embeds.0.thumbnail.url=thumbnail components.1.components.0.accessory=thumbnail ' +
        'components.1.components.1.items.1=media components.1.components.5=unknown components.2=container ' +
        'components.3.items.0=collapsibleItem'
    );
    check(
      'nothing answers to a click',
      /href=|role="button"|tabindex|<details/.test(edited.replace(/<link [^>]*>/g, '')),
      false
    );
    const once = (html: string, part: string) => html.split(part).length - 1;
    const preview = {
      author: { id: '1', username: 'a' },
      content: 'hi',
      edited_timestamp: '2026-01-01T00:00:00Z',
      embeds: [{ type: 'article', title: 't', thumbnail: { url: 'https://a.b/large.png' } }],
    } as unknown as DrawnMessage;
    const drawn = draw(
      <EditingProvider value={{ renderText: ({ drawn }) => drawn, renderBlank: ({ kind }) => <i>{kind}</i> }}>
        <Message message={preview} />
      </EditingProvider>
    );
    check('the image of the preview of a page has no second place', once(drawn, 'dmsg-embed-thumbnail"'), 0);
    check('it was edited, said once', once(drawn, '"dmsg-message-edited"'), 1);
    check(
      'in the line of the text',
      /<\/span><\/div><\/div>/.test(drawn.slice(drawn.indexOf('"dmsg-message-edited"'))),
      true
    );
    check('without one, no trace of it', draw(<Message message={message} />).includes('data-dmsg-path'), false);
    const snapshot = { content: 'there', embeds: [{ title: 'x' }], timestamp: '2024-01-01T00:00:00Z' };
    const forward = { ...preview, message_snapshots: [{ message: snapshot }] } as unknown as DrawnMessage;
    const editedForward = draw(
      <EditingProvider value={{ renderText: ({ path }) => <i>{path}</i>, renderBlank: () => null }}>
        <Message message={forward} />
      </EditingProvider>
    );
    check(
      'what is forwarded is not a part of this message',
      `${/data-dmsg-path|<i>/.test(editedForward)} ${editedForward.includes('there')}`,
      'false true'
    );
  }

  console.log(failures === 0 ? '\nall checks passed' : `\n${failures} check(s) failed`);
  process.exit(failures === 0 ? 0 : 1);
}

void main();
