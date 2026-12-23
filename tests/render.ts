/**
 * Render tests that need no bot and no network.
 *
 * Messages are built from raw API payloads through discord.js' own structures,
 * so the renderers see the same objects they would get from a live channel.
 * Run with: npm test
 */
import type * as MockDoc from '@stencil/core/mock-doc' with { 'resolution-mode': 'import' };
import debug from 'debug';
import { parseMarkdown } from 'discord-message-markdown';
import {
  Client,
  Collection,
  MessageFlags,
  SnowflakeUtil,
  type APIAttachment,
  type Channel,
  type Message,
  type TextChannel,
} from 'discord.js';
import { createRequire } from 'node:module';
import { ExportReturnType, generateFromMessages } from '../src';
import { embedAssets } from '../src/downloader/assets';
import { adoptingSources, EmbeddedFiles } from '../src/downloader/embedded';
import renderPage from '../src/generator';
import { activeFeatures, resolveFeatures, type FeatureDescriptor } from '../src/features';
import { uiImagePreviewFeature } from '../src/features/ui/imagePreview';
import { uiMemberListFeature } from '../src/features/ui/memberList';
import { buildMemberGroups } from '../src/utils/memberGroups';
import { uiPinnedMessagesFeature } from '../src/features/ui/pinnedMessages';
import { uiSearchFeature } from '../src/features/ui/search';
import { uiServerTagsFeature } from '../src/features/ui/serverTags';
import { uiMessageActionsFeature } from '../src/features/ui/messageActions';
import { uiJumpToPresentFeature } from '../src/features/ui/jumpToPresent';
import { uiProfileCardsFeature } from '../src/features/ui/profileCards';
import { uiThreadModalFeature } from '../src/features/ui/threadModal';
import { uiVoicePlayerFeature } from '../src/features/ui/voicePlayer';
import { applyServerTags, enableAudioPlayback } from '../src/static/client';
import { prelude } from '../src/static/prelude';
import type { UiOptions } from '../src/types';
import { sanitizeFilename } from '../src/utils/filename';
import { finishInvites, showTimes } from '../src/static/client';
import { findInviteCodes, type InviteData } from '../src/utils/invites';
import { emojiByName } from '../src/utils/emojiNames';
import { isTextFile } from '../src/utils/textFiles';
import { buildProfileCards } from '../src/utils/profileCards';
import { hasFlag } from '../src/utils/utils';
import { emojiUrl } from 'discord-message-react';

let failures = 0;
function check(name: string, actual: unknown, expected: unknown) {
  const ok = actual === expected;
  if (!ok) failures++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name} -> got ${actual}, expected ${expected}`);
}

const GUILD_ID = '100';
const CHANNEL_ID = '200';

// `_add` is how discord.js itself turns gateway payloads into structures
/* eslint-disable @typescript-eslint/no-explicit-any */
const client = new Client({ intents: [] });
const guild = (client.guilds as any)._add({
  id: GUILD_ID,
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
  { id: CHANNEL_ID, type: 0, name: 'tickets', guild_id: GUILD_ID },
  guild
);

let nextId = 1000;
// a message lands in the channel it is added to: the ticket channel, a thread or a DM
function messageIn(target: any, data: Record<string, unknown>): Message {
  return target.messages._add({
    id: String(nextId++),
    channel_id: target.id,
    guild_id: target.guildId ?? undefined,
    author: { id: '1', username: 'alice', discriminator: '0', global_name: 'Alice', avatar: null },
    content: '',
    timestamp: new Date(0).toISOString(),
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

function message(data: Record<string, unknown>): Message {
  return messageIn(channel, data);
}
/* eslint-enable @typescript-eslint/no-explicit-any */

function render(messages: Message[], resolveImageSrc?: (attachment: APIAttachment) => string | null | undefined) {
  return generateFromMessages(messages, channel, {
    returnType: ExportReturnType.String,
    callbacks: {
      // keep the mention resolvers off the network
      resolveChannel: () => null,
      resolveUser: () => null,
      resolveRole: () => null,
      ...(resolveImageSrc ? { resolveImageSrc } : {}),
    },
  });
}

/* eslint-disable @typescript-eslint/no-explicit-any */
type ThreadStub = { calls: number; inFlight: number; maxInFlight: number; limits: number[] };

// builds a parent message whose thread offers `total` messages through a counting `messages.fetch`
function messageWithThread(total: number, options: { fail?: boolean; delay?: boolean; carol?: boolean } = {}) {
  const id = String(nextId++);
  const payload = {
    id,
    type: 11,
    name: `thread-${id}`,
    guild_id: GUILD_ID,
    parent_id: CHANNEL_ID,
    thread_metadata: { archived: false, auto_archive_duration: 60, archive_timestamp: new Date(0).toISOString() },
    message_count: total,
  };
  const thread = (client.channels as any)._add(payload, guild);
  const parent = message({ id, content: 'parent', flags: 32, thread: payload });
  const stub: ThreadStub = { calls: 0, inFlight: 0, maxInFlight: 0, limits: [] };
  const all = Array.from({ length: total }, (_, i) =>
    messageIn(thread, {
      content: `thread message ${i}`,
      author:
        options.carol && i % 2
          ? { id: '3', username: 'carol', discriminator: '0', global_name: 'Carol', avatar: null }
          : { id: '2', username: 'bob', discriminator: '0', global_name: 'Bob', avatar: null },
    })
  ).reverse(); // newest first, like Discord
  thread.messages.fetch = async (opts: { limit: number; before?: string }) => {
    stub.calls++;
    stub.limits.push(opts.limit);
    stub.inFlight++;
    stub.maxInFlight = Math.max(stub.maxInFlight, stub.inFlight);
    if (options.delay) await new Promise((resolve) => setTimeout(resolve, 10));
    stub.inFlight--;
    if (options.fail) throw new Error('Missing Access');
    const start = opts.before ? all.findIndex((m) => m.id === opts.before) + 1 : 0;
    return new Collection(all.slice(start, start + opts.limit).map((m) => [m.id, m] as [string, Message]));
  };
  return { parent, stub, thread };
}

/* eslint-enable @typescript-eslint/no-explicit-any */

const INLINED = 'data:image/png;base64,INLINED';

const toDataUrl = (type: string, data: Buffer) => `data:${type};base64,${data.toString('base64')}`;

async function main() {
  console.log('\n== plain message ==');
  const plain = await render([message({ content: 'hello **world**' })]);
  check('content rendered', plain.includes('world'), true);
  check('not marked as forwarded', plain.includes('class="discord-forwarded"'), false);

  check('the message carries its date as ISO', /data-timestamp="\d{4}-\d\d-\d\dT[\d:.]+Z"/.test(plain), true);
  check(
    'the pinned list reads that, not the attribute the component reformats',
    (uiPinnedMessagesFeature.clientScript?.(resolveFeatures({})) ?? '').includes("getAttribute('data-timestamp')"),
    true
  );

  console.log('\n== ansi code block ==');
  const ansi = await render([
    message({ content: '```ansi\n\u001b[1;31mError\u001b[0m plain \u001b[4;32;40mok\u001b[0m\n```' }),
  ]);
  check('rendered as an ansi block', ansi.includes('<pre class="dmsg-code-block"><code>'), true);
  check('bold and colour combine', ansi.includes('<span class="dmsg-ansi-31 dmsg-ansi-bold">Error</span>'), true);
  check('reset drops the style', ansi.includes('</span> plain <span'), true);
  check(
    'background and underline',
    ansi.includes('<span class="dmsg-ansi-32 dmsg-ansi-40 dmsg-ansi-underline">ok</span>'),
    true
  );
  check('no escape characters left', ansi.includes('\u001b'), false);
  const plainCode = await render([message({ content: '```js\nconst a = 1;\n```' })]);
  check(
    'other languages keep the regular block',
    plainCode.includes('<pre class="dmsg-code-block" data-language="js">'),
    true
  );

  console.log('\n== join message ==');
  const joinText = async (timestamp: number) => {
    const html = await render([message({ id: SnowflakeUtil.generate({ timestamp }).toString(), type: 7 })]);
    return (html.match(/type="join"[^>]*>([\s\S]*?)<\/discord-system-message>/)?.[1] ?? '').replace(/<[^>]+>/g, '');
  };
  const joinedAt = Date.parse('2026-01-01T00:00:00Z');
  check('the same join message always gets the same text', await joinText(joinedAt), await joinText(joinedAt));
  check(
    'the welcome line is the one the client picks',
    await joinText(joinedAt - (joinedAt % 13)),
    'Alice joined the party.'
  );
  check('another date can get another text', (await joinText(joinedAt)) !== (await joinText(joinedAt + 1)), true);

  console.log('\n== forwarded message ==');
  const forwarded = await render([
    message({
      message_reference: { type: 1, message_id: '999', channel_id: CHANNEL_ID, guild_id: GUILD_ID },
      message_snapshots: [
        {
          message: {
            content: 'snapshot text',
            timestamp: new Date(1000).toISOString(),
            edited_timestamp: null,
            attachments: [
              {
                id: '5',
                filename: 'report.pdf',
                size: 2048,
                url: 'https://cdn.discordapp.com/attachments/1/5/report.pdf',
                proxy_url: 'https://media.discordapp.net/attachments/1/5/report.pdf',
                content_type: 'application/pdf',
              },
            ],
            embeds: [{ type: 'rich', title: 'Snapshot embed' }],
            flags: 0,
            mentions: [],
            mention_roles: [],
            type: 0,
          },
        },
      ],
    }),
  ]);
  check('forward wrapper rendered', forwarded.includes('class="discord-forwarded"'), true);
  check('snapshot content rendered', forwarded.includes('snapshot text'), true);
  check('snapshot attachment rendered', forwarded.includes('report.pdf'), true);
  check('snapshot embed rendered', forwarded.includes('Snapshot embed'), true);
  check('forward not treated as a failed reply', forwarded.includes('Message could not be loaded'), false);

  console.log('\n== reply to a message outside the transcript ==');
  const reply = await render([
    message({
      content: 'a reply',
      type: 19,
      message_reference: { type: 0, message_id: '999', channel_id: CHANNEL_ID, guild_id: GUILD_ID },
    }),
  ]);
  check('missing reply target still reported', reply.includes('Message could not be loaded'), true);

  const olderMessage = {
    id: '998',
    channel_id: CHANNEL_ID,
    author: { id: '2', username: 'bob', discriminator: '0', global_name: 'Bob', avatar: null },
    content: 'is it still on sale?',
    timestamp: new Date(0).toISOString(),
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
  };
  const replyTo = (target: Record<string, unknown>, extra: Record<string, unknown> = {}) =>
    message({
      ...extra,
      content: 'yes',
      type: 19,
      message_reference: { type: 0, message_id: target.id, channel_id: CHANNEL_ID, guild_id: GUILD_ID },
      referenced_message: target,
    });
  const replyMessage = replyTo(olderMessage);
  const cachedReply = await render([replyMessage]);
  check(
    'a reply to a message older than the export previews it from the cache',
    cachedReply.includes('author="Bob"') && cachedReply.includes('is it still on sale'),
    true
  );
  check('without a jump to a message that is not on the page', cachedReply.includes('data-goto="998"'), false);
  const replyTag = (html: string) => /<discord-reply\b[^>]*>/.exec(html)?.[0] ?? '';
  check('a reply that does not ping leaves the name bare', /\smentions\b/.test(replyTag(cachedReply)), false);
  const pingingReply = await render([replyTo({ ...olderMessage, id: '996' }, { mentions: [olderMessage.author] })]);
  check('one that pings marks it with an @', /\smentions\b/.test(replyTag(pingingReply)), true);

  const evictedReply = replyTo({ ...olderMessage, id: '997' });
  channel.messages.cache.delete('997');
  const unloadedReply = await render([evictedReply]);
  check(
    'once evicted, it still names who was replied to',
    unloadedReply.includes('author="Bob"') && unloadedReply.includes('Message could not be loaded.'),
    true
  );

  console.log('\n== thread created system message ==');
  const thread = await render([message({ type: 18, content: 'Billing question' })]);
  check('thread created rendered', thread.includes('started a thread'), true);
  check(
    'a system message carries the time it was sent, not the time of the export',
    /<discord-system-message\b[^>]*\stimestamp="\d{4}-\d\d-\d\dT/.test(thread),
    true
  );
  check('thread name rendered', thread.includes('Billing question'), true);

  console.log('\n== images outside attachments go through resolveImageSrc ==');
  const embed = {
    type: 'rich',
    title: 'With image',
    author: { name: 'Author', icon_url: 'https://example.com/author.png' },
    image: {
      url: 'https://example.com/image.png',
      proxy_url: 'https://media.example/image.png',
      width: 10,
      height: 10,
    },
    thumbnail: { url: 'https://example.com/thumb.png', width: 10, height: 10 },
    footer: { text: 'Footer', icon_url: 'https://example.com/footer.png' },
  };
  const seen: string[] = [];
  const inlinedEmbed = await render([message({ embeds: [embed] })], (attachment) => {
    seen.push(attachment.url);
    return INLINED;
  });
  check('embed image, thumbnail and icons all offered', seen.length, 4);
  check('proxy url preferred for the download', seen.includes('https://media.example/image.png'), true);
  check('embed image inlined', inlinedEmbed.includes(`class="dmsg-embed-image" src="${INLINED}"`), true);
  check('embed remote url gone', inlinedEmbed.includes('https://media.example/image.png'), false);

  const remoteEmbed = await render([message({ embeds: [embed] })]);
  check(
    'embed image stays remote by default',
    remoteEmbed.includes('class="dmsg-embed-image" src="https://media.example/image.png"'),
    true
  );

  const declined = await render([message({ embeds: [embed] })], () => undefined);
  check(
    'declined download keeps the url',
    declined.includes('class="dmsg-embed-image" src="https://media.example/image.png"'),
    true
  );

  const section = message({
    flags: 1 << 15, // IsComponentsV2
    components: [
      {
        type: 9,
        id: 1,
        components: [{ type: 10, id: 2, content: 'section text' }],
        accessory: { type: 11, id: 3, media: { url: 'https://example.com/accessory.png' } },
      },
    ],
  });
  const inlinedSection = await render([section], () => INLINED);
  check('section text rendered', inlinedSection.includes('section text'), true);
  check('section thumbnail inlined', inlinedSection.includes(`src="${INLINED}"`), true);
  check('section thumbnail remote url gone', inlinedSection.includes('https://example.com/accessory.png'), false);

  console.log('\n== markdown ==');
  const subtext = await render([message({ content: 'first\n-# small print\nlast' })]);
  check(
    'subtext is a block, so the next line does not join it',
    /<small class="dmsg-subtext">small print</.test(subtext),
    true
  );

  const unparsable = await render([message({ content: 'before </:123456789012345678> after' })]).catch(
    (error: Error) => error.message
  );
  check(
    'a command without a name is kept as text',
    unparsable.includes('before &lt;/:123456789012345678&gt; after'),
    true
  );

  const commands = await render([
    message({
      content:
        '</ping:123456789012345678> </admin users ban:123456789012345678> <123456789012345678:customize> <123456789012345678:browse> <123456789012345678:guide> <123456789012345678:linked-roles>',
    }),
  ]);
  check('a slash command mention', commands.includes('<span class="dmsg-mention">/<!-- -->ping</span>'), true);
  check('keeps its subcommands', commands.includes('<span class="dmsg-mention">/<!-- -->admin users ban</span>'), true);
  check(
    'server navigation shows the names Discord gives it',
    ['Channels &amp; Roles', 'Browse Channels', 'Server Guide', 'Linked Roles'].every((label) =>
      commands.includes(`</svg>${label}</span>`)
    ),
    true
  );
  const linkedRole = await generateFromMessages(
    [message({ content: '<123456789012345678:linked-roles:123456789012345679>' })],
    channel,
    {
      returnType: ExportReturnType.String,
      callbacks: {
        resolveChannel: () => null,
        resolveUser: () => null,
        resolveRole: (id) =>
          id === '123456789012345679' ? ({ name: 'Verified', hexColor: '#2ecc71' } as never) : null,
      },
    }
  );
  check(
    'linked roles with a role shows that role',
    /class="dmsg-mention dmsg-mention--colored" style="color:#2ecc71[^>]*>@(<!-- -->)?Verified</.test(linkedRole),
    true
  );

  const links = await render([
    message({
      content:
        '[docs](https://example.com/docs) <https://example.com/raw> [masked](javascript:alert(1)) <javascript://%0Aalert(2)>',
    }),
  ]);
  check(
    'a masked link opens in a new tab',
    links.includes(
      '<a class="dmsg-link" href="https://example.com/docs" target="_blank" rel="noopener noreferrer">docs'
    ),
    true
  );
  check(
    'and so does a link in angle brackets',
    links.includes('<a class="dmsg-link" href="https://example.com/raw" target="_blank" rel="noopener noreferrer">'),
    true
  );
  check('a javascript: link of either kind is left as text', /href="javascript/i.test(links), false);
  check('keeping what it said', links.includes('masked') && links.includes('javascript://%0Aalert(2)'), true);

  console.log('\n== buttons and select menus ==');
  const buttonRows = await render([
    message({
      components: [
        {
          type: 1,
          components: [
            { type: 2, style: 5, label: 'Docs', url: 'https://example.com/docs', emoji: { id: null, name: '📖' } },
            { type: 2, style: 1, label: 'Go', custom_id: 'go' },
            { type: 2, style: 4, label: 'Locked', custom_id: 'locked', disabled: true },
            { type: 2, style: 5, label: 'Gone', url: 'https://example.com/gone', disabled: true },
          ],
        },
        {
          type: 1,
          components: [
            {
              type: 3,
              custom_id: 'pick',
              placeholder: 'Pick one',
              options: [
                { label: 'Custom', value: 'a', emoji: { id: '555', name: 'wow', animated: false } },
                { label: 'Plain', value: 'b' },
              ],
            },
          ],
        },
        { type: 1, components: [{ type: 3, custom_id: 'off', disabled: true, options: [{ label: 'X', value: 'x' }] }] },
      ],
    }),
  ]);
  check(
    'link button is an anchor that opens safely',
    buttonRows.includes(
      '<a href="https://example.com/docs" target="_blank" rel="noopener noreferrer" class="discord-button discord-button-link"'
    ),
    true
  );
  check('link button carries the launch icon', buttonRows.includes('class="discord-button-launch"'), true);
  check(
    'button emoji is an image with empty alt',
    /<img src="[^"]*1f4d6\.svg" alt="" class="discord-button-emoji"/.test(buttonRows),
    true
  );
  check(
    'button without a url is not an anchor',
    buttonRows.includes('<span class="discord-button discord-button-primary"'),
    true
  );
  check(
    'disabled button is marked',
    buttonRows.includes('discord-button discord-button-destructive discord-button-disabled'),
    true
  );
  check('disabled link button is not clickable', buttonRows.includes('href="https://example.com/gone"'), false);
  check(
    'but still shows where it would lead',
    /discord-button-link discord-button-disabled"[^]*?discord-button-launch/.test(buttonRows),
    true
  );

  check('select menu shows the placeholder', buttonRows.includes('Pick one</div>'), true);
  check(
    'a select menu with options opens without a script',
    /<details class="discord-select-menu"><summary class="discord-select-menu-control">/.test(buttonRows),
    true
  );
  check('and lists them as options', buttonRows.split('role="option"').length - 1 > 0, true);
  check(
    'a disabled one stays closed',
    /<details class="discord-select-menu discord-select-menu-disabled"/.test(buttonRows),
    false
  );
  check(
    'select option emoji is an image',
    /<img src="https:\/\/cdn\.discordapp\.com\/emojis\/555\.png" alt="wow" class="discord-select-menu-option-emoji"/.test(
      buttonRows
    ),
    true
  );
  check(
    'select option without an emoji has no image',
    buttonRows.split('discord-select-menu-option-emoji"').length - 1,
    1
  );
  check('select menu without a placeholder gets the type label', buttonRows.includes('Make a Selection'), true);
  check(
    'disabled select menu is marked',
    buttonRows.includes('discord-select-menu discord-select-menu-disabled'),
    true
  );

  const unsafeLinks = await render([
    message({
      components: [{ type: 1, components: [{ type: 2, style: 5, label: 'Bad', url: 'javascript:alert(1)' }] }],
      embeds: [{ title: 'Bad', url: 'javascript:alert(2)', author: { name: 'Bad', url: 'javascript:alert(3)' } }],
    }),
  ]);
  check('no link from a button or an embed opens javascript:', unsafeLinks.includes('javascript:'), false);
  check(
    'a link button without a safe url has no launch icon',
    unsafeLinks.includes('class="discord-button-launch"'),
    false
  );

  const otherButtons = await render([
    message({
      components: [
        {
          type: 1,
          components: [
            { type: 2, style: 6, sku_id: '999000111' },
            { type: 2, style: 99, label: 'Future', custom_id: 'future' },
          ],
        },
      ],
    }),
  ]);
  check(
    'a premium button gets its own style, a shop icon and a label',
    /<span class="discord-button discord-button-premium"><span class="discord-button-content"><svg class="discord-button-premium-icon"[^]*?<span class="discord-button-label">Shop<\/span>/.test(
      otherButtons
    ),
    true
  );
  check(
    'a button style this release does not know draws as secondary',
    otherButtons.includes('<span class="discord-button discord-button-secondary">'),
    true
  );

  const autoSelects = await generateFromMessages(
    [
      message({
        components: [
          {
            type: 1,
            components: [
              {
                type: 5,
                custom_id: 'users',
                placeholder: 'Pick users',
                default_values: [
                  { id: '100000000000000042', type: 'user' },
                  { id: '100000000000000043', type: 'user' },
                ],
              },
            ],
          },
          {
            type: 1,
            components: [
              { type: 8, custom_id: 'channels', default_values: [{ id: '100000000000000044', type: 'channel' }] },
            ],
          },
          { type: 1, components: [{ type: 6, custom_id: 'roles' }] },
        ],
      }),
    ],
    channel,
    {
      returnType: ExportReturnType.String,
      callbacks: {
        resolveChannel: () => null,
        resolveRole: () => null,
        resolveUser: (id) =>
          id === '100000000000000042'
            ? ({
                id,
                username: 'charlie',
                displayName: 'Charlie',
                displayAvatarURL: () => 'https://cdn.discordapp.com/avatars/42/charlie.png',
              } as never)
            : null,
      },
    }
  );
  const userMenu = /<details class="discord-select-menu">[^]*?Pick users[^]*?<\/details>/.exec(autoSelects)?.[0] ?? '';
  check(
    'a user select lists its default values',
    userMenu.split('class="discord-select-menu-option is-selected"').length - 1,
    2
  );
  check('named and pictured like the client does', /charlie\.png"[^>]*>[^]*?Charlie/.test(userMenu), true);
  check('falling back to the raw mention', userMenu.includes('&lt;@100000000000000043&gt;'), true);
  const userField = /<summary[^]*?<\/summary>/.exec(userMenu)?.[0] ?? '';
  check(
    'a select that takes one value shows it in the field instead of the placeholder',
    userField.includes('has-value') && userField.includes('Charlie') && !userField.includes('Pick users'),
    true
  );
  check('with a clear button', (userField.match(/<svg/g) ?? []).length, 2);

  const planMenu = await render([
    message({
      components: [
        {
          type: 1,
          components: [
            {
              type: 3,
              custom_id: 'plan',
              placeholder: 'Pick a plan',
              options: [
                { label: 'Monthly', value: 'm' },
                { label: 'Yearly', value: 'y', default: true },
              ],
            },
          ],
        },
      ],
    }),
  ]);
  check(
    'a string select shows its default option in the field',
    /<div class="discord-select-menu-label has-value">Yearly<\/div>/.test(planMenu),
    true
  );
  check(
    'a channel select lists its default too',
    /<details class="discord-select-menu">[^]*?&lt;#100000000000000044&gt;/.test(autoSelects),
    true
  );
  check(
    'a select with no defaults stays closed',
    /<div class="discord-select-menu"><div class="discord-select-menu-control"><div class="discord-select-menu-label">Select Roles?/.test(
      autoSelects
    ),
    true
  );

  const pictured = await generateFromMessages(
    [
      message({
        components: [
          {
            type: 1,
            components: [
              {
                type: 5,
                custom_id: 'pair',
                max_values: 2,
                default_values: [
                  { id: '100000000000000042', type: 'user' },
                  { id: '100000000000000043', type: 'user' },
                ],
              },
            ],
          },
          {
            type: 1,
            components: [{ type: 6, custom_id: 'role', default_values: [{ id: '100000000000000050', type: 'role' }] }],
          },
          {
            type: 1,
            components: [{ type: 6, custom_id: 'plain', default_values: [{ id: '100000000000000051', type: 'role' }] }],
          },
          {
            type: 1,
            components: [
              { type: 8, custom_id: 'channel', default_values: [{ id: '100000000000000044', type: 'channel' }] },
            ],
          },
        ],
      }),
    ],
    channel,
    {
      returnType: ExportReturnType.String,
      callbacks: {
        resolveChannel: (id) => ({ id, name: 'general' }) as never,
        resolveRole: (id) =>
          (id === '100000000000000050'
            ? { id, name: 'Mods', color: 0xe91e63, hexColor: '#e91e63' }
            : { id, name: 'Plain', color: 0, hexColor: '#000000' }) as never,
        resolveUser: (id) =>
          ({
            id,
            username: `u${id.slice(-2)}`,
            displayAvatarURL: () => `https://cdn.discordapp.com/avatars/${id}/a.png`,
          }) as never,
      },
    }
  );
  const pair = /<summary[^]*?<\/summary>/.exec(pictured)?.[0] ?? '';
  check(
    'a select that takes several values shows them as chips',
    (pair.match(/discord-select-menu-pill"/g) ?? []).length,
    2
  );
  check('each with its avatar and name', /avatars\/100000000000000042\/a\.png[^]*?u42/.test(pair), true);
  check('a role value carries its colour', /fill="#e91e63"[^]*?Mods/.test(pictured), true);
  check('a role without one the client default', /fill="#99aab5"[^]*?Plain/.test(pictured), true);
  check('a channel value is named', /M10\.99 3\.16[^]*?<\/svg><\/span>general/.test(pictured), true);

  console.log('\n== poll ==');
  const poll = await render([
    message({
      poll: {
        question: { text: 'Lunch?' },
        answers: [
          { answer_id: 1, poll_media: { text: 'Pizza', emoji: { id: null, name: '🍕' } } },
          { answer_id: 2, poll_media: { text: 'Sushi' } },
        ],
        expiry: new Date(0).toISOString(),
        allow_multiselect: false,
        layout_type: 1,
        results: {
          is_finalized: true,
          answer_counts: [
            { id: 1, count: 3, me_voted: false },
            { id: 2, count: 1, me_voted: false },
          ],
        },
      },
    }),
  ]);
  check('poll question rendered', poll.includes('Lunch?'), true);
  check('poll answers rendered', poll.includes('Pizza') && poll.includes('Sushi'), true);
  check('poll shares computed from the counts', poll.includes('75%') && poll.includes('25%'), true);
  check('poll total rendered', />4<!-- --> vote<!-- -->s|>4 votes/.test(poll), true);
  check('finalized poll says so', poll.includes('Final results'), true);
  check('message without a poll has no poll markup', plain.includes('class="discord-poll"'), false);
  const openPoll = await render([
    message({
      poll: {
        question: { text: 'Open?' },
        answers: [{ answer_id: 1, poll_media: { text: 'Yes' } }],
        expiry: new Date(Date.now() + 3 * 3600 * 1000).toISOString(),
        allow_multiselect: true,
        layout_type: 1,
        results: { is_finalized: false, answer_counts: [{ id: 1, count: 2, me_voted: false }] },
      },
    }),
  ]);
  check('an open poll shows its counts too', openPoll.replace(/<!-- -->/g, '').includes('100% (2)'), true);
  check('an open poll shows the absolute closing time', openPoll.includes('Closes'), true);
  check(
    'and no time computed at render',
    / left|ended/i.test(/class="discord-poll-footer"[\s\S]*?<\/div><\/div>/.exec(openPoll)?.[0] ?? ' left'),
    false
  );
  check('multiselect says so', openPoll.includes('Select one or more answers'), true);

  console.log('\n== voice message ==');
  const waveform = Buffer.from(Array.from({ length: 64 }, (_, i) => Math.min(255, i * 5))).toString('base64');
  const voiceFile = (extra: Record<string, unknown> = {}) => ({
    id: '7',
    filename: 'voice-message.ogg',
    size: 4096,
    url: 'https://cdn.discordapp.com/attachments/1/7/voice-message.ogg',
    proxy_url: 'https://media.discordapp.net/attachments/1/7/voice-message.ogg',
    content_type: 'audio/ogg',
    duration_secs: 65.4,
    waveform,
    ...extra,
  });
  const renderVoice = (resolveVoiceSrc?: () => string | undefined) =>
    generateFromMessages([message({ flags: 8192, attachments: [voiceFile()] })], channel, {
      returnType: ExportReturnType.String,
      callbacks: {
        resolveChannel: () => null,
        resolveUser: () => null,
        resolveRole: () => null,
        ...(resolveVoiceSrc ? { resolveVoiceSrc } : {}),
      },
    });
  const voice = await renderVoice();
  check('voice container rendered', voice.includes('discord-voice-message"'), true);
  check(
    'native audio element',
    /<audio controls="" preload="none" src="https:\/\/cdn\.discordapp\.com/.test(voice),
    true
  );
  check('duration as m:ss', voice.includes('>1:05<'), true);
  check('a bar for about every second, up to 42', voice.split('discord-voice-waveform-bar"').length - 1, 42);
  check('tallest bar is capped at 24px', voice.includes('height:24px'), true);

  check('the play button is in the markup', voice.includes('class="discord-voice-play-button"'), true);
  const voiceWithoutScript = await generateFromMessages(
    [message({ flags: 8192, attachments: [voiceFile()] })],
    channel,
    {
      returnType: ExportReturnType.String,
      ui: false,
      callbacks: { resolveChannel: () => null, resolveUser: () => null, resolveRole: () => null },
    }
  );
  check(
    'without the script the audio keeps its native controls',
    /<audio controls="" preload="none" src="https:\/\/cdn\.discordapp\.com/.test(voiceWithoutScript),
    true
  );
  check('and the voice player script is absent', voiceWithoutScript.includes(enableAudioPlayback), false);
  check('with the script the page carries it', voice.includes(enableAudioPlayback), true);

  const flat = await render([message({ flags: 8192, attachments: [voiceFile({ waveform: undefined })] })]);
  check('missing waveform gives as many minimum bars', flat.split('height:4px').length - 1, 42);
  const shortVoice = await render([message({ flags: 8192, attachments: [voiceFile({ duration_secs: 12 })] })]);
  check('a short message has a short waveform', shortVoice.split('discord-voice-waveform-bar"').length - 1, 18);

  const embedded = await renderVoice(() => 'data:audio/ogg;base64,VOICE');
  check('resolveVoiceSrc result becomes the audio src', embedded.includes('src="data:audio/ogg;base64,VOICE"'), true);
  check('original voice url gone', embedded.includes('voice-message.ogg"'), false);

  const voiceKept = await renderVoice(() => undefined);
  check(
    'undefined keeps the original url',
    voiceKept.includes('src="https://cdn.discordapp.com/attachments/1/7/'),
    true
  );

  const song = await render([message({ attachments: [voiceFile({ filename: 'song.ogg' })] })]);
  check('audio file without the voice flag is a normal attachment', song.includes('discord-voice-message"'), false);

  const forwardOf = (snapshot: Record<string, unknown>) =>
    message({
      message_reference: { type: 1, message_id: '999', channel_id: CHANNEL_ID, guild_id: GUILD_ID },
      message_snapshots: [
        {
          message: {
            content: '',
            timestamp: new Date(1000).toISOString(),
            edited_timestamp: null,
            attachments: [],
            embeds: [],
            flags: 0,
            mentions: [],
            mention_roles: [],
            type: 0,
            ...snapshot,
          },
        },
      ],
    });
  const offeredVoice: string[] = [];
  const forwardedVoice = await generateFromMessages([forwardOf({ flags: 8192, attachments: [voiceFile()] })], channel, {
    returnType: ExportReturnType.String,
    callbacks: {
      resolveChannel: () => null,
      resolveUser: () => null,
      resolveRole: () => null,
      resolveVoiceSrc: (attachment) => {
        offeredVoice.push(attachment.id);
        return 'data:audio/ogg;base64,FORWARDED';
      },
    },
  });
  check('forwarded voice message renders as one', forwardedVoice.includes('discord-voice-message"'), true);
  check('forwarded voice message is offered to resolveVoiceSrc', offeredVoice.join(), '7');
  check('and uses what it returns', forwardedVoice.includes('src="data:audio/ogg;base64,FORWARDED"'), true);

  const refusals: string[] = [];
  const originalDebugLog = debug.log;
  const traceFetch = async (extra: Record<string, unknown>) => {
    refusals.length = 0;
    debug.log = (...args: unknown[]) => refusals.push(args.join(' '));
    debug.enable('discord-transcriptify:fetch');
    try {
      return await generateFromMessages(
        [message({ flags: 8192, attachments: [voiceFile({ url: 'http://127.0.0.1:9/voice.ogg' })] })],
        channel,
        {
          returnType: ExportReturnType.String,
          callbacks: { resolveChannel: () => null, resolveUser: () => null, resolveRole: () => null },
          ...extra,
        }
      );
    } finally {
      debug.disable();
      debug.log = originalDebugLog;
    }
  };
  const savedVoice = await traceFetch({ saveVoiceMessages: true });
  check(
    'saveVoiceMessages puts the feature in the active list',
    activeFeatures(resolveFeatures({ saveVoiceMessages: true }))
      .map((feature) => feature.key)
      .includes('voiceMessages'),
    true
  );
  check(
    'the built-in fetcher is what the renderer uses',
    refusals.join().includes('Refusing to fetch 127.0.0.1'),
    true
  );
  check('a refused download keeps the original url', savedVoice.includes('src="http://127.0.0.1:9/voice.ogg"'), true);
  await traceFetch({});
  check('without the option nothing is fetched', refusals.length, 0);

  const warnings: string[] = [];
  const originalWarn = console.warn;
  console.warn = (text: string) => warnings.push(text);
  await traceFetch({ saveVoiceMessages: true, callbacks: { resolveVoiceSrc: () => 'data:audio/ogg;base64,CUSTOM' } });
  const customWins = refusals.length === 0;
  await render([message({ content: 'hi' })]);
  console.warn = originalWarn;
  check(
    'saveVoiceMessages with resolveVoiceSrc warns',
    warnings.some((text) => text.includes('resolveVoiceSrc')),
    true
  );
  check('and the custom callback wins', customWins, true);
  check('the voice warning is emitted once and nothing else warns', warnings.length, 1);

  console.log('\n== file attachment card ==');
  const docFile = (extra: Record<string, unknown> = {}) => ({
    id: '60',
    filename: 'report <1>.pdf',
    size: 2048,
    url: 'https://cdn.discordapp.com/attachments/1/60/report.pdf',
    proxy_url: 'https://media.discordapp.net/attachments/1/60/report.pdf',
    content_type: 'application/pdf',
    ...extra,
  });
  const fileCard = await render([message({ attachments: [docFile()] })]);
  check('file attachment renders as a card', fileCard.includes('class="discord-custom-file-base"'), true);
  check(
    'card name links to the file and opens safely',
    fileCard.includes(
      '<a class="discord-custom-file-name" href="https://cdn.discordapp.com/attachments/1/60/report.pdf" target="_blank" rel="noopener noreferrer">report &lt;1&gt;.pdf</a>'
    ),
    true
  );
  check('card shows the size', fileCard.includes('class="discord-custom-file-size">2 KB<'), true);
  check(
    'card has a download link',
    /class="discord-custom-file-download" href="[^"]*report\.pdf" download=/.test(fileCard),
    true
  );
  const spoilerCard = await render([message({ attachments: [docFile({ filename: 'SPOILER_report.pdf', flags: 8 })] })]);
  check(
    'a spoiler file keeps its wrapper',
    /<discord-spoiler[^>]*>(?:(?!<\/discord-spoiler>).)*class="discord-custom-file-base/.test(spoilerCard),
    true
  );
  const imageCard = await render([
    message({ attachments: [docFile({ filename: 'a.png', content_type: 'image/png' })] }),
  ]);
  check('an image is not a card', imageCard.includes('class="discord-custom-file-base"'), false);
  const iconOf = async (filename: string) => {
    const html = await render([message({ attachments: [docFile({ filename, content_type: 'application/x-any' })] })]);
    return (/discord-custom-file-icon"><svg[^]*?<\/svg>/.exec(html)?.[0] ?? '').split('<path').length - 1;
  };
  check(
    'a file has the icon of its type, and a plain page for any other',
    [await iconOf('a.zip'), await iconOf('A.PDF'), await iconOf('a.bin'), await iconOf('constructor')].join(),
    '3,3,2,2'
  );
  const cardFor = async (filename: string, content_type: string) =>
    (await render([message({ attachments: [docFile({ filename, content_type })] })])).includes(
      'class="discord-custom-file-base"'
    );
  check(
    'an image or a video no browser shows is a file',
    [
      await cardFor('a.psd', 'image/vnd.adobe.photoshop'),
      await cardFor('a.mkv', 'video/x-matroska'),
      await cardFor('a.png', 'image/png'),
      await cardFor('a.mp4', 'video/mp4; codecs=avc1'),
    ].join(),
    'true,true,false,false'
  );
  const askedFor: string[] = [];
  const scanWith = (answer: string | null | undefined, content_type = 'image/tiff') =>
    render([message({ attachments: [docFile({ filename: 'scan.tiff', content_type })] })], (attachment) => {
      askedFor.push(attachment.filename);
      return answer;
    });
  const converted = await scanWith('data:image/webp;base64,AAAA');
  check(
    'an image no browser shows is shown once it was converted',
    `${converted.includes('data:image/webp;base64,AAAA')} ${converted.includes('class="discord-custom-file-base"')}`,
    'true false'
  );
  const embeddedScan = await scanWith('data:image/tiff;base64,AAAA');
  check(
    'one saved as it was is in its card, to download',
    /<a class="discord-custom-file-name" href="data:image\/tiff;base64,AAAA" download="scan.tiff">/.test(embeddedScan),
    true
  );
  check(
    'one hosted elsewhere is linked there',
    (await scanWith('https://files.example/scan.tiff')).includes(
      'class="discord-custom-file-name" href="https://files.example/scan.tiff" target="_blank"'
    ),
    true
  );
  check('and one that is refused is left out', (await scanWith(null)).includes('scan.tiff'), false);
  check('the callback is asked each time', askedFor.length, 4);
  await scanWith(null, 'application/pdf');
  check('but not for a file that is no image', askedFor.length, 4);

  const textCard = (text: string, bytesLeft = 0, extra = {}, filename = 'notes.log') =>
    generateFromMessages([message({ attachments: [docFile({ filename, content_type: 'text/plain' })] })], channel, {
      returnType: ExportReturnType.String,
      callbacks: { resolveTextFile: () => ({ text, bytesLeft }) },
      ...extra,
    });
  const shortText = await textCard('one <b>\ntwo');
  check(
    'a text file shows its content, as text',
    /class="discord-text-file"[^]*?<pre class="dmsg-code-block" data-language="log"><code>one &lt;b&gt;\ntwo</.test(
      shortText
    ),
    true
  );
  check('without a button when all of it is there', shortText.includes('class="discord-text-file-expand"'), false);
  const numbered = (count: number) => Array.from({ length: count }, (_, n) => `line ${n + 1}`).join('\r\n');
  const notesOf = (html: string) =>
    [/aria-label="(Expand[^"]*)"/, /-rest">([^<]*)</].map((part) => part.exec(html)?.[1] ?? '-').join(' / ');
  check('a longer one can be expanded', notesOf(await textCard(numbered(7))), 'Expand (7 lines) / -');
  const longText = await textCard(numbered(150));
  check('up to a hundred lines', notesOf(longText), 'Expand (150 lines) / ... (50 lines left)');
  check('and no more', longText.includes('line 100<') && !longText.includes('line 101'), true);
  check(
    'one that was cut says how much is missing',
    notesOf(await textCard(numbered(2), 2048)),
    'Expand (more than 2 lines) / ... (2 KB left)'
  );
  const isPlainCard = async (html: Promise<string>) => (await html).includes('class="discord-custom-file-base"');
  check(
    'any other file, a failed download and a callback that throws give the usual card',
    [
      await isPlainCard(textCard('x', 0, {}, 'a.log')),
      await isPlainCard(textCard('x', 0, { callbacks: { resolveTextFile: () => undefined } })),
      await isPlainCard(
        textCard('x', 0, {
          callbacks: {
            resolveTextFile: () => {
              throw new Error('gone');
            },
          },
        })
      ),
    ].join(),
    'false,true,true'
  );
  check(
    'a text file is known by its type or its name',
    [
      ['a', 'text/csv; charset=utf-8'],
      ['a', 'application/json'],
      ['a', 'application/ld+json'],
      ['a.ts', 'video/mp2t'],
      ['A.PY', null],
      ['a.pdf', 'application/pdf'],
      ['txt', null],
      ['a.bin', 'application/octet-stream'],
    ]
      .map(([name, contentType]) => isTextFile({ name, contentType } as never))
      .join(),
    'true,true,true,true,true,false,false,false'
  );
  const audioCard = await render([
    message({ attachments: [docFile({ filename: 'a.mp3', content_type: 'audio/mpeg' })] }),
  ]);
  check(
    'audio is a card with a player',
    /class="discord-custom-file-base discord-audio-card"(?:(?!<audio).)*<audio controls="" preload="metadata" src="https:/.test(
      audioCard
    ),
    true
  );

  console.log('\n== attachment gallery ==');
  const imageFile = (n: number, extra: Record<string, unknown> = {}) => ({
    id: String(900 + n),
    filename: `pic${n}.png`,
    size: 1024,
    url: `https://cdn.discordapp.com/attachments/1/${900 + n}/pic${n}.png`,
    proxy_url: `https://media.discordapp.net/attachments/1/${900 + n}/pic${n}.png`,
    content_type: 'image/png',
    width: 10,
    height: 10,
    ...extra,
  });
  const images = (n: number) => Array.from({ length: n }, (_, i) => imageFile(i + 1));
  const galleryMarkup = 'class="discord-attachment-gallery"';
  const imgCount = (html: string) => (html.match(/<img[^>]*pic\d+\.png/g) ?? []).length;

  const two = await render([message({ attachments: images(2) })]);
  check('two images render one gallery', two.split(galleryMarkup).length - 1, 1);
  check('gallery holds both images', imgCount(two), 2);

  const one = await render([message({ attachments: images(1) })]);
  check('one image renders no gallery', one.includes(galleryMarkup), false);

  const mixed = await render([
    message({
      attachments: [imageFile(1), imageFile(2, { filename: 'doc.pdf', content_type: 'application/pdf' })],
    }),
  ]);
  check('image plus pdf renders no gallery', mixed.includes(galleryMarkup), false);

  const twelve = await render([message({ attachments: images(12) })]);
  check('twelve images show ten', imgCount(twelve), 10);
  check('overflow overlay counts the rest', twelve.includes('+<!-- -->2'), true);
  const ten = await render([message({ attachments: images(10) })]);
  check('ten images show no overlay', ten.includes('+<!-- -->'), false);

  const galleryOffered: string[] = [];
  const galleryInlined = await render([message({ attachments: images(2) })], (attachment) => {
    galleryOffered.push(attachment.id);
    return INLINED;
  });
  check('gallery images go through resolveImageSrc', galleryOffered.join(','), '901,902');
  check('gallery uses the resolved source', galleryInlined.split(`src="${INLINED}"`).length - 1, 2);

  const voiceGallery = await render([message({ flags: 8192, attachments: images(2) })]);
  check('voice message is never a gallery', voiceGallery.includes(galleryMarkup), false);

  const dropSecond = (attachment: APIAttachment) => (attachment.id === '902' ? null : undefined);
  const dropped = await render([message({ attachments: images(3) })], dropSecond);
  check('a dropped image is left out of the gallery', imgCount(dropped), 2);
  check('and the grid is laid out for two', (dropped.match(/grid-column:span 3/g) ?? []).length === 2, true);
  const allDropped = await render([message({ attachments: images(3) })], () => null);
  check('a gallery whose images are all dropped renders nothing', allDropped.includes(galleryMarkup), false);
  check('and leaves no image behind', imgCount(allDropped), 0);
  const droppedOverflow = await render([message({ attachments: images(12) })], (attachment) =>
    attachment.id === '901' ? null : undefined
  );
  check('twelve images with one dropped show nine', imgCount(droppedOverflow), 9);
  check('the overflow overlay counts only what was cut off', droppedOverflow.includes('+<!-- -->2'), true);

  const forwardedGallery = await render([forwardOf({ attachments: images(2) })]);
  check('a forwarded message with two images renders a gallery', forwardedGallery.split(galleryMarkup).length - 1, 1);
  check('and holds both images', imgCount(forwardedGallery), 2);
  check(
    'the forwarded gallery is inline, so no slot hides it',
    /<div class="discord-attachment-gallery"[^>]*slot=/.test(forwardedGallery),
    false
  );

  console.log('\n== poll result ==');
  const pollResult = (fields: { name: string; value: string }[]) =>
    render([message({ type: 46, embeds: [{ type: 'poll_result', fields }] })]);
  const plainText = (html: string) => html.replace(/<!-- -->/g, '').replace(/&#x27;/g, "'");
  const closed = plainText(
    await pollResult([
      { name: 'poll_question_text', value: 'Lunch?' },
      { name: 'victor_answer_text', value: 'Pizza' },
      { name: 'victor_answer_votes', value: '3' },
      { name: 'total_votes', value: '4' },
    ])
  );
  check('poll result names the question', closed.includes("'s poll <strong>Lunch?</strong> has closed."), true);
  check('poll result names the winner', closed.includes('<strong>Pizza</strong>'), true);
  check('poll result shows the votes', closed.includes('with 3 votes (4 total)'), true);

  const noWinner = plainText(await pollResult([{ name: 'poll_question_text', value: 'Lunch?' }]));
  check('poll result without a winner still renders', noWinner.includes('has closed.'), true);
  check('poll result without a winner omits the winner line', noWinner.includes('Winner'), false);

  const noQuestion = plainText(await pollResult([]));
  check('poll result without a question', noQuestion.includes("'s poll has closed."), true);

  console.log('\n== stickers ==');
  const sticker = (id: string, name: string, format_type: number) => ({ id, name, format_type });
  const png = await render([message({ sticker_items: [sticker('301', 'wave', 1)] })]);
  check(
    'png sticker renders an img with the sized url',
    /<img[^>]*src="https:\/\/media\.discordapp\.net\/stickers\/301\.png\?size=160"/.test(png),
    true
  );
  check('sticker alt is its name', png.includes('alt="wave"'), true);

  const gif = await render([message({ sticker_items: [sticker('302', 'dance', 4)] })]);
  check('gif sticker uses the gif url', gif.includes('https://media.discordapp.net/stickers/302.gif'), true);

  const lottie = await render([message({ sticker_items: [sticker('303', 'spin', 3)] })]);
  check('lottie placeholder rendered', lottie.includes('discord-sticker discord-sticker--lottie'), true);
  check('lottie placeholder names the sticker', lottie.includes('spin') && lottie.includes('Animated sticker'), true);
  check('lottie sticker has no img', lottie.includes('stickers/303'), false);

  const inlinedSticker = await render([message({ sticker_items: [sticker('304', 'wave', 2)] })], () => INLINED);
  check('sticker inlined through resolveImageSrc', inlinedSticker.includes(`src="${INLINED}"`), true);
  check('sticker remote url gone', inlinedSticker.includes('stickers/304'), false);

  const forwardedSticker = await render([
    message({
      message_reference: { type: 1, message_id: '999', channel_id: CHANNEL_ID, guild_id: GUILD_ID },
      message_snapshots: [
        {
          message: {
            content: '',
            timestamp: new Date(1000).toISOString(),
            edited_timestamp: null,
            attachments: [],
            embeds: [],
            sticker_items: [sticker('305', 'fwd', 1)],
            flags: 0,
            mentions: [],
            mention_roles: [],
            type: 0,
          },
        },
      ],
    }),
  ]);
  check('forwarded sticker rendered', forwardedSticker.includes('stickers/305.png'), true);

  const stickerTarget = message({ sticker_items: [sticker('306', 'hi', 1)] });
  const stickerReply = await render([
    stickerTarget,
    message({
      content: 'a reply',
      type: 19,
      message_reference: { type: 0, message_id: stickerTarget.id, channel_id: CHANNEL_ID, guild_id: GUILD_ID },
    }),
  ]);
  check('reply to a sticker says so', stickerReply.includes('Click to see sticker.'), true);
  check('reply to a sticker is not an attachment', stickerReply.includes('Click to see attachment.'), false);

  console.log('\n== default file name ==');
  const attachment = await generateFromMessages([message({ content: 'hi' })], channel, {
    callbacks: { resolveChannel: () => null, resolveUser: () => null, resolveRole: () => null },
  });
  check('named after the channel', attachment.name, 'transcript-tickets.html');
  check('unsafe characters replaced', sanitizeFilename('a/b\\c: d*?"<e>|f'), 'a-b-c-d-e-f');
  check('dashes and dots trimmed from the ends', sanitizeFilename('  ..name..  '), 'name');
  check('long names cut', sanitizeFilename('x'.repeat(300)).length, 100);
  check('nothing usable left', sanitizeFilename('///'), '');

  console.log('\n== return types ==');
  // one message object for every call, so the pages can only differ by how they are returned
  const samePage = [message({ content: 'página com acentuação ✓' })];
  const returned = <T extends ExportReturnType>(returnType: T, hydrate = false) =>
    generateFromMessages(samePage, channel, {
      returnType,
      hydrate,
      callbacks: { resolveChannel: () => null, resolveUser: () => null, resolveRole: () => null },
    });
  // markdown splits the text with comments; a byte cut in the wrong place would show up as mojibake here
  const readsBack = (page: string) => page.replace(/<!--[^>]*-->/g, '').includes('página com acentuação ✓');
  const asString = await returned(ExportReturnType.String);
  check('the string keeps characters outside ASCII', readsBack(asString), true);
  check(
    'the buffer holds the same page as the string',
    (await returned(ExportReturnType.Buffer)).toString('utf8') === asString,
    true
  );
  check(
    'and so does the attachment',
    ((await returned(ExportReturnType.Attachment)).attachment as Buffer).toString('utf8') === asString,
    true
  );
  // the hydrated page carries a random build id, so it is checked for its text and not compared
  check('a hydrated string reads back', readsBack(await returned(ExportReturnType.String, true)), true);
  check(
    'a hydrated buffer reads back',
    readsBack((await returned(ExportReturnType.Buffer, true)).toString('utf8')),
    true
  );

  console.log('\n== embedded files ==');
  const fileOf = (n: number, mod = 251) => Buffer.from(Array.from({ length: n }, (_, i) => (i * 7 + (i >> 8)) % mod));
  const pngUrl = toDataUrl('image/png', fileOf(10));
  const oggUrl = toDataUrl('audio/ogg', fileOf(11));
  const store = new EmbeddedFiles();
  const twice = store.adopt(pngUrl);
  const unused = store.adopt(toDataUrl('image/png', fileOf(20)));
  const once = store.adopt(oggUrl);
  check(
    'a data url becomes a token with the same type',
    twice.startsWith('data:image/png;base64,') && twice !== pngUrl,
    true
  );
  check('whose payload is plain hex', /^[0-9a-f]{40}$/.test(twice.split(',')[1]), true);
  check('each file gets its own token', new Set([twice, unused, once]).size, 3);
  check(
    'the type is kept as written',
    store.adopt('data:undefined;base64,QUJD').startsWith('data:undefined;base64,'),
    true
  );
  for (const [name, source] of [
    ['a url', 'https://example.com/a.png'],
    ['a data url without base64', 'data:image/svg+xml,<svg/>'],
    ['an empty payload', 'data:image/png;base64,'],
    ['base64 with a line break', 'data:image/png;base64,QUJD\nREVG'],
    ['url-safe base64', 'data:image/png;base64,-_8A'],
    ['base64 without padding', 'data:image/png;base64,QQ'],
    ['base64 with stray bits at the end', 'data:image/png;base64,QR=='],
  ]) {
    // each of these decodes, but would not be written back the same
    check(`${name} is left as it is`, store.adopt(source), source);
  }

  const expected = `<a src="${pngUrl}">ü<b src="${oggUrl}">${pngUrl}</b>`;
  const spliced = store.splice(Buffer.from(`<a src="${twice}">ü<b src="${once}">${twice}</b>`));
  check('splice writes each file where its token was, every time it appears', spliced.toString('utf8'), expected);
  check('the output is allocated at its exact size', spliced.length, Buffer.byteLength(expected));
  // past the step of 3 MB that is encoded at a time, so the steps have to join without padding
  const largeUrl = toDataUrl('audio/ogg', fileOf(7 * 1024 * 1024 + 1, 256));
  const largeStore = new EmbeddedFiles();
  check(
    'a file larger than one encoding step comes back the same',
    largeStore.splice(Buffer.from(`[${largeStore.adopt(largeUrl)}]`)).toString() === `[${largeUrl}]`,
    true
  );
  const blank = new EmbeddedFiles();
  const page = Buffer.from('<p>no files</p>');
  check('an empty store hands the page back untouched', blank.splice(page) === page, true);
  const unshown = new EmbeddedFiles();
  unshown.adopt(pngUrl);
  check('a page that shows none of the files is handed back without a copy', unshown.splice(page) === page, true);
  // the first splice released the files, so a second page would be left with tokens for sources
  const splicedTwice = (() => {
    try {
      store.splice(Buffer.from(twice));
      return false;
    } catch {
      return true;
    }
  })();
  check('a store splices a single page', splicedTwice, true);

  const wrapped = new EmbeddedFiles();
  const adopting = adoptingSources((source: string | null) => source, wrapped);
  check('a wrapped callback hands a token on', (await adopting(pngUrl))?.startsWith('data:image/png;base64,'), true);
  check('and not the data url', (await adopting(pngUrl)) === pngUrl, false);
  check('null still means leave it out', await adopting(null), null);

  // every place an image or a voice message can be, through generateFromMessages and through the
  // renderer alone, which still gets the data urls themselves
  const everywhere = [
    message({ attachments: [imageFile(1)] }),
    message({ attachments: images(2) }),
    message({ embeds: [embed] }),
    section,
    message({
      flags: 1 << 15, // IsComponentsV2
      components: [
        {
          type: 12,
          id: 1,
          items: [1, 2].map((n) => ({ media: { url: `https://example.com/m${n}.png`, width: 10, height: 10 } })),
        },
      ],
    }),
    message({ sticker_items: [sticker('307', 'wave', 1)] }),
    message({ flags: 8192, attachments: [voiceFile()] }),
  ];
  // the bytes depend on the url only, so both renders embed the same file whatever order they resolve in
  const bytesFor = (url: string) => fileOf(30 + (url.length % 3), 256 - (url.length % 7));
  const everywhereCallbacks = {
    resolveChannel: () => null,
    resolveUser: () => null,
    resolveRole: () => null,
    resolveImageSrc: (attachment: APIAttachment) => toDataUrl('image/png', bytesFor(attachment.url)),
    resolveVoiceSrc: (attachment: APIAttachment) => toDataUrl('audio/ogg', bytesFor(attachment.url)),
  };
  // the hydrated page carries a random build id, the only part that may differ between two renders
  const withoutBuildId = (page: string) => page.replace(/data-stencil-build="[^"]*"/g, '');
  for (const hydrate of [false, true]) {
    const spliceLines: string[] = [];
    const previousSpliceLog = debug.log;
    debug.log = (...args: unknown[]) => spliceLines.push(args.join(' '));
    debug.enable('discord-transcriptify:embedded');
    const exported = await generateFromMessages(everywhere, channel, {
      returnType: ExportReturnType.String,
      hydrate,
      fetchMembers: false,
      callbacks: everywhereCallbacks,
    });
    debug.disable();
    debug.log = previousSpliceLog;
    // without it the comparison below would also pass, with the base64 held through the whole render
    check(
      `${hydrate ? 'hydrated' : 'plain'}: the caller's data urls reached the renderer as tokens`,
      spliceLines.some((line) => /Spliced \d+ file\(s\)/.test(line)),
      true
    );
    const rendered = await renderPage({
      messages: everywhere,
      channel,
      features: resolveFeatures({ fetchMembers: false }),
      threads: new Map(),
      filtered: false,
      // any lookup will do: the messages have no invite, but the page has the script of the cards
      callbacks: { ...everywhereCallbacks, resolveInvite: () => undefined },
      poweredBy: true,
      footerText: 'Exported {number} message{s}.',
      favicon: 'guild',
      hydrate,
    });
    const label = hydrate ? 'hydrated' : 'plain';
    check(`${label}: every file was embedded`, exported.split(';base64,').length - 1 >= everywhere.length, true);
    check(
      `${label}: the exported page is what the renderer makes with the data urls, byte for byte`,
      withoutBuildId(exported) === withoutBuildId(rendered.toString()),
      true
    );
    check(`${label}: no image preload is added for a token`, exported.includes('rel="preload"'), false);
  }

  console.log('\n== features ==');
  const off = resolveFeatures({});
  check('saveImages off by default', off.images.enabled, false);
  check('defaults present even when off', off.images.maxSizeKb, 10240);
  check('saveImages: false stays off', resolveFeatures({ saveImages: false }).images.enabled, false);

  const on = resolveFeatures({ saveImages: true });
  check('saveImages: true enables it', on.images.enabled, true);
  check('true keeps the defaults', `${on.images.maxWidth}x${on.images.maxHeight}@${on.images.quality}`, '800x800@75');

  const custom = resolveFeatures({ saveImages: { maxSizeKb: 512, quality: 60 } });
  check('an object enables it', custom.images.enabled, true);
  check('an object overrides its fields', `${custom.images.maxSizeKb}/${custom.images.quality}`, '512/60');
  check('an object keeps the other defaults', custom.images.maxWidth, 800);
  check('two images at a time by default', on.images.concurrency, 2);
  check('webp off by default', on.images.webp, false);
  check('sharp cache kept by default', on.images.sharpCache, true);
  check('assets embedded by default', on.images.assets, true);
  check('assets can be turned off', resolveFeatures({ saveImages: { assets: false } }).images.assets, false);
  const webpNoCache = resolveFeatures({ saveImages: { webp: true, sharpCache: false } }).images;
  check('webp and sharpCache can be set', `${webpNoCache.webp}/${webpNoCache.sharpCache}`, 'true/false');

  check('saveVoiceMessages off by default', off.voiceMessages.enabled, false);
  check('voice defaults present even when off', off.voiceMessages.maxSizeKb, 25600);
  check(
    'saveVoiceMessages: false stays off',
    resolveFeatures({ saveVoiceMessages: false }).voiceMessages.enabled,
    false
  );
  const voiceOn = resolveFeatures({ saveVoiceMessages: true });
  check('saveVoiceMessages: true enables it', voiceOn.voiceMessages.enabled, true);
  check('true keeps the default limit', voiceOn.voiceMessages.maxSizeKb, 25600);
  const voiceCustom = resolveFeatures({ saveVoiceMessages: { maxSizeKb: 100 } });
  check(
    'an object enables voice and sets the limit',
    `${voiceCustom.voiceMessages.enabled}/${voiceCustom.voiceMessages.maxSizeKb}`,
    'true/100'
  );
  check('voice does not enable images', voiceOn.images.enabled, false);

  check(
    'features that are off are not active',
    activeFeatures(off)
      .map((feature) => feature.key)
      .join(),
    'members,invites,textFiles,uiImagePreview,uiSearch,uiMemberList,uiPinnedMessages,uiVoicePlayer,uiThreadModal,uiServerTags,uiSelectMenus,uiMessageActions,uiJumpToPresent,uiProfileCards'
  );
  check('saveThreadMessages off by default', off.threadMessages.enabled, false);
  check('thread limit defaults to 500', off.threadMessages.limit, 500);
  check(
    'saveThreadMessages: true keeps the limit',
    resolveFeatures({ saveThreadMessages: true }).threadMessages.limit,
    500
  );
  check(
    'saveThreadMessages object sets the limit',
    `${resolveFeatures({ saveThreadMessages: { limit: 5 } }).threadMessages.enabled}/${resolveFeatures({ saveThreadMessages: { limit: 5 } }).threadMessages.limit}`,
    'true/5'
  );
  check(
    'enabled feature is active',
    activeFeatures(on)
      .map((feature) => feature.key)
      .join(),
    'images,members,invites,textFiles,uiImagePreview,uiSearch,uiMemberList,uiPinnedMessages,uiVoicePlayer,uiThreadModal,uiServerTags,uiSelectMenus,uiMessageActions,uiJumpToPresent,uiProfileCards'
  );

  // `requires` has no real user yet, so it is exercised against a made up registry
  const dependent: FeatureDescriptor = { key: 'images', requires: ['images'] };
  check('feature with its dependency enabled is kept', activeFeatures(on, [dependent]).length, 1);
  const warn = console.warn;
  let warned = '';
  console.warn = (text: string) => (warned = text);
  const orphan = [{ key: 'images', requires: ['missing'] } as unknown as FeatureDescriptor];
  const kept = activeFeatures({ ...on, missing: { enabled: false } } as never, orphan);
  console.warn = warn;
  check('feature with a disabled dependency is skipped', kept.length, 0);
  check('and the skip is reported', warned.includes('"images" needs missing'), true);

  check('ui on by default', off.uiImagePreview.enabled, true);
  check('ui: true enables every key', resolveFeatures({ ui: true }).uiImagePreview.enabled, true);
  check('ui: false disables every key', resolveFeatures({ ui: false }).uiImagePreview.enabled, false);
  check(
    'ui: { imagePreview: false } disables that key',
    resolveFeatures({ ui: { imagePreview: false } }).uiImagePreview.enabled,
    false
  );
  check('ui: {} keeps the default', resolveFeatures({ ui: {} }).uiImagePreview.enabled, true);

  const nulls = resolveFeatures({
    saveImages: null,
    saveVoiceMessages: null,
    saveThreadMessages: null,
    ui: null,
  } as never);
  check('null saveImages stays off', nulls.images.enabled, false);
  check('null saveVoiceMessages stays off', nulls.voiceMessages.enabled, false);
  check('null saveThreadMessages stays off', nulls.threadMessages.enabled, false);
  check('null ui keeps the default', `${nulls.uiImagePreview.enabled}/${nulls.uiSearch.enabled}`, 'true/true');
  check('search on by default', off.uiSearch.enabled, true);
  check('ui: false disables search', resolveFeatures({ ui: false }).uiSearch.enabled, false);
  const searchOff = resolveFeatures({ ui: { search: false } });
  check(
    'ui: { search: false } disables only search',
    `${searchOff.uiSearch.enabled}/${searchOff.uiImagePreview.enabled}`,
    'false/true'
  );
  const membersOff = resolveFeatures({ ui: { memberList: false } });
  const pinsOff = resolveFeatures({ ui: { pinnedMessages: false } });
  const panelsOff = resolveFeatures({ ui: false });
  check('both panels on by default', `${off.uiMemberList.enabled}/${off.uiPinnedMessages.enabled}`, 'true/true');
  check(
    'ui: false disables both panels',
    `${panelsOff.uiMemberList.enabled}/${panelsOff.uiPinnedMessages.enabled}`,
    'false/false'
  );
  check(
    'ui: { memberList: false } disables only the member list',
    `${membersOff.uiMemberList.enabled}/${membersOff.uiPinnedMessages.enabled}/${membersOff.uiSearch.enabled}`,
    'false/true/true'
  );
  check(
    'ui: { pinnedMessages: false } disables only the pins',
    `${pinsOff.uiPinnedMessages.enabled}/${pinsOff.uiMemberList.enabled}/${pinsOff.uiSearch.enabled}`,
    'false/true/true'
  );
  check('null ui keeps both panels', `${nulls.uiMemberList.enabled}/${nulls.uiPinnedMessages.enabled}`, 'true/true');
  check(
    'ui: { imagePreview: false } keeps search',
    resolveFeatures({ ui: { imagePreview: false } }).uiSearch.enabled,
    true
  );

  console.log('\n== message data attributes ==');
  const attributed = await render([
    message({ content: 'plain' }),
    message({
      content: 'pinned one',
      pinned: true,
      author: {
        id: '7',
        username: 'mallory',
        discriminator: '0',
        global_name: '"><script>alert(1)</script>',
        avatar: null,
      },
    }),
  ]);
  check('the author id is an attribute', attributed.includes('data-author-id="1"'), true);
  check('the author name is an attribute', attributed.includes('data-author-name="Alice"'), true);
  check('a pinned message is marked', attributed.split('data-pinned="true"').length - 1, 1);
  check(
    'a hostile author name is escaped in the attribute',
    attributed.includes('data-author-name="&quot;&gt;&lt;script&gt;alert(1)&lt;/script&gt;"'),
    true
  );
  check('and never reaches the page as markup', attributed.includes('<script>alert(1)'), false);

  const hydrated = await generateFromMessages([message({ content: 'pinned body', pinned: true })], channel, {
    returnType: ExportReturnType.String,
    hydrate: true,
    callbacks: { resolveChannel: () => null, resolveUser: () => null, resolveRole: () => null },
  });
  // the search reads the message body from this class when the component renders its own DOM
  check(
    'a hydrated message renders its body in .discord-message-body',
    /class="discord-message-body"[^>]*><span class="discord-message-markup"[^>]*>(<!--[^>]*-->)*<span class="dmsg-markdown"[^>]*>(<!--[^>]*-->)*pinned body/.test(
      hydrated
    ),
    true
  );

  console.log('\n== server tags ==');
  const taggedAuthor = (id: string, extra: Record<string, unknown> = {}) => ({
    id,
    username: `tagged${id}`,
    discriminator: '0',
    global_name: `Tagged ${id}`,
    avatar: null,
    primary_guild: { identity_guild_id: '777', identity_enabled: true, tag: 'ABC', badge: 'abcdef0123', ...extra },
  });
  const profilesOf = (html: string) =>
    JSON.parse(/window\.\$discordMessage=\{profiles:(.*?)\}<\/script>/.exec(html)?.[1] ?? '{}') as Record<
      string,
      Record<string, unknown>
    >;
  const tagged = profilesOf(await render([message({ author: taggedAuthor('41') })]));
  check('a server tag reaches the profile', tagged['41']?.serverTagText, 'ABC');
  check(
    'with its badge',
    tagged['41']?.serverTagBadge,
    'https://cdn.discordapp.com/guild-tag-badges/777/abcdef0123.png?size=32'
  );
  check('and its guild', tagged['41']?.serverTagGuildId, '777');
  const notWorn = profilesOf(
    await render([
      message({ author: taggedAuthor('42', { identity_enabled: false }) }),
      message({ author: taggedAuthor('43', { tag: '  ' }) }),
      message({ author: { id: '44', username: 'plain', discriminator: '0', global_name: 'Plain', avatar: null } }),
    ])
  );
  check(
    'a tag that is not worn, an empty one and none at all add nothing',
    ['42', '43', '44']
      .map((id) => Object.keys(notWorn[id] ?? {}).filter((key) => key.startsWith('serverTag')).length)
      .join(),
    '0,0,0'
  );
  const noBadge = profilesOf(await render([message({ author: taggedAuthor('45', { badge: null }) })]));
  check(
    'a tag without a badge keeps the text only',
    `${noBadge['45']?.serverTagText}/${noBadge['45']?.serverTagBadge}`,
    'ABC/undefined'
  );
  const older = message({ author: taggedAuthor('46') });
  // what an older discord.js leaves on the user
  delete (older.author as unknown as Record<string, unknown>).primaryGuild;
  (older.author as unknown as Record<string, unknown>).guildTagBadgeURL = undefined;
  const olderProfiles = profilesOf(await render([older]));
  check('a discord.js without primaryGuild still renders', olderProfiles['46']?.author, 'Tagged 46');
  const hostileTag = profilesOf(await render([message({ author: taggedAuthor('47', { tag: '</script><b>' }) })]));
  check('a hostile tag survives the blob as text', hostileTag['47']?.serverTagText, '</script><b>');
  const tagsOffHtml = await generateFromMessages([message({ author: taggedAuthor('48') })], channel, {
    returnType: ExportReturnType.String,
    ui: { serverTags: false },
    callbacks: { resolveChannel: () => null, resolveUser: () => null, resolveRole: () => null },
  });
  check('with the script off the profile carries no tag', tagsOffHtml.includes('"serverTagText":'), false);
  check('and the script is absent', tagsOffHtml.includes(applyServerTags), false);

  console.log('\n== interactive ui ==');
  const withUi = await render([message({ content: 'hi' })]);
  // the stylesheet names the same classes as the scripts, so the scripts are looked for by their source
  const scriptsOf = [
    ['image preview', uiImagePreviewFeature],
    ['search', uiSearchFeature],
    ['member list', uiMemberListFeature],
    ['pinned messages', uiPinnedMessagesFeature],
    ['voice player', uiVoicePlayerFeature],
    ['thread modal', uiThreadModalFeature],
    ['server tags', uiServerTagsFeature],
    ['message actions', uiMessageActionsFeature],
    ['jump to present', uiJumpToPresentFeature],
    ['profile cards', uiProfileCardsFeature],
  ] as const;
  const source = (feature: FeatureDescriptor) => feature.clientScript?.(off) ?? '';
  const hasScripts = (html: string) => scriptsOf.map(([, feature]) => html.includes(source(feature))).join('/');

  check('default output has the prelude', withUi.includes('window.__transcript'), true);
  check('default output has every script', hasScripts(withUi), 'true/true/true/true/true/true/true/true/true/true');
  check(
    'prelude comes before the feature script',
    withUi.indexOf('window.__transcript =') < withUi.indexOf(source(uiImagePreviewFeature)),
    true
  );
  check('prelude is emitted once', withUi.split('window.__transcript =').length - 1, 1);

  const renderUi = (ui: boolean | UiOptions) =>
    generateFromMessages([message({ content: 'hi' })], channel, {
      returnType: ExportReturnType.String,
      ui,
      callbacks: { resolveChannel: () => null, resolveUser: () => null, resolveRole: () => null },
    });
  const controls = (html: string) =>
    [
      html.includes('data-transcript-action="pins"'),
      html.includes('data-transcript-action="members"'),
      html.includes('class="discord-transcript-header-search-slot"'),
    ].join('/');

  check('default output has all three header tools', controls(withUi), 'true/true/true');
  const withoutUi = [
    ['ui: false', await renderUi(false)],
    [
      'ui: every key false',
      await renderUi({
        imagePreview: false,
        search: false,
        memberList: false,
        pinnedMessages: false,
        voicePlayer: false,
        threadModal: false,
        serverTags: false,
        selectMenus: false,
        messageActions: false,
        jumpToPresent: false,
        profileCards: false,
      }),
    ],
  ];
  for (const [name, html] of withoutUi) {
    check(`${name} has no prelude`, html.includes('__transcript'), false);
    check(`${name} has no script`, hasScripts(html), 'false/false/false/false/false/false/false/false/false/false');
    check(`${name} has no header tool`, controls(html), 'false/false/false');
    check(`${name} has no tools container`, html.includes('class="discord-transcript-header-tools"'), false);
    check(`${name} still has the header`, html.includes('class="discord-transcript-header-bar"'), true);
    check(`${name} still shows the message`, html.includes('>hi<'), true);
  }

  check(
    'ui: { search: false } keeps the rest',
    hasScripts(await renderUi({ search: false })),
    'true/false/true/true/true/true/true/true/true/true'
  );
  check(
    'ui: { imagePreview: false } keeps the rest',
    hasScripts(await renderUi({ imagePreview: false })),
    'false/true/true/true/true/true/true/true/true/true'
  );
  check(
    'ui: { search: false } removes only the search slot',
    controls(await renderUi({ search: false })),
    'true/true/false'
  );
  check(
    'ui: { memberList: false } removes only the members tool',
    controls(await renderUi({ memberList: false })),
    'true/false/true'
  );
  check(
    'ui: { pinnedMessages: false } removes only the pins tool',
    controls(await renderUi({ pinnedMessages: false })),
    'false/true/true'
  );
  const searchOnly = await renderUi({ imagePreview: false, memberList: false, pinnedMessages: false });
  check('search alone is the only tool left', controls(searchOnly), 'false/false/true');

  check('prelude has no http(s) url', /https?:\/\//.test(prelude), false);
  for (const [name, feature] of scriptsOf) {
    check(`${name} script is not empty`, source(feature).length > 0, true);
    check(`${name} script has no http(s) url`, /https?:\/\//.test(source(feature)), false);
    check(
      `${name} script makes no request and evaluates nothing`,
      /\beval\b|new Function|fetch\(|XMLHttpRequest/.test(source(feature)),
      false
    );
  }
  check('search script does not intercept Ctrl+F', /ctrlKey|metaKey/.test(source(uiSearchFeature)), false);
  check(
    'image preview dialog is labelled',
    source(uiImagePreviewFeature).includes("'aria-label', 'Image preview'"),
    true
  );
  // modal only because Tab goes around inside; drop aria-modal if that trap goes
  check('and is modal', source(uiImagePreviewFeature).includes("'aria-modal', 'true'"), true);
  check('with Tab held inside', source(uiImagePreviewFeature).includes("event.key !== 'Tab'"), true);

  // the DOM tests below run the scripts, but a syntax error would surface there as a crash rather than a failed check
  for (const [name, script] of [['prelude', prelude], ...scriptsOf.map(([name, feature]) => [name, source(feature)])]) {
    let valid = true;
    try {
      new Function(script);
    } catch {
      valid = false;
    }
    check(`${name} is syntactically valid`, valid, true);
  }

  console.log('\n== header and footer ==');
  /* eslint-disable @typescript-eslint/no-explicit-any */
  const iconGuild = (client.guilds as any)._add({
    id: '101',
    name: 'Icon Guild',
    icon: 'abc123',
    features: [],
    roles: [],
    channels: [],
    members: [],
    emojis: [],
    stickers: [],
    owner_id: '1',
  });
  const topicChannel = (client.channels as any)._add(
    { id: '201', type: 0, name: 'news', topic: 'the **bold** topic', guild_id: '101' },
    iconGuild
  );
  const voiceChannel = (client.channels as any)._add(
    { id: '202', type: 2, name: 'lounge', guild_id: '101', bitrate: 64000 },
    iconGuild
  );
  const threadChannel = (client.channels as any)._add(
    {
      id: '203',
      type: 11,
      name: 'a thread',
      guild_id: '101',
      parent_id: '201',
      thread_metadata: { archived: false, auto_archive_duration: 60, archive_timestamp: new Date(0).toISOString() },
    },
    iconGuild
  );
  const dmChannel = (client.channels as any)._add({
    id: '301',
    type: 1,
    recipients: [{ id: '9', username: 'zed', discriminator: '0', global_name: 'Zed', avatar: null }],
  });
  /* eslint-enable @typescript-eslint/no-explicit-any */
  const renderIn = (target: Channel, extra: Record<string, unknown> = {}) =>
    generateFromMessages([message({ content: 'hi' })], target, {
      returnType: ExportReturnType.String,
      callbacks: { resolveChannel: () => null, resolveUser: () => null, resolveRole: () => null },
      ...extra,
    });

  const topicHtml = await renderIn(topicChannel, { ui: false });
  check('the header shows the server name', topicHtml.includes('header-guild">Icon Guild<'), true);
  check('and the server icon', topicHtml.includes('class="discord-transcript-header-server-icon"'), true);
  check('and the channel name', topicHtml.includes('header-title">news<'), true);
  check(
    'and the topic, formatted by the message renderer',
    /header-topic">.*<strong class="dmsg-strong">bold</.test(topicHtml),
    true
  );
  check(
    'a guild without an icon has no icon element',
    withUi.includes('class="discord-transcript-header-server-icon"'),
    false
  );
  check(
    'a channel without a topic shows the default line',
    withUi.includes('This is the start of #tickets channel.'),
    true
  );
  check('a voice channel says so', (await renderIn(voiceChannel)).includes('Voice Text Channel for lounge'), true);
  check('a thread names its parent', (await renderIn(threadChannel)).includes('Thread channel in news'), true);
  // a direct message channel tells the recipient from the bot by the client's own user
  (client as any).user = { id: '0' }; // eslint-disable-line @typescript-eslint/no-explicit-any
  const dmHtml = await renderIn(dmChannel);
  (client as any).user = null; // eslint-disable-line @typescript-eslint/no-explicit-any
  check('a direct message shows the recipient', dmHtml.includes('header-title">zed<'), true);
  check('and says Direct Messages', dmHtml.includes('header-guild">Direct Messages<'), true);
  check('and has no server icon', dmHtml.includes('class="discord-transcript-header-server-icon"'), false);

  check('the footer counts the messages', withUi.includes('Exported 1 message.'), true);
  check(
    'and credits this package with its link',
    withUi.includes('Powered by <a href="https://github.com/cauahzz/discord-transcriptify">discord-transcriptify</a>.'),
    true
  );
  const unpowered = await renderIn(channel, { poweredBy: false, footerText: 'Saved {number} message{s}' });
  check('footerText is honoured', unpowered.includes('Saved 1 message<'), true);
  check('poweredBy: false drops the credit', unpowered.includes('Powered by'), false);
  check('and the separator', unpowered.includes('class="discord-transcript-footer-pill-separator"'), false);

  console.log('\n== thread messages ==');
  const renderWith = (messages: Message[], extra: Record<string, unknown>) =>
    generateFromMessages(messages, channel, {
      returnType: ExportReturnType.String,
      callbacks: { resolveChannel: () => null, resolveUser: () => null, resolveRole: () => null },
      ...extra,
    });

  const enabledCase = messageWithThread(3);
  const enabledHtml = await renderWith([enabledCase.parent], { saveThreadMessages: true });
  check(
    'thread messages rendered in the details block',
    /discord-thread-messages[\s\S]*thread message 2/.test(enabledHtml),
    true
  );
  check('summary counts the messages', enabledHtml.includes('3 messages in thread'), true);
  check(
    'the thread block is labelled with its thread',
    enabledHtml.includes(`<details class="discord-thread-messages" data-thread-id="${enabledCase.thread.id}"`),
    true
  );

  const createdMessage = (threadId: string, content: string) =>
    message({
      type: 18,
      content,
      message_reference: { type: 0, channel_id: threadId, guild_id: GUILD_ID },
    });
  const previewed = await renderWith([enabledCase.parent, createdMessage(enabledCase.thread.id, 'Billing <b>q</b>')], {
    saveThreadMessages: true,
  });
  const previewBox =
    /<div class="discord-thread-preview-container"[\s\S]*?<\/time><\/div><\/div><\/div>/.exec(previewed)?.[0] ?? '';
  check('the thread-created message carries a preview box', previewBox.length > 0, true);
  check('which points at the thread', previewBox.includes(`data-thread-id="${enabledCase.thread.id}"`), true);
  check(
    'names the thread, escaped',
    previewBox.includes('Billing &lt;b&gt;q&lt;/b&gt;') && !previewBox.includes('<b>q'),
    true
  );
  check('counts the messages of the thread', previewBox.includes('3 Messages ›'), true);
  check(
    'shows the last message with its author',
    /<strong[^>]*>Bob<\/strong>[\s\S]*thread message 2/.test(previewBox),
    true
  );
  check(
    'and the date of it, which the page turns into how long ago',
    /<time dateTime="([^"]+)" data-relative-time="\1">[A-Z][a-z]{2} \d{1,2}, \d{4}<\/time>/.test(previewBox),
    true
  );
  check('the card goes into the thread slot, after the sentence', previewBox.includes('slot="thread"'), true);
  check(
    'the sentence ends with the link to all threads',
    previewed
      .replace(/<!-- -->/g, '')
      .includes('started a thread: <strong>Billing &lt;b&gt;q&lt;/b&gt;</strong>. See all <strong>threads</strong>.'),
    true
  );
  const filesOnly = messageWithThread(1);
  const lastFile = messageIn(filesOnly.thread, {
    content: '',
    attachments: [imageFile(9)],
    author: { id: '8', username: 'helper', discriminator: '0', global_name: 'Helper', avatar: null, bot: true },
  });
  filesOnly.thread.lastMessageId = lastFile.id;
  const filesCard = await render([filesOnly.parent]);
  check(
    'a thread card whose last message is only files says to click for them',
    /<discord-thread-message\b[^]*?<em>Click to see attachment<\/em>/.test(filesCard),
    true
  );
  check(
    'and calls an app an app there too',
    /\.discord-thread-message > \.discord-application-tag:not\(\.discord-application-tag-op\)::after/.test(filesCard),
    true
  );
  check(
    'and carries the time of that message',
    filesCard.includes(`data-relative-time="${lastFile.createdAt.toISOString()}"`) &&
      filesCard.includes('relative-timestamp="'),
    true
  );
  const quietThread = async (count: number, archived: boolean) => {
    const { parent, thread } = messageWithThread(count);
    thread.archived = archived;
    thread.lastMessageId = thread.messages.cache.lastKey() ?? null;
    const own = message({
      type: 18,
      content: 'On its own',
      message_reference: { type: 0, channel_id: thread.id, guild_id: GUILD_ID },
    });
    const html = (await render([own, parent])).replace(/<!-- -->/g, '');
    const texts = ['There are no recent messages in this thread.', 'There are no messages in this thread yet.'];
    return [...texts, 'See Thread', `thread message ${count - 1}</`].map((text) => html.split(text).length - 1).join();
  };
  check('an archived thread has no recent messages, on both cards', await quietThread(2, true), '2,0,0,0');
  check('an empty thread has none yet and offers to open it', await quietThread(0, false), '0,2,2,0');
  const uncached = messageWithThread(3);
  uncached.thread.lastMessageId = '1';
  const uncachedPair = [createdMessage(uncached.thread.id, 'Uncached'), uncached.parent];
  check(
    'a last message that is not cached does not make an active thread quiet',
    (await render(uncachedPair)).includes('There are no recent messages'),
    false
  );
  const savedCards = await renderWith(uncachedPair, { saveThreadMessages: true });
  check(
    'and a saved one is shown in its place, on both cards',
    [/<discord-thread-message\b[^]*?<\/discord-thread-message>/, /class="discord-thread-preview-message[^]*?<\/time>/]
      .map((card) => card.exec(savedCards)?.[0].includes('thread message 2'))
      .join(),
    'true,true'
  );
  const byApp = messageWithThread(1);
  const appMessage = messageIn(byApp.thread, {
    content: 'from an app',
    author: { id: '8', username: 'helper', discriminator: '0', global_name: 'Helper', avatar: null, bot: true },
  });
  byApp.thread.lastMessageId = appMessage.id;
  const appCard = await render([createdMessage(byApp.thread.id, 'By an app')]);
  check(
    'the card under the sentence marks an app',
    appCard.includes('<b class="discord-thread-preview-app">APP</b>'),
    true
  );
  check(
    'a system message carries its time for the page to write',
    /<discord-system-message[^>]*\bdata-timestamp="[^"]+T[^"]+Z"/.test(appCard),
    true
  );
  const stickerOnly = messageWithThread(1);
  const lastSticker = messageIn(stickerOnly.thread, {
    content: '',
    sticker_items: [{ id: '5', name: 'wave', format_type: 1 }],
  });
  stickerOnly.thread.lastMessageId = lastSticker.id;
  check(
    'a last message that is a sticker says so',
    (await render([stickerOnly.parent])).includes('<em>Click to see sticker</em>'),
    true
  );
  const standalone = messageWithThread(2);
  // as Discord sends it: the system message has the id of the thread and carries the thread flag itself
  const standaloneMessage = () =>
    message({
      id: standalone.thread.id,
      type: 18,
      flags: 32,
      content: 'On its own',
      message_reference: { type: 0, channel_id: standalone.thread.id, guild_id: GUILD_ID },
    });
  const standaloneHtml = await renderWith([standaloneMessage()], { saveThreadMessages: true });
  check('a thread created on its own is fetched from its system message', standalone.stub.calls, 1);
  check(
    'and its messages are rendered under the preview',
    new RegExp(
      `<details class="discord-thread-messages" data-thread-id="${standalone.thread.id}"[\\s\\S]*thread message 1`
    ).test(standaloneHtml),
    true
  );
  check(
    'inside a message list of their own, where a message can draw itself',
    /<details class="discord-thread-messages"[^>]*><summary>[^<]*<\/summary><discord-messages class="discord-thread-message-list">/.test(
      standaloneHtml
    ),
    true
  );
  const threadsTool = 'class="discord-transcript-threads-anchor"';
  check('the header offers the list of threads', standaloneHtml.includes(threadsTool), true);
  check('but not when no thread was saved', (await render([standaloneMessage()])).includes(threadsTool), false);
  check(
    'nor without the script that opens them',
    (await renderWith([standaloneMessage()], { saveThreadMessages: true, ui: { threadModal: false } })).includes(
      threadsTool
    ),
    false
  );

  const both = messageWithThread(2);
  const bothHtml = await renderWith([createdMessage(both.thread.id, 'From a message'), both.parent], {
    saveThreadMessages: true,
  });
  check('a thread reachable from its message and its system message is fetched once', both.stub.calls, 1);
  check('and rendered once', bothHtml.split('<details class="discord-thread-messages"').length - 1, 1);

  const previewWithoutThreads = await render([createdMessage(enabledCase.thread.id, 'Billing')]);
  check(
    'without saved thread messages the count still comes from the thread itself',
    previewWithoutThreads.includes('3 Messages ›'),
    true
  );
  check(
    'oldest thread message comes first',
    // the card above the block shows the last message, and the block names it in an attribute, so the order is read where the messages are drawn
    enabledHtml.indexOf('>thread message 0<') < enabledHtml.lastIndexOf('>thread message 2<'),
    true
  );
  check('thread authors are in the profiles', enabledHtml.includes('"2":{"author":"Bob"'), true);
  check('no script or modal added for it', enabledHtml.includes('<dialog'), false);

  for (const [label, extra] of [
    ['false', { saveThreadMessages: false }],
    ['omitted', {}],
  ] as const) {
    const disabledCase = messageWithThread(3);
    const disabledHtml = await renderWith([disabledCase.parent], extra);
    check(`${label}: the thread is never fetched`, disabledCase.stub.calls, 0);
    check(
      `${label}: no thread messages block`,
      disabledHtml.includes('<details class="discord-thread-messages"'),
      false
    );
    check(`${label}: preview still rendered`, disabledHtml.includes('Thread messages not saved.'), true);
  }

  const limited = messageWithThread(250);
  const limitedHtml = await renderWith([limited.parent], { saveThreadMessages: { limit: 120 } });
  check('limit is respected', limitedHtml.includes('Last 120 of 250 messages in thread'), true);
  check(
    'limit keeps the newest messages',
    limitedHtml.includes('thread message 249') && !limitedHtml.includes('thread message 129<'),
    true
  );
  check('limit stops paginating early', limited.stub.calls, 2);

  const unlimited = messageWithThread(250);
  const unlimitedHtml = await renderWith([unlimited.parent], { saveThreadMessages: { limit: -1 } });
  check('limit -1 collects every message', unlimitedHtml.includes('250 messages in thread'), true);
  check('limit -1 pages through the thread', unlimited.stub.calls, 3);
  const zero = messageWithThread(150);
  const zeroHtml = await renderWith([zero.parent], { saveThreadMessages: { limit: 0 } });
  check('limit 0 also means no limit', zeroHtml.includes('150 messages in thread'), true);

  const small = messageWithThread(50);
  const smallHtml = await renderWith([small.parent], { saveThreadMessages: { limit: 5 } });
  check('limit 5 asks the thread for 5 messages', small.stub.limits.join(), '5');
  check('limit 5 keeps 5', smallHtml.includes('Last 5 of 50 messages in thread'), true);
  check('the last page asks only for what is left', limited.stub.limits.join(), '100,20');

  const mixedThread = messageWithThread(4, { carol: true });
  const filteredHtml = await renderWith([mixedThread.parent], {
    saveThreadMessages: true,
    filter: (candidate: Message) => candidate.author.id !== '3',
  });
  check('filtered author is absent from the thread', /thread message [13]</.test(filteredHtml), false);
  check('other authors stay', /thread message 0</.test(filteredHtml) && /thread message 2</.test(filteredHtml), true);
  check('filtered thread is counted without them', filteredHtml.includes('2 messages in thread'), true);
  check('filtered author gets no profile', filteredHtml.includes('"author":"Carol"'), false);

  const many = Array.from({ length: 7 }, () => messageWithThread(2, { delay: true }));
  const shared = { inFlight: 0, max: 0 };
  for (const { thread } of many) {
    const original = thread.messages.fetch;
    thread.messages.fetch = async (opts: unknown) => {
      shared.inFlight++;
      shared.max = Math.max(shared.max, shared.inFlight);
      try {
        return await original(opts);
      } finally {
        shared.inFlight--;
      }
    };
  }
  await renderWith(
    many.map((entry) => entry.parent),
    { saveThreadMessages: true }
  );
  check('at most 3 threads fetched at once', shared.max, 3);
  check(
    'every thread was fetched',
    many.every((entry) => entry.stub.calls === 1),
    true
  );

  const failing = messageWithThread(2, { fail: true });
  const survivor = messageWithThread(2);
  const failedHtml = await renderWith([failing.parent, survivor.parent], { saveThreadMessages: true });
  check('a failing thread does not fail the transcript', failedHtml.includes('<html'), true);
  check('the other thread is still collected', failedHtml.includes('2 messages in thread'), true);
  check(
    'only the readable thread shows a block',
    failedHtml.split('<details class="discord-thread-messages"').length - 1,
    1
  );

  const skipLines: string[] = [];
  const previousLog = debug.log;
  debug.log = (...args: unknown[]) => skipLines.push(args.join(' '));
  debug.enable('discord-transcriptify:threads');
  await renderWith([failing.parent], { saveThreadMessages: true });
  debug.disable();
  debug.log = previousLog;
  check('a skipped thread leaves one debug line', skipLines.length, 1);
  check(
    'the line names the thread and the error',
    skipLines[0]?.includes(`Skipping thread ${failing.parent.id}: Missing Access`),
    true
  );

  const reused = messageWithThread(2);
  const reusedOn = await renderWith([reused.parent], { saveThreadMessages: true });
  check('reused parent: collected when on', reusedOn.includes('<details class="discord-thread-messages"'), true);
  const reusedOff = await renderWith([reused.parent], { saveThreadMessages: false });
  check('reused parent: no block when off', reusedOff.includes('<details class="discord-thread-messages"'), false);
  check('reused parent: no thread-only author when off', reusedOff.includes('"author":"Bob"'), false);

  const stale = messageWithThread(2);
  await renderWith([stale.parent], { saveThreadMessages: true });
  stale.thread.messages.fetch = async () => {
    throw new Error('Missing Access');
  };
  const staleHtml = await renderWith([stale.parent], { saveThreadMessages: true });
  check('failed rerun does not show the earlier thread messages', staleHtml.includes('thread message'), false);

  console.log('\n== hostile strings ==');
  const HOSTILE = '</script><script>window.PWNED=1</script>';
  const hostileAuthor = (id: string, name: string) => ({
    id,
    username: 'mallory' + id,
    discriminator: '0',
    global_name: name,
    avatar: null,
  });
  const hostileThread = messageWithThread(1);
  const hostileReply = messageIn(hostileThread.thread, {
    content: 'hostile thread message',
    author: hostileAuthor('77', HOSTILE),
  });
  hostileThread.thread.messages.fetch = async () => new Collection([[hostileReply.id, hostileReply]]);
  const hostileHtml = await renderWith(
    [
      message({ content: 'hi', author: hostileAuthor('66', HOSTILE) }),
      message({ sticker_items: [{ id: '401', name: '"><img src=x onerror=alert(1)>', format_type: 1 }] }),
      hostileThread.parent,
    ],
    { saveThreadMessages: true }
  );
  check('hostile name does not open a script', hostileHtml.includes('<script>window.PWNED=1'), false);
  check('hostile sticker name does not become markup', hostileHtml.includes('<img src=x onerror'), false);
  const profilesJson = /window\.\$discordMessage=\{profiles:(.*?)\}<\/script>/.exec(hostileHtml)?.[1] ?? '{}';
  const parsedProfiles = JSON.parse(profilesJson);
  check('profiles blob still parses to the original name', parsedProfiles['66']?.author, HOSTILE);
  check('thread author name survives the escaping too', parsedProfiles['77']?.author, HOSTILE);

  console.log('\n== null from resolveImageSrc leaves the image out ==');
  const dropAll = () => null;
  const singleDropped = await render([message({ attachments: images(1) })], dropAll);
  check('a single dropped image attachment is not rendered', singleDropped.includes('pic1.png'), false);
  const singleKept = await render([message({ attachments: images(1) })], () => undefined);
  check('undefined keeps the single attachment url', singleKept.includes('pic1.png'), true);
  const singleReplaced = await render([message({ attachments: images(1) })], () => INLINED);
  check('a string replaces the single attachment url', singleReplaced.includes(INLINED), true);

  const droppedEmbed = await render([message({ embeds: [embed] })], dropAll);
  check(
    'a dropped embed leaves no image, thumbnail or icons',
    /example\.com\/(image|thumb|author|footer)\.png|media\.example/.test(droppedEmbed),
    false
  );
  check('and keeps the embed text', droppedEmbed.includes('With image') && droppedEmbed.includes('Footer'), true);

  const droppedSticker = await render([message({ sticker_items: [sticker('305', 'wave', 1)] })], dropAll);
  check('a dropped sticker is not rendered', droppedSticker.includes('stickers/305'), false);

  const droppedSection = await render([section], dropAll);
  check('a dropped section thumbnail is omitted', droppedSection.includes('accessory.png'), false);
  check('and the section text stays', droppedSection.includes('section text'), true);

  const mediaGallery = message({
    flags: 1 << 15,
    components: [
      {
        type: 12,
        id: 1,
        items: [
          { media: { url: 'https://example.com/m1.png', width: 10, height: 10 } },
          { media: { url: 'https://example.com/m2.png', width: 10, height: 10 } },
          { media: { url: 'https://example.com/m3.png', width: 10, height: 10 } },
        ],
      },
    ],
  });
  const droppedMedia = await render([mediaGallery], (attachment) =>
    attachment.url.endsWith('m2.png') ? null : undefined
  );
  check('a dropped media gallery item is omitted', droppedMedia.includes('m2.png'), false);
  check('the others stay', droppedMedia.includes('m1.png') && droppedMedia.includes('m3.png'), true);
  check('and the grid is laid out for two', (droppedMedia.match(/grid-column:span 3/g) ?? []).length === 2, true);

  console.log('\n== components v2 file and container ==');
  const v2File = await render([
    message({
      flags: 1 << 15,
      attachments: [
        {
          id: '70',
          filename: 'notes.txt',
          size: 2048,
          url: 'https://cdn.discordapp.com/attachments/1/70/notes.txt',
          proxy_url: 'https://media.discordapp.net/attachments/1/70/notes.txt',
          content_type: 'text/plain',
        },
      ],
      components: [
        {
          type: 17,
          id: 1,
          accent_color: 0x5865f2,
          components: [{ type: 13, id: 2, file: { url: 'attachment://notes.txt' } }],
        },
      ],
    }),
  ]);
  const v2Card = /class="discord-custom-file-base"[\s\S]*?discord-custom-file-download/.exec(v2File)?.[0] ?? '';
  check('a file component shows the attachment name', v2Card.includes('>notes.txt</a>'), true);
  check('and its size', v2Card.includes('>2 KB</div>'), true);
  check(
    'and links to the attachment',
    v2Card.includes('href="https://cdn.discordapp.com/attachments/1/70/notes.txt"'),
    true
  );
  check(
    'a container with an accent colour carries it as a variable, not as inline layout',
    v2File.includes('class="discord-v2-container has-accent" style="--dt-accent:#5865f2"'),
    true
  );

  const v2Echoed = await render([
    message({
      flags: 1 << 15,
      components: [
        {
          type: 13,
          id: 1,
          file: { url: 'https://cdn.discordapp.com/attachments/1/71/blob' },
          name: 'report.csv',
          size: 50,
        },
      ],
    }),
  ]);
  check(
    'a file that is not among the attachments takes its name from the component',
    v2Echoed.includes('>report.csv</a>'),
    true
  );
  check('and its size too', v2Echoed.includes('>50 bytes</div>'), true);

  const galleryOf = (count: number) =>
    message({
      flags: 1 << 15,
      components: [
        {
          type: 12,
          id: 1,
          items: Array.from({ length: count }, (_, index) => ({
            media: { url: `https://example.com/g${index}.png`, width: 10, height: 10 },
          })),
        },
      ],
    });
  // cell spans out of six columns, in order, as the client lays them out
  const spans = async (count: number) =>
    [...(await render([galleryOf(count)])).matchAll(/grid-column:span (\d)/g)].map((match) => match[1]).join();
  check('a gallery of two is two half-width cells', await spans(2), '3,3');
  check('five lead with a pair over a row of three', await spans(5), '3,3,2,2,2');
  check('seven lead with one full-width cell', await spans(7), '6,2,2,2,2,2,2');
  check('nine are three rows of three', await spans(9), '2,2,2,2,2,2,2,2,2');
  check('ten lead with one full-width cell', await spans(10), '6,2,2,2,2,2,2,2,2,2');
  const leadCells = async (count: number) => (await render([galleryOf(count)])).split('max-height:280px').length - 1;
  const capped = await render([galleryOf(2)]);
  check(
    'a message of Components V2 is in the column the client caps at 600px',
    /<discord-attachments\b[^>]*class="discord-components-v2"/.test(capped) &&
      /\.discord-components-v2 \{\s*max-width: min\(100%, 600px\)/.test(capped),
    true
  );
  check(
    'a media gallery is at most 600px wide',
    /> \.discord-media-gallery \{\s*max-width: min\(100%, 600px\)/.test(capped),
    true
  );
  check(
    'an attachment gallery at most 550px',
    /> \.discord-attachment-gallery \{\s*max-width: min\(100%, 550px\)/.test(capped),
    true
  );
  check('a leading cell is never taller than 280px', await leadCells(8), 2);
  check('and the squares below it are not capped', await leadCells(9), 0);
  check(
    'three fill a block as tall as a single image may be',
    (await render([galleryOf(3)])).includes('aspect-ratio:600 / 350'),
    true
  );

  const sentToResolver: string[] = [];
  const videoGallery = await render(
    [
      message({
        flags: 1 << 15,
        attachments: [
          {
            id: '72',
            filename: 'clip.webm',
            size: 4096,
            url: 'https://cdn.discordapp.com/attachments/1/72/clip.webm',
            proxy_url: 'https://media.discordapp.net/attachments/1/72/clip.webm',
            content_type: 'video/webm',
          },
        ],
        components: [
          {
            type: 12,
            id: 1,
            items: [
              { media: { url: 'https://example.com/demo.mp4', content_type: 'video/mp4' }, description: 'Demo' },
              { media: { url: 'attachment://clip.webm' } },
              { media: { url: 'https://example.com/photo.png', content_type: 'image/png' } },
            ],
          },
        ],
      }),
    ],
    (attachment) => {
      sentToResolver.push(attachment.url);
      return INLINED;
    }
  );
  check(
    'a video in a gallery plays in place',
    videoGallery.includes('<video src="https://example.com/demo.mp4" controls="" preload="metadata" aria-label="Demo"'),
    true
  );
  check(
    'and so does one that points at a video attachment',
    videoGallery.includes('<video src="https://cdn.discordapp.com/attachments/1/72/clip.webm"'),
    true
  );
  check(
    'a video is letterboxed in its cell, not cropped',
    /<video src="https:\/\/example.com\/demo.mp4"[^>]*object-fit:contain/.test(videoGallery),
    true
  );
  check('only the image goes to resolveImageSrc', sentToResolver.join(), 'https://example.com/photo.png');
  check('and is embedded', videoGallery.includes(`<img src="${INLINED}"`), true);

  console.log('\n== edited label ==');
  const editedAt = new Date(5000).toISOString();
  const editedText = await render([message({ content: 'with text', edited_timestamp: editedAt })]);
  check(
    'a message with text leaves the label to the component',
    /<discord-message\b[^>]*\sedited/.test(editedText),
    true
  );
  check('and adds none of its own', editedText.includes('class="discord-message-edited"'), false);
  const editedEmbed = await render([
    message({ embeds: [{ type: 'rich', title: 'Only an embed' }], edited_timestamp: editedAt }),
  ]);
  check('a message without text prints it after its content instead', editedEmbed.includes('slot="thread"'), true);
  check('and not twice', /<discord-message\b[^>]*\sedited/.test(editedEmbed), false);

  console.log('\n== thread store is per run ==');
  const sharedThread = messageWithThread(3);
  const [withThreads, withoutThreads] = await Promise.all([
    renderWith([sharedThread.parent], { saveThreadMessages: true }),
    renderWith([sharedThread.parent], { saveThreadMessages: false }),
  ]);
  check('the run with the option on has the thread messages', withThreads.includes('thread message 2'), true);
  check('the concurrent run with it off does not', withoutThreads.includes('thread message 2'), false);
  check('nor the details block', withoutThreads.includes('<details class="discord-thread-messages"'), false);

  console.log('\n== truncated thread summary ==');
  const everything = messageWithThread(10);
  check(
    'a thread collected in full says N messages',
    (await renderWith([everything.parent], { saveThreadMessages: true })).includes('>10 messages in thread<'),
    true
  );
  const truncated = messageWithThread(10);
  const truncatedHtml = await renderWith([truncated.parent], { saveThreadMessages: { limit: 4 } });
  check('a truncated thread says so', truncatedHtml.includes('>Last 4 of 10 messages in thread<'), true);
  const filteredTruncated = messageWithThread(10);
  const filteredTruncatedHtml = await renderWith([filteredTruncated.parent], {
    saveThreadMessages: { limit: 4 },
    filter: () => true,
  });
  check('with a filter the plain form is kept', filteredTruncatedHtml.includes('>4 messages in thread<'), true);

  console.log('\n== spoilered attachments ==');
  const spoilerImage = (n: number) =>
    imageFile(n, {
      filename: `SPOILER_pic${n}.png`,
      flags: 8, // IsSpoiler, which is what discord.js reads
      url: `https://cdn.discordapp.com/attachments/1/${900 + n}/SPOILER_pic${n}.png`,
    });
  const spoilerSingle = await render([message({ attachments: [spoilerImage(1)] })]);
  check('a spoilered attachment is wrapped', /<discord-spoiler[^>]*>\s*<discord-attachment/.test(spoilerSingle), true);
  const plainSingle = await render([message({ attachments: images(1) })]);
  check('a plain attachment is not', plainSingle.includes('<discord-spoiler'), false);
  const spoilerGallery = await render([message({ attachments: [spoilerImage(1), imageFile(2)] })]);
  check('only the spoilered gallery cell is wrapped', spoilerGallery.split('<discord-spoiler').length - 1, 1);
  check(
    'and the wrapper sits inside the cell, around the image',
    /<div[^>]*position:relative[^>]*><discord-spoiler[^>]*><img[^>]*SPOILER_pic1/.test(spoilerGallery),
    true
  );
  check('both images are still in the gallery', imgCount(spoilerGallery), 2);

  console.log('\n== interactive scripts in a DOM ==');
  // the page that is rendered, parsed by a stand-in DOM, with the real scripts run against it
  const hostileName = '<img src=x onerror=alert(1)>';
  const threadCase = messageWithThread(3);
  threadCase.parent.pinned = true;
  threadCase.thread.messages.cache.forEach((m: Message) => {
    if (m.content === 'thread message 1') m.pinned = true;
  });
  const domPage = await renderWith(
    [
      message({ content: 'first alpha' }),
      message({
        content: `long ${'x'.repeat(150)}`,
        pinned: true,
        author: { id: '2', username: 'bob', discriminator: '0', global_name: 'Bob', avatar: null },
      }),
      message({
        content: 'third alpha',
        author: { id: '3', username: 'carol', discriminator: '0', global_name: 'Carol', avatar: null },
      }),
      message({
        content: 'fourth',
        author: { id: '3', username: 'carol', discriminator: '0', global_name: 'Carol', avatar: null },
      }),
      threadCase.parent,
      message({
        content: 'hostile body',
        pinned: true,
        author: { id: '7', username: 'mallory', discriminator: '0', global_name: hostileName, avatar: null },
      }),
      message({ id: '123456789012345678', content: 'with a snowflake' }),
      message({ attachments: [imageFile(3), imageFile(4)] }),
      message({ attachments: [spoilerImage(5), imageFile(6)] }),
    ],
    { saveThreadMessages: true }
  );

  // @stencil/core is a transitive dependency of the component library; its mock-doc entry is used here only as a DOM
  // for these tests, and nothing in src/ depends on it
  const loadMockDoc = () => {
    try {
      return createRequire(__filename)('@stencil/core/mock-doc') as typeof MockDoc;
    } catch (error) {
      throw new Error(
        `The DOM tests need the module "@stencil/core/mock-doc" (installed with @derockdev/discord-components-core), which could not be loaded: ${error}`,
        { cause: error }
      );
    }
  };
  const { MockElement, MockHTMLElement, MockWindow } = loadMockDoc();
  type DomElement = InstanceType<typeof MockHTMLElement>;
  const dom = (html: string, profiles: Record<string, unknown> = {}) => {
    const win = new MockWindow(html);
    const doc = win.document;
    const scrolled: string[] = [];
    const timers = new Map<number, () => void>();
    const observers: Array<(records: unknown[]) => void> = [];
    let nextTimer = 1;
    let wide = true;
    // the stand-in ignores the second argument of toggle, which the scripts rely on
    const classListPrototype = Object.getPrototypeOf(doc.createElement('div').classList);
    classListPrototype.toggle = function (this: DOMTokenList, name: string, force?: boolean) {
      const on = force ?? !this.contains(name);
      if (on) this.add(name);
      else this.remove(name);
      return on;
    };
    MockElement.prototype.scrollIntoView = function (this: { id?: string }) {
      scrolled.push(this.id ?? '');
    };
    (win as unknown as Record<string, unknown>).matchMedia = () => ({ matches: wide, addEventListener() {} });
    (win as unknown as Record<string, unknown>).$discordMessage = { profiles };
    const run = (script: string) =>
      new Function(
        'window',
        'document',
        'Element',
        'HTMLElement',
        'MutationObserver',
        'requestAnimationFrame',
        'setTimeout',
        'clearTimeout',
        'navigator',
        script
      )(
        win,
        doc,
        MockElement,
        MockHTMLElement,
        class {
          constructor(callback: (records: unknown[]) => void) {
            observers.push(callback);
          }
          observe() {}
        },
        (fn: () => void) => fn(),
        (fn: () => void) => {
          timers.set(nextTimer, fn);
          return nextTimer++;
        },
        (id: number) => timers.delete(id),
        // without a clipboard, and not the one of Node, which has none before 21
        {}
      );
    run(prelude);
    return {
      doc,
      scrolled,
      run,
      // what a media query answers from now on
      narrow: () => {
        wide = false;
      },
      // what a MutationObserver would report
      mutated: (...targets: unknown[]) =>
        observers.forEach((callback) => callback(targets.map((target) => ({ target })))),
      // the timers that are pending, such as the search debounce
      pending: () => timers.size,
      settle: () => {
        const pending = [...timers.values()];
        timers.clear();
        pending.forEach((fn) => fn());
      },
      fire: (target: unknown, type: string, init: Record<string, unknown> = {}) => {
        const event = type === 'keydown' ? new win.KeyboardEvent(type, init) : new win.MouseEvent(type, init);
        // the stand-in drops what it does not know, such as what a pointer says
        Object.assign(event, init);
        (target as { dispatchEvent: (e: unknown) => void }).dispatchEvent(event);
        return event;
      },
      one: (selector: string) => doc.querySelector(selector) as unknown as DomElement,
      all: (selector: string) => Array.from(doc.querySelectorAll(selector)) as unknown as DomElement[],
    };
  };
  const clickInit = { bubbles: true, cancelable: true };
  const keyInit = (key: string, extra: Record<string, unknown> = {}) => ({
    key,
    bubbles: true,
    cancelable: true,
    ...extra,
  });
  const headingsOf = (panel: DomElement) =>
    Array.from(panel.querySelectorAll('.discord-transcript-members-heading'))
      .map((heading) => heading.textContent)
      .join('|');
  const rowsOf = (panel: DomElement) =>
    Array.from(panel.querySelectorAll('.discord-transcript-members-row')).map(
      (row) =>
        `${row.querySelector('.discord-transcript-members-name')?.textContent}:${row.querySelector('.discord-transcript-members-count')?.textContent}`
    );

  // the member list
  const memberDom = dom(domPage, {
    '2': { author: 'Bob', avatar: 'https://cdn.discordapp.com/b.png', roleColor: '#ff0000' },
  });
  memberDom.run(source(uiMemberListFeature));
  const membersButton = memberDom.one('[data-transcript-action="members"]');
  const membersPanel = memberDom.one('.discord-transcript-members-panel');
  check('the members panel is beside the messages, not under its tool', membersPanel.parentElement?.tagName, 'BODY');
  check('and starts closed', membersPanel.classList.contains('is-open'), false);
  memberDom.fire(membersButton, 'click', clickInit);
  check('the Members tool opens it', membersPanel.classList.contains('is-open'), true);
  check('and marks the tool expanded', membersButton.getAttribute('aria-expanded'), 'true');
  check(
    'authors are listed by name, with their messages, the ones of threads included',
    rowsOf(membersPanel).join(),
    `${hostileName}:1 message,Alice:5 messages,Bob:4 messages,Carol:2 messages`
  );
  const membersPage = memberDom.doc.body.classList;
  check('without a role shown apart they are all members', headingsOf(membersPanel), 'Members — 4');
  check('the page makes room for them', membersPage.contains('has-side-panel'), true);
  check(
    'a role colour is applied',
    /#ff0000/.test(membersPanel.querySelector('.discord-transcript-members-name[style]')?.getAttribute('style') ?? ''),
    true
  );
  check('a known avatar is used', membersPanel.innerHTML.includes('src="https://cdn.discordapp.com/b.png"'), true);
  check(
    'an author without one gets an initial',
    membersPanel.querySelectorAll('.discord-transcript-members-avatar--fallback').length,
    3
  );
  check('a hostile name is text, not markup', membersPanel.querySelector('img[onerror]'), null);
  check('and is escaped in the markup', membersPanel.innerHTML.includes('&lt;img src=x onerror=alert(1)&gt;'), true);
  memberDom.fire(memberDom.doc, 'keydown', keyInit('Escape'));
  memberDom.fire(memberDom.one('discord-message'), 'click', clickInit);
  check('neither Escape nor a click elsewhere closes it', membersPanel.classList.contains('is-open'), true);
  memberDom.fire(membersButton, 'click', clickInit);
  check('its tool does', membersPanel.classList.contains('is-open'), false);
  check(
    'and the page is as it was',
    `${membersButton.getAttribute('aria-expanded')}/${membersPage.contains('has-side-panel')}`,
    'false/false'
  );

  // the results of a search take the place of the members, who come back after them
  memberDom.run(source(uiSearchFeature));
  memberDom.fire(membersButton, 'click', clickInit);
  const besideInput = memberDom.one('.discord-transcript-search-input') as unknown as { value: string };
  const whoIsBeside = () =>
    `${membersPanel.classList.contains('is-open')}/${memberDom.one('.discord-transcript-results').classList.contains('is-open')}`;
  const searchFor = (text: string) => {
    besideInput.value = text;
    memberDom.fire(besideInput, 'keydown', keyInit('Enter'));
  };
  searchFor('fourth');
  check('a search covers the members', whoIsBeside(), 'false/true');
  check('whose tool says so', membersButton.getAttribute('aria-expanded'), 'false');
  searchFor('');
  check('and gives the place back', whoIsBeside(), 'true/false');
  check('with room on the page', membersPage.contains('has-side-panel'), true);
  searchFor('fourth');
  memberDom.fire(membersButton, 'click', clickInit);
  check('the tool brings the members over the results', whoIsBeside(), 'true/false');
  memberDom.fire(membersButton, 'click', clickInit);
  check('and closing them does not bring the results back', whoIsBeside(), 'false/false');

  memberDom.narrow();
  memberDom.fire(membersButton, 'click', clickInit);
  memberDom.fire(memberDom.doc, 'keydown', keyInit('Escape'));
  check('over the messages of a narrow page, Escape closes the members', whoIsBeside(), 'false/false');

  memberDom.run(source(uiPinnedMessagesFeature));
  memberDom.fire(membersButton, 'click', clickInit);
  memberDom.fire(memberDom.one('[data-transcript-action="pins"]'), 'click', clickInit);
  check('and so does opening the pins, which lead to the messages', whoIsBeside(), 'false/false');

  const hydratedPanels = dom(
    await generateFromMessages([message({ content: 'kept on a hydrated page', pinned: true })], channel, {
      returnType: ExportReturnType.String,
      hydrate: true,
      callbacks: { resolveChannel: () => null, resolveUser: () => null, resolveRole: () => null },
    })
  );
  hydratedPanels.run(source(uiMemberListFeature));
  hydratedPanels.run(source(uiPinnedMessagesFeature));
  hydratedPanels.fire(hydratedPanels.one('[data-transcript-action="members"]'), 'click', clickInit);
  hydratedPanels.fire(hydratedPanels.one('[data-transcript-action="pins"]'), 'click', clickInit);
  check(
    'a hydrated page has both',
    `${rowsOf(hydratedPanels.one('.discord-transcript-members-panel')).join()}/${hydratedPanels.one('.discord-transcript-pins-list').textContent?.includes('kept on a hydrated page')}`,
    'Alice:1 message/true'
  );

  console.log('\n== member groups ==');
  const roleData = (id: string, name: string, position: number, extra: Record<string, unknown> = {}) => ({
    id,
    name,
    position,
    color: 0,
    colors: { primary_color: 0, secondary_color: null, tertiary_color: null },
    permissions: '0',
    hoist: true,
    managed: false,
    mentionable: false,
    flags: 0,
    ...extra,
  });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const groupGuild = guild as any;
  const people = { ada: '901', ben: '902', cy: '903', dan: '904', helper: '905' };
  const wrote = (name: string, extra: Record<string, unknown> = {}) =>
    message({
      content: 'hi',
      author: {
        id: people[name as keyof typeof people],
        username: name,
        discriminator: '0',
        global_name: name,
        avatar: null,
        ...extra,
      },
    });
  const addedRoles = [
    roleData(GUILD_ID, '@everyone', 0),
    roleData('911', 'Staff', 5),
    roleData('912', '<b>Lead</b>', 9),
    roleData('913', 'Quiet', 7, { hoist: false }),
  ];
  addedRoles.forEach((role) => groupGuild.roles._add(role));
  const asMember = (name: keyof typeof people, roles: string[]) =>
    groupGuild.members._add({
      user: { id: people[name], username: name, discriminator: '0', global_name: name, avatar: null },
      roles,
      joined_at: '2025-01-01T00:00:00.000Z',
      flags: 0,
    });
  asMember('ada', ['911', '912']);
  asMember('ben', ['911']);
  asMember('cy', ['913']);
  const ownerBefore = groupGuild.ownerId;
  groupGuild.ownerId = people.ben;
  const groupedMessages = [
    wrote('dan'),
    wrote('ben'),
    wrote('cy'),
    wrote('ada'),
    wrote('ben'),
    wrote('helper', { bot: true, public_flags: 1 << 16 }),
  ];
  const groupsPage = await renderWith(groupedMessages, {});
  const groupsDom = dom(groupsPage);
  groupsDom.run(source(uiMemberListFeature));
  groupsDom.fire(groupsDom.one('[data-transcript-action="members"]'), 'click', clickInit);
  const groupsPanel = groupsDom.one('.discord-transcript-members-panel');
  check(
    'the roles shown apart head the list, highest first, and the rest are members',
    headingsOf(groupsPanel),
    '<b>Lead</b> — 1|Staff — 1|Members — 3'
  );
  check(
    'each author is under the highest of theirs',
    rowsOf(groupsPanel).join(),
    'ada:1 message,ben:2 messages,cy:1 message,dan:1 message,helper:1 message'
  );
  check('a role name is text, not markup', groupsPanel.querySelector('.discord-transcript-members-heading b'), null);
  const rowWith = (selector: string) =>
    Array.from(groupsPanel.querySelectorAll('.discord-transcript-members-row'))
      .filter((row) => row.querySelector(selector))
      .map((row) => row.querySelector('.discord-transcript-members-name')?.textContent)
      .join();
  check('the owner has the crown', rowWith('.discord-transcript-members-crown'), 'ben');
  check('an app has its tag', rowWith('.discord-transcript-members-app'), 'helper');
  check('with the check of a verified one', rowWith('.discord-transcript-members-app svg'), 'helper');

  groupGuild.roles._add(roleData('911', 'Staff', 5, { permissions: '8' }));
  check(
    'a role of administrators shown apart takes the crown away',
    buildMemberGroups(groupedMessages).owner,
    undefined
  );
  check(
    'the authors of a thread are grouped too',
    JSON.stringify(buildMemberGroups([wrote('dan')], new Map([['1', [wrote('ben')]]])).groups),
    '[{"name":"Staff","members":["902"]}]'
  );
  const noMembersPage = await renderWith([wrote('ada')], { ui: { memberList: false } });
  check(
    'without the list the page carries no groups',
    noMembersPage.includes('class="discord-transcript-member-groups"'),
    false
  );
  groupGuild.ownerId = ownerBefore;
  addedRoles.forEach((role) => groupGuild.roles.cache.delete(role.id));
  Object.values(people).forEach((id) => groupGuild.members.cache.delete(id));

  const hostileColor = dom(domPage, {
    '2': { author: 'Bob', avatar: 'x" onerror="alert(1)', roleColor: 'red;background:url(x)' },
  });
  hostileColor.run(source(uiMemberListFeature));
  hostileColor.fire(hostileColor.one('[data-transcript-action="members"]'), 'click', clickInit);
  const hostilePanel = hostileColor.one('.discord-transcript-members-panel');
  check('a hostile colour is dropped', hostilePanel.innerHTML.includes('background:url'), false);
  check('a hostile avatar url cannot leave its attribute', hostilePanel.querySelector('[onerror]'), null);

  // the pinned messages
  const pinsDom = dom(domPage);
  pinsDom.run(source(uiPinnedMessagesFeature));
  const pinsButton = pinsDom.one('[data-transcript-action="pins"]');
  const pinsPanel = pinsDom.one('.discord-transcript-pins-panel');
  pinsDom.fire(pinsButton, 'click', clickInit);
  check('the Pins tool opens its panel', pinsPanel.classList.contains('is-open'), true);
  const cardsOf = (panel: DomElement) =>
    Array.from(panel.querySelectorAll('.discord-transcript-result')) as unknown as DomElement[];
  const pinRows = cardsOf(pinsPanel);
  const listedPins = Array.from(pinsPanel.querySelector('.discord-transcript-pins-list')?.children ?? []);
  const pinText = (row: { textContent: string | null }) => row.textContent?.replace(/Jump$/, '').trim();
  check(
    'only the messages marked data-pinned are listed, the ones of a thread under its name',
    listedPins.map(pinText).join('|'),
    `long ${'x'.repeat(150)}|parent|hostile body|thread-2005|thread message 1`
  );
  check('in copies the components do not know', pinsPanel.querySelector('discord-message'), null);
  check('that repeat no id', pinsPanel.querySelector('[id]'), null);
  check('a hostile name is text, not markup', pinsPanel.querySelector('img[onerror]'), null);
  check(
    'the button of a card says whose message it is',
    pinRows[1].querySelector('.discord-transcript-result-jump')?.getAttribute('aria-label'),
    'Jump to message from Alice'
  );
  const pinJumps = pinRows.map(
    (row) => row.querySelector('.discord-transcript-result-jump') as unknown as DomElement & { focused?: boolean }
  );
  pinJumps[1].focus = () => {
    pinJumps[1].focused = true;
  };
  pinsDom.fire(pinJumps[0], 'keydown', keyInit('ArrowDown'));
  check('the arrows go from one to the next', pinJumps[1].focused, true);

  const pinnedThreadMessage = pinsDom.all('.discord-thread-messages discord-message[data-pinned]')[0];
  const threadDetails = pinsDom.one('.discord-thread-messages') as unknown as { open?: boolean };
  const threadIsOpen = () => threadDetails.open === true;
  check('the thread is closed to begin with', threadIsOpen(), false);
  pinsDom.fire(pinRows[3], 'click', clickInit);
  check(
    'clicking a card scrolls to the message',
    pinsDom.scrolled[pinsDom.scrolled.length - 1],
    pinnedThreadMessage.id
  );
  check('opens the thread around it', threadDetails.open, true);
  check('and closes the panel', pinsPanel.classList.contains('is-open'), false);

  const pinLinePage = await renderWith(
    [
      message({ id: '100000000000000060', content: 'kept', pinned: true }),
      message({ type: 6, message_reference: { type: 0, message_id: '100000000000000060', channel_id: CHANNEL_ID } }),
    ],
    {}
  );
  check(
    'a pin line offers to see all pinned messages',
    pinLinePage.replace(/<!-- -->/g, '').includes('to this channel. See all <i data-open-pins="">pinned messages</i>.'),
    true
  );
  const pinLineDom = dom(pinLinePage);
  pinLineDom.run(source(uiPinnedMessagesFeature));
  pinLineDom.fire(pinLineDom.one('[data-open-pins]'), 'click', clickInit);
  check(
    'which opens the pins panel',
    pinLineDom.one('.discord-transcript-pins-panel').classList.contains('is-open'),
    true
  );

  // the line about a pin says when it was pinned, which is not when the message was sent
  const pinOrderDom = dom(
    await renderWith(
      [
        message({ id: '1477636521984000000', content: 'sent first', pinned: true }),
        message({ id: '1477998909849600000', content: 'sent last', pinned: true }),
        message({
          id: '1478361297715200000',
          type: 6,
          message_reference: { type: 0, message_id: '1477636521984000000', channel_id: CHANNEL_ID },
        }),
      ],
      {}
    )
  );
  pinOrderDom
    .one('discord-message[data-pinned]')
    .insertAdjacentHTML(
      'beforeend',
      '<span id="inside" data-goto="1"></span><div class="discord-message-actions"></div>'
    );
  pinOrderDom.run(source(uiPinnedMessagesFeature));
  pinOrderDom.fire(pinOrderDom.one('[data-transcript-action="pins"]'), 'click', clickInit);
  check(
    'the last pinned comes first',
    cardsOf(pinOrderDom.one('.discord-transcript-pins-panel')).map(pinText).join(),
    'sent first,sent last'
  );
  check(
    'a card leads only to its own message, and repeats no id of what is inside it',
    pinOrderDom.all('.discord-transcript-pins-panel [data-goto], .discord-transcript-pins-panel [id]').length,
    0
  );

  check(
    'nor the bar of the message under the pointer',
    pinOrderDom.one('.discord-transcript-pins-panel .discord-message-actions'),
    null
  );

  pinsDom.fire(pinsButton, 'click', clickInit);
  pinsDom.run(source(uiMemberListFeature));
  const secondMembers = pinsDom.one('.discord-transcript-members-panel');
  pinsDom.fire(pinsDom.one('[data-transcript-action="members"]'), 'click', clickInit);
  check(
    'opening the members closes the pins',
    `${secondMembers.classList.contains('is-open')}/${pinsPanel.classList.contains('is-open')}`,
    'true/false'
  );

  const noPins = dom(domPage.replaceAll('data-pinned="true"', ''));
  noPins.run(source(uiPinnedMessagesFeature));
  check('without pinned messages the tool is removed', noPins.one('[data-transcript-action="pins"]'), null);

  // the search
  // an id carries the time of its message, here noon on the first three days of March 2026
  const searchPage = await renderWith(
    [
      message({ id: '1477636521984000000', content: 'first alpha' }),
      message({
        id: '1477998909849600000',
        content: 'second álpha with https://example.com/page',
        mentions: [{ id: '3', username: 'carol', discriminator: '0', global_name: 'Carol', avatar: null }],
        author: { id: '2', username: 'bob', discriminator: '0', global_name: 'Bob', avatar: null, bot: true },
      }),
      message({
        id: '1478361297715200000',
        content: 'beta',
        pinned: true,
        attachments: [imageFile(3)],
        author: { id: '7', username: 'mallory', discriminator: '0', global_name: hostileName, avatar: null },
      }),
      threadCase.parent,
    ],
    { saveThreadMessages: true }
  );
  const searchOn = (page: string) => {
    const at = dom(page);
    at.run(source(uiSearchFeature));
    const input = at.one('.discord-transcript-search-input') as unknown as DomElement & { value: string };
    const press = (key: string, extra: Record<string, unknown> = {}) => at.fire(input, 'keydown', keyInit(key, extra));
    const type = (query: string) => {
      input.value = query;
      at.fire(input, 'input');
    };
    const chips = () =>
      at.all('.discord-transcript-search-chips .discord-transcript-search-chip').map((node) => node.textContent);
    const texts = (selector: string) => at.all(selector).map((node) => (node.textContent ?? '').trim());
    const clear = () => at.fire(at.one('.discord-transcript-search-clear'), 'click', clickInit);
    return {
      ...at,
      input,
      press,
      type,
      chips,
      texts,
      clear,
      count: () => at.one('.discord-transcript-results-count').textContent,
      isOpen: (name: string) => at.one(`.discord-transcript-${name}`).classList.contains('is-open'),
      search: (query: string) => {
        clear();
        type(query);
        press('Enter');
        return at.one('.discord-transcript-results-count').textContent;
      },
      results: () =>
        at
          .all('.discord-transcript-result')
          .map((card) => /alpha|álpha|beta|parent|thread message \d/.exec(card.textContent ?? '')?.[0]),
    };
  };
  const finder = searchOn(searchPage);
  check(
    'the search box sits in the header slot',
    finder.one('.discord-transcript-header-search-slot .discord-transcript-search-shell') !== null,
    true
  );
  check('and names the channel', finder.input.getAttribute('placeholder'), 'Search tickets');
  finder.type('');
  check(
    'an empty box offers the filters',
    finder.texts('.discord-transcript-search-option .discord-transcript-search-option-title').join('|'),
    'From a specific user|Sent in a specific channel|Includes a specific type of data|Mentions a specific user|More filters'
  );
  check('typing alone does not search', finder.isOpen('results'), false);
  check('Enter does, whatever the accents', finder.search('ALPHA'), '2 results');
  check('the results open beside the messages', finder.isOpen('results'), true);
  check('newest first', finder.results().join(), 'álpha,alpha');
  check('with the hits marked', finder.texts('.discord-transcript-results-mark').join(), 'álpha,alpha');
  check('in copies the components do not know', finder.all('.discord-transcript-results discord-message').length, 0);
  check('that repeat no id', finder.all('.discord-transcript-results [id]').length, 0);
  check(
    'and the page itself is left as it was',
    finder.all('discord-message .discord-transcript-results-mark').length,
    0
  );
  finder.fire(finder.one('[data-sort="oldest"]'), 'click', clickInit);
  check('they can be sorted the other way', finder.results().join(), 'alpha,álpha');
  finder.fire(finder.one('[data-sort="newest"]'), 'click', clickInit);
  check('every word has to be there', finder.search('alpha second'), '1 result');
  check('a quoted phrase as it is', finder.search('"alpha second"'), 'No results');
  check('and nothing found says so', finder.one('.discord-transcript-results-empty') !== null, true);
  finder.clear();
  check('the X empties the box and closes the results', `${finder.input.value}/${finder.isOpen('results')}`, '/false');

  finder.type('from:');
  check('an operator becomes a chip', finder.chips().join(), 'from:');
  check(
    'and lists who is in the page',
    finder.texts('.discord-transcript-search-option')[0].includes(hostileName),
    true
  );
  check('a hostile name is text, not markup', finder.one('.discord-transcript-search img[onerror]'), null);
  finder.type('bo');
  finder.press('Enter');
  check(
    'Enter takes the first match and searches',
    `${finder.chips().join()}/${finder.count()}`,
    'from: Bob/4 results'
  );
  finder.press('Backspace');
  check('Backspace in an empty box takes the chip away', finder.chips().length, 0);

  check('a filter typed whole works too', finder.search('from:bob alpha'), '1 result');
  check('and leaves the words', `${finder.chips().join()}/${finder.input.value}`, 'from: Bob/alpha');
  check('two values of a filter widen it', finder.search('from:bob from:mallory'), '5 results');
  check('has:', finder.search('has:image'), '1 result');
  check('has: a link', finder.search('has:link'), '1 result');
  check('mentions:', finder.search('mentions:carol'), '1 result');
  check('pinned:', finder.search('pinned:true from:mallory'), '1 result');
  check('authorType:', finder.search('authorType:bot alpha'), '1 result');
  check('during:', finder.search('during:2026-03-02'), '1 result');
  check('before:', finder.search('before:2026-03-03 alpha'), '2 results');
  check('after: leaves the day itself out', finder.search('after:2026-03-01 alpha'), '1 result');
  check('between: takes both days in', finder.search('between:2026-03-01..2026-03-02'), '2 results');
  check(
    'a name that is no user stays a word',
    `${finder.search('from:constructor')}/${finder.chips().length}`,
    'No results/0'
  );

  check('a hit in a thread is counted once', finder.search('"thread message 1"'), '1 result');
  check('the text of a thread is not its parent’s', finder.search('"messages in thread"'), 'No results');
  finder.search('"thread message 1"');
  finder.fire(finder.one('.discord-transcript-result'), 'click', clickInit);
  check(
    'a click goes to the message',
    finder.scrolled.at(-1),
    finder.all('.discord-thread-messages discord-message')[1].id
  );
  check('opening its thread', (finder.one('.discord-thread-messages') as unknown as { open?: boolean }).open, true);
  check('lighting it', finder.all('.is-jumped').length, 1);
  finder.search('"thread message 1"');
  check('which its copy in the results is not', finder.all('.discord-transcript-results .is-jumped').length, 0);
  finder.fire(finder.one('.discord-transcript-result'), 'click', clickInit);
  check('a second jump starts the light again', finder.pending(), 1);
  finder.settle();
  check('for a moment', finder.all('.is-jumped').length, 0);
  check('and the results stay', finder.isOpen('results'), true);

  check(
    'a message link finds that message',
    finder.search(`https://discord.com/channels/${GUILD_ID}/${CHANNEL_ID}/1478361297715200000`),
    '1 result'
  );
  check('a part of an id is not a hit', finder.search('10000000000000'), 'No results');

  finder.search('alpha');
  finder.fire(finder.one('[data-results="filters"]'), 'click', clickInit);
  check('the dialog opens', finder.isOpen('filters-backdrop'), true);
  finder.fire(finder.one('[data-picker="from"] [data-value="2"]'), 'click', clickInit);
  finder.fire(finder.one('[data-filters="apply"]'), 'click', clickInit);
  check('and adds what was picked to the search', `${finder.chips().join()}/${finder.count()}`, 'from: Bob/1 result');
  check('the button counts the filters', finder.one('[data-results="filters"]').textContent, 'Filters (1)');
  finder.fire(finder.one('[data-results="filters"]'), 'click', clickInit);
  finder.fire(finder.one('[data-filters="clear"]'), 'click', clickInit);
  finder.fire(finder.one('[data-filters="close"]'), 'click', clickInit);
  check('Cancel changes nothing', finder.chips().join(), 'from: Bob');

  finder.clear();
  finder.type('');
  check(
    'the last searches are offered again',
    finder.texts('.discord-transcript-search-heading').join(),
    'Filters,History'
  );
  finder.fire(finder.one('.discord-transcript-search-forget'), 'click', clickInit);
  check('until they are cleared', finder.texts('.discord-transcript-search-heading').join(), 'Filters');
  const findEvent = finder.fire(finder.doc, 'keydown', keyInit('f', { ctrlKey: true }));
  check('Ctrl+F is left to the browser', findEvent.defaultPrevented, false);

  const manyDom = searchOn(
    '<body><discord-messages><div class="discord-transcript-header-bar" data-channel-name="c"><div class="discord-transcript-header-search-slot"></div></div>' +
      Array.from({ length: 60 }, (_, n) => `<discord-message id="m-${n}">alpha ${n}.</discord-message>`).join('') +
      '<discord-system-message id="ms-90">alpha sys</discord-system-message></discord-messages></body>'
  );
  check('without an index the text is still searched', manyDom.search('alpha'), '61 results');
  check('a page holds 25', manyDom.all('.discord-transcript-result').length, 25);
  const pageButtons = manyDom.all('[data-page]');
  check('and the pager has them all', pageButtons.map((node) => node.textContent).join(), 'Back,1,2,3,Next');
  manyDom.fire(pageButtons[3], 'click', clickInit);
  check('the last page has the rest', manyDom.all('.discord-transcript-result').length, 11);
  check('a system message is found whatever its id', manyDom.search('sys'), '1 result');

  // the index behind the filters
  const indexIn = (html: string) =>
    /<script type="application\/json" class="discord-transcript-search-index">([^]*?)<\/script>/.exec(html)?.[1];
  const searchIndex = JSON.parse(indexIn(searchPage) ?? '{}');
  check('the index knows a bot', searchIndex.users['2'].bot, true);
  check('and someone who is only mentioned', searchIndex.users['3'].name, 'Carol');
  check('what a message has', searchIndex.messages['1478361297715200000'].has.join(), 'file,image');
  check(
    'and the thread it is in',
    Object.values<{ thread?: string }>(searchIndex.messages).filter((entry) => entry.thread).length,
    3
  );
  check('a hostile name cannot close the script', indexIn(searchPage)?.includes('<img'), false);
  check('ui: { search: false } writes no index', indexIn(await renderUi({ search: false })), undefined);
  const indexed = async (data: Record<string, unknown>) => {
    const html = await renderWith([message({ id: '100000000000000080', ...data })], {});
    return JSON.parse(indexIn(html) ?? '{}').messages['100000000000000080'];
  };
  check(
    'text and pictures of Components V2 count',
    (
      await indexed({
        flags: 32768,
        components: [
          {
            type: 17,
            components: [
              { type: 10, content: 'see https://example.com' },
              { type: 12, items: [{ media: { url: 'https://cdn.discordapp.com/a.mp4' } }] },
            ],
          },
        ],
      })
    ).has.join(),
    'link,video'
  );
  check('a webhook is told from a bot', (await indexed({ webhook_id: '55' })).webhook, true);
  check(
    'an answer of an app is not a webhook',
    (await indexed({ webhook_id: '55', application_id: '55' })).webhook,
    undefined
  );
  check('a pin line carries nothing', (await indexed({ type: 6, content: 'https://example.com' })).has, undefined);

  // the image preview
  const previewDom = dom(domPage);
  previewDom.run(source(uiImagePreviewFeature));
  const overlay = previewDom.one('.discord-image-preview-overlay');
  const plainImage = previewDom.one('img[src*="pic3.png"]');
  check('the overlay is mounted closed', `${overlay !== null}/${overlay.classList.contains('is-open')}`, 'true/false');
  previewDom.fire(plainImage, 'click', clickInit);
  check('clicking an image opens it', overlay.classList.contains('is-open'), true);
  check(
    'with that image',
    previewDom.one('.discord-image-preview-image').getAttribute('src'),
    plainImage.getAttribute('src')
  );
  previewDom.fire(previewDom.doc, 'keydown', keyInit('Escape'));
  check('Escape closes it', overlay.classList.contains('is-open'), false);
  previewDom.fire(plainImage, 'click', clickInit);
  previewDom.fire(previewDom.one('.discord-image-preview-close'), 'click', clickInit);
  check('so does the close button', overlay.classList.contains('is-open'), false);
  previewDom.fire(plainImage, 'click', clickInit);
  previewDom.fire(previewDom.one('.discord-image-preview-stage'), 'click', clickInit);
  check('and a click beside the image', overlay.classList.contains('is-open'), false);

  // the component puts this class on its wrapper once it has rendered, which a static page has not
  const spoilered = previewDom.one('discord-spoiler img');
  (spoilered.closest('discord-spoiler') as unknown as DomElement).classList.add('discord-spoiler');
  previewDom.fire(spoilered, 'click', clickInit);
  check('an image in an unrevealed spoiler is refused', overlay.classList.contains('is-open'), false);
  const spoiler = spoilered.closest('discord-spoiler') as unknown as DomElement;
  spoiler.classList.remove('discord-spoiler');
  spoiler.classList.add('discord-spoiler--revealed');
  previewDom.fire(spoilered, 'click', clickInit);
  check('and opens once revealed', overlay.classList.contains('is-open'), true);

  const avatarDom = dom(`<body><div class="discord-author-avatar"><img src="a.png"></div></body>`);
  avatarDom.run(source(uiImagePreviewFeature));
  avatarDom.fire(avatarDom.one('img'), 'click', clickInit);
  check(
    'an avatar is not previewable',
    avatarDom.one('.discord-image-preview-overlay').classList.contains('is-open'),
    false
  );

  const thumbnailDom = dom(
    '<body><img class="discord-thumbnail" src="t.png"><discord-spoiler class="discord-spoiler"><img class="discord-thumbnail" src="s.png"></discord-spoiler></body>'
  );
  thumbnailDom.run(source(uiImagePreviewFeature));
  const [thumbnail, spoiledThumbnail] = thumbnailDom.all('.discord-thumbnail');
  const thumbnailOverlay = thumbnailDom.one('.discord-image-preview-overlay');
  thumbnailDom.fire(spoiledThumbnail, 'click', clickInit);
  check(
    'a section thumbnail in an unrevealed spoiler is refused',
    thumbnailOverlay.classList.contains('is-open'),
    false
  );
  thumbnailDom.fire(thumbnail, 'click', clickInit);
  check('a section thumbnail opens', thumbnailOverlay.classList.contains('is-open'), true);

  // the images of a message, one after the other
  const viewer = dom(
    `<body>
    <discord-message id="first" data-author-name="Mia &lt;b&gt;" data-timestamp="2026-01-02T03:04:00.000Z">
      <div class="discord-author-info"><span class="discord-application-tag">APP</span></div>
      <discord-attachments>
        <div class="discord-attachment-gallery"><img src="https://cdn.test/a/one%20cat.png?ex=1" alt="one"><img src="https://cdn.test/two.png" alt="two"></div>
        <discord-attachment><img src="data:image/png;base64,AAAA" alt="three.png"></discord-attachment>
        <discord-spoiler class="discord-spoiler"><discord-attachment><img src="hidden.png"></discord-attachment></discord-spoiler>
      </discord-attachments>
      <div class="discord-media-gallery"><img src="https://cdn.test/g1.png"><img src="https://cdn.test/g2.png"></div>
      <img class="discord-thumbnail" src="https://cdn.test/thumb.png">
      <article class="dmsg-embed"><img class="dmsg-embed-thumbnail" src="https://cdn.test/small.png"><img class="wide" src="https://cdn.test/wide.png"></article>
    </discord-message>
    <discord-message id="second" data-author-name="Leo"><discord-attachment><img src="javascript:void 0"></discord-attachment></discord-message>
    </body>`
  );
  let copied = '';
  (viewer.doc as unknown as Record<string, unknown>).execCommand = () => {
    copied = (viewer.one('textarea') as unknown as { value: string }).value;
  };
  (viewer.doc.createElement('textarea').constructor.prototype as Record<string, unknown>).select = () => {};
  viewer.run(source(uiImagePreviewFeature));
  const viewerPart = (name: string) => viewer.one(`.discord-image-preview-${name}`);
  const viewerOverlay = viewerPart('overlay');
  const shown = () =>
    [
      viewerPart('image').getAttribute('src'),
      viewer.all('.discord-image-preview-strip button').findIndex((item) => item.hasAttribute('aria-current')) + 1,
      viewer.all('.discord-image-preview-strip button').length,
    ].join();
  const press = (key: string, extra: Record<string, unknown> = {}) =>
    viewer.fire(viewer.doc, 'keydown', keyInit(key, extra));
  const clickOn = (target: unknown, detail = 1) => viewer.fire(target, 'click', { ...clickInit, detail });
  const point = (type: string, target: unknown, x: number, y: number, extra: Record<string, unknown> = {}) =>
    viewer.fire(target, type, {
      bubbles: true,
      pointerId: 1,
      pointerType: 'mouse',
      buttons: 1,
      clientX: x,
      clientY: y,
      ...extra,
    });

  clickOn(viewer.one('img[alt="two"]'));
  check(
    'the viewer goes through the attachments of the message, without the hidden one and without the gallery',
    shown(),
    'https://cdn.test/two.png,2,3'
  );
  check('it says who sent it', viewer.one('.discord-image-preview-name').textContent, 'Mia <b>');
  check('and that it was an app', viewerPart('author').querySelector('.discord-transcript-members-app') !== null, true);
  check('and when', /2026/.test(viewerPart('author').querySelector('time')?.textContent ?? ''), true);
  check(
    'the image can be opened',
    `${viewerPart('source').getAttribute('href')},${viewerPart('source').getAttribute('target')}`,
    'https://cdn.test/two.png,_blank'
  );
  press('ArrowRight');
  check('the right arrow goes to the next', shown(), 'data:image/png;base64,AAAA,3,3');
  check(
    'an image that is in the page is saved instead',
    `${viewerPart('source').getAttribute('download')},${viewerPart('source').hasAttribute('target')}`,
    'three.png,false'
  );
  clickOn(viewerPart('more'));
  check('and has no link to copy', viewer.one('[data-copy]'), null);
  press('ArrowRight');
  check('after the last comes the first', shown(), 'https://cdn.test/a/one%20cat.png?ex=1,1,3');
  check('and the menu closes', viewerPart('menu').classList.contains('is-open'), false);
  press('ArrowLeft');
  check('and before the first the last', shown().endsWith(',3,3'), true);
  clickOn(viewerPart('next'));
  clickOn(viewerPart('next'));
  check('the buttons do the same', shown().endsWith(',2,3'), true);
  clickOn(viewerPart('previous'));
  check('both of them', shown().endsWith(',1,3'), true);
  clickOn(viewer.one('.discord-image-preview-strip [data-item="1"]'));
  check('a small image goes to its own', shown().endsWith(',2,3'), true);
  press('ArrowLeft');

  clickOn(viewerPart('more'));
  check('the menu has the name of the file', viewerPart('menu').querySelector('dd')?.textContent, 'one cat.png');
  clickOn(viewer.one('[data-copy]'));
  check('and copies the link', copied, 'https://cdn.test/a/one%20cat.png?ex=1');
  clickOn(viewerPart('more'));
  press('Escape');
  check(
    'Escape closes the menu before the image',
    `${viewerPart('menu').classList.contains('is-open')},${viewerOverlay.classList.contains('is-open')}`,
    'false,true'
  );

  // a page of 1000 by 500 with an image of 600 by 400 in its middle
  const sized = (node: DomElement, sizes: Record<string, unknown>) => {
    for (const [name, value] of Object.entries(sizes)) Object.defineProperty(node, name, { value, configurable: true });
  };
  sized(viewerOverlay, { clientWidth: 1000, clientHeight: 500 });
  sized(viewerPart('image'), { offsetWidth: 600, offsetHeight: 400 });
  sized(viewerPart('stage'), { getBoundingClientRect: () => ({ top: 0, height: 500 }) });
  const transform = () => (viewerPart('image') as unknown as HTMLElement).style.transform;
  const isZoomed = () => viewerOverlay.classList.contains('is-zoomed');
  clickOn(viewerPart('image'));
  check('a click on the image zooms it', `${isZoomed()} ${transform()}`, 'true translate(0px, 0px) scale(2.5)');
  check(
    'and Tab has only the close button to go to',
    viewer.fire(viewerPart('close'), 'keydown', keyInit('Tab')).defaultPrevented,
    true
  );
  check('the button says so', viewerPart('zoom').getAttribute('aria-label'), 'Zoom Out');
  point('pointerdown', viewerPart('image'), 0, 0);
  point('pointermove', viewerPart('image'), 40, -30);
  check('it follows the pointer', transform(), 'translate(40px, -30px) scale(2.5)');
  point('pointermove', viewerPart('image'), 4000, -4000);
  check('until its edge', transform(), 'translate(250px, -250px) scale(2.5)');
  point('pointerup', viewerPart('image'), 4000, -4000);
  clickOn(viewerPart('image'));
  check('and the click that ends the drag does not undo the zoom', isZoomed(), true);
  point('pointermove', viewerPart('image'), 0, 0);
  check('nor does the image follow afterwards', transform(), 'translate(250px, -250px) scale(2.5)');
  point('pointerdown', viewerPart('image'), 0, 0);
  point('pointermove', viewerPart('image'), -100, 0, { buttons: 0 });
  check('nor after a release outside of the window', transform(), 'translate(250px, -250px) scale(2.5)');
  clickOn(viewerPart('image'));
  check('a plain click does', `${isZoomed()}${transform()}`, 'false');
  clickOn(viewerPart('zoom'));
  press('ArrowRight');
  check('the next image starts without zoom', `${isZoomed()} ${shown()}`, 'false https://cdn.test/two.png,2,3');

  const swipe = (x: number, y: number, pointerType = 'touch') => {
    point('pointerdown', viewerPart('image'), 200, 200, { pointerType });
    point('pointermove', viewerPart('image'), 200 + x, 200 + y, { pointerType });
    point('pointerup', viewerPart('image'), 200 + x, 200 + y, { pointerType });
    return shown().slice(-3);
  };
  check('a finger to the left brings the next', swipe(-80, 10), '3,3');
  check('and to the right the previous', swipe(80, 10), '2,3');
  check('not when it goes down', swipe(60, 90), '2,3');
  check('nor when it is a mouse', swipe(-80, 0, 'mouse'), '2,3');
  clickOn(viewerPart('close'), 0);
  check('the keyboard still closes after a swipe', viewerOverlay.classList.contains('is-open'), false);

  clickOn(viewer.one('img[src*="g2.png"]'));
  check('a gallery is a group of its own', shown(), 'https://cdn.test/g2.png,2,2');
  press('Escape');
  clickOn(viewer.one('.discord-thumbnail'));
  check(
    'and a thumbnail is alone',
    `${shown()},${viewerOverlay.classList.contains('is-alone')}`,
    'https://cdn.test/thumb.png,0,0,true'
  );
  press('ArrowRight');
  check('where the arrows do nothing', shown(), 'https://cdn.test/thumb.png,0,0');
  press('Escape');
  // smaller ones are the icons of the embed, and nothing has a size here
  viewer.all('.dmsg-embed img').forEach((image) => {
    Object.defineProperty(image, 'getBoundingClientRect', { value: () => ({ width: 80 }) });
  });
  clickOn(viewer.one('.dmsg-embed .wide'));
  check('the image of an embed goes without its thumbnail', shown(), 'https://cdn.test/wide.png,0,0');
  press('Escape');
  clickOn(viewer.one('.dmsg-embed-thumbnail'));
  check('which opens on its own', shown(), 'https://cdn.test/small.png,0,0');
  press('Escape');
  clickOn(viewer.one('#second img'));
  check(
    'an address that is a script cannot be opened',
    (viewerPart('source') as unknown as { hidden: boolean }).hidden,
    true
  );
  check('and the author is the one of the message', viewer.one('.discord-image-preview-name').textContent, 'Leo');

  // what can be copied of a message
  const actionsDom = dom(
    `<body><div data-channel-url="https://discord.com/channels/1/2"></div><discord-messages>
    <discord-message id="m-10"><div class="discord-message-body"><span class="discord-message-markup">Hi <span class="dmsg-mention" data-user-id="1">@Mia</span> in <span class="dmsg-mention" data-channel-id="2"><svg></svg>help</span> <img class="dmsg-emoji" alt=":party:"><img class="dmsg-emoji" alt="🎉"><br>see <a href="https://a.test/x">this</a> or <a href="https://b.test/">https://b.test</a><ol start="3"><li>three</li><li>four</li></ol><ul><li>dot</li></ul><pre class="dmsg-code-block"><code>code</code></pre>end<span class="discord-message-edited">(edited)</span><details class="discord-thread-messages" data-thread-id="77"><summary>1 message</summary><discord-messages><discord-message id="m-11"><div class="discord-message-body"><span class="discord-message-markup">inside</span></div></discord-message></discord-messages></details></span></div></discord-message>
    <discord-message id="m-12"><div class="discord-message-body"><span class="discord-message-markup"></span></div></discord-message>
    <discord-system-message id="m-13">started a thread<discord-message id="m-14"><div class="discord-message-body"><span class="discord-message-markup">inside</span></div></discord-message></discord-system-message>
    <discord-message id="other"></discord-message>
    </discord-messages><p>outside</p></body>`
  );
  let copiedText = '';
  (actionsDom.doc as unknown as Record<string, unknown>).execCommand = () => {
    copiedText = (actionsDom.one('textarea') as unknown as { value: string }).value;
  };
  actionsDom.run(source(uiMessageActionsFeature));
  const over = (selector: string) => actionsDom.fire(actionsDom.one(selector), 'mouseover', { bubbles: true });
  const offered = () =>
    actionsDom
      .all('.discord-message-actions button')
      .map((button) => button.getAttribute('aria-label'))
      .join();
  const copyWith = (action: string) => {
    copiedText = '';
    actionsDom.fire(actionsDom.one(`[data-copy-action="${action}"]`), 'click', clickInit);
    return copiedText;
  };
  over('#m-10 .discord-message-markup');
  check('a message offers its text, link and id', offered(), 'Copy Text,Copy Message Link,Copy Message ID');
  check(
    'the text is what is written, without the thread',
    copyWith('text'),
    'Hi @Mia in #help :party:🎉\nsee this (https://a.test/x) or https://b.test\n3. three\n4. four\n- dot\ncode\nend'
  );
  check('the button says it was copied', offered(), 'Copied,Copy Message Link,Copy Message ID');
  check('the link leads to the message', copyWith('link'), 'https://discord.com/channels/1/2/10');
  check('only the last one says so', offered(), 'Copy Text,Copied,Copy Message ID');
  actionsDom.settle();
  check('and not for long', offered(), 'Copy Text,Copy Message Link,Copy Message ID');
  check('the id is the one of Discord', copyWith('id'), '10');
  over('#m-11');
  check('a message of a thread is linked in it', copyWith('link'), 'https://discord.com/channels/1/77/11');
  check('there is one bar', actionsDom.all('.discord-message-actions').length, 1);
  over('#m-12');
  check('a message without text has none to copy', offered(), 'Copy Message Link,Copy Message ID');
  over('#m-13');
  check('and neither has a system line', offered(), 'Copy Message Link,Copy Message ID');
  over('#other');
  check('a message without an id has no bar', actionsDom.one('.discord-message-actions'), null);
  over('#m-13');
  over('p');
  check('nor has the rest of the page', actionsDom.one('.discord-message-actions'), null);
  check(
    'the page says which channel it is',
    withUi.includes(`data-channel-url="https://discord.com/channels/${GUILD_ID}/`),
    true
  );
  check(
    'and does not without the feature',
    (await renderUi({ messageActions: false })).includes('data-channel-url="'),
    false
  );

  // the card of a person
  /* eslint-disable @typescript-eslint/no-explicit-any */
  const cardGuild = (client.guilds as any)._add({
    id: '940',
    name: 'Card Guild',
    icon: null,
    features: [],
    roles: [
      {
        id: '940',
        name: '@everyone',
        position: 0,
        color: 0,
        colors: { primary_color: 0, secondary_color: null, tertiary_color: null },
        permissions: '0',
      },
      {
        id: '941',
        name: 'Low',
        position: 1,
        color: 0,
        colors: { primary_color: 0, secondary_color: null, tertiary_color: null },
        permissions: '0',
      },
      {
        id: '942',
        name: '<b>High</b>',
        position: 2,
        color: 0x112233,
        colors: { primary_color: 0x112233, secondary_color: null, tertiary_color: null },
        permissions: '0',
      },
    ],
    members: [
      {
        user: { id: '175928847299117063', username: 'mia', discriminator: '0', global_name: 'Mia', avatar: null },
        roles: ['941', '942'],
        joined_at: '2025-06-15T12:00:00.000Z',
        flags: 0,
      },
    ],
    channels: [],
    emojis: [],
    stickers: [],
    owner_id: '1',
  });
  const cardChannel = (client.channels as any)._add({ id: '945', type: 0, name: 'cards', guild_id: '940' }, cardGuild);
  const inCards = (data: Record<string, unknown>) => messageIn(cardChannel, data);
  /* eslint-enable @typescript-eslint/no-explicit-any */
  const mia = { id: '175928847299117063', username: 'mia', discriminator: '0', global_name: 'Mia', avatar: null };
  const cardMessages = [
    inCards({ id: '951', author: mia, content: 'hi' }),
    inCards({ id: '952', author: mia, content: 'again' }),
    inCards({
      id: '953',
      author: { id: '8', username: 'helper', discriminator: '1234', global_name: null, avatar: null, bot: true },
      content: 'hello <@175928847299117063> and <@9>',
      mentions: [{ id: '9', username: 'leo', discriminator: '0', global_name: 'Leo', avatar: null }],
    }),
    inCards({
      id: '954',
      author: { id: '55', username: 'News', avatar: null, bot: true },
      webhook_id: '55',
      content: 'x',
    }),
  ];
  const cardData = buildProfileCards(cardMessages);
  check(
    'the cards have who wrote and who is mentioned, and no webhook',
    Object.keys(cardData.users).sort().join(),
    '175928847299117063,8,9'
  );
  check('the roles go from the highest, without everyone', cardData.users[mia.id].roles?.join(), '942,941');
  check(
    'a role without a colour says none',
    `${cardData.roles['942'].color},${cardData.roles['941'].color}`,
    '#112233,undefined'
  );
  check(
    'only an app keeps its number',
    `${cardData.users['8'].username},${cardData.users[mia.id].username}`,
    'helper#1234,mia'
  );
  check(
    'only who did not write needs an avatar',
    `${'avatar' in cardData.users[mia.id]},${'avatar' in cardData.users['9']}`,
    'false,true'
  );
  check(
    'the page has none of it when it is off',
    (await renderUi({ profileCards: false })).includes('class="discord-transcript-profile-cards"'),
    false
  );

  const cardOf = (person: Record<string, string>, inner: string) =>
    `<discord-message data-author-id="${person.id}" data-author-name="${person.name}">${inner}</discord-message>`;
  const names = (tag = '') =>
    `<div class="discord-author-avatar"><img src="https://cdn.test/a.png?size=64"></div><span class="discord-author-info"><span class="discord-author-username">x</span>${tag}</span>`;
  const personDom = dom(
    `<body><span class="discord-transcript-header-guild">Card &lt;Guild&gt;</span><script type="application/json" class="discord-transcript-profile-cards">${JSON.stringify(cardData)}</script>
    ${cardOf({ id: mia.id, name: 'Mia' }, names())}${cardOf({ id: mia.id, name: 'Mia' }, names())}
    ${cardOf({ id: '55', name: 'News' }, `${names('<span class="discord-application-tag">Bot</span>')}<span class="dmsg-mention" data-user-id="9">@Leo</span><span class="dmsg-mention" data-user-id="toString">@Odd</span><span class="dmsg-mention" data-role-id="3">@Role</span>`)}
    <ul><li class="discord-transcript-members-row" data-user-id="${mia.id}" tabindex="0">Mia</li></ul>
    <div class="discord-transcript-result"><span class="discord-author-username">copy</span></div></body>`
  );
  let copiedId = '';
  (personDom.doc as unknown as Record<string, unknown>).execCommand = () => {
    copiedId = (personDom.one('textarea') as unknown as { value: string }).value;
  };
  personDom.run(source(uiProfileCardsFeature));
  const profileCard = personDom.one('.discord-profile-card');
  const cardOpen = () => profileCard.classList.contains('is-open');
  const press2 = (selector: string) => personDom.fire(personDom.one(selector), 'click', clickInit);
  const partOf = (name: string) => profileCard.querySelector(`.discord-profile-card-${name}`);
  press2('.discord-author-username');
  check('a click on a name opens the card', `${cardOpen()},${partOf('name')?.textContent}`, 'true,Mia');
  check(
    'with the roles',
    Array.from(profileCard.querySelectorAll('li'))
      .map((role) => role.textContent)
      .join(),
    '<b>High</b>,Low'
  );
  check('since when they are here', /2016.*Card <Guild>: .*2025/.test(partOf('since')?.textContent ?? ''), true);
  check('and how much they wrote', profileCard.textContent?.includes('2 in this transcript'), true);
  check(
    'the avatar is asked for in the size it is shown',
    partOf('avatar')?.getAttribute('src'),
    'https://cdn.test/a.png?size=256'
  );
  press2('.discord-profile-card-id');
  check(
    'the button copies the id',
    `${copiedId},${partOf('id')?.getAttribute('aria-label')},${cardOpen()}`,
    `${mia.id},Copied,true`
  );
  press2('.discord-author-username');
  check('the same name closes it', cardOpen(), false);
  press2('.discord-author-avatar img');
  check('an avatar opens it too', cardOpen(), true);
  press2('ul');
  check('and a click elsewhere closes it', cardOpen(), false);
  press2('.dmsg-mention[data-user-id="9"]');
  check(
    'a mention opens the card of who it names',
    `${partOf('name')?.textContent},${partOf('username')?.textContent}`,
    'Leo,leo'
  );
  personDom.fire(personDom.doc, 'keydown', keyInit('Escape'));
  check('Escape closes it', cardOpen(), false);
  press2('.dmsg-mention[data-user-id="toString"]');
  check(
    'someone the page knows nothing about has only a name',
    `${partOf('name')?.textContent},${partOf('username')}`,
    'Odd,null'
  );
  press2('.dmsg-mention[data-role-id]');
  check('a role has no card', cardOpen(), false);
  press2('.discord-transcript-result .discord-author-username');
  check('nor has a name in a result', cardOpen(), false);
  personDom.fire(personDom.one('.discord-transcript-members-row'), 'keydown', keyInit('Enter'));
  check(
    'a row of the member list opens it with the keyboard',
    `${cardOpen()},${partOf('name')?.textContent}`,
    'true,Mia'
  );
  personDom.fire(personDom.all('discord-message')[2].querySelector('.discord-author-username'), 'click', clickInit);
  check(
    'a webhook has its name, that it is an app and nothing else',
    `${partOf('name')?.textContent},${partOf('title')?.textContent},${partOf('username')},${partOf('since')}`,
    'News,NewsAPP,null,null'
  );

  // the way back to the end
  const presentDom = dom('<body><discord-messages><discord-message></discord-message></discord-messages></body>');
  const view = presentDom.doc.defaultView as unknown as Record<string, unknown>;
  const pageOf = { scrollHeight: 10000 };
  Object.defineProperty(presentDom.doc, 'scrollingElement', { value: pageOf, configurable: true });
  Object.defineProperty(view, 'innerHeight', { value: 1000, configurable: true });
  const scrollTo = (y: number) => {
    Object.defineProperty(view, 'scrollY', { value: y, configurable: true });
    presentDom.fire(view, 'scroll');
    return presentDom.one('.discord-transcript-present').classList.contains('is-open');
  };
  Object.defineProperty(view, 'scrollY', { value: 0, configurable: true });
  let wentTo = -1;
  view.scrollTo = (_x: number, y: number) => {
    wentTo = y;
  };
  presentDom.run(source(uiJumpToPresentFeature));
  check(
    'a long transcript opens with the way to its end',
    presentDom.one('.discord-transcript-present').classList.contains('is-open'),
    true
  );
  check('which makes way for who reads on', scrollTo(300), false);
  check('a small move back is not a turn', scrollTo(290), false);
  check('and comes back for who goes up', scrollTo(100), true);
  check('or was taken far away', scrollTo(5000), true);
  check('near the end there is none', scrollTo(7400), false);
  check('and going up there does not bring it', scrollTo(7100), false);
  presentDom.fire(presentDom.one('.discord-transcript-present button'), 'click', clickInit);
  check('the button goes to the end', wentTo, 10000);
  pageOf.scrollHeight = 12000;
  presentDom.fire(presentDom.one('discord-message'), 'load', { bubbles: true });
  check('and stays there while images load', wentTo, 12000);
  presentDom.fire(view, 'wheel');
  pageOf.scrollHeight = 13000;
  presentDom.fire(presentDom.one('discord-message'), 'load', { bubbles: true });
  check('until the reader moves', wentTo, 12000);

  // the voice player
  const voiceMarkup = (n: number) =>
    `<div class="discord-voice-message" id="v${n}"><button type="button" class="discord-voice-play-button"></button><audio controls="" src="a${n}.ogg"></audio></div>`;
  const voiceDom = dom(`<body>${voiceMarkup(1)}${voiceMarkup(2)}</body>`);
  voiceDom.run(source(uiVoicePlayerFeature));
  const voiceAudio = voiceDom.all('audio');
  // media events do not bubble in a browser and the script listens in the capture phase; the stand-in only knows bubbling
  const mediaInit = { bubbles: true };
  const played: string[] = [];
  voiceAudio.forEach((audio, index) => {
    const state = audio as unknown as { paused: boolean; play: () => Promise<void>; pause: () => void };
    state.paused = true;
    state.play = () => {
      played.push(`play${index + 1}`);
      state.paused = false;
      voiceDom.fire(audio, 'play', mediaInit);
      return Promise.resolve();
    };
    state.pause = () => {
      played.push(`pause${index + 1}`);
      state.paused = true;
      voiceDom.fire(audio, 'pause', mediaInit);
    };
  });
  check(
    'the native controls are hidden once the script runs',
    voiceAudio.map((audio) => audio.hasAttribute('controls')).join(),
    'false,false'
  );
  check('and each message is marked as enhanced', voiceDom.all('.discord-voice-message.is-enhanced').length, 2);
  const voiceButtons = voiceDom.all('.discord-voice-play-button');
  voiceDom.fire(voiceButtons[0], 'click', clickInit);
  check('the play button plays its message', played.join(), 'play1');
  check('and shows the playing state', voiceButtons[0].classList.contains('is-playing'), true);
  voiceDom.fire(voiceButtons[1], 'click', clickInit);
  check('starting another message pauses the first', played.join(), 'play1,play2,pause1');
  check(
    'the first button leaves the playing state',
    `${voiceButtons[0].classList.contains('is-playing')}/${voiceButtons[1].classList.contains('is-playing')}`,
    'false/true'
  );
  voiceDom.fire(voiceButtons[1], 'click', clickInit);
  check('the button pauses what is playing', played.join(), 'play1,play2,pause1,pause2');
  voiceDom.fire(voiceButtons[0], 'click', clickInit);
  // a browser pauses the audio before it says that it ended
  (voiceAudio[0] as unknown as { paused: boolean }).paused = true;
  voiceDom.fire(voiceAudio[0], 'ended', mediaInit);
  check('the end of a message resets its button', voiceButtons[0].classList.contains('is-playing'), false);

  // the controls the script adds
  const cardDom = dom(
    '<body><div class="discord-voice-message"><button type="button" class="discord-voice-play-button"></button>' +
      '<div class="discord-voice-waveform">' +
      '<div class="discord-voice-waveform-bar"></div>'.repeat(4) +
      '</div><div class="discord-voice-duration">0:10</div><audio controls="" src="v.ogg"></audio></div>' +
      '<div class="discord-custom-file-base discord-audio-card"><audio controls="" src="s.mp3"></audio></div></body>'
  );
  cardDom.run(source(uiVoicePlayerFeature));
  type AudioState = {
    paused: boolean;
    muted: boolean;
    currentTime: number;
    duration: number;
    playbackRate: number;
    defaultPlaybackRate: number;
    readyState: number;
    error: unknown;
    load: () => void;
    onloadedmetadata: (() => void) | null;
  };
  const [voiceSound, cardSound] = cardDom.all('audio');
  [voiceSound, cardSound].forEach((audio) =>
    Object.assign(audio, { paused: false, muted: false, currentTime: 5, duration: 10, playbackRate: 1 })
  );
  cardDom.fire(voiceSound, 'timeupdate', mediaInit);
  cardDom.fire(cardSound, 'timeupdate', mediaInit);
  check(
    'a voice message fills its waveform and counts down',
    `${cardDom.all('.is-played').length} ${cardDom.one('.discord-voice-duration').textContent}`,
    '2 0:05'
  );
  check('an audio file shows where it is', cardDom.one('.discord-audio-time').textContent, '0:05 / 0:10');
  const speedButton = cardDom.one('.discord-voice-speed');
  const speeds = [1, 2, 3].map(() => {
    cardDom.fire(speedButton, 'click', clickInit);
    const { playbackRate, defaultPlaybackRate } = voiceSound as unknown as AudioState;
    return `${speedButton.getAttribute('aria-label')}:${playbackRate}:${defaultPlaybackRate}`;
  });
  check(
    'the speed goes round, says which it is and outlasts loading the file',
    speeds.join(),
    'Playback speed, 1.5X:1.5:1.5,Playback speed, 2X:2:2,Playback speed, 1X:1:1'
  );
  cardDom.fire(cardDom.all('.discord-audio-volume')[1], 'click', clickInit);
  check(
    'each player mutes its own audio',
    [voiceSound, cardSound].map((audio) => (audio as unknown as AudioState).muted).join(),
    'false,true'
  );
  check(
    'and says so',
    cardDom
      .all('.discord-audio-volume')
      .map((volume) => volume.getAttribute('aria-pressed'))
      .join(),
    'false,true'
  );
  const playLabels = () =>
    cardDom
      .all('.discord-voice-play-button')
      .map((play) => play.getAttribute('aria-label'))
      .join();
  const whilePlaying = playLabels();
  [voiceSound, cardSound].forEach((audio) => {
    (audio as unknown as AudioState).paused = true;
    cardDom.fire(audio, 'pause', mediaInit);
  });
  check(
    'the play button is named after what it does',
    `${whilePlaying} / ${playLabels()}`,
    'Pause voice message,Pause / Play voice message,Play'
  );
  const wave = cardDom.one('.discord-voice-waveform');
  (wave as unknown as { getBoundingClientRect: () => unknown }).getBoundingClientRect = () => ({
    left: 100,
    width: 200,
  });
  const voiceState = voiceSound as unknown as AudioState;
  const clickWave = (clientX: number) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const event = new (cardDom.doc.defaultView as any).MouseEvent('click', clickInit);
    event.clientX = clientX;
    wave.dispatchEvent(event);
    return voiceState.currentTime;
  };
  check('a click on the waveform seeks', [clickWave(150), clickWave(300)].join(), '2.5,10');
  const pressWave = (key: string) => {
    cardDom.fire(wave, 'keydown', keyInit(key));
    return voiceState.currentTime;
  };
  check(
    'and so do the keys of a slider',
    ['Home', 'ArrowRight', 'ArrowLeft', 'End', 'a'].map(pressWave).join(),
    '0,5,0,10,10'
  );
  check('which it is', `${wave.getAttribute('role')} ${wave.getAttribute('tabindex')}`, 'slider 0');

  Object.assign(voiceState, { error: {}, paused: false });
  cardDom.fire(voiceSound, 'error', mediaInit);
  const brokenPlay = cardDom.one('.discord-voice-play-button');
  check(
    'audio that cannot be loaded says so and does not look like it plays',
    `${cardDom.one('.discord-voice-duration').textContent} ${brokenPlay.getAttribute('aria-label')} ${brokenPlay.classList.contains('is-playing')}`,
    'Unavailable Unavailable, try again false'
  );
  const retried: string[] = [];
  Object.assign(voiceState, {
    load: () => {
      retried.push('load');
      Object.assign(voiceState, { error: null, paused: true });
    },
    play: () => {
      retried.push('play');
      return Promise.resolve();
    },
  });
  cardDom.fire(brokenPlay, 'click', clickInit);
  check('and is loaded again by its button', retried.join(), 'load,play');

  let loads = 0;
  Object.assign(voiceState, { duration: NaN, readyState: 0, currentTime: 0, load: () => loads++ });
  clickWave(200);
  Object.assign(voiceState, { duration: 10, readyState: 1 });
  voiceState.onloadedmetadata?.();
  check('a voice message that was never played is loaded to seek in it', `${loads} ${voiceState.currentTime}`, '1 5');
  Object.assign(voiceState, { duration: Infinity, currentTime: 3 });
  cardDom.one('.discord-voice-duration').textContent = '0:10';
  cardDom.fire(voiceSound, 'timeupdate', mediaInit);
  clickWave(200);
  check(
    'audio that does not know its length keeps the one it came with, and does not seek',
    `${cardDom.one('.discord-voice-duration').textContent} ${voiceState.currentTime} ${loads}`,
    '0:10 3 1'
  );
  const trackInput = cardDom.one('.discord-audio-track') as unknown as { value: string };
  trackInput.value = '0.2';
  cardDom.fire(trackInput, 'input', mediaInit);
  check('the track seeks', (cardSound as unknown as AudioState).currentTime, 2);

  check(
    'the names of emoji, with skin tones and without what is no name',
    [
      'robot',
      'flag_br',
      'wave_tone3',
      'thumbsup_dark_skin_tone',
      'person_lifting_weights_tone1',
      'people_holding_hands_tone2',
      'kiss_tone1',
      'nope',
      'nope_tone1',
      'constructor',
      'fingerprint',
      'ballet_dancer_tone1',
    ]
      .map((name) => emojiByName(name) ?? '-')
      .join(),
    '🤖,🇧🇷,👋🏽,👍🏿,🏋🏻,🧑🏼‍🤝‍🧑🏼,-,-,-,-,🫆,🧑🏻‍🩰'
  );

  // the time of a message, in the format of whoever reads it
  const stamp = '2026-01-02T15:04:00.000Z';
  const timeDom = dom(
    `<body><discord-message data-timestamp="${stamp}"><span class="discord-message-timestamp">x</span>` +
      '<discord-message><span class="discord-message-timestamp">inner</span></discord-message></discord-message></body>'
  );
  timeDom.run(showTimes);
  timeDom.fire(timeDom.doc, 'DOMContentLoaded', {});
  check(
    'the time of a message is written by the page, and only its own',
    timeDom
      .all('.discord-message-timestamp')
      .map((time) => time.textContent)
      .join(),
    `${new Date(stamp).toLocaleString(undefined, { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).replace(',', '')},inner`
  );

  const lazyDom = dom(`<body><discord-message data-timestamp="${stamp}"></discord-message></body>`);
  const lazyMessage = lazyDom.one('discord-message');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (lazyDom.doc.defaultView as any).customElements = { whenDefined: () => Promise.resolve() };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (lazyMessage as any).componentOnReady = async () => {
    lazyMessage.innerHTML = '<span class="discord-message-timestamp">x</span>';
  };
  lazyDom.run(showTimes);
  lazyDom.fire(lazyDom.doc, 'DOMContentLoaded', {});
  await new Promise((resolve) => setImmediate(resolve));
  check(
    'and once the component has drawn it, on a page that is not hydrated',
    lazyMessage.textContent,
    timeDom.one('.discord-message-timestamp').textContent
  );

  // the thread modal
  const modalDom = dom(domPage);
  modalDom.run(source(uiThreadModalFeature));
  const modalDetails = modalDom.one('.discord-thread-messages') as unknown as DomElement;
  const threadBar = modalDom.one('discord-thread');
  const modalOverlay = modalDom.one('.discord-thread-modal-overlay');
  const modalMessages = () => modalOverlay.querySelectorAll('discord-messages > discord-message').length;
  const detailsMessages = () => modalDetails.querySelectorAll('discord-message').length;
  check('the overlay is mounted on the body, closed', modalOverlay.parentElement?.nodeName, 'BODY');
  check('and starts closed', modalOverlay.classList.contains('is-open'), false);
  check('the details block is hidden once a bar can open it', modalDetails.classList.contains('is-modal-backed'), true);
  check('the thread bar becomes a button', threadBar.getAttribute('role'), 'button');
  check('with a key stop', threadBar.getAttribute('tabindex'), '0');
  modalDom.fire(threadBar, 'click', clickInit);
  check('clicking the bar opens the modal', modalOverlay.classList.contains('is-open'), true);
  check(
    'with the thread name',
    modalOverlay.querySelector('.discord-thread-modal-name')?.textContent,
    threadBar.getAttribute('name')
  );
  check(
    'and the count',
    modalOverlay.querySelector('.discord-thread-modal-count')?.textContent,
    '3 messages in thread'
  );
  check('the messages moved into it', `${modalMessages()}/${detailsMessages()}`, '3/0');
  check(
    'and it says which thread they are of',
    modalOverlay.getAttribute('data-thread-id'),
    modalDetails.getAttribute('data-thread-id')
  );
  modalDom.fire(modalDom.doc, 'keydown', keyInit('Escape'));
  check('Escape closes it', modalOverlay.classList.contains('is-open'), false);
  check('the messages go back where they were', `${modalMessages()}/${detailsMessages()}`, '0/3');

  modalDom.fire(threadBar, 'keydown', keyInit('Enter'));
  check('Enter on the bar opens it too', modalOverlay.classList.contains('is-open'), true);
  modalDom.fire(modalDom.one('.discord-thread-modal-close'), 'click', clickInit);
  check('the close button closes it', modalOverlay.classList.contains('is-open'), false);
  modalDom.fire(threadBar, 'click', clickInit);
  check(
    'the page makes room for the panel while it is open',
    modalDom.doc.body.classList.contains('has-thread-panel'),
    true
  );
  modalDom.fire(modalDom.doc, 'keydown', keyInit('Escape'));
  check('and takes it back when it closes', modalDom.doc.body.classList.contains('has-thread-panel'), false);

  // search and the pins list scroll to a message of a thread through the modal
  modalDom.run(source(uiPinnedMessagesFeature));
  const modalPinRows = () => modalDom.all('.discord-transcript-pins-panel .discord-transcript-result');
  modalDom.fire(modalDom.one('[data-transcript-action="pins"]'), 'click', clickInit);
  const threadPin = modalPinRows().find((row) => row.textContent?.includes('thread message 1')) as DomElement;
  modalDom.fire(threadPin, 'click', clickInit);
  check('a pinned thread message opens the modal', modalOverlay.classList.contains('is-open'), true);
  check(
    'and is scrolled to inside it',
    modalDom.scrolled[modalDom.scrolled.length - 1],
    modalDom.all('.discord-thread-modal-body discord-message[data-pinned]')[0].id
  );
  check('the thread block itself stays closed', (modalDetails as unknown as { open?: boolean }).open === true, false);
  modalDom.fire(modalDom.one('[data-transcript-action="pins"]'), 'click', clickInit);
  const outsideRow = modalPinRows().find((row) => row.textContent?.includes('long xxx')) as DomElement;
  modalDom.fire(outsideRow, 'click', clickInit);
  check('going to a message of the page closes the modal', modalOverlay.classList.contains('is-open'), false);
  check('and puts the thread back', `${modalMessages()}/${detailsMessages()}`, '0/3');

  // nothing to open it from: the plain block stays
  const loneDom = dom(
    '<body><discord-message id="m-1"><details class="discord-thread-messages" data-thread-id="9"><summary>1 message in thread</summary><discord-message id="m-2"></discord-message></details></discord-message></body>'
  );
  loneDom.run(source(uiThreadModalFeature));
  check(
    'a thread block without a bar or a preview stays visible',
    loneDom.one('.discord-thread-messages').classList.contains('is-modal-backed'),
    false
  );
  const previewDomHtml =
    '<body><discord-message id="m-1"><details class="discord-thread-messages" data-thread-id="9"><summary>1 message in thread</summary><discord-message id="m-2"></discord-message></details></discord-message>' +
    '<div class="discord-thread-preview-box" data-thread-id="9" data-thread-name="&lt;b&gt;Hostile&lt;/b&gt;"></div>' +
    '<div class="discord-thread-preview-box" data-thread-id="10" data-thread-name="Empty"></div></body>';
  const boxDom = dom(previewDomHtml);
  boxDom.run(source(uiThreadModalFeature));
  const boxes = boxDom.all('.discord-thread-preview-box');
  check(
    'a preview box with saved messages becomes openable, one without does not',
    boxes.map((box) => box.classList.contains('is-openable')).join(),
    'true,false'
  );
  boxDom.fire(boxes[0], 'click', clickInit);
  const boxOverlay = boxDom.one('.discord-thread-modal-overlay');
  check('clicking the box opens the modal', boxOverlay.classList.contains('is-open'), true);
  check(
    'the thread name is text, not markup',
    `${boxOverlay.querySelector('.discord-thread-modal-name')?.textContent}/${boxOverlay.querySelector('b')}`,
    '<b>Hostile</b>/null'
  );
  boxDom.fire(boxDom.doc, 'keydown', keyInit('Escape'));
  boxDom.fire(boxes[1], 'click', clickInit);
  check('a box without messages does nothing', boxOverlay.classList.contains('is-open'), false);

  // the cards of invites: one is cut short when its description passes two lines and the card the height of a cut one
  const cutCards = { short: [36, 200], long: [54, 98], fits: [54, 96] };
  const inviteDom = dom(
    Object.keys(cutCards)
      .map((id) => `<div></div><div id="${id}"><div class="discord-invite-card-description"></div><p></p></div>`)
      .join('')
  );
  Object.entries(cutCards).forEach(([id, [, height]]) => {
    const card = inviteDom.one(`#${id}`);
    const sized = (element: unknown, sizes: object) =>
      Object.entries(sizes).forEach(([key, value]) => Object.defineProperty(element, key, { value }));
    sized(card.previousElementSibling, { offsetHeight: 56 });
    sized(card.firstElementChild, { offsetTop: 0 });
    sized(card.lastElementChild, { offsetTop: height - 26, offsetHeight: 26 });
  });
  new Function('document', 'ResizeObserver', finishInvites)(
    inviteDom.doc,
    class {
      constructor(private report: (entries: unknown[]) => void) {}
      observe(target: { parentElement: { id: keyof typeof cutCards } }) {
        this.report([{ target, contentRect: { height: cutCards[target.parentElement.id][0] } }]);
      }
    }
  );
  inviteDom.fire(inviteDom.doc, 'DOMContentLoaded', {});
  check(
    'an invite card is cut only when the description is long and the card too tall',
    inviteDom
      .all('.is-collapsed')
      .map((body) => body.id)
      .join(),
    'long'
  );

  const bannerDom = dom(
    '<body><div id="banner"><img class="discord-invite-card-banner-icon" src="i.png"></div></body>'
  );
  const createElement = bannerDom.doc.createElement.bind(bannerDom.doc);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (bannerDom.doc as any).createElement = (tag: string) =>
    tag === 'canvas'
      ? {
          getContext: () => ({
            drawImage() {},
            getImageData: () => ({ data: Array.from({ length: 64 * 64 }, () => [200, 40, 40, 255]).flat() }),
          }),
        }
      : createElement(tag);
  new Function('document', 'ResizeObserver', 'Image', finishInvites)(
    bannerDom.doc,
    class {
      observe() {}
    },
    class {
      onload = () => {};
      set src(_: string) {
        this.onload();
      }
    }
  );
  bannerDom.fire(bannerDom.doc, 'DOMContentLoaded', {});
  const banner = bannerDom.one('#banner');
  check(
    'a server without a banner gets the colour of its icon',
    `${/rgb\(204,44,44\) 85/.test(banner.getAttribute('style') ?? '')} ${banner.querySelector('img')}`,
    'true null'
  );

  // how long ago the last message of a thread was
  const agoOf = (minutes: number) => {
    const iso = new Date(Date.now() - minutes * 60_000 - 1000).toISOString();
    const agoDom = dom(
      `<body><time data-relative-time="${iso}">x</time><discord-thread-message data-relative-time="${iso}"><span class="discord-thread-message-timestamp">x</span></discord-thread-message></body>`
    );
    agoDom.run(showTimes);
    agoDom.fire(agoDom.doc, 'DOMContentLoaded', {});
    const bar = agoDom.one('discord-thread-message');
    const texts = [agoDom.one('time').textContent, bar.getAttribute('relative-timestamp'), bar.textContent];
    return [...new Set(texts)].join(' / ');
  };
  const DAY = 24 * 60;
  check(
    'the time is as short as the client writes it, in both cards',
    [-5, 0, 59, 60, 20 * 60, DAY - 1, DAY, 30 * DAY, 31 * DAY].map(agoOf).join(', '),
    '1m ago, 1m ago, 59m ago, 1h ago, 20h ago, 23h ago, 1d ago, 30d ago, >30d ago'
  );

  // the server tags
  const tagHtml = (profile: string, name: string) =>
    `<discord-message profile="${profile}"><span class="discord-author-username">${name}</span></discord-message>`;
  const tagPage = `<body><discord-message profile="41"><span class="discord-author-username">Tagged</span><details class="discord-thread-messages">${tagHtml('2', 'Bob')}</details></discord-message>${tagHtml('2', 'Bob again')}</body>`;
  const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
  const withRegistry = (page: string, profiles: Record<string, unknown>) => {
    const tagDom = dom(page, profiles);
    (tagDom.doc.defaultView as unknown as Record<string, unknown>).customElements = {
      whenDefined: () => Promise.resolve(),
    };
    return tagDom;
  };
  const tagDom = withRegistry(tagPage, {
    '41': { serverTagText: ' ABC ', serverTagBadge: 'https://cdn.discordapp.com/badge.png', serverTagGuildId: '777' },
    '2': { author: 'Bob' },
  });
  tagDom.run(source(uiServerTagsFeature));
  await settle();
  const addedTags = tagDom.all('.discord-server-tag');
  check('only the author with a tag gets one', addedTags.length, 1);
  check(
    'it sits right after the name',
    (tagDom.one('.discord-author-username').nextElementSibling as unknown as DomElement).classList.contains(
      'discord-server-tag'
    ),
    true
  );
  check('the text is trimmed', addedTags[0].querySelector('.discord-server-tag-text')?.textContent, 'ABC');
  check(
    'the badge is an image',
    addedTags[0].querySelector('img.discord-server-tag-badge')?.getAttribute('src'),
    'https://cdn.discordapp.com/badge.png'
  );
  check(
    'a thread message inside is not given its parent tag',
    tagDom.all('.discord-thread-messages .discord-server-tag').length,
    0
  );
  const hostileTagDom = withRegistry(tagHtml('41', 'Tagged'), {
    '41': { serverTagText: '<img src=x onerror=alert(1)>', serverTagBadge: 'javascript:alert(1)' },
  });
  hostileTagDom.run(source(uiServerTagsFeature));
  await settle();
  check(
    'a hostile tag is text',
    `${hostileTagDom.one('.discord-server-tag-text').textContent}/${hostileTagDom.one('img')}`,
    '<img src=x onerror=alert(1)>/null'
  );
  const hydratedTagDom = dom(tagHtml('41', 'Tagged'));
  (hydratedTagDom.doc.defaultView as unknown as Record<string, unknown>).$discordMessage = undefined;
  hydratedTagDom.run(source(uiServerTagsFeature));
  await settle();
  check('without a profiles blob nothing is added', hydratedTagDom.all('.discord-server-tag').length, 0);

  // a forwarded message is one element, whose author is whoever forwarded it
  const forwardedDom = dom(
    '<body><button data-transcript-action="members" aria-label="Members"></button>' +
      '<discord-message id="m-1" data-author-id="1" data-author-name="Alice"><div class="discord-forwarded"><discord-attachment><img src="f.png"></discord-attachment></div></discord-message></body>'
  );
  forwardedDom.run(source(uiImagePreviewFeature));
  forwardedDom.run(source(uiMemberListFeature));
  forwardedDom.fire(forwardedDom.one('img'), 'click', clickInit);
  check(
    'an image in a forwarded block opens',
    forwardedDom.one('.discord-image-preview-overlay').classList.contains('is-open'),
    true
  );
  forwardedDom.fire(forwardedDom.one('[data-transcript-action="members"]'), 'click', clickInit);
  check(
    'a forwarded message is counted once, for the forwarder',
    rowsOf(forwardedDom.one('.discord-transcript-members-panel')).join(),
    'Alice:1 message'
  );

  console.log('\n== hasFlag ==');
  const fakeFlags = { has: (flag: number) => flag === 4 };
  check('hasFlag reads a flag that is set', hasFlag(fakeFlags, 4), true);
  check('hasFlag reads a flag that is not', hasFlag(fakeFlags, 8), false);
  check('hasFlag with an undefined flag is false instead of throwing', hasFlag(fakeFlags, undefined), false);
  check('hasFlag with missing flags is false', hasFlag(undefined, 4) || hasFlag(null, 4), false);
  check(
    'hasFlag works on a real flags field',
    hasFlag(message({ flags: 1 << 15 }).flags, MessageFlags.IsComponentsV2),
    true
  );
  const undefinedFlagMessage = await render([message({ content: 'plain text', flags: 0 })]);
  check('a message renders when the flag constants are missing', undefinedFlagMessage.includes('plain text'), true);

  console.log('\n== poll answers without a text ==');
  const emojiPoll = await render([
    message({
      poll: {
        question: { text: 'Mood?' },
        answers: [{ answer_id: 1, poll_media: { emoji: { id: null, name: '🍕' } } }],
        expiry: new Date(0).toISOString(),
        allow_multiselect: false,
        layout_type: 1,
        results: { is_finalized: false, answer_counts: [{ id: 1, count: 1, me_voted: false }] },
      },
    }),
  ]);
  check('an emoji-only answer still shows the emoji', emojiPoll.includes('class="discord-poll-emoji"'), true);
  const emojiPollBlock = /class="discord-poll"[\s\S]*?discord-poll-footer/.exec(emojiPoll)?.[0] ?? '';
  check('and prints no text', emojiPollBlock.includes('class="discord-poll-text"'), false);
  check('and no "null"', emojiPollBlock.includes('null'), false);
  check('the poll block was found', emojiPollBlock.length > 0, true);

  console.log('\n== message grouping ==');
  const GROUP_BASE = Date.UTC(2026, 0, 1);
  const bobAuthor = { id: '2', username: 'bob', discriminator: '0', global_name: 'Bob', avatar: null };
  const sentAt = (minutes: number, data: Record<string, unknown> = {}) =>
    message({ id: SnowflakeUtil.generate({ timestamp: GROUP_BASE + minutes * 60_000 }).toString(), ...data });
  // one flag per rendered message, in page order: true when it carries no header of its own
  const continuations = (html: string) =>
    (html.match(/<discord-message\b[^>]*>/g) ?? []).map((tag) => tag.includes('discord-message-continuation'));

  const grouped = await render([
    sentAt(0, { content: 'first' }),
    sentAt(3, { content: 'second' }),
    sentAt(9, { content: 'third' }),
    sentAt(30, { content: 'after a gap' }),
    sentAt(31, { content: 'by bob', author: bobAuthor }),
    sentAt(32, { content: 'alice again' }),
  ]);
  check(
    'same author within the window continues the group, a gap or another author starts one',
    continuations(grouped).join(),
    'false,true,true,false,false,false'
  );
  check(
    'every message keeps the attributes the page scripts read',
    (grouped.match(/<discord-message\b[^>]*data-author-id="[^"]+"[^>]*data-author-name="[^"]+"/g) ?? []).length,
    6
  );
  check('and its id', (grouped.match(/<discord-message\b[^>]*\sid="m-\d+"/g) ?? []).length, 6);

  const threadStart = messageWithThread(1);
  const nearThread = (content: string) =>
    message({
      id: SnowflakeUtil.generate({ timestamp: threadStart.parent.createdTimestamp + 1000 }).toString(),
      content,
    });
  check(
    'a message with a thread starts a group, and the next one continues it',
    continuations(await render([nearThread('before'), threadStart.parent, nearThread('after')])).join(),
    'false,false,true'
  );

  const afterReply = await render([
    sentAt(0, { id: '5000', content: 'target' }),
    sentAt(1, {
      content: 'reply',
      message_reference: { type: 0, message_id: '5000', channel_id: CHANNEL_ID, guild_id: GUILD_ID },
    }),
    sentAt(2, { content: 'follow-up' }),
  ]);
  check('a reply starts a group and what follows it joins', continuations(afterReply).join(), 'false,false,true');

  const afterSystem = await render([
    sentAt(0, { content: 'before' }),
    sentAt(1, { type: 18, content: 'a thread', message_reference: { type: 0, channel_id: '300', guild_id: GUILD_ID } }),
    sentAt(2, { content: 'after' }),
  ]);
  check('a system message in between starts a new group', continuations(afterSystem).join(), 'false,false');

  const forwardedGroup = await render([
    sentAt(0, { content: 'before' }),
    sentAt(1, {
      message_reference: { type: 1, message_id: '999', channel_id: CHANNEL_ID, guild_id: GUILD_ID },
      message_snapshots: [
        { message: { content: 'snapshot', timestamp: new Date(0).toISOString(), type: 0, flags: 0 } },
      ],
    }),
  ]);
  check('a forward starts a group', continuations(forwardedGroup).join(), 'false,false');

  const webhookGroup = await render([
    sentAt(0, { webhook_id: '77', author: { ...bobAuthor, id: '77', username: 'Hook A', bot: true } }),
    sentAt(1, { webhook_id: '77', author: { ...bobAuthor, id: '77', username: 'Hook A', bot: true } }),
    sentAt(2, { webhook_id: '77', author: { ...bobAuthor, id: '77', username: 'Hook B', bot: true } }),
  ]);
  check('one webhook under two names is two senders', continuations(webhookGroup).join(), 'false,true,false');

  const threaded = messageWithThread(2);
  const threadedHtml = await generateFromMessages([threaded.parent], channel, {
    returnType: ExportReturnType.String,
    saveThreadMessages: true,
    callbacks: { resolveChannel: () => null, resolveUser: () => null, resolveRole: () => null },
  });
  check(
    'thread messages are a sequence of their own: the parent never joins them',
    continuations(threadedHtml).join(),
    'false,false,true'
  );

  console.log('\n== author colours and mentions ==');
  /* eslint-disable @typescript-eslint/no-explicit-any */
  const hydratedMentions = await generateFromMessages(
    [message({ content: '@everyone and @here', mention_everyone: true })],
    channel,
    {
      returnType: ExportReturnType.String,
      hydrate: true,
      callbacks: { resolveChannel: () => null, resolveUser: () => null, resolveRole: () => null },
    }
  );
  const mentionHtml = hydratedMentions.replace(/<!--[^>]*-->/g, '');
  check(
    'everyone and here show a single @',
    ['@everyone</span>', '@here</span>'].every((text) => mentionHtml.includes(text)) && !mentionHtml.includes('@@'),
    true
  );

  const COLOURED_ROLE = '555000000000000050';
  const PLAIN_ROLE = '555000000000000051';
  const roleOf = (id: string, color: number) =>
    (guild.roles as any)._add({
      id,
      name: `role-${id}`,
      color,
      colors: { primary_color: color, secondary_color: null, tertiary_color: null },
      position: 1,
      permissions: '0',
      hoist: false,
      managed: false,
      mentionable: true,
      flags: 0,
    });
  roleOf(GUILD_ID, 0); // @everyone: member role lookups read it
  const coloured = roleOf(COLOURED_ROLE, 0x2ecc71);
  const plainRole = roleOf(PLAIN_ROLE, 0);
  const roleMention = async (role: unknown) =>
    generateFromMessages([message({ content: `<@&${COLOURED_ROLE}>`, mention_roles: [COLOURED_ROLE] })], channel, {
      returnType: ExportReturnType.String,
      callbacks: { resolveChannel: () => null, resolveUser: () => null, resolveRole: () => role as never },
    });
  check('a coloured role tints its mention', (await roleMention(coloured)).includes('style="color:#2ecc71'), true);
  check(
    'a role without a colour does not paint it black',
    (await roleMention(plainRole)).includes('<span class="dmsg-mention dmsg-mention--colored"'),
    false
  );

  const memberOf = (id: string, roles: string[], extra: Record<string, unknown> = {}) =>
    (guild.members as any)._add({
      user: { id, username: `user${id}`, discriminator: '0', global_name: `User ${id}`, avatar: null },
      roles,
      joined_at: new Date(0).toISOString(),
      deaf: false,
      mute: false,
      flags: 0,
      ...extra,
    });
  const authorOf = (id: string) => ({
    id,
    username: `user${id}`,
    discriminator: '0',
    global_name: `User ${id}`,
    avatar: null,
  });
  memberOf('61', [COLOURED_ROLE]);
  memberOf('62', [PLAIN_ROLE]);
  const profileOf = (html: string, id: string) =>
    (JSON.parse(/\$discordMessage=\{profiles:(\{.*?\})\}<\/script>/.exec(html)?.[1] ?? '{}') as Record<string, object>)[
      id
    ];
  const colouredHtml = await render([
    message({ content: 'a', author: authorOf('61') }),
    message({ content: 'b', author: authorOf('62') }),
  ]);
  check(
    'an author with a coloured role has it in the profile',
    (profileOf(colouredHtml, '61') as { roleColor?: string }).roleColor,
    '#2ecc71'
  );
  check(
    'an author whose roles have no colour has none, not black',
    'roleColor' in (profileOf(colouredHtml, '62') as object),
    false
  );

  const iconRole = (id: string, extra: Record<string, unknown>) =>
    (guild.roles as any)._add({
      ...coloured.toJSON(),
      colors: { primary_color: 0x2ecc71 },
      id,
      name: `icon-${id}`,
      position: 2,
      ...extra,
    });
  iconRole('555000000000000052', { icon: 'abcdef0123456789' });
  iconRole('555000000000000053', { unicode_emoji: '⭐' });
  memberOf('63', ['555000000000000052']);
  memberOf('64', ['555000000000000053']);
  const iconHtml = await render([
    message({ content: 'a', author: authorOf('63') }),
    message({ content: 'b', author: authorOf('64') }),
  ]);
  const imageIcon = profileOf(iconHtml, '63') as { roleIcon?: string; roleName?: string };
  const emojiIcon = profileOf(iconHtml, '64') as { roleIcon?: string; roleName?: string };
  check(
    'an uploaded role icon is in the profile',
    imageIcon.roleIcon?.includes('/role-icons/555000000000000052/'),
    true
  );
  check('with the name of the role it belongs to', imageIcon.roleName, 'icon-555000000000000052');
  check('a unicode emoji role icon becomes its twemoji', emojiIcon.roleIcon?.endsWith('/2b50.svg'), true);
  check('no icon, no role name', 'roleName' in (profileOf(colouredHtml, '61') as object), false);

  const memberRequests: string[][] = [];
  const originalFetch = guild.members.fetch.bind(guild.members);
  let failRequests = false;
  (guild.members as any).fetch = async (options: { user: string[] }) => {
    memberRequests.push(options.user);
    if (failRequests) throw new Error("Members didn't arrive in time.");
    for (const id of options.user) memberOf(id, [COLOURED_ROLE]);
    return new Collection();
  };
  const strangers = (from: number, count: number) =>
    Array.from({ length: count }, (_, i) => message({ content: `s${i}`, author: authorOf(String(from + i)) }));

  const fetchedHtml = await render([
    ...strangers(700, 3),
    message({ content: 'repeat', author: authorOf('700') }),
    message({ content: 'cached', author: authorOf('61') }),
    message({
      content: 'hook',
      webhook_id: '9000',
      author: { ...authorOf('9000'), bot: true },
    }),
  ]);
  check('the members of the authors are asked for in one request', memberRequests.length, 1);
  check('only the ones that are neither cached nor webhooks, once each', memberRequests[0]?.join(), '700,701,702');
  check(
    'and their role colour reaches the profile',
    (profileOf(fetchedHtml, '700') as { roleColor?: string }).roleColor,
    '#2ecc71'
  );

  memberRequests.length = 0;
  await render(strangers(800, 150));
  check('requests are split at 100 authors', memberRequests.map((ids) => ids.length).join(), '100,50');

  memberRequests.length = 0;
  failRequests = true;
  const failedMembersHtml = await render(strangers(1000, 2));
  check('a failed request does not sink the transcript', failedMembersHtml.includes('>s1<'), true);

  memberRequests.length = 0;
  await render(strangers(1100, 150));
  check('and no further batch is sent after a failure', memberRequests.length, 1);
  failRequests = false;

  memberRequests.length = 0;
  await generateFromMessages(strangers(1100, 2), channel, {
    returnType: ExportReturnType.String,
    fetchMembers: false,
    callbacks: { resolveChannel: () => null, resolveUser: () => null, resolveRole: () => null },
  });
  check('fetchMembers: false asks for nothing', memberRequests.length, 0);
  check('fetchMembers is on by default', resolveFeatures({}).members.enabled, true);
  (guild.members as any).fetch = originalFetch;

  console.log('\n== system messages ==');
  const withoutMarkers = (html: string) => html.replace(/<!-- -->/g, '');
  memberOf('63', [COLOURED_ROLE], { nick: 'Nicky' });
  const pinnedBy = withoutMarkers(
    await render([message({ type: 6, author: authorOf('63'), message_reference: { message_id: '1' } })])
  );
  check(
    'a system message names its author as the header would, with the role colour',
    pinnedBy.includes('<i style="color:#2ecc71">Nicky</i> pinned'),
    true
  );

  memberOf('100000000000000063', [], { nick: 'Server Nick' });
  const nicknameMention = await render([message({ content: 'hi <@100000000000000063>' })]);
  check(
    'a mention of a server member shows their nickname',
    /class="dmsg-mention"[^>]*>@(<!-- -->)?Server Nick</.test(nicknameMention),
    true
  );

  const membershipThread = (client.channels as any)._add(
    {
      id: '900',
      type: 11,
      name: 'membership',
      guild_id: GUILD_ID,
      parent_id: CHANNEL_ID,
      thread_metadata: { archived: false, auto_archive_duration: 60, archive_timestamp: new Date(0).toISOString() },
    },
    guild
  );
  const groupDm = (client.channels as any)._add({ id: '901', type: 3, recipients: [] });
  const bob = { id: '2', username: 'bob', discriminator: '0', global_name: 'Bob', avatar: null };
  const membership = withoutMarkers(
    await render([
      messageIn(membershipThread, { type: 1, mentions: [bob] }),
      messageIn(membershipThread, { type: 2, mentions: [bob] }),
      messageIn(groupDm, { type: 1, mentions: [bob] }),
      messageIn(groupDm, { type: 2, mentions: [bob] }),
      messageIn(groupDm, { type: 2, mentions: [] }),
    ])
  );
  check(
    'adding someone to a thread says so',
    membership.includes('<i>Alice</i> added <i>Bob</i> to the thread.'),
    true
  );
  check('and removing them', membership.includes('<i>Alice</i> removed <i>Bob</i> from the thread.'), true);
  check('removals and leaves carry the leave icon', membership.split('type="leave"').length - 1, 3);
  check('in a group DM the same types speak of the group', membership.includes('added <i>Bob</i> to the group.'), true);
  check('and of removing from it', membership.includes('removed <i>Bob</i> from the group.'), true);
  check('someone who removes nobody left', membership.includes('<i>Alice</i> left the group.'), true);

  const starterOf = (content: string | null) =>
    messageIn(membershipThread, {
      type: 21,
      message_reference: { message_id: '1583000000000000001', channel_id: CHANNEL_ID, guild_id: GUILD_ID },
      ...(content === null
        ? {}
        : {
            referenced_message: {
              timestamp: new Date(0).toISOString(),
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
              id: '1583000000000000001',
              channel_id: CHANNEL_ID,
              content,
              author: { id: '2', username: 'bob', discriminator: '0', global_name: 'Bob', avatar: null },
            },
          }),
    });
  const starter = withoutMarkers(await render([starterOf('Where is my order?')]));
  check(
    'a thread starter shows the message the thread came from',
    starter.includes('started a thread: <i data-goto="1583000000000000001">Where is my order?</i>'),
    true
  );
  membershipThread.messages.cache.delete('1583000000000000001');
  const lostStarter = withoutMarkers(await render([starterOf(null)]));
  check(
    'and says so when it cannot be loaded',
    lostStarter.includes('Sorry, we couldn&#x27;t load the first message in this thread'),
    true
  );

  console.log('\n== command headers ==');
  const invoker = { id: '888', username: 'invoker', discriminator: '0', global_name: 'Invoker', avatar: null };
  const metadataUser = { ...invoker, id: '889', username: 'meta', global_name: 'Meta' };
  const metadata = (type: number) => ({ id: '700', type, user: metadataUser, authorizing_integration_owners: {} });
  const commandHtml = await render([
    message({ content: 'slash', interaction: { id: '701', type: 2, name: 'ping', user: invoker } }),
    message({ content: 'metadata only', interaction_metadata: metadata(2) }),
  ]);
  check('a command message names the command', commandHtml.includes('command="/ping"'), true);
  check('one with only interaction metadata says a command', commandHtml.includes('command="a command"'), true);
  check('and its user gets a profile', profileOf(commandHtml, '889') !== undefined, true);
  const memberCommand = await render([
    message({ content: 'x', interaction: { id: '703', type: 2, name: 'ping', user: authorOf('63') } }),
  ]);
  check(
    'a server member who runs a command is named and coloured as in the header',
    JSON.stringify(profileOf(memberCommand, '63')),
    JSON.stringify({ ...(profileOf(memberCommand, '63') as object), author: 'Nicky', roleColor: '#2ecc71' })
  );
  const componentResponse = await render([
    message({
      content: 'clicked',
      type: 19,
      interaction_metadata: metadata(3),
      message_reference: { type: 0, message_id: '1', channel_id: CHANNEL_ID, guild_id: GUILD_ID },
    }),
  ]);
  check('a component response shows the reply, not a command', componentResponse.includes('<discord-command'), false);

  const at = (timestamp: number) => SnowflakeUtil.generate({ timestamp }).toString();
  const events = withoutMarkers(
    await render([
      message({
        id: at(0),
        type: 3,
        call: { participants: ['1', '2'], ended_timestamp: new Date(300_000).toISOString() },
      }),
      message({ id: at(0), type: 3, call: { participants: ['1'], ended_timestamp: new Date(10_000).toISOString() } }),
      message({ type: 4, content: 'vip-support' }),
      message({ type: 5 }),
      message({ type: 12, content: 'Acme #announcements' }),
      message({
        type: 24,
        embeds: [
          {
            fields: [
              { name: 'rule_name', value: 'Block invites' },
              { name: 'channel_id', value: CHANNEL_ID },
            ],
          },
        ],
      }),
      message({
        type: 25,
        role_subscription_data: {
          role_subscription_listing_id: '1',
          tier_name: 'Gold',
          total_months_subscribed: 3,
          is_renewal: true,
        },
      }),
      message({ type: 27, content: 'Town Hall' }),
      message({ type: 29 }),
      message({ type: 38 }),
      message({ type: 4, content: '' }),
      message({ type: 9, content: '2' }),
      message({ type: 8 }),
      message({ type: 36, content: '2026-12-18T00:00:00.000Z' }),
    ])
  );
  check('a call says how long it lasted', events.includes('<i>Alice</i> started a call that lasted 5 minutes.'), true);
  check('a call nobody picked up is a missed one', events.includes('type="missed-call"'), true);
  check('and a short one lasted a few seconds', events.includes('that lasted a few seconds.'), true);
  check('a channel rename', events.includes('changed the channel name: <strong>vip-support</strong>.'), true);
  check('a channel icon change', events.includes('<i>Alice</i> changed the channel icon.'), true);
  check('a followed channel', events.includes('has added <strong>Acme #announcements</strong> to this channel.'), true);
  check(
    'an AutoMod alert names the author, the channel and the rule',
    /AutoMod flagged a message from <i>Alice<\/i> in <strong>#tickets<\/strong> for the rule <strong>Block invites<\/strong>\./.test(
      events
    ),
    true
  );
  check(
    'a subscription renewal',
    events.includes('renewed <strong>Gold</strong> and has been a subscriber of Test Guild for 3 months!'),
    true
  );
  check(
    'a Stage that starts',
    events.includes('<i>Alice</i> started <strong>Town Hall</strong></discord-system-message>'),
    true
  );
  check('a new Stage speaker', events.includes('<i>Alice</i> is now a speaker.'), true);
  check('a cleared group name', events.includes('<i>Alice</i> removed the custom group name.'), true);
  check(
    'a boost that reaches a level',
    events.includes(
      'just boosted the server <strong>2</strong> times! Test Guild has achieved <strong>Level 1!</strong>'
    ),
    true
  );
  check('a single boost', events.includes('<i>Alice</i> just boosted the server!</discord-system-message>'), true);
  check(
    'security actions say until when',
    /enabled security actions until (<!-- -->)?<span class="discord-system-date"><span class="dmsg-markdown"><time [^>]*datetime="2026-12-18[^>]*>[^<]*<\/time><\/span><\/span>\./i.test(
      events
    ),
    true
  );
  check('a raid report', events.includes('<i>Alice</i> reported a raid in Test Guild.'), true);
  /* eslint-enable @typescript-eslint/no-explicit-any */

  console.log('\n== avatars, emoji and icons embedded once ==');
  {
    const cdn = 'https://cdn.discordapp.com';
    const body = [
      `<link rel="icon" type="image/png" href="${cdn}/icons/1/abc.png?size=16"/>`,
      `<script>profiles:{"1":{"author":"Zoë","avatar":"${cdn}/avatars/1/a.webp?size=64"}}</script></head>`,
      `<img src="${cdn}/avatars/1/a.webp?size=32"/><img src="${cdn}/emojis/5.png"/><img src="${cdn}/emojis/5.png"/>`,
      `<img src="${cdn}/emojis/6.gif?size=48&amp;quality=lossless"/><img src="${cdn}/emojis/404.png"/>`,
      `<a href="${cdn}/emojis/7.png">link</a><img src="${cdn}/attachments/1/2/photo.png"/>`,
      `<img src="https://evil.test/emojis/8.png"/><p>src=&quot;${cdn}/emojis/9.png&quot;</p>`,
    ].join('');
    const asked: string[] = [];
    const page = (
      await embedAssets(Buffer.from(body), ({ url }) => {
        asked.push(url);
        if (url.includes('404')) return undefined;
        return `data:image/png;base64,${Buffer.from(url.split('/').pop()!).toString('base64')}`;
      })
    ).toString('utf8');
    const rule = (selector: string, file: string) =>
      page.includes(
        `:where(${selector}){content:url("data:image/png;base64,${Buffer.from(file).toString('base64')}");display:inline-block}`
      );

    check(
      'each image is asked for once, at the largest size in use',
      asked.sort().join(' '),
      [
        `${cdn}/avatars/1/a.webp?size=64`,
        `${cdn}/emojis/404.png?size=128`,
        `${cdn}/emojis/5.png?size=128`,
        `${cdn}/emojis/6.gif?size=48&quality=lossless`,
        `${cdn}/icons/1/abc.png?size=16`,
      ].join(' ')
    );
    check(
      'one rule covers every size of an avatar',
      rule(`img[src="${cdn}/avatars/1/a.webp?size=64"],img[src="${cdn}/avatars/1/a.webp?size=32"]`, 'a.webp?size=64'),
      true
    );
    check('a repeated emoji is written once', page.split(Buffer.from('5.png?size=128').toString('base64')).length, 2);
    check(
      'an escaped query is matched as the browser reads it',
      rule(`img[src="${cdn}/emojis/6.gif?size=48&quality=lossless"]`, '6.gif?size=48&quality=lossless'),
      true
    );
    check('an image that fails keeps only its url', page.includes('img[src="' + cdn + '/emojis/404.png"]'), false);
    check(
      'the favicon link takes the image itself',
      page.includes('type="image/png" href="data:image/png;base64,'),
      true
    );
    check('text around the images is untouched', page.includes('"author":"Zoë"'), true);
    const hostile = await embedAssets(Buffer.from(body), () => 'data:image/png;base64,AA")}</style><script>');
    check('a source that could leave the style is not written', hostile.toString('utf8'), body);

    // through the public function: the caller's own callback never sees an avatar
    const seen: string[] = [];
    await generateFromMessages([message({ content: 'hi' })], channel, {
      returnType: ExportReturnType.String,
      saveImages: true,
      callbacks: { resolveImageSrc: ({ url }) => void seen.push(url) },
    });
    check('a custom resolveImageSrc is not called for assets', seen.length, 0);
  }

  console.log('\n== lists ==');
  {
    const emojiOf = (content: string) =>
      parseMarkdown(content)
        .map((node) => (node.type === 'unicodeEmoji' ? emojiUrl(node) : node.type))
        .join(' ');
    const image = (codepoints: string) =>
      'https://cdn.jsdelivr.net/gh/jdecked/twemoji@17.0.3/assets/svg/' + codepoints + '.svg';
    check(
      'an emoji typed with variation selectors is one image',
      [
        emojiOf('\u267E\uFE0F'),
        emojiOf('\u{1F441}\uFE0F\u200D\u{1F5E8}\uFE0F'),
        emojiOf('\u{1F441}\u200D\u{1F5E8}'),
        emojiOf('\u{1F441}\uFE0F'),
        emojiOf('\u2764\uFE0F\u200D\u{1F525}'),
      ].join('\n'),
      [
        image('267e'),
        image('1f441-200d-1f5e8'),
        image('1f441-200d-1f5e8'),
        image('1f441'),
        image('2764-fe0f-200d-1f525'),
      ].join('\n')
    );
    check('a recent emoji is an image too', emojiOf('\u{1FAEA}'), image('1faea'));

    const html = (await render([message({ content: 'x\n10. a\n11. <b>\n- <id:customize>' })])).replace(/<!-- -->/g, '');
    check(
      'the numbers get the room the client gives them',
      html.includes(
        '<ol class="dmsg-list dmsg-list--ordered" start="10" style="margin-left:1.6em"><li class="dmsg-list-item">a</li>'
      ),
      true
    );
    check('the id Discord writes for server pages', html.includes('</svg>Channels &amp; Roles</span>'), true);
  }

  console.log('\n== invite cards ==');
  {
    const codes = (content: string) => findInviteCodes(content).join(' ');
    check(
      'a plain link, one without a scheme and the long form',
      codes('https://discord.gg/a-1 discord.gg/b2 x https://discord.com/invite/c3 discordapp.com/invite/d4'),
      'a-1 b2 c3 d4'
    );
    check(
      'a masked, a hidden and a bracketed link',
      codes('[join](https://discord.gg/aa) ||discord.gg/bb|| <https://discord.gg/cc>'),
      'aa bb cc'
    );
    check('the same invite counts once', codes('discord.gg/aa discord.gg/aa'), 'aa');
    check('code is not a link', codes('`discord.gg/aa` ```\ndiscord.gg/bb\n``` discord.gg/cc'), 'cc');
    check(
      'another site is not an invite',
      codes('https://evil.test/discord.gg/aa notdiscord.gg/bb discord.gg.evil.test/cc me@discord.gg/dd'),
      ''
    );
    check(
      'a message shows at most ten',
      findInviteCodes(Array.from({ length: 12 }, (_, i) => `discord.gg/code${i}`).join(' ')).length,
      10
    );

    const server: InviteData = {
      code: 'djs',
      guild: {
        id: '222078108977594368',
        name: 'Acme <b>',
        icon: 'abc',
        description: 'A & B',
        features: ['COMMUNITY', 'VERIFIED'],
      },
      profile: {
        custom_banner_hash: 'ban',
        tag: 'ACM',
        badge_hash: 'bad',
        traits: [
          { label: 'beep', emoji_name: 'robot' },
          { label: 'boop', emoji_id: '77', emoji_name: 'x' },
          { label: 'plain', emoji_name: 'no_such_emoji' },
        ],
      },
      approximate_member_count: 55495,
      approximate_presence_count: 1,
    };
    const asked: string[] = [];
    const cardsFor = async (
      contents: string[],
      resolveInvite: (code: string) => InviteData | null | undefined,
      extra = {}
    ) =>
      (
        await generateFromMessages(
          contents.map((content) => message({ content })),
          channel,
          {
            returnType: ExportReturnType.String,
            callbacks: { resolveInvite },
            ...extra,
          }
        )
      )
        .replace(/<style>[^]*?<\/style>/g, '')
        .replace(/<!-- -->/g, '');

    const shown = await cardsFor(['discord.gg/djs', 'again discord.gg/djs'], (code) => {
      asked.push(code);
      return server;
    });
    check('every message with the link has the card', shown.split('class="discord-invite-card"').length - 1, 2);
    check('one lookup for one invite', asked.join(), 'djs');
    check('the server name is text', shown.includes('class="discord-invite-card-name">Acme &lt;b&gt;</span>'), true);
    check(
      'counts as the client writes them',
      shown.includes('>1 Online</span>') && shown.includes('>55,495 Members</span>'),
      true
    );
    check('the creation date comes from the server id', shown.includes('>Est. Sep 2016</div>'), true);
    check('the banner', shown.includes('/discovery-splashes/222078108977594368/ban.jpg?size=512'), true);
    check(
      'the tag and its badge',
      /guild-tag-badges\/222078108977594368\/bad\.png\?size=32" alt=""\/>ACM</.test(shown),
      true
    );
    check('a verified server has the check', shown.includes('discord-invite-card-badge--verified'), true);
    check(
      'a trait has its emoji, custom or found by its name',
      /trait"><img src="[^"]*\/1f916\.svg" alt=""\/>beep<[^]*?trait"><img src="[^"]*emojis\/77\.png" alt=""\/>boop<[^]*?trait">plain</.test(
        shown
      ),
      true
    );
    check(
      'the button opens the invite',
      shown.includes(
        'class="discord-invite-card-join" href="https://discord.gg/djs" target="_blank" rel="noopener noreferrer">Join</a>'
      ),
      true
    );

    const withGuild = (features: string[], extra: Partial<InviteData> = {}) =>
      cardsFor(['discord.gg/djs'], () => ({ ...server, guild: { ...server.guild!, features }, ...extra }));
    const badges: string[] = [];
    for (const features of [
      ['COMMUNITY', 'DISCOVERABLE', 'PARTNERED', 'VERIFIED'],
      ['COMMUNITY', 'DISCOVERABLE', 'PARTNERED'],
      ['COMMUNITY', 'DISCOVERABLE'],
      ['COMMUNITY'],
      [],
    ]) {
      const html = await withGuild(features);
      badges.push(/card-badge--(\w+)" title="([^"]*)"/.exec(html)?.slice(1).join(':') ?? 'none');
    }
    check(
      'a server shows one badge, the one the client picks',
      badges.join(' '),
      'verified:Verified &amp; Partnered partnered:Discord Partner discoverable:Discoverable Server community:Community Server none'
    );
    check(
      'a server that reviews its members is applied to',
      (await withGuild(['MEMBER_VERIFICATION_MANUAL_APPROVAL'])).includes('>Apply to Join</a>'),
      true
    );
    const gamesOf = async (count: number) => {
      const ids = Array.from({ length: count }, (_, i) => String(i + 1));
      const html = await withGuild([], {
        games: ids.slice(0, 5).map((id) => ({ id, name: `Game ${id}`, icon: 'ic' })),
        profile: { game_application_ids: ids },
      });
      const row = /class="discord-invite-card-games">([^]*?)<\/div>/.exec(html)?.[1] ?? '';
      return `${row.split('<img').length - 1} ${row.replace(/<!-- -->|<[^>]*>/g, '')}`;
    };
    check('one game is named', await gamesOf(1), '1 Game 1');
    check('several are icons, and past five they are counted', await gamesOf(8), '5 +3');

    const bare = await cardsFor(['discord.gg/djs'], () => ({
      code: 'djs',
      guild: { id: '222078108977594368', name: "Bob's Shop", icon: null, description: null, features: [] },
    }));
    check(
      'a server with nothing but a name',
      bare.includes('<span>BS</span>') &&
        !bare.includes('class="discord-invite-card-badge') &&
        !bare.includes('class="discord-invite-card-body'),
      true
    );
    const invalid = await cardsFor(['discord.gg/gone'], () => null);
    check(
      'an invalid invite says so',
      /You&#x27;ve been invited, but[^]*Invalid Invite[^]*Ask for a new invite/.test(invalid),
      true
    );
    const unknown = await cardsFor(['discord.gg/djs'], () => undefined);
    check('undefined keeps only the link', unknown.includes('class="discord-invite-'), false);
    const failing = await cardsFor(['discord.gg/djs'], () => {
      throw new Error('offline');
    });
    check(
      'a lookup that throws keeps the transcript',
      failing.includes('discord.gg/djs') && !failing.includes('class="discord-invite-'),
      true
    );
    const dm = await cardsFor(['discord.gg/djs'], () => ({ code: 'djs' }));
    check('an invite without a server has no card', dm.includes('class="discord-invite-'), false);

    // the built-in lookup, with the request answered here
    const get = client.rest.get;
    const requests: string[] = [];
    const builtIn = async (answer: () => unknown, extra = {}) => {
      client.rest.get = (async (route: string, options: { query?: URLSearchParams }) => {
        requests.push(`${route}?${options.query}`);
        return answer();
      }) as typeof client.rest.get;
      return generateFromMessages([message({ content: 'discord.gg/djs' })], channel, {
        returnType: ExportReturnType.String,
        ...extra,
      });
    };
    const rejectWith = (code: number) => () => {
      throw Object.assign(new Error('failed'), { code });
    };
    check('Discord is asked by default', (await builtIn(() => server)).includes('class="discord-invite-card"'), true);
    check('with the counts', requests.join(), '/invites/djs?with_counts=true');
    check(
      'an unknown invite is invalid',
      (await builtIn(rejectWith(10006))).includes('class="discord-invite-invalid"'),
      true
    );
    check('any other error is not', (await builtIn(rejectWith(500))).includes('class="discord-invite-invalid"'), false);
    requests.length = 0;
    const ids = ['11', '12', '13', '14', '15', '16'];
    client.rest.get = (async (route: string) => {
      requests.push(route);
      if (!route.startsWith('/applications/')) {
        return {
          ...server,
          profile: {
            game_application_ids: ids,
            game_activity: { '14': { activity_score: 5 }, '16': { activity_score: 9, activity_level: 2 } },
          },
        };
      }
      if (route.includes('/11/')) throw new Error('gone');
      return { name: 'Game', icon: route.split('/')[2] };
    }) as typeof client.rest.get;
    const withGames = await generateFromMessages([message({ content: 'discord.gg/djs' })], channel, {
      returnType: ExportReturnType.String,
    });
    check(
      'the first five games are looked up, the most played first',
      requests.slice(1).join(),
      ['16', '14', '11', '12', '13'].map((id) => `/applications/${id}/rpc`).join()
    );
    check(
      'only a game that is played a lot has the flame',
      (withGames.match(/\/app-icons\/\d+\/[^>]*>(?=<svg)/g) ?? []).map((icon) => icon.split('/')[2]).join(),
      '16'
    );
    check(
      'and one that cannot be is counted with the rest',
      `${withGames.match(/<img src="[^"]*\/app-icons\//g)?.length} ${/<span>\+(?:<!-- -->)?\d<\/span>/.test(withGames)}`,
      '4 true'
    );

    requests.length = 0;
    await generateFromMessages([message({ content: 'discord.gg/one discord.gg/two' })], channel, {
      returnType: ExportReturnType.String,
    });
    check(
      'a game that two servers share is looked up once',
      requests
        .map((route) => route.split('/')[1])
        .sort()
        .join(),
      'applications,applications,applications,applications,applications,invites,invites'
    );
    requests.length = 0;
    let nextServer = 0;
    client.rest.get = (async (route: string) => {
      requests.push(route);
      if (route.startsWith('/applications/')) return { name: 'Game', icon: null };
      const first = 5 * nextServer++;
      return { ...server, profile: { game_application_ids: [1, 2, 3, 4, 5].map((n) => String(first + n)) } };
    }) as typeof client.rest.get;
    const manyGames = await generateFromMessages(
      Array.from({ length: 30 }, (_, i) => message({ content: `discord.gg/many${i}` })),
      channel,
      { returnType: ExportReturnType.String }
    );
    check('no more than 100 games are', requests.filter((route) => route.startsWith('/applications/')).length, 100);
    check(
      'games without an icon are counted instead of leaving an empty row',
      /discord-invite-card-games"><span>\+(?:<!-- -->)?5<\/span>/.test(manyGames),
      true
    );

    requests.length = 0;
    const silent = await builtIn(() => server, { fetchInvites: false });
    check(
      'fetchInvites: false sends nothing',
      requests.length + silent.split('class="discord-invite-card"').length - 1,
      0
    );
    client.rest.get = get;
  }

  console.log('\n== media of embeds ==');
  const mediaOf = (width: number, height: number) => ({ url: 'https://cdn.test/media.png', width, height });
  const embedHtml = async (embed: Record<string, unknown>, content = '', resolve?: () => string | null) =>
    render([message({ content, embeds: [embed] })], resolve);
  const embedTag = (html: string) => /<article class="dmsg-embed"[^>]*>/.exec(html)?.[0] ?? '';
  const embedWidth = async (width: number, height: number) =>
    /--dmsg-embed-width:(\d+px)/.exec(embedTag(await embedHtml({ type: 'rich', image: mediaOf(width, height) })))?.[1];
  // the widths of the client, borders included
  check('a wide image is fitted by its width', await embedWidth(800, 400), '432px');
  check('a tall one by its height', await embedWidth(416, 378), '363px');
  check('a small one does not narrow the embed', await embedWidth(120, 90), undefined);
  check(
    'nor does one whose size is not known',
    embedTag(await embedHtml({ type: 'rich', image: { url: 'https://cdn.test/a.png' } })).includes('style='),
    false
  );

  const imagesOf = async (embed: Record<string, unknown>) =>
    [...(await embedHtml(embed)).matchAll(/<img class="dmsg-embed-(thumbnail|image)"/g)].map(([, name]) => name).join();
  check(
    'the thumbnail a bot set stays small',
    await imagesOf({ type: 'rich', thumbnail: mediaOf(300, 300) }),
    'thumbnail'
  );
  check(
    'the one of a page is its large image',
    await imagesOf({ type: 'article', title: 'Page', thumbnail: mediaOf(1200, 630) }),
    'image'
  );

  const titled = async (title: string, name = 'x', url?: string) =>
    (await embedHtml({ type: 'rich', title, url, fields: [{ name, value: 'v' }] })).replaceAll('<!-- -->', '');
  const titleOf = (html: string) => /class="dmsg-embed-title">(.*?)<\/div>/.exec(html)?.[1] ?? '';
  const styledTitle = titleOf(await titled('<:gg:1427009000000000001> **Bold**'));
  check(
    'the title of an embed draws its emoji and its style',
    /<img class="dmsg-emoji"[^>]*alt=":gg:"[^>]*> <strong class="dmsg-strong">Bold/.test(styledTitle),
    true
  );
  check(
    'a block or a mention in it is only text',
    titleOf(await titled('# 1. <@1> https://a.test')),
    '<span class="dmsg-markdown"># 1. &lt;@1&gt; https://a.test</span>'
  );
  check(
    'its link goes around it',
    titleOf(await titled('Go', 'x', 'https://a.test/')).startsWith(
      '<a class="dmsg-embed-title-link" href="https://a.test/"'
    ),
    true
  );
  check(
    'but not to a script',
    titleOf(await titled('Go', 'x', 'javascript:alert(1)')),
    '<span class="dmsg-markdown">Go</span>'
  );
  check(
    'the name of a field has its style too',
    /class="dmsg-embed-field-name"><span [^>]*><strong [^>]*>Data</.test(await titled('t', '**Data**')),
    true
  );
  const oneLetter = await render([message({ content: 'x <:_:1427009000000000001>' })]);
  check('an emoji can have a name of one character', oneLetter.includes('alt=":_:"'), true);
  const times = await render([message({ content: '<t:1746359258> <t:1746359258:R>' })]);
  check(
    'a time without a format is a date and an hour',
    [...times.matchAll(/<time [^>]*data-dmsg-format="(\w)"/g)].map(([, format]) => format).join(),
    'f,R'
  );

  const siteVideo = {
    type: 'video',
    url: 'https://video.test/watch',
    title: 'A video',
    description: 'said of itself',
    provider: { name: 'Video Site' },
    thumbnail: mediaOf(1280, 720),
    video: { url: 'https://video.test/embed', width: 1280, height: 720 },
  };
  const siteVideoHtml = await embedHtml(siteVideo);
  check('a video has the name of its site', /class="dmsg-embed-provider">Video Site</.test(siteVideoHtml), true);
  check('and not what it says of itself', siteVideoHtml.includes('said of itself'), false);
  check(
    'its picture goes to the page that plays it',
    /<a class="dmsg-embed-video" href="https:\/\/video\.test\/watch"[^>]*><img class="dmsg-embed-image"/.test(
      siteVideoHtml
    ),
    true
  );
  check('and is not a thumbnail as well', siteVideoHtml.includes('<img class="dmsg-embed-thumbnail"'), false);
  const badVideo = await embedHtml({ ...siteVideo, url: 'javascript:alert(1)', video: { url: 'javascript:alert(2)' } });
  check('but never to a script', badVideo.includes('javascript:'), false);
  const fileVideo = await embedHtml({
    ...siteVideo,
    video: { ...siteVideo.video, proxy_url: 'https://cdn.test/v.mp4' },
  });
  check(
    'a file Discord serves is played in place',
    /<video[^>]*src="https:\/\/cdn\.test\/v\.mp4"[^>]*controls/.test(fileVideo),
    true
  );

  const imageLink = { type: 'image', url: 'https://pics.test/cat.png', thumbnail: mediaOf(600, 400) };
  const bare = await embedHtml(imageLink, 'https://pics.test/cat.png');
  check(
    'a link to an image is the image, without a box',
    `${embedTag(bare) !== ''},${bare.includes('class="dmsg-embed-bare"')}`,
    'false,true'
  );
  check('in the place of the link', bare.includes('class="discord-embed-source"'), true);
  check(
    'also when the link is masked',
    (await embedHtml(imageLink, '[cat](https://pics.test/cat.png)')).includes('class="discord-embed-source"'),
    true
  );
  check(
    'which stays when there is more text',
    (await embedHtml(imageLink, 'look https://pics.test/cat.png')).includes('class="discord-embed-source"'),
    false
  );
  check(
    'and when the image was left out',
    (await embedHtml(imageLink, 'https://pics.test/cat.png', () => null)).includes('class="dmsg-embed-bare"'),
    false
  );
  const gifHtml = await embedHtml({
    type: 'gifv',
    url: 'https://gifs.test/x',
    thumbnail: mediaOf(200, 200),
    video: { url: 'https://gifs.test/x.mp4', width: 200, height: 200 },
    provider: { name: 'Gifs' },
  });
  check(
    'a GIF plays by itself, without sound',
    /<video[^>]*x\.mp4"[^>]*>/
      .exec(gifHtml)?.[0]
      .match(/autoplay|loop|muted|controls/gi)
      ?.join()
      .toLowerCase(),
    'autoplay,loop,muted'
  );

  // a limit on the image alone leaves its frame wider, and the round corners outside of the image
  check(
    'the frame of a lone image is as wide as the image may be',
    /\.discord-attachment \.discord-image-wrapper \{[^}]*max-width: 550px;/.test(gifHtml),
    true
  );

  console.log('\n== markdown from its own package ==');
  {
    const page = async (content: string) =>
      (await render([message({ content })]))
        .replace(/<!-- -->/g, '')
        .split('</discord-message>')[0]
        .split('<discord-message ')[1];
    check(
      'a number emoji after a text is an image',
      (await page('a 1\uFE0F\u20E3')).includes('/svg/31-20e3.svg'),
      true
    );
    const formats = async (content: string) =>
      [...(await page(content)).matchAll(/<time [^>]*data-dmsg-format="(\w)"/g)].map(([, format]) => format).join();
    check(
      'the dates in the styles Discord added, without and with the seconds',
      [await formats('<t:1618953630:s>'), await formats('<t:1618953630:S>')].join(' '),
      's S'
    );
    check(
      'a joined emoji without its selectors has the file of the whole one',
      [
        '\u{1F468}\u200D\u2695',
        '\u{1F3F3}\u200D\u{1F308}',
        '\u2764\u200D\u{1F525}',
        '\u{1F926}\u{1F3FD}\u200D\u2642',
        '\u{1F3F4}\u200D\u2620',
        '\u{1F469}\u200D\u{1F4BB}',
        '\u{1F441}\u200D\u{1F5E8}',
      ]
        .map((name) => emojiUrl({ name }).split('/').pop())
        .join(' '),
      '1f468-200d-2695-fe0f.svg 1f3f3-fe0f-200d-1f308.svg 2764-fe0f-200d-1f525.svg ' +
        '1f926-1f3fd-200d-2642-fe0f.svg 1f3f4-200d-2620-fe0f.svg 1f469-200d-1f4bb.svg 1f441-200d-1f5e8.svg'
    );
    check(
      'a quote with nothing in it is a line tall',
      /<blockquote [^>]*><br\/><\/blockquote><\/div>b/.test(await page('a\n> \nb')),
      true
    );
    const disguised = await page('[https://a.example](https://b.example)');
    check(
      'a link that shows another address does not hide where it leads',
      [...disguised.matchAll(/<a class="dmsg-link" href="([^"]*)"[^>]*>([^<]*)</g)]
        .map(([, href, text]) => href + ' ' + text)
        .join(),
      'https://a.example https://a.example,https://b.example https://b.example'
    );
    check(
      'a quote keeps the blank line it ends in',
      (await page('> a\n> \nb')).includes('a<br/><br/></blockquote></div>b'),
      true
    );
    const preview = (await render([replyTo({ ...olderMessage, content: '> a\nb' })])).replace(/<!-- -->/g, '');
    check('and is apart from the next line in a reply', /<discord-reply\b[^]*?>a b</.test(preview), true);
    const started = Date.now();
    await page('```' + '\n'.repeat(3990) + 'x');
    check('a block of code that never closes does not stall the export', Date.now() - started < 5000, true);
  }

  await client.destroy();

  console.log(`\n${failures === 0 ? 'ALL PASSED' : failures + ' FAILURE(S)'}`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
