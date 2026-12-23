import { ancestry, createPiece, findPiece, locate, type JsonObject, type Piece, type Place } from './document.js';
import { record, redo, seal, startHistory, undo, type History } from './history.js';
import { drawnMessage, exportMessage, importMessage, isEmptyDraft, type ImportErrorCode } from './json.js';
import {
  duplicatePiece,
  insertPiece,
  movePiece,
  placeBeside,
  removePiece,
  swapPiece,
  updatePiece,
  type Result,
} from './operations.js';
import { canPlace, placesFor, type Allow, type Refusal } from './placement.js';
import { findProblems, type Problem } from './problems.js';
import { ROOT_KIND, SLOTS, type Mode } from './schema.js';
import { newPieceFor, type NewKind } from './templates.js';

export type Selection = {
  key: string;
  /** the part of the piece it is about, such as `title` */
  part?: string;
  /** whether someone is writing in that part */
  isWriting?: boolean;
  /** where the cursor starts, or at the end */
  caret?: number;
};

export type EditorState = {
  mode: Mode;
  /** the message that is open, as a tree of pieces */
  root: Piece;
  selection: Selection | null;
  problems: readonly Problem[];
  canUndo: boolean;
  canRedo: boolean;
};

export type EditorOptions = {
  /** the message to start with, as JSON or as its text */
  value?: unknown;
  /** which kinds of message can be made; with only one, there is nothing to switch */
  modes?: readonly Mode[];
  allow?: Allow;
};

export type ImportResult =
  | {
      ok: true;
      /** it had parts of both kinds of message, and each went to its own */
      isMixed: boolean;
      /** it had parts of a kind this editor does not take, which are gone */
      isCut: boolean;
    }
  | { ok: false; code: ImportErrorCode | 'modeNotAllowed' };

export type Editor = {
  getState(): EditorState;
  subscribe(listener: () => void): () => void;
  readonly modes: readonly Mode[];
  readonly allow: Allow | undefined;

  /** the message to send, without what was left blank */
  toJSON(): JsonObject;
  /** the message as it is on the screen, blanks included */
  toDrawing(): JsonObject;

  select(selection: Selection | null): void;
  setMode(mode: Mode): void;
  /** opens a message in the place of the one of its kind */
  open(json: unknown): ImportResult;
  /** leaves the open message without anything in it */
  clear(): void;

  /** adds a piece at a place, or at the best one near what is selected */
  insert(piece: NewKind | Piece, place?: Place): Refusal | null;
  move(key: string, place: Place): Refusal | null;
  /** one place up or down, in and out of the pieces that can hold it; `false` when there is nowhere to go */
  moveBy(key: string, step: -1 | 1): boolean;
  /** puts a new piece in the place of one */
  swap(key: string, kind: NewKind): Refusal | null;
  duplicate(key: string): Refusal | null;
  remove(key: string): void;
  /**
   * Changes a part, such as `label` or `author.name`; `undefined` takes it out.
   * @param group - of a change that goes on, as someone typing: those of one group, one right after another, are undone
   * together
   */
  update(key: string, part: string, value: unknown, group?: string): void;
  /** makes one change of all that is done inside, to be undone at once and heard of once */
  batch(run: () => void): void;

  undo(): void;
  redo(): void;
};

/** The two messages are kept apart, and the history is of both, so that going from one to the other loses nothing. */
type Drafts = Readonly<{ mode: Mode; roots: Readonly<Record<Mode, Piece>> }>;

// how long someone stops for what comes next to be another step
const PAUSE = 1000;

const ALL_MODES: readonly Mode[] = ['components', 'embeds'];

const emptyRoot = (mode: Mode): Piece => createPiece(ROOT_KIND[mode], mode === 'embeds' ? { content: '' } : {});

/** The editor without a screen: what is in the message, what can be done to it, and who wants to know when it changes. */
export function createEditor({ value, modes: givenModes, allow }: EditorOptions = {}): Editor {
  const modes = givenModes?.length ? givenModes : ALL_MODES;
  const listeners = new Set<() => void>();
  let history: History<Drafts> = startHistory({
    mode: modes[0],
    roots: { embeds: emptyRoot('embeds'), components: emptyRoot('components') },
  });
  let selection: Selection | null = null;
  let state = describe();
  let batchTag: string | undefined;
  let batches = 0;
  let lastChange = 0;

  function describe(): EditorState {
    const { mode, roots } = history.present;
    return {
      mode,
      root: roots[mode],
      selection,
      problems: findProblems(roots[mode], allow),
      canUndo: history.past.length > 0,
      canRedo: history.future.length > 0,
    };
  }

  function publish() {
    const root = history.present.roots[history.present.mode];
    // it may have gone with an undo
    if (selection && !findPiece(root, selection.key)) selection = null;
    state = describe();
    if (batchTag === undefined) listeners.forEach((listener) => listener());
  }

  function step(next: Drafts, group?: string) {
    const now = Date.now();
    if (batchTag === undefined && now - lastChange > PAUSE) history = seal(history);
    lastChange = now;
    history = record(history, next, batchTag ?? group);
  }

  function change(root: Piece, group?: string) {
    const { mode, roots } = history.present;
    if (root !== roots[mode]) step({ mode, roots: { ...roots, [mode]: root } }, group);
  }

  function finish(result: Result): Refusal | null {
    if (!result.ok) return result.refusal;
    change(result.root);
    selection = { key: result.key };
    publish();
    return null;
  }

  function replace(json: unknown): ImportResult {
    const imported = importMessage(json, history.present.mode);
    if (!imported.ok) return imported;
    if (!modes.includes(imported.mode)) return { ok: false, code: 'modeNotAllowed' };
    const drafts = Object.fromEntries(
      Object.entries(imported.drafts).filter(([mode]) => modes.includes(mode as Mode))
    ) as typeof imported.drafts;
    step({ mode: imported.mode, roots: { ...history.present.roots, ...drafts } });
    selection = null;
    const isCut = Object.keys(drafts).length < Object.keys(imported.drafts).length;
    return { ok: true, isMixed: imported.isMixed && !isCut, isCut };
  }

  /** Inside what is selected, or right after it, or after what is around it, and only then anywhere. */
  function placeNear(piece: Piece): Place | null {
    const { root } = state;
    const path = selection ? ancestry(root, selection.key).reverse() : [root];
    for (const around of path) {
      for (const [slot, pieces] of Object.entries(around.slots)) {
        const inside = { parent: around.key, slot, index: pieces.length };
        if (!SLOTS[around.kind][slot].isSingle && canPlace(root, piece, inside, allow) === null) {
          const next = path[path.indexOf(around) - 1];
          const index = next ? pieces.indexOf(next) : -1;
          return index < 0 ? inside : { ...inside, index: index + 1 };
        }
      }
    }
    return placesFor(root, piece, allow).pop() ?? null;
  }

  if (value !== undefined && value !== null) {
    const result = replace(value);
    // nobody gets the answer of this one, and an empty editor alone would not say why
    if (!result.ok) console.warn(`discord-message-editor: could not open the message to start with (${result.code})`);
    // what it starts with is not something to undo
    history = startHistory(history.present);
    state = describe();
  }

  return {
    modes,
    allow,
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    toJSON: () => exportMessage(state.root),
    toDrawing: () => drawnMessage(state.root),

    select(next) {
      const isSame =
        next?.key === selection?.key &&
        next?.part === selection?.part &&
        Boolean(next?.isWriting) === Boolean(selection?.isWriting);
      if (isSame) return;
      selection = next;
      if (batchTag === undefined) history = seal(history);
      publish();
    },
    setMode(mode) {
      if (mode === history.present.mode || !modes.includes(mode)) return;
      step({ ...history.present, mode });
      selection = null;
      publish();
    },
    open(json) {
      const result = replace(json);
      if (result.ok) publish();
      return result;
    },
    clear() {
      if (isEmptyDraft(state.root)) return;
      change(emptyRoot(state.mode));
      selection = null;
      publish();
    },

    insert(kind, place) {
      const piece = typeof kind === 'string' ? newPieceFor(state.root, kind, allow) : kind;
      const target = place ?? placeNear(piece);
      if (target) return finish(insertPiece(state.root, piece, target, allow));
      // nowhere at all: a list that takes it says more than one that never would
      const { root } = state;
      const reasons = Object.entries(root.slots).map(([slot, { length }]) =>
        canPlace(root, piece, { parent: root.key, slot, index: length }, allow)
      );
      return reasons.find((reason) => reason && reason.code !== 'notHere') ?? { code: 'notHere' };
    },
    move: (key, place) => finish(movePiece(state.root, key, place, allow)),
    moveBy(key, step) {
      const place = placeBeside(state.root, key, step, allow);
      return place !== null && finish(movePiece(state.root, key, place, allow)) === null;
    },
    swap: (key, kind) => finish(swapPiece(state.root, key, newPieceFor(state.root, kind, allow), allow)),
    duplicate: (key) => finish(duplicatePiece(state.root, key, allow)),
    remove(key) {
      const from = locate(state.root, key);
      if (!from) return;
      const siblings = from.parent.slots[from.slot];
      const next = siblings[from.index + 1] ?? siblings[from.index - 1] ?? from.parent;
      change(removePiece(state.root, key));
      selection = next.key === state.root.key ? null : { key: next.key };
      publish();
    },
    update(key, part, next, group) {
      change(updatePiece(state.root, key, part, next), group === undefined ? undefined : `${key}:${group}`);
      publish();
    },
    batch(run) {
      if (batchTag !== undefined) return run();
      const before = state;
      batchTag = `batch ${++batches}`;
      try {
        run();
      } finally {
        batchTag = undefined;
        history = seal(history);
        if (state !== before) publish();
      }
    },

    undo() {
      history = undo(history);
      publish();
    },
    redo() {
      history = redo(history);
      publish();
    },
  };
}
