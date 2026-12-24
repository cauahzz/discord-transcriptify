import { SLOTS, isComponent, type Kind } from './schema.js';

export type JsonObject = { [name: string]: unknown };

/**
 * A part of the message that can be moved. The whole message is one too, with everything else inside it. Never
 * changed in place: every operation gives a new one, which shares what did not change.
 */
export type Piece = {
  /** stays the same while the piece moves and changes; it is not in the JSON */
  key: string;
  kind: Kind;
  /** its JSON, without the pieces inside it */
  data: JsonObject;
  /** the pieces inside it, by the name of their list in the JSON */
  slots: Readonly<Record<string, readonly Piece[]>>;
  /** for a piece the editor does not know: what it was inside of, the only kind of place it is sure to fit */
  home?: Kind;
};

/** A place between two pieces: before the one that is now at `index`. */
export type Place = { parent: string; slot: string; index: number };

export type Location = { piece: Piece; parent: Piece; slot: string; index: number };

let count = 0;
export const createKey = () => `piece-${++count}`;

export function createPiece(kind: Kind, data: JsonObject = {}, slots: Record<string, Piece[]> = {}): Piece {
  const names = Object.keys(SLOTS[kind]);
  return {
    key: createKey(),
    kind,
    data,
    slots: Object.fromEntries(names.map((name) => [name, slots[name] ?? []])),
  };
}

/** The piece and everything inside it, in the order they are drawn. */
export function* walk(piece: Piece): Generator<Piece> {
  yield piece;
  for (const pieces of Object.values(piece.slots)) for (const inner of pieces) yield* walk(inner);
}

export function findPiece(root: Piece, key: string): Piece | undefined {
  for (const piece of walk(root)) if (piece.key === key) return piece;
  return undefined;
}

/** Where a piece is. Nothing for the message itself, which is not inside anything. */
export function locate(root: Piece, key: string): Location | undefined {
  for (const parent of walk(root)) {
    for (const [slot, pieces] of Object.entries(parent.slots)) {
      const index = pieces.findIndex((piece) => piece.key === key);
      if (index >= 0) return { piece: pieces[index], parent, slot, index };
    }
  }
  return undefined;
}

/** From the message down to the piece, both included. */
export function ancestry(root: Piece, key: string): Piece[] {
  if (root.key === key) return [root];
  for (const pieces of Object.values(root.slots)) {
    for (const inner of pieces) {
      const below = ancestry(inner, key);
      if (below.length > 0) return [root, ...below];
    }
  }
  return [];
}

/** The same tree with one piece changed. The rest of it stays the very same objects. */
export function replacePiece(root: Piece, key: string, change: (piece: Piece) => Piece): Piece {
  if (root.key === key) return change(root);
  for (const [slot, pieces] of Object.entries(root.slots)) {
    for (let i = 0; i < pieces.length; i++) {
      const changed = replacePiece(pieces[i], key, change);
      if (changed === pieces[i]) continue;
      return withSlot(root, slot, [...pieces.slice(0, i), changed, ...pieces.slice(i + 1)]);
    }
  }
  return root;
}

export function withSlot(piece: Piece, slot: string, pieces: readonly Piece[]): Piece {
  return { ...piece, slots: { ...piece.slots, [slot]: pieces } };
}

/** How many components Discord would count, the ones inside others too. */
export function countComponents(root: Piece): number {
  let total = 0;
  for (const piece of walk(root)) if (isComponent(piece.kind)) total += 1 + actionsOf(piece).length;
  return total;
}

export function countKind(root: Piece, kind: Kind): number {
  let total = 0;
  for (const piece of walk(root)) if (piece.kind === kind) total++;
  return total;
}

/** Whether a property is there and is the object's own: the JSON may be what anyone wrote. */
export function own(object: unknown, name: string): unknown {
  return typeof object === 'object' && object !== null && Object.prototype.hasOwnProperty.call(object, name)
    ? (object as JsonObject)[name]
    : undefined;
}

export function isObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function withoutNames(object: JsonObject, names: readonly string[]): JsonObject {
  return Object.fromEntries(Object.entries(object).filter(([name]) => !names.includes(name)));
}

/** A part of a piece, such as `label`, or `author.name` for one inside another. */
export function getPart(piece: Piece, part: string): unknown {
  return part.split('.').reduce<unknown>(own, piece.data);
}

export function getText(piece: Piece, part: string): string {
  const value = getPart(piece, part);
  return typeof value === 'string' ? value : '';
}

const listOf = (value: unknown): JsonObject[] =>
  Array.isArray(value) ? value.map((item) => (isObject(item) ? item : {})) : [];

export type MenuGroup = JsonObject & { components: JsonObject[] };

/** The groups of a menu of actions, each with its actions in `components`. */
export function groupsOf(menu: Piece): MenuGroup[] {
  if (menu.kind !== 'overflowMenu') return [];
  return listOf(getPart(menu, 'groups')).map((group) => ({ ...group, components: listOf(own(group, 'components')) }));
}

/** The actions of a menu, with the path each one has in it. */
export function actionsOf(menu: Piece): { action: JsonObject; path: string }[] {
  return groupsOf(menu).flatMap((group, i) =>
    group.components.map((action, j) => ({ action, path: `groups.${i}.components.${j}` }))
  );
}

/** The menu with its actions changed, or the very same piece when it is something else. */
export function mapActions(menu: Piece, change: (action: JsonObject) => JsonObject): Piece {
  if (menu.kind !== 'overflowMenu') return menu;
  const groups = groupsOf(menu).map((group) => ({ ...group, components: group.components.map(change) }));
  return { ...menu, data: { ...menu.data, groups } };
}

/** The same data with a part changed; `undefined` takes the part out. */
export function setPart(data: JsonObject, part: string, value: unknown): JsonObject {
  const [name, ...rest] = part.split('.');
  const inner = own(data, name);
  const next = rest.length > 0 ? setPart(isObject(inner) ? inner : {}, rest.join('.'), value) : value;
  const others = Object.entries(data).filter(([key]) => key !== name);
  // in the place it had, so that the JSON does not change its order while someone writes
  if (next === undefined) return Object.fromEntries(others);
  return Object.prototype.hasOwnProperty.call(data, name)
    ? Object.fromEntries(Object.entries(data).map(([key, old]) => [key, key === name ? next : old]))
    : Object.fromEntries([...others, [name, next]]);
}

/** Where each piece is in the JSON, such as `components.0.accessory`. */
export function pathOf(root: Piece, key: string): string | undefined {
  if (root.key === key) return '';
  for (const [slot, pieces] of Object.entries(root.slots)) {
    const isSingle = SLOTS[root.kind][slot]?.isSingle;
    for (let i = 0; i < pieces.length; i++) {
      const inner = pathOf(pieces[i], key);
      if (inner === undefined) continue;
      const step = isSingle ? slot : `${slot}.${i}`;
      return inner ? `${step}.${inner}` : step;
    }
  }
  return undefined;
}

/** The piece at a path of the JSON, and the part of it that the rest of the path names. */
export function resolvePath(root: Piece, path: string): { piece: Piece; part: string } {
  const steps = path === '' ? [] : path.split('.');
  let piece = root;
  let read = 0;
  while (read < steps.length) {
    const pieces = own(piece.slots, steps[read]) as readonly Piece[] | undefined;
    if (!pieces) break;
    const isSingle = SLOTS[piece.kind][steps[read]]?.isSingle;
    const next = isSingle ? pieces[0] : pieces[Number(steps[read + 1])];
    if (!next) break;
    piece = next;
    read += isSingle ? 1 : 2;
  }
  return { piece, part: steps.slice(read).join('.') };
}
