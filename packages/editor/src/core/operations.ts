import {
  actionsOf,
  createKey,
  createPiece,
  findPiece,
  getPart,
  getText,
  locate,
  mapActions,
  replacePiece,
  setPart,
  walk,
  withSlot,
  type Location,
  type Piece,
  type Place,
} from './document.js';
import {
  adapt,
  allPlaces,
  canPlace,
  isBlank,
  isReplaceable,
  withNewKeys,
  type Allow,
  type Refusal,
} from './placement.js';
import { SLOTS } from './schema.js';

export type Result = { ok: true; root: Piece; key: string } | { ok: false; refusal: Refusal };

const refuse = (refusal: Refusal): Result => ({ ok: false, refusal });

/** Puts a new piece in the message, with the row or the gallery it needs around it. */
export function insertPiece(root: Piece, piece: Piece, place: Place, allow?: Allow): Result {
  const refusal = canPlace(root, piece, place, allow);
  if (refusal) return refuse(refusal);
  const fresh = withUniqueIds(root, piece);
  return { ok: true, root: put(root, fresh, place), key: fresh.key };
}

/** Moves a piece. What it leaves behind goes too when nothing is left in it, as an empty row. */
export function movePiece(root: Piece, key: string, place: Place, allow?: Allow): Result {
  const from = locate(root, key);
  if (!from) return refuse({ code: 'gone' });
  if (isWhereItIs(root, from, place)) return { ok: true, root, key };
  const refusal = canPlace(root, from.piece, place, allow);
  if (refusal) return refuse(refusal);

  // it holds the old place until the piece is in the new one, whose index would otherwise move
  const mark: Piece = { ...createPiece('unknown'), key: createKey() };
  const marked = replacePiece(root, key, () => mark);
  return { ok: true, root: takeOut(put(marked, from.piece, place), mark.key), key };
}

/** Whether a place is right before or right after the piece, so that going there changes nothing. */
function isWhereItIs(root: Piece, { piece, parent, slot, index }: Location, place: Place): boolean {
  if (place.parent === parent.key && place.slot === slot) return place.index === index || place.index === index + 1;
  // beside a row that only has this button, where it would get another row just like it
  const around = locate(root, parent.key);
  if (!around || parent.slots[slot].length > 1 || around.parent.key !== place.parent) return false;
  return adapt(piece, around.parent.kind, around.slot)?.kind === parent.kind && isWhereItIs(root, around, place);
}

export function removePiece(root: Piece, key: string): Piece {
  return takeOut(root, key);
}

/** A copy right after the piece. */
export function duplicatePiece(root: Piece, key: string, allow?: Allow): Result {
  const from = locate(root, key);
  if (!from) return refuse({ code: 'gone' });
  const place = { parent: from.parent.key, slot: from.slot, index: from.index + 1 };
  return insertPiece(root, withNewKeys(from.piece), place, allow);
}

// what Discord answers with next to an address is about the file that was there, and it would still be drawn
const TIED_TO_ADDRESS: Readonly<Record<string, readonly string[]>> = {
  icon_url: ['proxy_icon_url'],
  url: [
    ...['proxy_url', 'width', 'height', 'content_type', 'placeholder', 'placeholder_version'],
    ...['attachment_id', 'loading_state'],
  ],
};

function tiedTo(piece: Piece, part: string): string[] {
  const steps = part.split('.');
  const name = steps.pop()!;
  const beside = (TIED_TO_ADDRESS[name] ?? []).map((tied) => [...steps, tied].join('.'));
  const isFile = piece.kind === 'file' && part === 'file.url';
  return (isFile ? [...beside, 'name', 'size'] : beside).filter((tied) => getPart(piece, tied) !== undefined);
}

/** Changes a part of a piece, such as `label` or `author.name`; `undefined` takes the part out. */
export function updatePiece(root: Piece, key: string, part: string, value: unknown): Piece {
  return replacePiece(root, key, (piece) => {
    const stale = getPart(piece, part) === value ? [] : tiedTo(piece, part);
    const data = stale.reduce((rest, tied) => setPart(rest, tied, undefined), piece.data);
    return { ...piece, data: setPart(data, part, value) };
  });
}

/** Puts another piece in the place of one, as a button where the image of a section was. */
export function swapPiece(root: Piece, key: string, piece: Piece, allow?: Allow): Result {
  const from = locate(root, key);
  if (!from) return refuse({ code: 'gone' });
  const { parent, slot, index } = from;
  // without the old one, a list that was full has room again
  const rest = withoutPiece(root, key);
  const refusal = canPlace(rest, piece, { parent: parent.key, slot, index }, allow);
  if (refusal) return refuse(refusal);
  const fresh = withUniqueIds(rest, piece);
  return { ok: true, root: put(rest, fresh, { parent: parent.key, slot, index }), key: fresh.key };
}

/** The place a step up or down from where a piece is, through the pieces that can hold it. */
export function placeBeside(root: Piece, key: string, step: -1 | 1, allow?: Allow): Place | null {
  const from = locate(root, key);
  if (!from) return null;
  const places = [...allPlaces(root)];
  const own = places.findIndex(
    ({ parent, slot, index }) => parent === from.parent.key && slot === from.slot && index === from.index
  );
  const inside = new Set([...walk(from.piece)].map((piece) => piece.key));
  // the places inside the piece are between the one before it and the one after it
  let i = step < 0 ? own - 1 : own + 1;
  while (step > 0 && i < places.length && inside.has(places[i].parent)) i++;
  if (step > 0) i++;
  for (; i >= 0 && i < places.length; i += step) {
    const place = places[i];
    const parent = findPiece(root, place.parent)!;
    // an accessory is chosen, not passed through on the way
    if (SLOTS[parent.kind][place.slot].isSingle) continue;
    if (isWhereItIs(root, from, place)) continue;
    if (canPlace(root, from.piece, place, allow) === null) return place;
  }
  return null;
}

function put(root: Piece, piece: Piece, { parent, slot, index }: Place): Piece {
  return replacePiece(root, parent, (around) => {
    const pieces = around.slots[slot];
    const adapted = adapt(piece, around.kind, slot)!;
    if (isReplaceable(SLOTS[around.kind][slot], pieces)) return withSlot(around, slot, [adapted]);
    return withSlot(around, slot, [...pieces.slice(0, index), adapted, ...pieces.slice(index)]);
  });
}

/** Only the piece, whatever that leaves around it. */
function withoutPiece(root: Piece, key: string): Piece {
  const { parent, slot } = locate(root, key)!;
  return replacePiece(root, parent.key, (around) =>
    withSlot(
      around,
      slot,
      around.slots[slot].filter((piece) => piece.key !== key)
    )
  );
}

function takeOut(root: Piece, key: string): Piece {
  const from = locate(root, key);
  if (!from) return root;
  const { parent, slot } = from;
  const without = withoutPiece(root, key);
  if (parent.slots[slot].length - 1 >= SLOTS[parent.kind][slot].min) return without;
  if (parent.kind === 'section') return dissolve(without, parent.key);
  return takeOut(without, parent.key);
}

/** A section needs a text and an accessory. Without one of them, the other stays in the message by itself. */
function dissolve(root: Piece, key: string): Piece {
  const from = locate(root, key);
  if (!from) return root;
  const { piece, parent, slot, index } = from;
  const left = [...piece.slots.components, ...piece.slots.accessory.filter((accessory) => !isBlank(accessory))];
  const adapted = left.flatMap((inner) => adapt(inner, parent.kind, slot) ?? []);
  // the last thing in a list that needs one
  if (adapted.length === 0) return takeOut(root, key);
  const pieces = parent.slots[slot];
  return replacePiece(root, parent.key, (around) =>
    withSlot(around, slot, [...pieces.slice(0, index), ...adapted, ...pieces.slice(index + 1)])
  );
}

/** Discord refuses a message where two controls have the same `custom_id`. */
function withUniqueIds(root: Piece, piece: Piece): Piece {
  const taken = new Set([...walk(root)].flatMap(idsOf));
  const take = (id: string) => {
    const unique = uniqueId(id, taken);
    taken.add(unique);
    return unique;
  };
  const rename = (inner: Piece): Piece => {
    const slots = Object.fromEntries(Object.entries(inner.slots).map(([slot, pieces]) => [slot, pieces.map(rename)]));
    if (inner.kind === 'overflowMenu') {
      const { data } = mapActions(inner, (action) =>
        typeof action.custom_id === 'string' && action.custom_id
          ? setPart(action, 'custom_id', take(action.custom_id))
          : action
      );
      return { ...inner, slots, data };
    }
    const id = getText(inner, 'custom_id');
    return id ? { ...inner, slots, data: setPart(inner.data, 'custom_id', take(id)) } : { ...inner, slots };
  };
  return rename(piece);
}

/** Every `custom_id` of a piece, with the ones of its actions. */
function idsOf(piece: Piece): string[] {
  return [
    getText(piece, 'custom_id'),
    ...actionsOf(piece).map(({ path }) => getText(piece, `${path}.custom_id`)),
  ].filter((id) => id !== '');
}

/** A `custom_id` that nothing in the message has yet. */
export function freeId(root: Piece, name: string): string {
  return uniqueId(`${name}_1`, new Set([...walk(root)].flatMap(idsOf)));
}

function uniqueId(id: string, taken: ReadonlySet<string>): string {
  if (!taken.has(id)) return id;
  const base = id.replace(/_\d+$/, '').slice(0, 90);
  let number = 2;
  while (taken.has(`${base}_${number}`)) number++;
  return `${base}_${number}`;
}
