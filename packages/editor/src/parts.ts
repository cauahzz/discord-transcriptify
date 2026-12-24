import { BUTTON_STYLES, getPart, getText, type Kind, type Mode, type NewKind, type Piece } from './core/index.js';

/** The texts that are written in the message itself. The rest of a piece is changed in its panel. */
const WRITTEN: Partial<Record<Kind, readonly string[]>> = {
  message: ['content'],
  text: ['content'],
  embed: ['title', 'description', 'author.name', 'footer.text'],
  field: ['name', 'value'],
  button: ['label'],
  collapsibleItem: ['label', 'description'],
};

const SINGLE_LINE = new Set(['title', 'author.name', 'name', 'label', 'collapsibleItem.description']);
const PLAIN = new Set(['author.name', 'footer.text', 'label', 'collapsibleItem.description']);
const isIn = (parts: ReadonlySet<string>, kind: Kind, part: string) => parts.has(part) || parts.has(`${kind}.${part}`);

export const isWritten = (kind: Kind, part: string | undefined): part is string =>
  part !== undefined && Boolean(WRITTEN[kind]?.includes(part));

/** Whether a text is of one line, where Enter ends it. */
export const isSingleLine = (kind: Kind, part: string) => isIn(SINGLE_LINE, kind, part);

/** Whether Discord reads markdown in it. */
export const hasMarkdown = (kind: Kind, part: string) => !isIn(PLAIN, kind, part);

/** The text to start writing in when someone asks for the piece and not for a part of it. */
export function mainPart(piece: Piece): string | undefined {
  if (piece.kind === 'message') return undefined;
  // its text comes from what it sells
  if (piece.kind === 'button' && Number(getPart(piece, 'style')) === BUTTON_STYLES.premium) return undefined;
  const parts = WRITTEN[piece.kind];
  const isThere = (part: string) => getPart(piece, part) !== undefined;
  return parts?.find((part) => getText(piece, part) !== '') ?? parts?.find(isThere) ?? parts?.[0];
}

/** What can be added to each kind of message, the most used first. */
export const PALETTE: Readonly<Record<Mode, readonly NewKind[]>> = {
  components: [
    ...(['text', 'section', 'gallery', 'button', 'select', 'overflowMenu'] as const),
    ...(['separator', 'container', 'collapsible', 'file'] as const),
  ],
  embeds: ['embed', 'field', 'button', 'select'],
};
