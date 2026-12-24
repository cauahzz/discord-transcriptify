# Changelog

All notable changes to this package are listed here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/).

## [0.2.1] - 2026-12-24

### Changed

- Works with discord-message-react 0.3.0.

## [0.2.0] - 2026-12-24

### Added

- The components of December 2026: collapsibles, with their items written and moved in the message, and overflow menus,
  in a row or beside the text of a section, with their groups and actions in the panel.
- The size of a thumbnail, and whether it shrinks where there is little room.
- In `discord-message-editor/core`: the kinds `collapsible`, `collapsibleItem` and `overflowMenu`, `groupsOf`,
  `actionsOf` and `newAction` for what is in a menu, and the limits and numbers of the API for all of them.
- The label of a part can be of only one kind of piece, as in `parts['collapsibleItem.label']`.

### Changed

- The JSON of a collapsible or of an overflow menu, which was kept as it came, is now read and checked. A message with
  one of these menus always opens as Components V2, the only kind Discord takes them in.

### Fixed

- An identifier made for a button never repeats the one of another piece.
- The place of an image still to be chosen is no longer cut in a gallery on a narrow screen.

## [0.1.2] - 2026-12-23

### Fixed

- A file of `attachments` that a message with embeds does not name is no longer drawn on its own under the text, where it
  could not be chosen or taken out: after a change from Components V2, or once the image of an embed was removed.

## [0.1.1] - 2026-12-23

The code is the one of 0.1.0. This version is published by GitHub Actions, so npm shows the commit it was built
from.

## [0.1.0] - 2026-12-23

First version: messages with text and embeds, and with Components V2, written on the message itself, with a palette to
drag from, a panel for the rest, undo, JSON in and out, the limits of Discord, a keyboard and a touch screen, and
English and Brazilian Portuguese. `discord-message-editor/core` is the same without a screen.
