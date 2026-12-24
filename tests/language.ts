/**
 * The language of a transcript: what the server writes, what the page chooses in the browser, and what no language
 * may change. No bot and no network. Run with: npm test
 */
import type * as MockDoc from '@stencil/core/mock-doc' with { 'resolution-mode': 'import' };
import { Client, SnowflakeUtil, type Message, type TextChannel } from 'discord.js';
import { DiscordProvider } from 'discord-message-react';
import { createRequire } from 'node:module';
import { createElement } from 'react';
import { prerenderToNodeStream } from 'react-dom/static';
import DiscordMessages from '../src/generator/transcript';
import { resolveFeatures } from '../src/features';
import { ExportReturnType, generateFromMessages, type CreateTranscriptOptions, type TranscriptLabels } from '../src';
import { resolveLanguage } from '../src/labels';
import { unmarked } from './unmarked';

let failures = 0;
function check(name: string, actual: unknown, expected: unknown) {
  const ok = actual === expected;
  if (!ok) failures++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name} -> got ${actual}, expected ${expected}`);
}

/* eslint-disable @typescript-eslint/no-explicit-any */
const client = new Client({ intents: [] });
const guild = (client.guilds as any)._add({
  id: '100',
  name: 'Test Guild',
  icon: null,
  features: [],
  roles: [],
  channels: [],
  members: [],
  emojis: [],
  stickers: [],
  owner_id: '1',
});
const channel: TextChannel = (client.channels as any)._add(
  { id: '200', type: 0, name: 'tickets', guild_id: '100' },
  guild
);
const alice = { id: '1', username: 'alice', discriminator: '0', global_name: 'Alice', avatar: null };
const bob = { id: '2', username: 'bob', discriminator: '0', global_name: 'Bob', avatar: null };

const YEAR = 2020;
const SENT = Date.UTC(YEAR, 0, 31, 15, 30);
// a message carries its date in its id
let nextId = 0;
const idAt = (increment: number) => {
  const zero = BigInt(0);
  return String(
    SnowflakeUtil.generate({ timestamp: SENT, increment: BigInt(increment), processId: zero, workerId: zero })
  );
};
const FIRST = idAt(0);
function messageIn(target: any, data: Record<string, unknown>): Message {
  return target.messages._add({
    id: idAt(nextId++),
    channel_id: target.id,
    guild_id: target.guildId ?? undefined,
    author: alice,
    content: '',
    timestamp: new Date(SENT).toISOString(),
    edited_timestamp: null,
    tts: false,
    mention_everyone: false,
    mentions: [],
    mention_roles: [],
    attachments: [],
    embeds: [],
    pinned: false,
    type: 0,
    flags: 0,
    ...data,
  });
}
const message = (data: Record<string, unknown>) => messageIn(channel, data);

const threadPayload = {
  id: '900',
  type: 11,
  name: 'Refunds',
  guild_id: '100',
  parent_id: '200',
  thread_metadata: { archived: false, auto_archive_duration: 60, archive_timestamp: new Date(0).toISOString() },
  message_count: 9,
};
const thread = (client.channels as any)._add(threadPayload, guild);
const file = (filename: string, content_type: string) => ({
  id: '5',
  filename,
  content_type,
  size: 2048,
  width: content_type.startsWith('image') ? 40 : null,
  height: content_type.startsWith('image') ? 40 : null,
  url: `https://cdn.test/${filename}`,
  proxy_url: `https://cdn.test/${filename}`,
});
const row = (...components: unknown[]) => ({ type: 1, components });
const messages: Message[] = [
  message({ content: 'Edited (edited) Server', edited_timestamp: new Date(0).toISOString() }),
  message({
    content:
      'who <@10000000000000099> where <#10000000000000098> which <@&10000000000000097> <id:customize> ||hidden||',
  }),
  message({ type: 7, author: bob }),
  message({ type: 1, mentions: [bob] }),
  message({ type: 2, mentions: [bob] }),
  message({ type: 3, call: { participants: ['1', '2'], ended_timestamp: new Date(Date.UTC(YEAR, 0, 31, 15, 35)) } }),
  message({ type: 4, content: 'new-name' }),
  message({ type: 6, message_reference: { channel_id: '200', guild_id: '100', message_id: FIRST } }),
  message({ type: 9, content: '2' }),
  message({ type: 12, content: 'News' }),
  message({ type: 36, content: new Date(Date.UTC(YEAR, 1, 1)).toISOString() }),
  message({ type: 38 }),
  message({
    type: 24,
    embeds: [{ type: 'auto_moderation_message', fields: [{ name: 'rule_name', value: 'Links' }] }],
  }),
  message({
    type: 46,
    embeds: [
      {
        type: 'poll_result',
        fields: [
          { name: 'poll_question_text', value: 'Lunch?' },
          { name: 'victor_answer_text', value: 'Pizza' },
          { name: 'victor_answer_votes', value: '3' },
          { name: 'total_votes', value: '4' },
        ],
      },
    ],
  }),
  message({ type: 19, content: 'a reply', message_reference: { channel_id: '200', guild_id: '100', message_id: '5' } }),
  message({
    components: [
      row({ type: 3, custom_id: 'a', options: [{ label: 'One', value: '1' }] }),
      row({ type: 5, custom_id: 'b' }),
    ],
  }),
  message({ attachments: [{ id: '5', filename: 'a.pdf', size: 2048, url: 'https://cdn.test/a.pdf', proxy_url: '' }] }),
  message({
    content: 'metadata',
    interaction_metadata: { id: '6', type: 2, user: bob, authorizing_integration_owners: {} },
  }),
  message({ attachments: [file('SPOILER_a.png', 'image/png')] }),
  message({ id: '900', content: 'a thread', flags: 32, thread: threadPayload }),
];
messageIn(thread, { content: 'in the thread', author: bob });
messageIn(thread, { content: '', attachments: [file('b.zip', 'application/zip')] });
thread.messages.fetch = async (options: { before?: string }) =>
  thread.messages.cache
    .filter(() => !options.before)
    .sort((a: Message, b: Message) => Number(BigInt(b.id) - BigInt(a.id)));
/* eslint-enable @typescript-eslint/no-explicit-any */

const callbacks = { resolveChannel: () => null, resolveUser: () => null, resolveRole: () => null };
const render = (options: CreateTranscriptOptions<ExportReturnType> = {}) =>
  generateFromMessages(messages, channel, {
    fetchMembers: false,
    saveThreadMessages: true,
    callbacks,
    ...options,
    returnType: ExportReturnType.String,
  });

const HEAD = /<script>[^]*?<\/script>/g;
const bodyOf = (page: string) => page.slice(page.indexOf('<body')).replaceAll('<!-- -->', '');

async function main() {
  const { MockElement, MockHTMLElement, MockWindow } = createRequire(__filename)(
    '@stencil/core/mock-doc'
  ) as typeof MockDoc;

  /** The page after its scripts ran in a browser with these languages. */
  const open = (page: string, languages: string[]) => {
    const win: any = new MockWindow(page.replace(HEAD, '')); // eslint-disable-line @typescript-eslint/no-explicit-any
    const doc: Document = win.document;
    win.matchMedia = () => ({ matches: true, addEventListener() {} });
    const listeners: Array<() => void> = [];
    const listen = doc.addEventListener.bind(doc);
    win.document.addEventListener = (type: string, listener: never) => {
      if (type === 'DOMContentLoaded') listeners.push(listener);
      else listen(type, listener);
    };
    Object.defineProperty(doc, 'readyState', { value: 'loading', configurable: true });
    class Observer {
      observe() {}
    }
    const names = ['window', 'document', 'Element', 'HTMLElement', 'MutationObserver', 'ResizeObserver', 'navigator'];
    const values = [win, doc, MockElement, MockHTMLElement, Observer, Observer, { languages, language: languages[0] }];
    const errors: unknown[] = [];
    // the scripts are in the head, where the page is not there yet
    const body = Array.from(doc.body.childNodes);
    body.forEach((node) => doc.body.removeChild(node));
    for (const [script] of page.matchAll(HEAD)) {
      const run = new Function(...names, 'console', 'setTimeout', 'setInterval', script.slice(8, -9));
      const failed = { error: (error: unknown) => errors.push(error) };
      run(...values, failed, () => 0, () => 0); // prettier-ignore
    }
    body.forEach((node) => doc.body.appendChild(node));
    listeners.forEach((listener) => listener());
    return {
      win,
      doc,
      errors,
      text: (selector: string) => doc.querySelector(selector)?.textContent?.replace(/\s+/g, ' ').trim(),
      attribute: (selector: string, name: string) => doc.querySelector(selector)?.getAttribute(name),
    };
  };

  console.log('\n== what the server writes ==');
  const auto = await render();
  const english = await render({ locale: 'en' });
  const portuguese = await render({ locale: 'pt-BR' });
  check('without a language, it is the page in English with marks', unmarked(auto), unmarked(english));
  check('and it does have marks', auto.includes('data-dmsg-label="edited"'), true);
  check('a fixed language has none', /data-dmsg-(label|slot|attributes)=/.test(bodyOf(portuguese)), false);
  check(
    'and says which one it is',
    [auto, english, portuguese].map((page) => /<html lang="([^"]*)"/.exec(page)?.[1]).join(),
    'en,en,pt-BR'
  );
  const written = bodyOf(portuguese);
  const has = (...texts: string[]) => texts.filter((text) => !written.includes(text)).join(' | ');
  check(
    'every line of the channel is in Portuguese',
    has(
      '(editado)',
      '@usuário-desconhecido',
      '<em>desconhecido</em>',
      '@cargo desconhecido',
      'Canais &amp; Cargos',
      '<strong>Alice</strong> adicionou <strong>Bob</strong> ao grupo.',
      '<strong>Alice</strong> removeu <strong>Bob</strong> do grupo.',
      'iniciou uma chamada que durou 5 minutos.',
      'mudou o nome do canal: <strong>new-name</strong>.',
      '>uma mensagem</strong> neste canal. Ver todas as <strong data-open-pins="">mensagens fixadas</strong>.',
      'impulsionou o servidor <strong>2</strong> vezes! Test Guild chegou a <strong>Nível 1!</strong>',
      'adicionou <strong>News</strong> a este canal.',
      'ativou ações de segurança até ',
      'denunciou um ataque coordenado a Test Guild.',
      'AutoMod sinalizou uma mensagem enviada por <strong>Alice</strong> pela regra <strong>Links</strong>.',
      'A enquete <strong>Lunch?</strong> de <strong>Alice</strong> foi encerrada.',
      'A mensagem não pôde ser carregada',
      'Faça uma seleção',
      'Selecionar usuário',
      'aria-label="Baixar"',
      '9 mensagens ›',
      'Últimas 2 de 9 mensagens no tópico',
      'Este é o começo do canal #tickets.',
      '20 mensagens exportadas.',
      'um comando',
      'data-last-text="Anexo"',
      'Feito com <a'
    ),
    ''
  );
  check('and so are its dates', written.includes('>31/01/2020, 15:30<'), true);
  check(
    'also the one of the last message of a thread, which a script turns into how long ago',
    /data-relative-time="[^"]*">31 de jan\. de 2020</.test(written),
    true
  );
  check('what a person wrote is left alone', written.includes('Edited (edited) Server'), true);
  check('a fixed page only carries its language', portuguese.includes('Jump To Present'), false);

  console.log('\n== what the page chooses ==');
  const inPortuguese = open(auto, ['pt-BR', 'en-US']);
  check('no script failed', inPortuguese.errors.map(String).join(), '');
  check(
    'a browser in Portuguese',
    inPortuguese.text('.discord-transcript-footer-pill > span'),
    '20 mensagens exportadas.'
  );
  check('with the page saying so', inPortuguese.doc.documentElement.getAttribute('lang'), 'pt');
  const normal = (html: string) => html.replace(/\s+/g, ' ').replace(/ (lang|dir)="[^"]*"/g, '');
  const linesOf = (selector: string, { doc }: ReturnType<typeof open>) =>
    Array.from(doc.querySelectorAll(selector)).map((line) => normal(line.textContent ?? '')).join('\n'); // prettier-ignore
  const fixed = open(portuguese, ['en-US']);
  for (const selector of [
    '.dmsg-system-message-text',
    '.dmsg-message',
    '.dmsg-thread',
    'summary',
    'footer',
    'header',
  ]) {
    check(
      `it reads as the one the server wrote in Portuguese: ${selector}`,
      linesOf(selector, inPortuguese) === linesOf(selector, fixed),
      true
    );
  }
  const attributesOf = (name: string, { doc }: ReturnType<typeof open>) =>
    Array.from(doc.querySelectorAll(`[${name}]`)).map((node) => node.getAttribute(name)).join('\n'); // prettier-ignore
  for (const name of ['aria-label', 'title', 'data-label', 'data-last-text', 'data-channel-name', 'placeholder']) {
    check(`there are attributes to compare: ${name}`, attributesOf(name, fixed) !== '', true);
    check(`and so do its attributes: ${name}`, attributesOf(name, inPortuguese) === attributesOf(name, fixed), true);
  }
  check(
    'what was in the braces keeps its marks for the other scripts',
    inPortuguese.doc.querySelector('.dmsg-system-message [data-goto]')?.getAttribute('data-goto'),
    FIRST
  );
  check('how long ago is in it as well', inPortuguese.text('[data-relative-time]'), '>30d atrás');
  check('the Portuguese of Portugal gets it too', open(auto, ['pt-PT']).doc.documentElement.getAttribute('lang'), 'pt');
  const inFrench = open(auto, ['fr-FR', 'fr']);
  check(
    'any other language stays in English',
    inFrench.text('.discord-transcript-footer-pill > span'),
    'Exported 20 messages.'
  );
  check('and says it is in English', inFrench.doc.documentElement.getAttribute('lang'), 'en');
  check('with the dates of the reader', inFrench.win.$discordLabels.locale, 'fr-FR');
  check('the first language there is a text for', open(auto, ['fr', 'pt-BR', 'en']).win.$discordLabels.language, 'pt');
  check('a browser that says nothing valid', open(auto, ['en-US@posix', '']).win.$discordLabels.locale, undefined);
  check('a fixed language does not follow the browser', fixed.win.$discordLabels.locale, 'pt-BR');

  console.log('\n== the scripts of the page ==');
  const { win, doc } = inPortuguese;
  const label = (name: string, values?: Record<string, unknown>) => win.$discordLabels.write(name, values);
  check('a number as the reader writes it', label('results', { count: 1234 }), '1.234 resultados');
  check('a value that looks like a replacement', label('searchIn', { channel: "$& $' {x}" }), "Buscar $& $' {x}");
  check('a value that is missing', label('searchIn'), 'Buscar {channel}');
  const hostile = '<img src=x onerror=alert(1)>';
  check(
    'a label is escaped in markup and its values are not',
    win.__transcript.html('startedBy', { user: '<b>x</b>' }),
    'Iniciado por <b>x</b>'
  );
  const input = doc.querySelector('.discord-transcript-search-input') as HTMLInputElement;
  check('the search names the channel', input.getAttribute('placeholder'), 'Buscar tickets');
  const type = (text: string) => {
    input.value = text;
    input.dispatchEvent(new win.Event('input'));
  };
  const chips = () =>
    Array.from(doc.querySelectorAll('.discord-transcript-search-chips > *'), (chip) => chip.textContent).join('|');
  type('de:');
  check('an operator in Portuguese', chips(), 'de:');
  type('alice ');
  check('with a person', chips(), 'de: Alice');
  type('has:');
  type('arquivo ');
  check('one in English, with a kind in Portuguese', chips(), 'de: Alice|tem: arquivo');
  type('tem:');
  type('sound ');
  check('and the other way around', chips(), 'de: Alice|tem: arquivo|tem: som');

  input.value = '';
  type('de:');
  type('zzz');
  (doc.querySelector('.discord-transcript-search-input') as HTMLElement).dispatchEvent(
    new win.KeyboardEvent('keydown', { key: 'Enter' })
  );
  check('an operator that finds nobody stays as it was typed', input.value, 'de:zzz');
  check(
    'a label with a name that every object has does not stop a script',
    open(await render({ labels: { en: { search: '{constructor}' } } }), ['en']).attribute(
      '.discord-transcript-search-toggle',
      'aria-label'
    ),
    '{constructor}'
  );

  console.log('\n== labels of your own ==');
  const labels: Record<string, Partial<TranscriptLabels>> = {
    en: { edited: 'changed', jump: undefined },
    'PT-br': { forwarded: 'x', edited: 'mexida', threads: hostile },
    fr: { exportedMessages: '{count} messages exportés.', edited: '</script><script>alert(1)</script>' },
  };
  const own = await render({ labels });
  check('one in English is what the server writes', bodyOf(own).includes('>changed</span>'), true);
  check('one that is not a text is ignored', open(own, ['en']).win.$discordLabels.labels.jump, 'Jump');
  const ownPortuguese = open(own, ['pt-BR']);
  check('one for a longer tag', ownPortuguese.text('.dmsg-message-edited'), 'mexida');
  check(
    'and the rest of its language',
    ownPortuguese.text('.discord-transcript-header-topic'),
    'Este é o começo do canal #tickets.'
  );
  check('a shorter tag does not get it', open(own, ['pt']).text('.dmsg-message-edited'), '(editado)');
  check('it is not markup in the page', ownPortuguese.win.__transcript.html('threads').includes('<img'), false);
  const ownFrench = open(own, ['fr-CA']);
  check('another language', ownFrench.text('.discord-transcript-footer-pill > span'), '20 messages exportés.');
  check(
    'what it leaves out is in English',
    ownFrench.text('.discord-transcript-header-topic'),
    'This is the start of #tickets channel.'
  );
  check('a text cannot end the script', own.includes('</script><script>alert(1)'), false);
  check('and is written as text', ownFrench.text('.dmsg-message-edited'), '</script><script>alert(1)</script>');
  check(
    'a fixed language of your own',
    bodyOf(await render({ labels, locale: 'fr' })).includes('20 messages exportés.'),
    true
  );

  const odd = open(
    await render({
      labels: {
        en: { pinned: 'Pinned.' },
        pt: {
          boostedTimes: '{user}, {user} e {count}',
          boostLevel: '{level} {level} {server}',
          leftGroup: '{constructor}',
        },
      },
    }),
    ['pt']
  );
  check(
    'a value used twice is there twice',
    Array.from(odd.doc.querySelectorAll('.dmsg-system-message-text'), (line) => line.textContent).some((text) =>
      text?.startsWith('Alice, Alice e 2')
    ),
    true
  );
  check(
    'a line without the value its translation needs stays as it was written',
    Array.from(odd.doc.querySelectorAll('.dmsg-system-message-text'), (line) => line.textContent).some((text) =>
      text?.startsWith('Pinned.')
    ),
    true
  );
  check(
    'also with a label of its own in it',
    Array.from(odd.doc.querySelectorAll('.dmsg-system-message-text'), (line) => line.textContent).some((text) =>
      text?.includes('Nível 1! Nível 1! Test Guild')
    ),
    true
  );
  check('a name that every object has is not a value', odd.win.$discordLabels.write('leftGroup'), '{constructor}');

  const langOf = async (options: CreateTranscriptOptions<ExportReturnType>) =>
    /<html lang="([^"]*)"/.exec(await render(options))?.[1];
  check('a page says the language its texts are in', await langOf({ locale: 'fr' }), 'en');
  check('which is yours where you wrote them', await langOf({ locale: 'fr-CA', labels }), 'fr-CA');

  const warned: string[] = [];
  const said = console.warn;
  console.warn = (text: string) => warned.push(text);
  const underscored = resolveLanguage(undefined, { pt_BR: { edited: 'x' } });
  console.warn = said;
  check('labels for what is not a language are left out, with a warning', `${'pt_br' in underscored.languages}/${warned.length}`, 'false/1'); // prettier-ignore

  console.log('\n== other pages ==');
  const invited = await generateFromMessages([message({ content: 'discord.gg/djs' })], channel, {
    returnType: ExportReturnType.String,
    fetchMembers: false,
    callbacks: {
      ...callbacks,
      resolveInvite: () => ({
        code: 'djs',
        guild: { id: '222078108977594368', name: 'Acme', icon: null, description: null, features: [] },
        approximate_presence_count: 1234,
        approximate_member_count: 55495,
      }),
    },
  });
  const membersIn = (language: string) =>
    Array.from(
      open(invited, [language]).doc.querySelectorAll('[data-dmsg-label="online"], [data-dmsg-label="members"]'),
      (count) => count.textContent
    ).join(' / ');
  check('numbers in English for an American', membersIn('en-US'), '1,234 Online / 55,495 Members');
  check('in the same words, as another country writes them', membersIn('de-DE'), '1.234 Online / 55.495 Members');
  check('and in Portuguese', membersIn('pt-BR'), '1.234 online / 55.495 membros');

  /* eslint-disable @typescript-eslint/no-explicit-any */
  // who the other person is depends on who the bot is
  (client as any).user = { id: '8' };
  const direct = (client.channels as any)._add({
    id: '300',
    type: 1,
    recipients: [{ id: '7', username: 'ana.m', discriminator: '0', global_name: 'Ana', avatar: null }],
  });
  /* eslint-enable @typescript-eslint/no-explicit-any */
  const directPage = await generateFromMessages([messageIn(direct, { content: 'hi' })], direct, {
    returnType: ExportReturnType.String,
    callbacks,
  });
  const inDirect = open(directPage, ['pt-BR']);
  check('a direct message has its title in the language', inDirect.doc.title, 'Mensagens diretas');
  check(
    'and its search has the name of the person',
    inDirect.attribute('.discord-transcript-search-input', 'placeholder'),
    'Buscar ana.m'
  );

  const poll = (fields: Record<string, string>) =>
    message({
      type: 46,
      embeds: [{ type: 'poll_result', fields: Object.entries(fields).map(([name, value]) => ({ name, value })) }],
    });
  const uncounted = await generateFromMessages(
    [poll({ poll_question_text: 'Q', victor_answer_text: 'A', victor_answer_votes: '3' })],
    channel,
    { returnType: ExportReturnType.String, locale: 'en', callbacks }
  );
  check(
    'a poll without a total keeps its votes',
    bodyOf(uncounted).includes('Winner: <strong>A</strong> with 3 votes.'),
    true
  );

  const drawn = async (labels?: { edited: string }) => {
    const alone = await DiscordMessages({
      messages: [messages[0]],
      channel,
      features: resolveFeatures({}),
      threads: new Map(),
      filtered: false,
      callbacks: { ...callbacks, resolveImageSrc: () => undefined, resolveVoiceSrc: () => undefined },
      poweredBy: true,
      favicon: 'guild',
    });
    const { prelude } = await prerenderToNodeStream(createElement(DiscordProvider, { labels }, alone));
    let html = '';
    for await (const part of prelude) html += part;
    return html;
  };
  const alone = await drawn({ edited: '(mine)' });
  check('inside a page of yours, the labels are the ones around it', alone.includes('>(mine)<'), true);
  check('the rest is in English', alone.includes('This is the start of #') && alone.includes('Exported '), true);
  check('and nothing is marked, since no script reads it', alone.includes('data-dmsg-label'), false);

  console.log('\n== options ==');
  const footer = open(await render({ footerText: '{number} saved' }), ['pt-BR']);
  check(
    'a footer of your own is left alone',
    footer.text('.discord-transcript-footer-pill')?.startsWith('20 saved'),
    true
  );
  const warnings: string[] = [];
  const { warn } = console;
  console.warn = (text: string) => warnings.push(text);
  const wrong = resolveLanguage('not a language');
  console.warn = warn;
  check('a language that is not one is ignored, with a warning', `${wrong.locale}/${warnings.length}`, 'undefined/1');
  const plain = await render({ ui: false });
  check('without the interface', open(plain, ['pt-BR']).text('.dmsg-message-edited'), '(editado)');

  console.log(failures === 0 ? '\nall checks passed' : `\n${failures} FAILURE(S)`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
