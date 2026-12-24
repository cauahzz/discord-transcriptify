import {
  actionsOf,
  countComponents,
  countKind,
  createKey,
  createPiece,
  findPiece,
  getPart,
  getText,
  locate,
  mapActions,
  walk,
  withoutNames,
  type Piece,
  type Place,
} from './document.js';
import { COMPONENT_TYPES, MAX_PIECES, SLOTS, type Kind, type SlotRule } from './schema.js';

/**
 * What someone may use, for a page that takes less than Discord does: `true` for any number, or how many. What is not
 * named is not allowed. Rows, galleries and the like come along with what goes in them.
 */
export type Allow = Partial<Record<Kind | 'content', boolean | number>>;

export type RefusalCode =
  /** this kind of piece never goes there */
  | 'notHere'
  /** the list has all it can hold */
  | 'full'
  /** a row has buttons or one menu of options, never both */
  | 'mixedRow'
  /** a piece inside itself */
  | 'insideItself'
  /** the message would have more components than Discord takes */
  | 'tooManyPieces'
  /** the page does not take this kind, or not one more of it */
  | 'notAllowed'
  | 'tooManyOfKind'
  /** the piece or the place is no longer there */
  | 'gone';

export type Refusal = { code: RefusalCode; limit?: number };

const isBlankText = (piece: Piece, ...parts: string[]) => parts.every((part) => getText(piece, part).trim() === '');

/** Whether nothing was written in a piece yet, so that taking it out loses nothing. */
export function isBlank(piece: Piece): boolean {
  if (piece.kind === 'thumbnail' || piece.kind === 'media') return isBlankText(piece, 'media.url', 'description');
  if (piece.kind === 'button') return isBlankText(piece, 'label', 'url', 'sku_id') && !getPart(piece, 'emoji');
  if (piece.kind === 'text') return isBlankText(piece, 'content');
  if (piece.kind === 'overflowMenu') {
    return actionsOf(piece).every(({ action, path }) => {
      const texts = ['label', 'url', 'description'].map((part) => `${path}.${part}`);
      return isBlankText(piece, ...texts) && !action.emoji;
    });
  }
  return false;
}

/** An image alone and an image of a gallery are the same thing under two names. */
function asKind(piece: Piece, kind: 'media' | 'thumbnail'): Piece {
  const data = withoutNames(piece.data, kind === 'media' ? ['type', 'id', 'size'] : ['type', 'id']);
  return {
    ...createPiece(kind, kind === 'thumbnail' ? { type: COMPONENT_TYPES.thumbnail, ...data } : data),
    key: piece.key,
  };
}

const CONTROLS: readonly Kind[] = ['button', 'select', 'overflowMenu'];

const rowOf = (piece: Piece) => createPiece('row', { type: COMPONENT_TYPES.row }, { components: [piece] });
const galleryOf = (piece: Piece) => createPiece('gallery', { type: COMPONENT_TYPES.gallery }, { items: [piece] });

const collapsibleOf = (piece: Piece) =>
  createPiece('collapsible', { type: COMPONENT_TYPES.collapsible }, { items: [piece] });

/** The piece as a list takes it: itself, under its other name, or with what it needs around it, such as a row. */
export function adapt(piece: Piece, parent: Kind, slot: string): Piece | null {
  const accepts = SLOTS[parent][slot]?.accepts ?? [];
  const { kind } = piece;
  if (accepts.includes(kind)) return piece;
  if (kind === 'unknown') return isLikeHome(piece, parent) ? piece : null;
  if (accepts.includes('row') && CONTROLS.includes(kind)) return rowOf(piece);
  if (accepts.includes('collapsible') && kind === 'collapsibleItem') return collapsibleOf(piece);
  if (kind === 'thumbnail' || kind === 'media') {
    if (accepts.includes('media')) return asKind(piece, 'media');
    if (accepts.includes('thumbnail')) return asKind(piece, 'thumbnail');
    if (accepts.includes('gallery')) return galleryOf(asKind(piece, 'media'));
  }
  return null;
}

function isLikeHome({ home }: Piece, parent: Kind): boolean {
  const isBlockList = (kind: Kind | undefined) =>
    kind === 'layout' || kind === 'container' || kind === 'collapsibleItem';
  return home === parent || (isBlockList(home) && isBlockList(parent));
}

/** What a list has to give up for the piece: a blank to fill, where only one fits. */
export function isReplaceable(rule: SlotRule, pieces: readonly Piece[]): boolean {
  return Boolean(rule.isSingle) && pieces.length === 1 && isBlank(pieces[0]);
}

/**
 * Why a piece cannot go somewhere, or null if it can. It asks only about what the move changes, so that a message
 * that came in with something wrong can still be put right.
 */
export function canPlace(root: Piece, piece: Piece, place: Place, allow?: Allow): Refusal | null {
  const parent = findPiece(root, place.parent);
  const rule = parent && SLOTS[parent.kind][place.slot];
  if (!parent || !rule) return { code: 'gone' };
  for (const inner of walk(piece)) if (inner.key === parent.key) return { code: 'insideItself' };

  const adapted = adapt(piece, parent.kind, place.slot);
  if (!adapted) return { code: 'notHere' };
  if (root.kind === 'message' && countKind(adapted, 'overflowMenu') > 0) return { code: 'notHere' };

  const others = parent.slots[place.slot].filter(({ key }) => key !== piece.key);
  if (parent.kind === 'row' && others.length > 0) {
    const hasMenu = (pieces: readonly Piece[]) => pieces.some(({ kind }) => kind === 'select');
    if (hasMenu(others) || hasMenu([adapted])) return { code: 'mixedRow' };
  }
  const isNewThere = others.length === parent.slots[place.slot].length;
  if (isNewThere && others.length >= rule.max && !isReplaceable(rule, others)) return { code: 'full', limit: rule.max };

  const current = locate(root, piece.key);
  const refusal = refusalOfAllow(root, piece, adapted, allow);
  if (refusal) return refusal;
  if (root.kind === 'layout') {
    const freed = current ? countComponents(piece) + (isLastInside(current.parent) ? 1 : 0) : 0;
    const replaced = isReplaceable(rule, others) ? 1 : 0;
    const added = countComponents(adapted) - freed - replaced;
    if (added > 0 && countComponents(root) + added > MAX_PIECES) return { code: 'tooManyPieces', limit: MAX_PIECES };
  }
  return null;
}

// taking out the last button of a row takes out the row, and so on
const isLastInside = ({ kind, slots }: Piece) =>
  (kind === 'row' && slots.components.length === 1) ||
  ((kind === 'gallery' || kind === 'collapsible') && slots.items.length === 1);

// allowed whenever one of these is, since Discord needs them around it
const FOLLOWS: Partial<Record<Kind, readonly Kind[]>> = {
  row: CONTROLS,
  media: ['gallery'],
  collapsibleItem: ['collapsible'],
};

/** Whether the page takes a kind at all. */
export function isAllowed(kind: Kind | 'content', allow: Allow | undefined): boolean {
  if (!allow) return true;
  if (allow[kind] !== undefined) return Boolean(allow[kind]);
  const reasons = kind === 'content' ? undefined : FOLLOWS[kind];
  // an embed that is allowed can have fields, unless it says otherwise
  if (kind === 'field') return Boolean(allow.embed);
  return Boolean(reasons?.some((reason) => allow[reason]));
}

function refusalOfAllow(root: Piece, piece: Piece, adapted: Piece, allow: Allow | undefined): Refusal | null {
  if (!allow) return null;
  for (const { kind } of walk(adapted)) {
    if (!isAllowed(kind, allow)) return { code: 'notAllowed' };
    const limit = allow[kind];
    if (typeof limit !== 'number') continue;
    const isMoved = findPiece(root, piece.key) !== undefined;
    const before = countKind(root, kind) - (isMoved ? countKind(piece, kind) : 0);
    if (before + countKind(adapted, kind) > limit) return { code: 'tooManyOfKind', limit };
  }
  return null;
}

/** Every place of the message, from top to bottom, whether something fits there or not. */
export function* allPlaces(root: Piece): Generator<Place> {
  for (const [slot, pieces] of Object.entries(root.slots)) {
    const { isSingle } = SLOTS[root.kind][slot];
    for (let index = 0; index <= pieces.length; index++) {
      if (!isSingle || index === 0) yield { parent: root.key, slot, index };
      if (index < pieces.length) yield* allPlaces(pieces[index]);
    }
  }
}

export function placesFor(root: Piece, piece: Piece, allow?: Allow): Place[] {
  return [...allPlaces(root)].filter((place) => canPlace(root, piece, place, allow) === null);
}

/** The same piece with new keys, for a copy. */
export function withNewKeys(piece: Piece): Piece {
  return {
    ...piece,
    key: createKey(),
    data: withoutNames(mapActions(piece, (action) => withoutNames(action, ['id'])).data, ['id']),
    slots: Object.fromEntries(Object.entries(piece.slots).map(([slot, pieces]) => [slot, pieces.map(withNewKeys)])),
  };
}
