# Changelog

All notable changes to this project are listed here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/).

## [Unreleased]

## [1.8.0] - 2026-12-24

### Added

- The page is in the language of the browser: English or Brazilian Portuguese, with the words Discord uses in each.
  Dates and the numbers in those texts follow the browser in any language.
- The option `locale` fixes the language, and `labels` changes texts or adds other languages.
- In a page in Portuguese, the filters of the search are `de:`, `tem:` and so on, and the ones in English work too.

### Changed

- Someone with a browser in Portuguese now sees the page in Portuguese. To keep it in English, with its dates and numbers,
  pass `locale: 'en'`.
- "Message could not be loaded" and "Click to see attachment" have no period at the end, as in the client.

### Fixed

- The search box of a direct message has the name of the person instead of "Direct Messages".

## [1.7.0] - 2026-12-24

### Added

- Collapsibles, with items that open on a click, also in the exported page. The search finds what is in a closed one,
  and its filters, the mentions and the embedded images count it.
- Overflow menus, in a row of buttons or beside the text of a section. They open to show their actions.
- The five sizes of a thumbnail.
- Embeds made of components, and a player for a link to a sound.

### Changed

- A long text in a section goes on under the thumbnail or the button beside it, as in the client now.
- A button is at least 60 pixels wide, as in the client.

## [1.6.0] - 2026-12-23

### Changed

- Every message is drawn by React components of our own, in the package
  [discord-message-react](https://github.com/cauahzz/discord-transcriptify/tree/main/packages/react), instead of
  the web components of discord-components. The page comes ready from the server: it loads no script from another
  site and can be read with scripts turned off, except for what is behind a spoiler.
- They were compared with the client again. Headings have its sizes and the space around them, quotes and small
  text their grey, code its colors, embeds their padding, and each kind of channel has its icon in a mention.
- The date in the footer of an embed is written in the language and the time zone of whoever reads the page, with
  today and yesterday by their name. Beside a name, a message of today only has the hour.
- A mention of a user, a role or a channel that no longer exists reads `@unknown-user`, `@unknown role` or
  `# unknown`, and not its code.
- A message gets a header of its own again when the first of its group is seven minutes old, and not the one before it.
- In a section, a line of text is in the middle of the button beside it, and the options chosen in advance in a menu
  that takes several are a chip each.
- In a container, small text and the lines of a paragraph have the smaller size the client gives them. A container
  is as wide as the widest component of its message, and a menu with a person, a role or a channel in it is two
  pixels taller.
- The list of a menu that is open in a container is no longer cut where the container ends.
- A hidden image, file or container is blurred under its label, as in the client, and not a plain block.
- Replies, polls, forwards, reactions, voice messages, system messages and the card of a thread have the sizes,
  icons and colors of the client. The winner of a poll that closed is green, and a reply is written in the color of
  the text and not in grey.
- The server tag is drawn with the message instead of by a script, and replies have it too.
- `hydrate` changes nothing any more, and is deprecated.
- Node 20 or newer is required. Node 18 has had no security fixes since April 2025; 1.5.1 still runs on it.

If you style or read the page from outside, the elements inside a message have new names: `.dmsg-embed` and not
`discord-embed`, `.dmsg-mention` and not `discord-mention`, `.dmsg-message` and not `discord-message`, and so on.

## [1.5.1] - 2026-12-22

### Changed

- The markdown is read by a parser of our own, published as
  [discord-message-markdown](https://www.npmjs.com/package/discord-message-markdown) for anyone to use. It
  replaces discord-markdown-parser and simple-markdown.
- A masked link whose text is itself an address is shown as it was typed, so it cannot hide where it leads.

### Fixed

- A crafted message could hold the process: a block of code that never closes, with thousands of line
  breaks, took up to sixteen seconds.
- A message of Components V2 is at most 600px wide, as in the client. A container with a gallery took the
  whole page.
- A number emoji, such as 1️⃣, after a text is an image.
- A heading right after a quote is a heading.
- The date styles `s` and `S` are dates.
- A joined emoji written without its variation selectors, such as a rainbow flag, is one image.

## [1.5.0] - 2026-12-22

### Added

- The message under the pointer has a bar that copies its text, its link or its id. `ui.messageActions`
  turns it off.
- A long transcript has the bar of the client that goes to the last messages. `ui.jumpToPresent` turns it
  off.
- A click on a name, an avatar, a mention or a row of the member list opens the card of that person, with
  their username, roles, dates and how much they wrote. The page carries that data for it;
  `ui.profileCards` turns both off.

### Changed

- The search works as it does in the client. Enter opens the results beside the messages, by pages and
  sorted by newest, oldest or most relevant, instead of stepping through matches marked in the page.
  The filters of the client are there too: `from:`, `in:`, `has:`, `mentions:`, `before:`, `during:`,
  `after:`, `between:`, `pinned:` and `authorType:`, with suggestions, a dialog with all of them and the
  last searches. Accents no longer matter, and a quoted phrase is searched as it is.
- The pinned messages are shown whole, with their images, embeds and reactions, instead of the start of
  their text. The last pinned comes first, and the ones of a thread are under its name.
- The member list opens beside the messages and groups the authors under the roles the server shows apart,
  with the app tag and the crown of the owner. It is sorted by name, no longer by number of messages, and
  stays open until its button is used again.
- The image preview is the media viewer of the client: the other images of the message are one arrow, one
  swipe or one click away, the image can be zoomed and dragged, and the page shows who sent it and when.
  It also opens the image in the browser, or saves it when it is embedded, copies its link and tells its
  name and size.
- On a narrow page the pins and the threads take the whole width, and no longer leave it on the left.
- With `ui.search` the page carries an index with the id, name, username and avatar of the authors and of
  the mentioned users, which the filters read.
- A message that is gone to, from a search, a pin or a reply, is lit in blue for a moment, as in the
  client. A long way is no longer scrolled through, and `prefers-reduced-motion` is respected.

### Fixed

- The image of an embed goes under the thumbnail and across the whole embed, instead of being squeezed into
  the column of the text, and has the size it has in the client.
- The preview of a page shows its image large, and the one of a video its picture with a play button that
  opens it, or a player when Discord serves the file. Both had a small thumbnail. The name of the site is
  shown too.
- A link to an image or a GIF is shown as the image alone, without a box around it.
- The title of an embed and the names of its fields show their bold text and their custom emojis, instead of
  the asterisks and the code of the emoji.
- A custom emoji whose name is a single character is drawn, instead of its code.
- A timestamp without a format (`<t:0>`) shows the date and the hour, no longer the hour alone.
- A wide image or video sent alone has its four corners rounded. The ones on the right were square.

## [1.4.0] - 2026-12-22

### Added

- Voice messages have the speed and mute buttons of the client, count down while they play, fill their
  waveform and can be sought by clicking on it. Audio files get the player of the client instead of the
  one of the browser. Both work with the keyboard and are part of `ui.voicePlayer`, and without it the
  native controls stay. Audio that can no longer be loaded says "Unavailable".
- A text file, such as `.txt`, `.log`, `.json` or `.js`, shows its first lines in its card, with a button
  for up to a hundred of them, as in the client. It is one download of at most 50 KB per file, for at
  most 100 files per transcript. `fetchTextFiles: false` downloads none, and `callbacks.resolveTextFile`
  replaces the download.
- A file has the icon of its type: archive, PDF, document, spreadsheet, After Effects, Illustrator and
  Sketch.

### Fixed

- The card of a thread always said "1m ago". It now says how long ago the last message was when the
  page is opened, as the client does, and the card under "started a thread" shows it too.
- Both thread cards have the colours and border of the client, mark an app with APP, and cut a long
  message short instead of growing past the card. A last message without text says "Click to see
  attachment" (or sticker, or voice message), an archived thread "There are no recent messages in
  this thread." and an empty one "There are no messages in this thread yet.", as in the client.
- The list of threads says how long ago each last message was, instead of its date.
- With `saveThreadMessages`, the card of a thread always shows the last saved message, and a search
  finds that message once instead of also in the message above it.
- A message with a thread always has its avatar and name, which the line to the thread starts from.
- The card of an invite shows the badge of a partnered and of a discoverable server, the games of the
  server, every trait instead of one row of them, and "Apply to Join" where members are reviewed. A
  long description fades out on its third line when the card would grow too tall, a game that is played
  a lot has its flame, and a server without a banner gets the main colour of
  its icon. The built-in lookup asks for the first five games of each server, one request per game and
  at most 100 per transcript.
- The traits of a server in an invite have their emoji, not only the custom ones.
- The time of a message follows the locale of the reader. It was always on a 12-hour clock, and with
  `hydrate` it was in the time zone of the server.
- An image or video that browsers cannot show, such as `.psd` or `.mkv`, is a file card instead of a
  broken picture or an empty player. `resolveImageSrc` is still called for such an image, which is
  shown if it comes back in a format browsers have.
- The search box no longer covers the other tools of the header on a narrow page or beside an open
  thread, where it shrinks instead of the name of the server. A channel name that does not fit ends in dots.
- The waveform of a voice message is as long as the message, with the bars of the client.
- Invite cards and embeds no longer make the page scroll sideways on a narrow screen.
- Emoji added to Unicode since 2022, such as 🩵 and 🫨, were broken images. Emoji now come from the
  maintained fork of Twemoji, on jsDelivr instead of cdnjs, with the drawings the client has.
- ♾️ was followed by a broken image, and 👁️‍🗨️ was drawn as two emoji.

## [1.3.0] - 2026-12-18

### Added

- `saveImages` also embeds avatars, custom emoji, server and role icons (the favicon included) and
  server tag badges, so a transcript keeps them after Discord's links expire. Each image is written
  once, however often it is shown. `saveImages: { assets: false }` leaves them as links. A
  `resolveImageSrc` of your own is not called for them.
- An invite link (`discord.gg/...`) gets the card the client shows under it: banner, icon, name, tag,
  member counts, description and a Join button, or the "Invalid Invite" card. It costs one request per
  invite, at most 100 per transcript. `fetchInvites: false` sends none, and `callbacks.resolveInvite`
  replaces the lookup.

### Fixed

- Lists are drawn as lists, with the bullets, numbers and nesting the client gives them, instead of as
  plain lines starting with a dash.
- An audio attachment shows its name, size and a player. It was invisible before.
- A separator outside a container shows its line, and text there has the size of a normal message.
- `<id:customize>`, `<id:browse>`, `<id:guide>` and `<id:linked-roles>` show the name and icon of the
  page they open. Only the form with a server id was recognised.

## [1.2.0] - 2026-12-18

### Added

- Premium buttons, with the brand colour, a shop icon and a "Shop" label, since the message carries
  only the SKU id. A button style the package does not know yet draws as a secondary button.
- User, role, mentionable and channel select menus show the values they start with, in the closed
  menu and in its list, drawn as the client draws them: an avatar, the role's shield in its colour
  or a channel's #, then the name, and as chips when the menu takes more than one value.
- A command response that carries only `interactionMetadata`, which Discord is moving to from the
  deprecated `interaction`, shows "used a command" with the user who ran it, named and coloured as
  the server member they are.
- System messages for calls (with their length, and missed calls), channel renames and icon changes,
  followed channels, AutoMod alerts, server subscriptions, Stage events and security incidents.
- A pin line ends with "See all pinned messages", which opens the pinned messages panel.

### Changed

- discord.js 14.19.2 or newer is required (the peer range was `^14.19.0`). In 14.19.0 and 14.19.1,
  discord.js throws on a Components V2 message with a thumbnail, gallery or file, which stopped the
  whole transcript.

### Fixed

- Link buttons and embed links follow the same scheme check as message links: a target that is not
  `http`, `https`, `mailto` or `discord` is left out, and the button loses its "open link" icon.
- A string select with a default option shows that option in the closed menu, as the client does,
  instead of its placeholder.
- A video in a Components V2 media gallery plays in place instead of showing as a broken image, and
  `saveImages` no longer drops it.
- Image galleries are laid out as the client measures them: a Components V2 gallery is up to 600px
  wide and an attachment gallery 550px, leading cells are never taller than 280px, the rest are
  square, a single image keeps its own shape, and a video is letterboxed instead of cropped.
- A reply that pings the author it answers shows their name with an @, as the client does.
- The card under a message with a thread tags an app as "APP", as the message header does, and when
  the thread's last message is only files it says "Click to see attachment" instead of nothing.
- System messages name their author by server nickname, like a message header does.
- System messages follow the client's wording: the welcome line is one of the 13 the client uses,
  picked the same way, and boosts say how many times and which level the server reached.
- A user mention shows the member's server nickname, as the client does.
- The first message inside an exported thread shows the text of the message the thread came from,
  instead of "started a thread:" with nothing after it.
- A reply to a message older than the export shows that message from the discord.js cache instead
  of "Message could not be loaded."; when it is not cached, the reply still names who was replied to.
- Adding someone to a thread or a group DM reads "X added Y to the thread" (or "group") instead of
  a server welcome, and removing or leaving is shown too.

### Removed

- The checkbox and radio group renderers. Discord only accepts these components in modals, so a
  message never carries them.

## [1.1.3] - 2026-11-23

### Changed

- The package ships only the compiled `dist` output, without the TypeScript sources and source maps.

### Fixed

- The thumbnail of a Components V2 section opens in the image preview, like the other images of a
  message.
- An animated WebP keeps all its frames when `saveImages` compresses or resizes it, instead of only
  the first one.
- Slash command mentions (`</name:id>`) and server navigation links (`<id:customize>`, `browse`,
  `guide`, `linked-roles`) appear in the message instead of being left out.
- Masked links (`[text](url)`) work in every message, not only in embeds and webhooks.
- A message the markdown parser fails on, such as one with `</:id>` and no command name, is shown as
  plain text instead of stopping the whole transcript.
- A link whose target is not `http`, `https`, `mailto` or `discord` is shown as text instead of a
  link that leads nowhere.

## [1.1.2] - 2026-11-19

### Changed

- Embedded images and voice messages are kept as bytes while the page is rendered and written into it
  at the end, instead of going through the renderer as base64. This also covers a `resolveImageSrc`
  or `resolveVoiceSrc` of your own that returns base64 data URLs. The file is byte for byte the same.
  With a 47 MB page, the peak went down by about a fifth and the memory kept afterwards by about a
  third. With `hydrate`, the peak went from about 2.4 GB to 0.5 GB, and the time from about 15
  seconds to 2.

### Fixed

- Without compression, an image whose server sends no content type keeps its URL instead of being
  embedded as `data:undefined`, and an embedded original carries only its media type, without
  parameters such as `charset`.

## [1.1.1] - 2026-11-18

### Changed

- `saveImages` downloads and processes two images at a time instead of four, which lowers the memory
  peak of a transcript with many images. `TranscriptImageDownloader` has the same new default. Pass
  `concurrency: 4` or `.withConcurrency(4)` to keep the old pace.
- `returnType: 'buffer'` and `'attachment'` no longer turn the page into a string and back, which kept
  two extra copies of it in memory. The file is byte for byte the same.

### Added

- [Memory in depth](./docs/memory.md), a guide to the memory a transcript uses and how to tune a host
  with little of it.

## [1.1.0] - 2026-10-16

### Changed

- discord.js 14.19 or newer is required (the peer range was `^14.0.0`). Components V2 only exist from
  14.19, and older versions rendered those messages without their components.

### Added

- `saveImages.webp` converts embedded images to WebP.
- `saveImages.sharpCache` and `TranscriptImageDownloader.withSharpCache()` turn off sharp's cache of
  decoded images. Calling `sharp.cache(false)` in your own code does not stick, because the copy of
  sharp the library imports turns the cache back on when it loads.
- Code blocks tagged `ansi` are rendered with the colours, bold and underline Discord supports.

### Fixed

- Transcripts no longer scroll sideways on a phone: select menus, file cards and the collapsed search
  fit the screen, and an open search takes the whole header.
- Role icons that are a unicode emoji are shown next to the author's name.
- The pinned and thread lists date entries in the reader's locale. Outside en-US the pinned list
  swapped day and month.
- A join message keeps the same welcome text every time the channel is exported.
- The image preview keeps keyboard focus inside it while open.

## [1.0.0] - 2026-10-13

First release.

[Unreleased]: https://github.com/cauahzz/discord-transcriptify/compare/v1.7.0...HEAD
[1.7.0]: https://github.com/cauahzz/discord-transcriptify/compare/v1.6.0...v1.7.0
[1.6.0]: https://github.com/cauahzz/discord-transcriptify/compare/v1.5.1...v1.6.0
[1.5.1]: https://github.com/cauahzz/discord-transcriptify/compare/v1.5.0...v1.5.1
[1.5.0]: https://github.com/cauahzz/discord-transcriptify/compare/v1.4.0...v1.5.0
[1.4.0]: https://github.com/cauahzz/discord-transcriptify/compare/v1.3.0...v1.4.0
[1.3.0]: https://github.com/cauahzz/discord-transcriptify/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/cauahzz/discord-transcriptify/compare/v1.1.3...v1.2.0
[1.1.3]: https://github.com/cauahzz/discord-transcriptify/compare/v1.1.2...v1.1.3
[1.1.2]: https://github.com/cauahzz/discord-transcriptify/compare/v1.1.1...v1.1.2
[1.1.1]: https://github.com/cauahzz/discord-transcriptify/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/cauahzz/discord-transcriptify/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/cauahzz/discord-transcriptify/releases/tag/v1.0.0
