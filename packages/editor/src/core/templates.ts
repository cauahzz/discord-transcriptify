import { createPiece, type Piece } from './document.js';
import { BUTTON_STYLES, COMPONENT_TYPES, type Kind } from './schema.js';

/** The kinds someone can add. The other two are the message itself and what the editor does not know. */
export type NewKind = Exclude<Kind, 'message' | 'layout' | 'unknown'>;

/**
 * A new piece of each kind, with what it needs to be complete once filled. An empty text is a part that is there and
 * still to be written, which the editor shows as a blank to fill; a part that is not there is not shown.
 */
const TEMPLATES: Record<NewKind, () => Piece> = {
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
      options: [{ label: 'Option 1', value: 'option_1' }],
    }),
  section: () =>
    createPiece(
      'section',
      { type: COMPONENT_TYPES.section },
      { components: [newPiece('text')], accessory: [newPiece('thumbnail')] }
    ),
  text: () => createPiece('text', { type: COMPONENT_TYPES.text, content: '' }),
  thumbnail: () => createPiece('thumbnail', { type: COMPONENT_TYPES.thumbnail, media: { url: '' } }),
  gallery: () => createPiece('gallery', { type: COMPONENT_TYPES.gallery }, { items: [newPiece('media')] }),
  media: () => createPiece('media', { media: { url: '' } }),
  file: () => createPiece('file', { type: COMPONENT_TYPES.file, file: { url: 'attachment://' } }),
  separator: () => createPiece('separator', { type: COMPONENT_TYPES.separator, divider: true, spacing: 1 }),
  container: () => createPiece('container', { type: COMPONENT_TYPES.container }, { components: [newPiece('text')] }),
};

export function newPiece(kind: NewKind): Piece {
  return TEMPLATES[kind]();
}
