# Changelog

All notable changes to this package are listed here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/).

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
