/**
 * The part of the demo that is not a story: one example of everything the
 * transcript draws and the support ticket has no reason to use.
 */
import {
  AttachmentFlags,
  Collection,
  MessageFlags,
  type Client,
  type Guild,
  type Message,
  type TextChannel,
  type ThreadChannel,
} from 'discord.js';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import type { InviteData } from '../src';

type Target = TextChannel | ThreadChannel;
type Author = Record<string, unknown> & { id: string };

export interface DemoKit {
  client: Client;
  guild: Guild;
  channel: TextChannel;
  cast: { mia: Author; leo: Author; sam: Author; bot: Author };
  roles: { support: string; manager: string };
  post(target: Target, author: Author, minutes: number, data?: object): Message;
  user(id: string, username: string, name: string, extra?: object): Author;
  role(id: string, name: string, color: number, position: number): object;
  picture(label: string, from: string, to: string, width?: number, height?: number): string;
  image(id: string, filename: string, url: string, width?: number, height?: number): object;
  chime(seconds: number): string;
}

const ACME_GUILD = '412345678901234567';
const GLAZE_GUILD = '612345678901234567';
const KILN_GUILD = '712345678901234567';
const MAKERS_GUILD = '812345678901234567';

const INVITES: Record<string, InviteData | null> = {
  'acme-demo-community': {
    code: 'acme-demo-community',
    guild: {
      id: ACME_GUILD,
      name: 'Acme Community',
      icon: 'acmeicon',
      description: 'Meet the people behind your favourite mugs, and get help from other customers.',
      features: ['COMMUNITY', 'VERIFIED'],
    },
    profile: {
      custom_banner_hash: 'acmebanner',
      tag: 'ACME',
      badge_hash: 'acmebadge',
      traits: [
        { label: 'Pottery', emoji_name: 'amphora' },
        { label: 'Coffee', emoji_name: 'coffee' },
        { label: 'Support' },
      ],
    },
    approximate_member_count: 48_213,
    approximate_presence_count: 6_120,
  },
  'acme-demo-makers': {
    code: 'acme-demo-makers',
    guild: { id: MAKERS_GUILD, name: 'Mug Makers', icon: 'makersicon', description: null, features: ['COMMUNITY'] },
    profile: { premium_tier: 2 },
    approximate_member_count: 312,
    approximate_presence_count: 27,
  },
};

INVITES['acme-demo-glaze'] = {
  code: 'acme-demo-glaze',
  guild: {
    id: GLAZE_GUILD,
    name: 'Glaze Lab',
    icon: 'glazeicon',
    description:
      'Recipes, test tiles and kiln logs from people who cannot leave a good glaze alone. Bring your failures too, they are the interesting part.',
    features: ['COMMUNITY', 'DISCOVERABLE', 'PARTNERED'],
  },
  profile: { traits: [{ label: 'Hidden by the long description' }] },
  approximate_member_count: 9_871,
  approximate_presence_count: 804,
};
INVITES['acme-demo-kiln'] = {
  code: 'acme-demo-kiln',
  guild: {
    id: KILN_GUILD,
    name: 'Kiln Games',
    icon: 'kilnicon',
    description: 'The games we play while it cools.',
    features: ['COMMUNITY', 'DISCOVERABLE', 'MEMBER_VERIFICATION_MANUAL_APPROVAL'],
  },
  games: ['Mug Quest', 'Clay Racers', 'Potters Online', 'Kiln Panic', 'Saucers'].map((name, i) => ({
    id: `51234567890123456${i}`,
    name,
    icon: `gameicon${i}`,
  })),
  profile: {
    game_application_ids: ['0', '1', '2', '3', '4', '5', '6'],
    game_activity: { '512345678901234560': { activity_level: 2 } },
    traits: [{ label: 'Co-op' }, { label: 'Cosy' }],
  },
  approximate_member_count: 2_455,
  approximate_presence_count: 391,
};

export const resolveInvite = (code: string) => INVITES[code] ?? null;

const TEXT_FILES: Record<string, string> = {
  'glaze.js': Array.from(
    { length: 24 },
    (_, i) => `const batch${i + 1} = mix({ clay: ${40 + i}, water: ${60 - i} }, 'celadon'); // cone 10`
  ).join('\n'),
  'order.json': '{"mug": "teal", "count": 2, "gift": true}',
  'kiln.log': '08:00 heating\n09:30 600 °C\n12:10 1280 °C, holding',
};

export const resolveTextFile = ({ name }: { name: string }) =>
  Object.hasOwn(TEXT_FILES, name) ? { text: TEXT_FILES[name] } : null;

/** Puts drawn pictures where the page would ask Discord for files that do not exist. */
export async function fillPictures(html: string, { picture }: DemoKit) {
  // the card blows this one up for its banner, which browsers draw from pixels and not from an SVG
  const svg = picture('M', '#0f766e', '#14b8a6', 128, 128).split(',')[1];
  const gameIcons = ['#5865f2', '#f0883e', '#2d7d46', '#ed4245', '#0f766e'].map((color, i) => [
    `gameicon${i}`,
    picture('', color, '#1a1a1e', 64, 64),
  ]);
  const makersIcon = await sharp(Buffer.from(svg, 'base64')).png().toBuffer();

  const pictures: Record<string, string> = {
    acmebanner: picture('', '#5865f2', '#eb459e', 600, 144),
    acmeicon: picture('A', '#5865f2', '#3c45a5', 128, 128),
    makersicon: `data:image/png;base64,${makersIcon.toString('base64')}`,
    ...Object.fromEntries(gameIcons),
    glazeicon: picture('G', '#9d174d', '#f472b6', 128, 128),
    kilnicon: picture('K', '#b45309', '#f59e0b', 128, 128),
    acmebadge: picture('', '#fee75c', '#f0883e', 32, 32),
    designicon: picture('', '#eb459e', '#5865f2', 64, 64),
    SPOILER_surprise: picture('Surprise!', '#eb459e', '#5865f2'),
    '1427009000000000001': picture('GG', '#57f287', '#2d7d46', 128, 128),
    '1427009000000000002': picture('Thanks!', '#fee75c', '#ed4245', 320, 320),
  };
  return Object.entries(pictures).reduce(
    (page, [key, src]) =>
      page.replace(
        new RegExp(`https://(?:cdn\\.discordapp\\.com|media\\.discordapp\\.net)/[^"\\s]*${key}[^"\\s]*`, 'g'),
        src
      ),
    html
  );
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export function buildShowcase(kit: DemoKit): Message[] {
  const { client, guild, channel, post, picture, image } = kit;
  const { mia, leo, sam, bot } = kit.cast;
  const shown: Message[] = [];
  const add = (author: Author, minutes: number, data?: object) => {
    const message = post(channel, author, minutes, data);
    shown.push(message);
    return message;
  };
  const section = (title: string, about: string) => add(bot, 20, { content: `## ${title}\n-# ${about}` });
  const row = (...components: object[]) => ({ type: 1, components });
  const v2 = (components: object[], extra = {}) =>
    add(bot, 1, { flags: MessageFlags.IsComponentsV2, components, ...extra });
  const replyTo = (id: string) => ({
    type: 19,
    message_reference: { type: 0, message_id: id, channel_id: channel.id, guild_id: guild.id },
  });

  // a custom emoji in a reaction is looked up in the application, which only a logged in client has
  (client as any).application = { emojis: { cache: new Collection() } };

  const DESIGN_ROLE = '1290000000000000024';
  (guild.roles as any)._add({ ...kit.role(DESIGN_ROLE, 'Design', 0xeb459e, 4), icon: 'designicon' });
  const nova = kit.user('1180000000000000015', 'nova', 'Nova', {
    primary_guild: { identity_guild_id: ACME_GUILD, identity_enabled: true, tag: 'ACME', badge: 'acmebadge' },
  });
  const parcel = kit.user('1180000000000000016', 'parcel', 'Parcel Tracker', {
    bot: true,
    public_flags: 1 << 16,
  });
  (guild.members as any)._add({ user: nova, roles: [DESIGN_ROLE], joined_at: '2025-03-01T00:00:00.000Z', flags: 0 });

  const CHANNELS = {
    announcements: '1427001234567890201',
    lounge: '1427001234567890202',
    ideas: '1427001234567890203',
  };
  const addChannel = (data: object) => (client.channels as any)._add({ guild_id: guild.id, ...data }, guild);
  addChannel({ id: CHANNELS.announcements, type: 5, name: 'announcements' });
  addChannel({ id: CHANNELS.lounge, type: 2, name: 'Lounge', bitrate: 64_000 });
  addChannel({ id: CHANNELS.ideas, type: 15, name: 'ideas', available_tags: [] });
  const thread = addChannel({
    id: '1427001234567890457',
    type: 11,
    name: 'Gift wrapping',
    parent_id: channel.id,
    owner_id: leo.id,
    message_count: 2,
    member_count: 2,
    thread_metadata: { archived: false, auto_archive_duration: 1440, locked: false },
  }) as ThreadChannel;

  section('Text', 'Every kind of markdown and mention');
  add(nova, 1, {
    content:
      '# Heading 1\n## Heading 2\n### Heading 3\n-# Subtext\n**Bold**, *italic*, __underline__, ~~strikethrough~~, `inline code` and ||spoiler||\n***__All of them__***, a [masked link](https://example.com) and a plain one: https://example.com/mugs',
  });
  add(nova, 1, {
    content: '- A list\n- with two items\n  - and one inside\n1. First\n2. Second\n> A quote\n> over two lines',
  });
  add(nova, 1, {
    content: `<@${mia.id}> <@&${kit.roles.support}> <#${channel.id}> <#${CHANNELS.announcements}> <#${CHANNELS.lounge}> <#${CHANNELS.ideas}> <#${thread.id}> </ticket open:1427001234567890301> <id:customize> <id:browse> <id:guide>`,
    mentions: [mia],
    mention_roles: [kit.roles.support],
  });
  add(nova, 1, {
    content:
      '<t:1791813600:t> · <t:1791813600:D> · <t:1791813600:f> · <t:1791813600:F>\nEmoji: 🎉 🩵 🫨 🫩 <:gg:1427009000000000001>',
  });
  add(nova, 1, { content: '🎉 🥳 <:gg:1427009000000000001>' });
  add(sam, 1, { content: '@everyone The store closes at 6 pm today.', mention_everyone: true });
  add(leo, 1, {
    content:
      '```ts\nconst total = items.reduce((sum, { price }) => sum + price, 0); // in cents\n```\n```diff\n- Ships in a single box\n+ Ships in a double box\n```\n```\nNo language, no colours\n```',
  });

  section('Authors and replies', 'Role icons, server tags, bots, webhooks, commands and what a reply can point at');
  const hello = add(nova, 1, { content: 'A server tag and a role with an icon, next to my name.' });
  const tracked = add(parcel, 1, {
    content: 'A verified app, answering a slash command.',
    interaction: { id: '901', type: 2, name: 'track', user: nova },
  });
  add(kit.user('1180000000000000017', 'Store news', 'Store news', { bot: true }), 1, {
    webhook_id: '1180000000000000017',
    content: 'A webhook, which can use [masked links](https://example.com) too.',
  });
  add(mia, 1, { ...replyTo(hello.id), content: 'A reply that pings', mentions: [nova] });
  add(leo, 1, { ...replyTo(tracked.id), content: 'A reply to a command' });
  add(sam, 1, { ...replyTo('1427001234567890999'), content: 'A reply to a message that was deleted' });
  add(mia, 1, {
    content: 'Reactions, with an emoji of the server',
    reactions: [
      { id: null, name: '🎉', count: 12 },
      { id: '1427009000000000001', name: 'gg', count: 4 },
    ].map(({ count, ...emoji }) => ({
      count,
      count_details: { burst: 0, normal: count },
      me: false,
      me_burst: false,
      burst_colors: [],
      emoji,
    })),
  });

  section('Embeds', 'With everything, and with almost nothing');
  add(parcel, 1, {
    embeds: [
      {
        type: 'rich',
        author: {
          name: 'Parcel Tracker',
          url: 'https://example.com',
          icon_url: picture('', '#fee75c', '#f0883e', 64, 64),
        },
        title: '<:gg:1427009000000000001> Parcel ACME-99-2041',
        url: 'https://example.com/track',
        description: 'Left the **warehouse** and is on its way.\n- Packed\n- Shipped\n```\nETA 2 days\n```',
        color: 0xfee75c,
        thumbnail: { url: picture('Map', '#43cea2', '#185a9d', 300, 300), width: 300, height: 300 },
        image: { url: picture('Route', '#4facfe', '#2b5876', 800, 300), width: 800, height: 300 },
        fields: [
          { name: 'From', value: 'Lisbon', inline: true },
          { name: 'To', value: 'Porto', inline: true },
          { name: 'Weight', value: '450 g', inline: true },
          { name: '**Note** 📝', value: 'Leave it with a neighbour if nobody is home.', inline: false },
        ],
        footer: { text: 'Updated', icon_url: picture('', '#57f287', '#2d7d46', 64, 64) },
        timestamp: '2026-10-12T15:00:00.000Z',
      },
      { type: 'rich', description: 'An embed with no colour and only a description.' },
    ],
  });
  add(sam, 1, {
    content: 'https://example.com/packing',
    embeds: [
      {
        type: 'video',
        url: 'https://example.com/packing',
        title: 'How we pack your mug',
        description: 'The client leaves this out.',
        color: 0xff0000,
        provider: { name: 'Video site' },
        author: { name: 'Acme Store' },
        thumbnail: { url: picture('Video', '#434343', '#000000', 1280, 720), width: 1280, height: 720 },
        video: { url: 'https://example.com/embed/packing', width: 1280, height: 720 },
      },
    ],
  });
  add(sam, 1, {
    content: 'https://example.com/blog',
    embeds: [
      {
        type: 'article',
        url: 'https://example.com/blog',
        title: 'A page with a large image',
        thumbnail: { url: picture('Page', '#ee9ca7', '#b06ab3', 1200, 630), width: 1200, height: 630 },
      },
    ],
  });
  add(sam, 1, {
    content: 'https://example.com/mug.png',
    embeds: [
      {
        type: 'image',
        url: 'https://example.com/mug.png',
        thumbnail: { url: picture('Only a link', '#f6a560', '#d9534f', 600, 400), width: 600, height: 400 },
      },
    ],
  });

  section('Invites', 'The card under an invite link');
  add(nova, 1, { content: 'Join us: https://discord.gg/acme-demo-community' });
  add(nova, 1, { content: 'A smaller one: https://discord.gg/acme-demo-makers' });
  add(nova, 1, { content: 'A partner with a lot to say: https://discord.gg/acme-demo-glaze' });
  add(nova, 1, { content: 'One with games, that you apply to: https://discord.gg/acme-demo-kiln' });
  add(nova, 1, { content: 'And one that expired: https://discord.gg/acme-demo-expired' });

  section('Buttons and select menus', 'Every style and every kind');
  add(bot, 1, {
    content: 'Buttons',
    components: [
      row(
        { type: 2, style: 1, label: 'Primary', custom_id: 'b1' },
        { type: 2, style: 2, label: 'Secondary', custom_id: 'b2' },
        { type: 2, style: 3, label: 'Success', custom_id: 'b3' },
        { type: 2, style: 4, label: 'Danger', custom_id: 'b4' },
        { type: 2, style: 5, label: 'Link', url: 'https://example.com' }
      ),
      row(
        { type: 2, style: 1, label: 'Disabled', custom_id: 'b5', disabled: true },
        { type: 2, style: 2, label: 'With emoji', custom_id: 'b6', emoji: { name: '📦' } },
        { type: 2, style: 2, custom_id: 'b7', emoji: { id: '1427009000000000001', name: 'gg' } },
        { type: 2, style: 6, sku_id: '1427001234567890401' }
      ),
    ],
  });
  add(bot, 1, {
    content: 'Select menus',
    components: [
      row({
        type: 3,
        custom_id: 's1',
        options: [
          { label: 'Express', value: 'a', description: 'Next day', emoji: { name: '⚡' }, default: true },
          { label: 'Standard', value: 'b', description: '2 to 3 days', emoji: { name: '📦' } },
        ],
      }),
      row({
        type: 5,
        custom_id: 's2',
        max_values: 3,
        default_values: [mia, leo].map(({ id }) => ({ id, type: 'user' })),
      }),
      row({ type: 6, custom_id: 's3', default_values: [{ id: DESIGN_ROLE, type: 'role' }] }),
      row({
        type: 7,
        custom_id: 's4',
        max_values: 2,
        default_values: [
          { id: sam.id, type: 'user' },
          { id: kit.roles.manager, type: 'role' },
        ],
      }),
      row({ type: 8, custom_id: 's5', disabled: true, default_values: [{ id: channel.id, type: 'channel' }] }),
    ],
  });

  section('Components V2', 'Containers, sections, collapsibles, menus of actions, galleries, files and separators');
  const clip = `data:video/mp4;base64,${readFileSync(join(__dirname, 'clip.mp4')).toString('base64')}`;
  const media = (label: string, from: string, to: string, extra = {}) => ({
    media: { url: picture(label, from, to, 600, 600), width: 600, height: 600 },
    ...extra,
  });
  v2([
    { type: 10, content: '### Text outside a container\nFollowed by a separator with a line, and one without.' },
    { type: 14, divider: true, spacing: 1 },
    { type: 10, content: 'Small spacing' },
    { type: 14, divider: false, spacing: 2 },
    { type: 10, content: 'Large spacing' },
  ]);
  v2(
    [
      {
        type: 17,
        components: [
          {
            type: 9,
            components: [{ type: 10, content: '**A section with a button**\nIn a container with no accent colour.' }],
            accessory: { type: 2, style: 3, label: 'Reorder', custom_id: 'reorder' },
          },
          {
            type: 9,
            components: [{ type: 10, content: '**A section with a hidden thumbnail**\nClick it to see it.' }],
            accessory: { type: 11, spoiler: true, media: { url: picture('Mug', '#ff9966', '#ff5e62', 300, 300) } },
          },
          { type: 14, divider: true, spacing: 2 },
          { type: 13, file: { url: 'attachment://invoice.pdf' } },
          { type: 13, file: { url: 'attachment://notes.txt' }, spoiler: true },
          row({
            type: 3,
            custom_id: 's6',
            placeholder: 'Choose a colour',
            options: [
              { label: 'Blue', value: 'blue' },
              { label: 'Green', value: 'green' },
            ],
          }),
        ],
      },
      { type: 17, accent_color: 0xed4245, spoiler: true, components: [{ type: 10, content: 'A hidden container' }] },
    ],
    {
      attachments: [
        ['611', 'invoice.pdf', 'application/pdf', 92_160],
        ['612', 'notes.txt', 'text/plain', 1_240],
      ].map(([id, filename, content_type, size]) => ({
        id,
        filename,
        content_type,
        size,
        url: `https://example.com/${filename}`,
        proxy_url: `https://example.com/${filename}`,
      })),
    }
  );
  v2([
    { type: 10, content: '### What changed in version 3.5\nEach item opens on its own.' },
    {
      type: 24,
      items: [
        {
          label: 'New in the store',
          expanded: true,
          components: [
            { type: 10, content: '- Mugs in three sizes\n- Gift wrapping, with a card' },
            {
              type: 12,
              items: [media('Small', '#4facfe', '#2b5876'), media('Large', '#ff9966', '#ff5e62')],
            },
          ],
        },
        {
          label: 'Fixes',
          description: 'What was wrong before',
          components: [{ type: 10, content: 'Orders with two addresses no longer lose the second one.' }],
        },
        {
          label: 'For the staff',
          components: [
            { type: 10, content: `Ask <@${sam.id}> for the new list of prices.` },
            row({ type: 2, style: 2, label: 'Open the list', custom_id: 'prices' }),
          ],
        },
      ],
    },
  ]);
  v2([
    {
      type: 17,
      accent_color: 0x35b8a6,
      components: [
        { type: 10, content: '### Order 4821\nWaiting for the courier.' },
        row(
          { type: 2, style: 1, label: 'Ship', custom_id: 'ship' },
          { type: 2, style: 2, label: 'Print', custom_id: 'print' },
          {
            type: 25,
            groups: [
              {
                label: 'More actions',
                components: [
                  { type: 26, label: 'Edit the address', custom_id: 'address', emoji: { name: '📝' } },
                  { type: 26, label: 'Hold', custom_id: 'hold', description: 'It stays here until you say so' },
                  { type: 26, label: 'Refund', custom_id: 'refund', disabled: true },
                ],
              },
              {
                components: [
                  { type: 26, style: 3, label: 'See the order', url: 'https://example.com' },
                  { type: 26, style: 2, label: 'Cancel', custom_id: 'cancel' },
                ],
              },
            ],
          }
        ),
      ],
    },
  ]);
  const thumbnail = (size: number) => ({
    type: 11,
    size,
    media: { url: picture('Mug', '#43cea2', '#185a9d', 300, 300) },
  });
  v2([
    {
      type: 17,
      components: [
        {
          type: 9,
          components: [
            {
              type: 10,
              content:
                '**A long text beside a large thumbnail**\nWhen it is taller than the picture it goes on under it, all the way to the edge of the container. This one has enough to say for that: the mugs are made by hand, one at a time, in a small workshop by the river, and glazed twice, so no two of them have the same color. They can go in the dishwasher and in the microwave, and each one leaves in a box with a card that says who made it and on which day.',
            },
          ],
          accessory: thumbnail(1),
        },
        { type: 9, components: [{ type: 10, content: 'A medium one' }], accessory: thumbnail(3) },
        { type: 9, components: [{ type: 10, content: 'And a small one' }], accessory: thumbnail(4) },
      ],
    },
  ]);
  v2([
    { type: 10, content: 'Galleries of one, two and five, with a video and a hidden picture' },
    {
      type: 12,
      items: [{ media: { url: picture('One', '#7f7fd5', '#86a8e7', 1200, 500), width: 1200, height: 500 } }],
    },
    {
      type: 12,
      items: [
        { media: { url: clip, content_type: 'video/mp4', width: 480, height: 270 }, description: 'A video' },
        media('Hidden', '#43cea2', '#185a9d', { spoiler: true }),
      ],
    },
    {
      type: 12,
      items: [
        media('1', '#4facfe', '#2b5876'),
        media('2', '#ff9966', '#ff5e62'),
        media('3', '#43cea2', '#185a9d'),
        media('4', '#f6a560', '#d9534f'),
        media('5', '#7f7fd5', '#86a8e7'),
      ],
    },
  ]);

  section('Attachments and stickers', 'Pictures, video, sound and files');
  add(mia, 1, {
    content: 'Several pictures make a grid',
    attachments: [
      image('621', 'front.png', picture('Front', '#4facfe', '#2b5876')),
      image('622', 'side.png', picture('Side', '#ff9966', '#ff5e62')),
      image('623', 'back.png', picture('Back', '#43cea2', '#185a9d')),
    ],
  });
  add(mia, 1, {
    content: 'A picture behind a spoiler',
    attachments: [
      {
        ...image('624', 'SPOILER_surprise.png', 'https://cdn.discordapp.com/attachments/1/624/SPOILER_surprise.png'),
        flags: AttachmentFlags.IsSpoiler,
      },
    ],
  });
  const file = (id: string, filename: string, content_type: string, url: string, extra = {}) => ({
    id,
    filename,
    content_type,
    size: 48_200,
    url,
    proxy_url: url,
    ...extra,
  });
  add(mia, 1, {
    content: 'Files, each with the icon of its type',
    attachments: ['invoice.pdf', 'photos.zip', 'stock.xlsx', 'care-guide.docx', 'mug.sketch', 'firmware.bin'].map(
      (name, i) =>
        file(`64${i}`, name, 'application/octet-stream', `https://cdn.discordapp.com/attachments/1/64${i}/${name}`)
    ),
  });
  add(mia, 1, {
    content: 'Text files, with their first lines',
    attachments: Object.keys(TEXT_FILES).map((name, i) =>
      file(`65${i}`, name, 'text/plain', `https://cdn.discordapp.com/attachments/1/65${i}/${name}`, {
        size: Buffer.byteLength(TEXT_FILES[name]),
      })
    ),
  });
  add(mia, 1, {
    content: 'A video and a song',
    attachments: [
      file('625', 'unboxing.mp4', 'video/mp4', clip, { width: 480, height: 270 }),
      file('626', 'jingle.wav', 'audio/wav', kit.chime(3)),
    ],
  });
  add(mia, 1, { sticker_items: [{ id: '1427009000000000002', name: 'Thanks!', format_type: 1 }] });
  add(mia, 1, { sticker_items: [{ id: '1427009000000000003', name: 'Wave', format_type: 3 }] });

  section('Polls and threads', 'A poll still open, and a thread that started from a message');
  add(sam, 1, {
    poll: {
      question: { text: 'Which colours should we bring back?' },
      answers: [
        { answer_id: 1, poll_media: { text: 'Blue' } },
        { answer_id: 2, poll_media: { text: 'Green' } },
      ],
      expiry: '2026-10-20T14:00:00.000Z',
      allow_multiselect: true,
      layout_type: 1,
      results: {
        is_finalized: false,
        answer_counts: [
          { id: 1, count: 3, me_voted: false },
          { id: 2, count: 1, me_voted: false },
        ],
      },
    },
  });
  const wrapping = add(leo, 1, { content: 'Should we offer gift wrapping?', flags: MessageFlags.HasThread });

  section('System messages', 'What Discord itself writes in a channel');
  const system = (author: Author, type: number, data = {}) => add(author, 1, { type, ...data });
  const resultOf = (type: string, fields: Record<string, string>) => ({
    embeds: [{ type, fields: Object.entries(fields).map(([name, value]) => ({ name, value })) }],
  });
  const inThread = (author: Author, type: number, data = {}) => shown.push(post(thread, author, 1, { type, ...data }));
  system(nova, 7);
  inThread(leo, 1, { mentions: [mia] });
  inThread(leo, 2, { mentions: [mia] });
  const call = (participants: Author[], seconds: number) =>
    system(mia, 3, {
      call: {
        participants: participants.map(({ id }) => id),
        // the call starts a minute after the message before it, like every line here
        ended_timestamp: new Date(shown[shown.length - 1].createdTimestamp + (60 + seconds) * 1000).toISOString(),
      },
    });
  call([mia, leo], 900);
  call([mia], 20);
  system(sam, 4, { content: 'ticket-0042-solved' });
  system(sam, 5);
  system(nova, 8);
  system(nova, 9);
  system(nova, 10);
  system(nova, 11);
  system(sam, 12, { content: 'Acme Store #announcements' });
  system(mia, 24, resultOf('auto_moderation_message', { rule_name: 'Block invites', channel_id: channel.id }));
  system(mia, 25, {
    role_subscription_data: {
      role_subscription_listing_id: '1',
      tier_name: 'Mug Club',
      total_months_subscribed: 3,
      is_renewal: true,
    },
  });
  system(sam, 27, { content: 'Mug painting, live' });
  system(nova, 29);
  system(sam, 31, { content: 'Questions and answers' });
  system(sam, 28, { content: 'Mug painting, live' });
  system(sam, 36, { content: '2026-10-13T14:00:00.000Z' });
  system(sam, 37);
  system(sam, 38);
  system(sam, 39);
  system(
    sam,
    46,
    resultOf('poll_result', {
      poll_question_text: 'How was the support today?',
      victor_answer_text: 'Great',
      victor_answer_votes: '7',
      total_votes: '10',
    })
  );

  // the thread hangs from the message it started from, so it takes that message's id
  const wrappingThread = addChannel({
    id: wrapping.id,
    type: 11,
    name: 'Gift wrapping options',
    parent_id: channel.id,
    owner_id: leo.id,
    message_count: 2,
    member_count: 2,
    thread_metadata: { archived: false, auto_archive_duration: 1440, locked: false },
  }) as ThreadChannel;
  const replies = [
    post(wrappingThread, mia, 1, { content: 'Yes please! I buy them as presents.' }),
    post(wrappingThread, leo, 1, {
      content:
        'Then we start with two papers, blue and green, and we ask again after the holidays to see whether anyone wants a third one.',
    }),
  ];
  wrappingThread.lastMessageId = replies[1].id;
  // stands in for the API, as in the ticket's own thread
  wrappingThread.messages.fetch = (async () => new Collection([...replies].reverse().map((m) => [m.id, m]))) as any;

  return shown;
}
/* eslint-enable @typescript-eslint/no-explicit-any */
