/** An image made here, so that nothing has to be loaded from anywhere. */
export function picture(width: number, height: number, from: string, to: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const V2 = 1 << 15;

/** The files that go with the messages, which point at them by their names. */
export const attachments = [
  {
    id: '1',
    filename: 'picture-1.png',
    size: 1000,
    content_type: 'image/png',
    width: 170,
    height: 170,
    url: picture(170, 170, '#35b8a6', '#1d4e89'),
  },
  {
    id: '2',
    filename: 'picture-2.png',
    size: 1000,
    content_type: 'image/png',
    width: 600,
    height: 400,
    url: picture(600, 400, '#f2a65a', '#772f1a'),
  },
  {
    id: '3',
    filename: 'picture-3.png',
    size: 1000,
    content_type: 'image/png',
    width: 600,
    height: 400,
    url: picture(600, 400, '#1d4e89', '#00b2ca'),
  },
  {
    id: '4',
    filename: 'picture-4.png',
    size: 1000,
    content_type: 'image/png',
    width: 800,
    height: 300,
    url: picture(800, 300, '#772f1a', '#f2a65a'),
  },
];

export const examples: Record<string, unknown> = {
  empty: { components: [], flags: V2 },
  /** what has a click of its own in Discord, and an image that is not there */
  live: {
    flags: V2,
    components: [
      {
        type: 10,
        content: 'See the [guide](https://example.com/guide), ||a secret|| and <@123>.\n```js\nlet a = 1;\n```',
      },
      { type: 12, items: [{ media: { url: 'data:image/png;base64,AAAA' }, spoiler: true }] },
      {
        type: 17,
        spoiler: true,
        components: [
          { type: 10, content: 'Hidden' },
          { type: 1, components: [{ type: 2, style: 5, label: 'Open', url: 'https://example.com' }] },
        ],
      },
    ],
  },
  components: {
    flags: V2,
    components: [
      { type: 10, content: '# Welcome to Harbor\nRead the **rules** before you post, and say hi in <#1>.' },
      {
        type: 17,
        accent_color: 0x35b8a6,
        components: [
          {
            type: 9,
            components: [
              { type: 10, content: '### Getting started' },
              { type: 10, content: 'Pick your roles and see the [guide](https://example.com/guide) for the rest.' },
            ],
            accessory: { type: 11, media: { url: 'attachment://picture-1.png' } },
          },
          { type: 14, divider: true, spacing: 1 },
          {
            type: 12,
            items: [
              { media: { url: 'attachment://picture-2.png' } },
              { media: { url: 'attachment://picture-3.png' } },
              { media: { url: '' } },
            ],
          },
          {
            type: 1,
            components: [
              { type: 2, style: 1, label: 'Choose roles', custom_id: 'roles' },
              { type: 2, style: 2, label: 'Rules', custom_id: 'rules' },
              { type: 2, style: 5, label: 'Website', url: 'https://example.com' },
            ],
          },
        ],
      },
      {
        type: 1,
        components: [
          {
            type: 3,
            custom_id: 'language',
            placeholder: 'Choose a language',
            options: [
              { label: 'English', value: 'en' },
              { label: 'Português', value: 'pt' },
            ],
          },
        ],
      },
    ],
  },
  /** the components of December 2026 */
  new: {
    flags: V2,
    components: [
      {
        type: 9,
        components: [{ type: 10, content: '# Help center\nThe questions we get the most, and where to go from here.' }],
        accessory: {
          type: 25,
          groups: [
            {
              label: 'This message',
              components: [
                { type: 26, style: 1, label: 'Edit', custom_id: 'edit', emoji: { name: '✏️' } },
                { type: 26, style: 1, label: 'Pin', description: 'Keeps it at the top', custom_id: 'pin' },
              ],
            },
            {
              components: [
                { type: 26, style: 3, label: 'Open the site', url: 'https://example.com' },
                { type: 26, style: 2, label: 'Delete', custom_id: 'delete' },
              ],
            },
          ],
        },
      },
      {
        type: 24,
        items: [
          {
            label: 'How do I join a team?',
            description: 'Teams have up to four people',
            expanded: true,
            components: [
              {
                type: 9,
                components: [{ type: 10, content: 'Pick one in the **sign up** channel and wait for its captain.' }],
                accessory: { type: 11, media: { url: 'attachment://picture-1.png' }, size: 4 },
              },
              {
                type: 1,
                components: [
                  { type: 2, style: 1, label: 'Sign up', custom_id: 'signup' },
                  {
                    type: 25,
                    groups: [{ components: [{ type: 26, style: 1, label: 'Leave my team', custom_id: 'leave' }] }],
                  },
                ],
              },
            ],
          },
          { label: 'When does it start?', components: [{ type: 10, content: 'Saturday, at 14:00.' }] },
        ],
      },
    ],
  },
  embeds: {
    content: 'The new schedule is out.',
    embeds: [
      {
        title: 'Weekend tournament',
        description: 'Sign up **before Friday**. Teams of up to four people.',
        url: 'https://example.com',
        color: 0xf2a65a,
        author: { name: 'Harbor Events' },
        fields: [
          { name: 'Starts', value: 'Saturday, 14:00', inline: true },
          { name: 'Where', value: 'Main stage', inline: true },
          { name: 'Prize', value: 'A role and a badge' },
        ],
        image: { url: 'attachment://picture-4.png' },
        thumbnail: { url: 'attachment://picture-1.png' },
        footer: { text: 'Harbor' },
        timestamp: '2026-12-20T18:00:00.000Z',
      },
    ],
    components: [{ type: 1, components: [{ type: 2, style: 3, label: 'Sign up', custom_id: 'signup' }] }],
  },
};

const piecesOf = (name: string) => (examples[name] as { components: unknown[] }).components;

/** what the page opens with: one of each */
examples.all = { flags: V2, components: [...piecesOf('components'), ...piecesOf('new')] };
