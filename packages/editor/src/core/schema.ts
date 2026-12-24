/**
 * What Discord accepts, in one place: which pieces go inside which, how many, and how long each text can be. Read from
 * https://docs.discord.com/developers/components/reference and /resources/message.
 */

/** Which of the two messages Discord has: text with embeds, or Components V2. It takes one or the other. */
export type Mode = 'embeds' | 'components';

export type Kind =
  | 'message' // the whole of a message with embeds
  | 'layout' // the whole of a message of Components V2
  | 'embed'
  | 'field'
  | 'row'
  | 'button'
  | 'select'
  | 'overflowMenu'
  | 'section'
  | 'text'
  | 'thumbnail'
  | 'gallery'
  | 'media'
  | 'file'
  | 'separator'
  | 'container'
  | 'collapsible'
  | 'collapsibleItem'
  | 'unknown';

/** A list of pieces inside another, under the name it has in the JSON. */
export type SlotRule = {
  accepts: readonly Kind[];
  /** fewer than this and the piece around it has no reason to be */
  min: number;
  max: number;
  /** written in the JSON as the piece itself, not as a list of one */
  isSingle?: boolean;
};

const BLOCKS = ['row', 'text', 'section', 'gallery', 'file', 'separator'] as const;

export const MAX_PIECES = 40;

export const SLOTS: Record<Kind, Record<string, SlotRule>> = {
  message: {
    embeds: { accepts: ['embed'], min: 0, max: 10 },
    components: { accepts: ['row'], min: 0, max: 5 },
  },
  layout: { components: { accepts: [...BLOCKS, 'collapsible', 'container'], min: 0, max: MAX_PIECES } },
  container: { components: { accepts: [...BLOCKS, 'collapsible'], min: 0, max: MAX_PIECES } },
  collapsible: { items: { accepts: ['collapsibleItem'], min: 1, max: 10 } },
  collapsibleItem: { components: { accepts: BLOCKS, min: 0, max: MAX_PIECES } },
  section: {
    components: { accepts: ['text'], min: 1, max: 3 },
    accessory: { accepts: ['button', 'thumbnail', 'overflowMenu'], min: 1, max: 1, isSingle: true },
  },
  // five buttons and menus of actions, or a menu of options alone: `placement.ts` knows about the last one
  row: { components: { accepts: ['button', 'select', 'overflowMenu'], min: 1, max: 5 } },
  gallery: { items: { accepts: ['media'], min: 1, max: 10 } },
  embed: { fields: { accepts: ['field'], min: 0, max: 25 } },
  field: {},
  button: {},
  select: {},
  overflowMenu: {},
  text: {},
  thumbnail: {},
  media: {},
  file: {},
  separator: {},
  unknown: {},
};

/** The numbers of the API for what the editor knows. */
export const COMPONENT_TYPES = {
  row: 1,
  button: 2,
  stringSelect: 3,
  userSelect: 5,
  roleSelect: 6,
  mentionableSelect: 7,
  channelSelect: 8,
  section: 9,
  text: 10,
  thumbnail: 11,
  gallery: 12,
  file: 13,
  separator: 14,
  container: 17,
  collapsible: 24,
  overflowMenu: 25,
  menuAction: 26,
} as const;

export const KIND_OF_TYPE: Readonly<Partial<Record<number, Kind>>> = {
  1: 'row',
  2: 'button',
  3: 'select',
  5: 'select',
  6: 'select',
  7: 'select',
  8: 'select',
  9: 'section',
  10: 'text',
  11: 'thumbnail',
  12: 'gallery',
  13: 'file',
  14: 'separator',
  17: 'container',
  24: 'collapsible',
  25: 'overflowMenu',
};

export const BUTTON_STYLES = { primary: 1, secondary: 2, success: 3, danger: 4, link: 5, premium: 6 } as const;

export const ACTION_STYLES = { default: 1, danger: 2, link: 3 } as const;

/** By the number of the API. The first of each two shrinks where the message has little room. */
export const THUMBNAIL_SIZES = { largeResponsive: 0, large: 1, mediumResponsive: 2, medium: 3, small: 4 } as const;

export const COMPONENTS_V2 = 1 << 15;

/** Longest text of each part, by the path it has inside its piece. */
export const TEXT_LIMITS: Readonly<Partial<Record<Kind, Record<string, number>>>> = {
  message: { content: 2000 },
  embed: { title: 256, description: 4096, 'author.name': 256, 'footer.text': 2048 },
  field: { name: 256, value: 1024 },
  button: { label: 80, custom_id: 100, url: 512 },
  select: { custom_id: 100, placeholder: 150 },
  collapsibleItem: { label: 100, description: 100 },
  thumbnail: { description: 1024 },
  media: { description: 1024 },
};

export const OPTION_LIMITS = { count: 25, label: 100, value: 100, description: 100 } as const;

/** Of the actions of one menu, in all of its groups together. */
export const ACTION_LIMITS = { count: 8, label: 80, description: 100, custom_id: 100, url: 512, group: 80 } as const;

/** Of all the texts of a message of Components V2 together. */
export const MAX_LAYOUT_TEXT = 4000;
/** Of all the embeds of a message together. */
export const MAX_EMBED_TEXT = 6000;

export const ROOT_KIND: Readonly<Record<Mode, 'message' | 'layout'>> = { embeds: 'message', components: 'layout' };

const NOT_COMPONENTS: readonly Kind[] = ['message', 'layout', 'media', 'collapsibleItem', 'embed', 'field'];

/** The pieces Discord counts as components. The images of a gallery and the fields of an embed are not. */
export function isComponent(kind: Kind): boolean {
  return !NOT_COMPONENTS.includes(kind);
}
