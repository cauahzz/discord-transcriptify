# Changelog

All notable changes to this package are listed here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/).

## [0.3.0] - 2026-12-24

### Added

- `ptBR`, the words of the client in Brazilian Portuguese, and `DEFAULT_LABELS`, the ones in English.
- `markLabels` and `labelScript`, for a page made only on the server to be in the language of the browser.
- `Label` and `useLabelAttributes`, for texts of your own in the same languages.
- Labels for what was fixed in English: the invite card, the check of a verified app and the lines left of a text file.

### Changed

- The invite card writes the month a server was created in the language of the reader.
- `notLoaded` has no period at the end, as in the client.
- `browserScript` writes a date in the `locale` and the `timeZone` of the provider, where it has them, instead of always
  in the ones of the browser. The HTML says them in `data-dmsg-locale` and `data-dmsg-zone`.
- The word between a person and the command they used is in an element of its own.
- `appLabel` of an author is a `ReactNode`, and `DiscordLabels` has the names of the new labels. The provider still takes
  only the ones you give it.

### Fixed

- A text file with one line left says "1 line left".

## [0.2.0] - 2026-12-24

### Added

- The components of December 2026: collapsibles, overflow menus, in a row or beside a text, and the five sizes of a
  thumbnail.
- `OverflowMenu`, the label `moreActions` for its button, and `collapsibleItem` as a blank of `renderBlank`.
- Embeds made of components, and the player of a link to a sound.
- `findReferences` looks into collapsibles and embeds made of components.

### Changed

- A long text in a section goes on under what is beside it, as in the client now, instead of leaving the space empty.
  What is beside it is in an element of its own, `dmsg-accessory`, and `dmsg-section-text--button` is gone.
- A button is at least 60 pixels wide, as in the client.

## [0.1.1] - 2026-12-23

The code is the one of 0.1.0. This version is published by GitHub Actions, so npm shows the commit it was built
from.

## [0.1.0] - 2026-12-23

First version: a whole message, with its markdown, embeds, components, files, voice, poll, stickers, reactions, reply,
forward, thread and invites, each of them also on its own, and the lines the client writes about the channel.
`EditingProvider` lets an editor draw the texts and the blanks of a message in its own way, and find each part of it.
