import { countKind, createPiece, type JsonObject, type Piece } from './document.js';
import { isAllowed, type Allow } from './placement.js';
import { ACTION_STYLES, BUTTON_STYLES, COMPONENT_TYPES, type Kind } from './schema.js';

/** The kinds someone can add. The other two are the message itself and what the editor does not know. */
export type NewKind = Exclude<Kind, 'message' | 'layout' | 'unknown'>;

/**
 * A new piece of each kind, with what it needs to be complete once filled. An empty text is a part that is there and
 * still to be written, which the editor shows as a blank to fill; a part that is not there is not shown.
 */
const TEMPLATES: Record<NewKind, (can: (kind: NewKind) => boolean) => Piece> = {
  embed: () => createPiece('embed', { title: '', description: '' }),
  field: () => createPiece('field', { name: '', value: '' }),
  row: () => createPiece('row', { type: COMPONENT_TYPES.row }, { components: [newPiece('button')] }),
  button: () =>
    createPiece('button', {
      type: COMPONENT_TYPES.button,
      style: BUTTON_STYLES.primary,
      label: '',
      custom_id: 'button',
    }),
  select: () =>
    createPiece('select', {
      type: COMPONENT_TYPES.stringSelect,
      custom_id: 'menu',
      options: [{ label: '', value: 'option_1' }],
    }),
  overflowMenu: () =>
    createPiece('overflowMenu', {
      type: COMPONENT_TYPES.overflowMenu,
      groups: [{ components: [newAction('action')] }],
    }),
  section: (can) =>
    createPiece(
      'section',
      { type: COMPONENT_TYPES.section },
      {
        components: [newPiece('text')],
        accessory: [newPiece(can('thumbnail') || !can('button') ? 'thumbnail' : 'button')],
      }
    ),
  text: () => createPiece('text', { type: COMPONENT_TYPES.text, content: '' }),
  thumbnail: () => createPiece('thumbnail', { type: COMPONENT_TYPES.thumbnail, media: { url: '' } }),
  gallery: () => createPiece('gallery', { type: COMPONENT_TYPES.gallery }, { items: [newPiece('media')] }),
  media: () => createPiece('media', { media: { url: '' } }),
  file: () => createPiece('file', { type: COMPONENT_TYPES.file, file: { url: 'attachment://' } }),
  separator: () => createPiece('separator', { type: COMPONENT_TYPES.separator, divider: true, spacing: 1 }),
  container: (can) =>
    createPiece(
      'container',
      { type: COMPONENT_TYPES.container },
      { components: can('text') ? [newPiece('text')] : [] }
    ),
  collapsible: (can) =>
    createPiece('collapsible', { type: COMPONENT_TYPES.collapsible }, { items: [newPiece('collapsibleItem', can)] }),
  collapsibleItem: (can) =>
    createPiece('collapsibleItem', { label: '' }, { components: can('text') ? [newPiece('text')] : [] }),
};

/** An action of a menu, which is not a piece: it is only seen, and changed, in the menu. */
export function newAction(custom_id: string): JsonObject {
  return { type: COMPONENT_TYPES.menuAction, style: ACTION_STYLES.default, label: '', custom_id };
}

/** @param can - which kinds the pieces inside it may be of */
export function newPiece(kind: NewKind, can: (kind: NewKind) => boolean = () => true): Piece {
  return TEMPLATES[kind](can);
}

/** A new piece for a message, with only what the page still takes in it. */
export function newPieceFor(root: Piece, kind: NewKind, allow?: Allow): Piece {
  return newPiece(kind, (inner) => {
    const limit = allow?.[inner];
    return isAllowed(inner, allow) && (typeof limit !== 'number' || countKind(root, inner) < limit);
  });
}
