import {
  createPiece,
  getText,
  groupsOf,
  isObject,
  own,
  walk,
  withoutNames as without,
  type JsonObject,
  type Piece,
} from './document.js';
import { adapt } from './placement.js';
import {
  ACTION_STYLES,
  BUTTON_STYLES,
  COMPONENTS_V2,
  KIND_OF_TYPE,
  ROOT_KIND,
  SLOTS,
  type Kind,
  type Mode,
  type SlotRule,
} from './schema.js';
import { isDeeperThan, withKnownTypes } from './types.js';

export type ImportErrorCode =
  /** the text is not JSON */
  | 'notJson'
  /** it is JSON of something else */
  | 'notMessage';

export type Imported =
  | { ok: true; mode: Mode; drafts: Partial<Record<Mode, Piece>>; /** it had parts of both */ isMixed: boolean }
  | { ok: false; code: ImportErrorCode };

// far deeper than Discord goes, and far from where reading it would run out of stack
const MAX_DEPTH = 64;

const listOf = (value: unknown): JsonObject[] => (Array.isArray(value) ? value.filter(isObject) : []);

function readPiece(json: JsonObject, kind: Kind): Piece {
  const rules = Object.entries(SLOTS[kind]);
  const slots = rules.map(([slot, rule]) => [slot, readSlot(own(json, slot), slot, rule, kind)] as const);
  return createPiece(
    kind,
    without(
      json,
      rules.map(([slot]) => slot)
    ),
    Object.fromEntries(slots)
  );
}

function readSlot(value: unknown, slot: string, { isSingle }: SlotRule, home: Kind): Piece[] {
  const items = isSingle ? listOf([value]) : listOf(value);
  if (slot === 'embeds') return items.map((item) => readPiece(item, 'embed'));
  if (slot === 'fields') return items.map((item) => readPiece(item, 'field'));
  if (slot === 'items') return items.map((item) => readPiece(item, home === 'gallery' ? 'media' : 'collapsibleItem'));
  return items.map((item) => readComponent(item, home));
}

function readComponent(json: JsonObject, home: Kind): Piece {
  const kind = KIND_OF_TYPE[Number(own(json, 'type'))];
  return kind ? readPiece(json, kind) : { ...createPiece('unknown', json), home };
}

const MESSAGE_PARTS = ['content', 'embeds', 'components', 'flags', 'poll', 'attachments', 'sticker_ids'];
const EMBED_PARTS = ['title', 'description', 'fields', 'color', 'author', 'footer', 'image', 'thumbnail', 'timestamp'];
const hasAny = (json: JsonObject, names: string[]) => names.some((name) => own(json, name) !== undefined);
const isComponentJson = (json: JsonObject) => typeof own(json, 'type') === 'number';

/** The body of a message, from whatever part of one was given: itself, an embed, a component or a list of them. */
function bodyOf(json: unknown): JsonObject | null {
  if (Array.isArray(json)) {
    const items = listOf(json);
    if (items.length === 0) return null;
    if (items.every(isComponentJson)) return { components: items };
    return items.every((item) => hasAny(item, EMBED_PARTS)) ? { embeds: items } : null;
  }
  if (!isObject(json)) return null;
  if (isComponentJson(json) && !hasAny(json, ['content', 'embeds', 'flags'])) return { components: [json] };
  if (isComponentJson(json) && KIND_OF_TYPE[json.type as number] === 'text') return { components: [json] };
  if (hasAny(json, MESSAGE_PARTS)) return json;
  return hasAny(json, EMBED_PARTS) ? { embeds: [json] } : null;
}

// Discord turns these off in a message of Components V2
const CLASSIC_PARTS = ['content', 'embeds', 'poll', 'sticker_ids'];

const isFilled = (value: unknown) => (Array.isArray(value) ? value.length > 0 : Boolean(value));

/**
 * Opens the JSON of a message. Only a value of the wrong type is put right on the way in: anything else that Discord
 * would refuse is there to be seen and fixed, and what the editor does not know is kept as it came.
 * @param json - text, or what was already parsed
 * @param openMode - for what fits either message, as a row of buttons alone
 */
export function importMessage(json: unknown, openMode: Mode = 'components'): Imported {
  let parsed = json;
  if (typeof json === 'string') {
    try {
      parsed = JSON.parse(json);
    } catch {
      return { ok: false, code: 'notJson' };
    }
  }
  const found = isDeeperThan(parsed, MAX_DEPTH) ? null : bodyOf(parsed);
  if (!found) return { ok: false, code: 'notMessage' };
  const body = withKnownTypes(found);

  const flags = Number(own(body, 'flags')) || 0;
  const components = listOf(own(body, 'components'));
  const hasClassic = CLASSIC_PARTS.some((name) => isFilled(own(body, name)));
  const onlyControls = components.every((component) => [1, 2, 3, 5, 6, 7, 8].includes(Number(own(component, 'type'))));
  const hasOverflow = components.some((component) =>
    listOf(own(component, 'components')).some(
      (control) => KIND_OF_TYPE[Number(own(control, 'type'))] === 'overflowMenu'
    )
  );
  const isLayout =
    (flags & COMPONENTS_V2) !== 0 ||
    !onlyControls ||
    // Discord only takes them there, even in a row
    hasOverflow ||
    (!hasClassic && components.length > 0 && openMode === 'components');

  const rest = { ...without(body, ['flags']), ...(flags & ~COMPONENTS_V2 ? { flags: flags & ~COMPONENTS_V2 } : {}) };
  if (!isLayout) return { ok: true, mode: 'embeds', drafts: { embeds: readRoot(rest, 'embeds') }, isMixed: false };

  const layout = readRoot(without(rest, CLASSIC_PARTS), 'components');
  if (!hasClassic) return { ok: true, mode: 'components', drafts: { components: layout }, isMixed: false };
  const classic = Object.fromEntries(Object.entries(body).filter(([name]) => CLASSIC_PARTS.includes(name)));
  return {
    ok: true,
    mode: 'components',
    drafts: { components: layout, embeds: readRoot(classic, 'embeds') },
    isMixed: true,
  };
}

function readRoot(body: JsonObject, mode: Mode): Piece {
  const root = readPiece(body, ROOT_KIND[mode]);
  // someone who copied a button alone has it without its row
  const components = root.slots.components.map((piece) =>
    piece.kind === 'unknown' ? piece : (adapt(piece, root.kind, 'components') ?? piece)
  );
  return { ...root, slots: { ...root.slots, components } };
}

function writePiece(piece: Piece, write: (piece: Piece) => JsonObject): JsonObject {
  const lists = Object.entries(piece.slots).map(([slot, pieces]) => {
    const written = pieces.map(write);
    return [slot, SLOTS[piece.kind][slot].isSingle ? written[0] : written] as const;
  });
  return Object.fromEntries([...Object.entries(piece.data), ...lists.filter(([, list]) => list !== undefined)]);
}

function writeRoot(root: Piece, write: (piece: Piece) => JsonObject): JsonObject {
  const json = write(root);
  if (root.kind !== 'layout') return json;
  return { ...json, flags: (Number(json.flags) || 0) | COMPONENTS_V2 };
}

/** The message with its blanks, for the screen: every piece has in it the same path it has in the document. */
export function drawnMessage(root: Piece): JsonObject {
  const write = (piece: Piece): JsonObject => writePiece(piece, write);
  return writeRoot(root, write);
}

/** Takes out what was left blank, all the way down: `''`, null, and what has nothing else in it. */
function prune(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(prune).filter((item) => item !== undefined);
  if (isObject(value)) {
    const entries = Object.entries(value).flatMap(([name, inner]) => {
      const kept = prune(inner);
      return kept === undefined ? [] : [[name, kept] as const];
    });
    return entries.length > 0 ? Object.fromEntries(entries) : undefined;
  }
  return value === null || (typeof value === 'string' && value.trim() === '') ? undefined : value;
}

// without these, a piece that is still blank would no longer be one of its kind
const KEPT = new Set(['content', 'media', 'file', 'custom_id', 'url', 'name', 'value', 'options']);

function pruneData(piece: Piece): JsonObject {
  if (piece.kind === 'unknown') return piece.data;
  if (piece.kind === 'embed') return (prune(piece.data) as JsonObject | undefined) ?? {};
  const keepsAll = piece.kind === 'message' || piece.kind === 'layout';
  return Object.fromEntries(
    Object.entries(piece.data).flatMap(([name, value]) => {
      if (name === 'content' && keepsAll) return getText(piece, 'content').trim() === '' ? [] : [[name, value]];
      if (keepsAll) return [[name, value]];
      if (name === 'options' && Array.isArray(value))
        return [[name, value.map((option) => (isObject(option) ? pruneOption(option) : option))]];
      if (name === 'groups' && piece.kind === 'overflowMenu') return [[name, pruneGroups(piece)]];
      if (KEPT.has(name)) return [[name, value]];
      const kept = prune(value);
      return kept === undefined ? [] : [[name, kept]];
    })
  );
}

function pruneOption(option: JsonObject, needed = ['label', 'value']): JsonObject {
  return Object.fromEntries(
    Object.entries(option).filter(([name, value]) => needed.includes(name) || prune(value) !== undefined)
  );
}

function pruneGroups(menu: Piece): JsonObject[] {
  return groupsOf(menu).flatMap(({ components, ...group }) => {
    const actions = components.map((action) => {
      const kept = pruneOption(action, ['label', 'custom_id', 'url']);
      return without(kept, [Number(action.style) === ACTION_STYLES.link ? 'custom_id' : 'url']);
    });
    // one without actions has nothing to show, and Discord refuses it
    return actions.length > 0 ? [{ ...(prune(group) as JsonObject | undefined), components: actions }] : [];
  });
}

/** Each style of button takes its own parts, and Discord refuses one that has those of another. */
function pruneButton(data: JsonObject): JsonObject {
  const style = Number(data.style);
  if (style === BUTTON_STYLES.premium) return without(data, ['label', 'emoji', 'url', 'custom_id']);
  if (style === BUTTON_STYLES.link) return without(data, ['custom_id', 'sku_id']);
  return without(data, ['url', 'sku_id']);
}

/** The JSON to send, without what was left blank. */
export function exportMessage(root: Piece): JsonObject {
  const write = (piece: Piece): JsonObject => {
    const data = pruneData(piece);
    const json = writePiece({ ...piece, data: piece.kind === 'button' ? pruneButton(data) : data }, write);
    return piece.kind === 'embed' && piece.slots.fields.length === 0 ? without(json, ['fields']) : json;
  };
  const json = writeRoot(root, write);
  if (root.kind === 'layout') return json;
  const embeds = listOf(json.embeds).filter((embed) => Object.keys(embed).length > 0);
  const empty = [...(embeds.length ? [] : ['embeds']), ...(root.slots.components.length ? [] : ['components'])];
  return without({ ...json, embeds }, empty);
}

/** Whether a message has a text of its own, which one with embeds or buttons does not need. */
export function hasContent(root: Piece): boolean {
  return root.kind === 'message' && getText(root, 'content').trim() !== '';
}

/** Whether anything was put in a draft yet. */
export function isEmptyDraft(root: Piece): boolean {
  return [...walk(root)].length === 1 && !hasContent(root);
}
