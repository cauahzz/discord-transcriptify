# discord-message-react

React components that draw Discord messages the way the client does, from the JSON of the API. They ask for nothing
over the network and do not need discord.js, so they work in a browser, on a server and in a static page.

They draw the messages of [discord-transcriptify](https://github.com/cauahzz/discord-transcriptify).

```shell
npm install discord-message-react
```

React 18 or 19.

## Usage

```tsx
import { Embed, Markdown } from 'discord-message-react';
import 'discord-message-react/styles.css';

export function Preview() {
  return (
    <>
      <Markdown content="**Hi** there, see `/help`" />
      <Embed embed={{ title: 'Order received', description: 'It ships tomorrow.', color: 0x5865f2 }} />
    </>
  );
}
```

`Embed` takes an embed as the API writes it, which is also what `EmbedBuilder#toJSON()` and `message.embeds[0].data` of
discord.js give.

A whole message, with its author, takes the JSON you would send:

```tsx
<Message
  message={{
    author: { id: '123456789012345678', username: 'shop', bot: true },
    content: 'Your order is ready.',
    components: [{ type: 1, components: [{ type: 2, style: 5, label: 'Track it', url: 'https://example.com' }] }],
  }}
/>
```

Both kinds of components work, the rows of buttons and menus and Components V2. A button that is not a link does
nothing, a menu opens to show its options or its actions, and so do the items of a collapsible.

| Component      | Props                                                                                      |
| -------------- | ------------------------------------------------------------------------------------------ |
| `Message`      | `message` as the API gives it, where only `author` is required; `isContinuation` groups it |
| `Attachments`  | `attachments`                                                                              |
| `Poll`         | `poll`                                                                                     |
| `Sticker`      | `sticker`                                                                                  |
| `Reactions`    | `reactions`: the `emoji` and the `count` of each                                           |
| `InviteCard`   | `code`, and `invite` as `GET /invites/{code}` gives it                                     |
| `Components`   | `components`, the `attachments` they point at, and `isV2`                                  |
| `Markdown`     | `content`, and `mode`: `message` _(default)_, `reply` or `title`, for how much it reads    |
| `Embed`        | `embed`                                                                                    |
| `Button`       | `component`                                                                                |
| `SelectMenu`   | `component`                                                                                |
| `OverflowMenu` | `component`                                                                                |
| `MediaGallery` | `items`, `attachments`                                                                     |
| `FileCard`     | `name`, `url`, `size` in bytes                                                             |
| `CodeBlock`    | `code`, `language`                                                                         |
| `Timestamp`    | `timestamp` in seconds, `format`                                                           |
| `Spoiler`      | `children`, and `isBlock` for anything that is not text                                    |

A message shows the one it answers, what it forwards, its poll, stickers, reactions and thread when the JSON has them.
The parts are there too, for a message that comes from somewhere else: `MessageFrame` is the author, the time and the
place of the rest, and `Reply`, `CommandLine`, `Forwarded`, `ThreadCard`, `VoiceMessage` and `TextFileCard` go in it.

A system message, such as someone joining, comes without its sentence in the API. `SystemMessage` draws the line, with
an `icon` and the sentence you write.

## Names and images

A message only has the ids of who it mentions. Give the names to a `DiscordProvider`, as plain data that a server can
make and hand to the browser:

```tsx
<DiscordProvider
  data={{
    users: { '123456789012345678': { name: 'Mia' } },
    roles: { '223456789012345678': { name: 'Staff', color: 0x2ecc71 } },
    channels: { '323456789012345678': { name: 'general', type: 0 } },
    media: { 'https://cdn.discordapp.com/…/photo.png': '/saved/photo.png' },
  }}
>
  <Markdown content="<@123456789012345678>" />
</DiscordProvider>
```

What is missing is drawn as the client draws who it does not know, `@unknown-user`. An address in `media` takes the
place of the one in the JSON, and `null` leaves the image out.

The data also takes `invites`, by code, for the cards of invite links, and `textFiles`, by address, with the start of
each text file. Without them, the link stays alone and the file has the card of any other.

`findReferences(message)` says what there is to look up: the `users`, `roles` and `channels` by id, the `media` with
their sizes, the `emojis` and the `invites`. It can be called on a server.

The provider also takes:

- `locale` and `timeZone` for the dates. Without them, a date is in those of whoever reads the page.
- `labels` to replace the words of the client, which are in English. `ptBR` has them in Brazilian Portuguese. See
  [Languages](#languages).
- `highlight` to color the code, below.

## Languages

In a page that React runs, give the provider the words and the dates of whoever reads it:

```tsx
import { ptBR } from 'discord-message-react';

<DiscordProvider labels={ptBR} locale="pt-BR">
  …
</DiscordProvider>;
```

For any other language, `labels` takes the names in `DEFAULT_LABELS`, and what is left out is in English. What is in
braces, as in `{count}`, is replaced and can go anywhere in the sentence.

A page made only on the server does not know who will read it. With `markLabels`, every text carries the name of its
label, and `labelScript` gives the script that writes them again in the language of the browser. It goes before
`browserScript`, which takes the dates from it:

```tsx
import { browserScript, DEFAULT_LABELS, DiscordProvider, labelScript, ptBR } from 'discord-message-react';

<script dangerouslySetInnerHTML={{ __html: labelScript({ en: DEFAULT_LABELS, pt: ptBR }) }} />
<script dangerouslySetInnerHTML={{ __html: browserScript }} />
<DiscordProvider markLabels>…</DiscordProvider>
```

The scripts of the page find the choice in `window.$discordLabels`, with `language`, `locale`, `labels` and
`write(name, values)`. `Label` and `useLabelAttributes` do the same for texts of your own.

## Colored code

The colors come from [highlight.js](https://highlightjs.org), which is only needed if you want them:

```tsx
import { highlight } from 'discord-message-react/highlight';

<DiscordProvider highlight={highlight}>…</DiscordProvider>;
```

With the server components of Next.js, this has to be in a file of your own that starts with `'use client'`: a function
cannot be handed from a server component to the browser.

Any function that takes the code and the language works, as long as the HTML it returns is escaped.

## Styles

Everything starts with `dmsg-`, so the stylesheet does not touch the rest of the page. The colors are variables:

```css
:root {
  --dmsg-surface: #1e1f22;
  --dmsg-link: #00a8fc;
}
```

The dark theme is the only one for now. The stylesheet is also exported as text, in `styles`, for a page that is built
as a string.

## An editor over the message

`EditingProvider` is for a page where someone changes the message by clicking on it. Inside it, each part has the place
it has in the JSON in `data-dmsg-path`, such as `components.0.accessory`; `renderText` draws each text, or something to
write in; `renderBlank` draws what has no image or content yet; and links and menus do nothing, so that a click is
yours. [discord-message-editor](https://github.com/cauahzz/discord-transcriptify/tree/main/packages/editor) is made
with it.

## Pages without React in the browser

A page that is only rendered on the server has no one to reveal a spoiler or to know the time zone of the reader. Put
`browserScript` in it:

```tsx
<script dangerouslySetInnerHTML={{ __html: browserScript }} />
```

A menu and the items of a collapsible open and close by themselves. `menuScript`, for any page, also closes a menu on a
click elsewhere or on Escape, and keeps the list of an overflow menu inside the page.

## Versions

Until 1.0, a minor version can change the components and their classes. The changes are in the
[changelog](https://github.com/cauahzz/discord-transcriptify/blob/main/packages/react/CHANGELOG.md).

## License

Apache-2.0. The first styles started from discord-components; see
[NOTICE](https://github.com/cauahzz/discord-transcriptify/blob/main/packages/react/NOTICE).
