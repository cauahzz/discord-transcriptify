import {
  allPlaces,
  canPlace,
  linesOf,
  pathOf,
  SLOTS,
  walk,
  type Allow,
  type Box,
  type DropLine,
  type Piece,
  type Refusal,
} from '../core/index.js';

/** The element of a part of the message, by its path in the JSON. */
export function elementAt(stage: Element, path: string): Element | null {
  return stage.querySelector(`[data-dmsg-path="${path}"]`);
}

export function elementOf(stage: Element, root: Piece, key: string): Element | null {
  const path = pathOf(root, key);
  return path ? elementAt(stage, path) : null;
}

/** What scrolls around an element: a box of the page, or the page itself. */
export function scrollerOf(element: Element): Element {
  for (let around = element.parentElement; around; around = around.parentElement) {
    const { overflowY } = getComputedStyle(around);
    if (/auto|scroll/.test(overflowY) && around.scrollHeight > around.clientHeight) return around;
  }
  return document.scrollingElement ?? document.documentElement;
}

/** Where an element is inside another, which stays right while the page scrolls. */
export function boxOf(element: Element, stage: Element): Box {
  const box = element.getBoundingClientRect();
  const origin = stage.getBoundingClientRect();
  return {
    left: box.left - origin.left,
    top: box.top - origin.top,
    right: box.right - origin.left,
    bottom: box.bottom - origin.top,
  };
}

const lowerEdge = ({ left, right, bottom }: Box): Box => ({ left, right, top: bottom, bottom });

/** The room for a list that has nothing in it, which is not drawn. */
function emptyBox(stage: Element, root: Piece, parent: Piece, slot: string): Box | null {
  const blank = stage.querySelector('[data-dmed-empty]');
  if (parent === root) {
    if (blank) return boxOf(blank, stage);
    const body = stage.querySelector(
      slot === 'embeds' ? '.dmsg-message-body' : '.dmsg-message-accessories, .dmsg-message-body'
    );
    const last = slot === 'embeds' ? body : (stage.querySelector('.dmsg-message-accessories') ?? body);
    return last && lowerEdge(boxOf(last, stage));
  }
  const element = elementOf(stage, root, parent.key);
  if (!element) return null;
  if (parent.kind === 'collapsibleItem') {
    return boxOf(element.querySelector('.dmsg-collapsible-panel') ?? element, stage);
  }
  if (parent.kind !== 'embed') return boxOf(element, stage);
  // the fields go under the texts of the embed, and over its image
  const texts = element.querySelectorAll('.dmsg-embed-author, .dmsg-embed-title, .dmsg-embed-description');
  return lowerEdge(boxOf(texts[texts.length - 1] ?? element, stage));
}

const isBeside = (a: Box, b: Box) => a.top < b.bottom && b.top < a.bottom;

/** Every place of the message as a line on the screen. */
export function measureLines(stage: Element, root: Piece): DropLine[] {
  const pieces = new Map([...walk(root)].map((piece) => [piece.key, piece]));
  const lists = new Map<string, Box[]>();
  const lines: DropLine[] = [];
  for (const place of allPlaces(root)) {
    const id = `${place.parent} ${place.slot}`;
    let boxes = lists.get(id);
    if (!boxes) {
      boxes = measureList(stage, root, pieces.get(place.parent)!, place.slot);
      lists.set(id, boxes);
    }
    if (boxes[place.index]) lines.push({ place, box: boxes[place.index] });
  }
  return lines;
}

function measureList(stage: Element, root: Piece, parent: Piece, slot: string): Box[] {
  const boxes = parent.slots[slot].flatMap(({ key }) => {
    const element = elementOf(stage, root, key);
    return element ? [boxOf(element, stage)] : [];
  });
  // the message was not drawn yet as it is now
  if (boxes.length !== parent.slots[slot].length) return [];
  if (SLOTS[parent.kind][slot].isSingle) return boxes;
  if (boxes.length === 0) {
    const around = emptyBox(stage, root, parent, slot);
    return around ? [around] : [];
  }
  if (parent.kind === 'collapsible') {
    // an item ends right where what is in it does, and the two places would be the same line
    const around = boxOf(elementOf(stage, root, parent.key)!, stage);
    const last = boxes.length - 1;
    boxes[0] = { ...boxes[0], top: (boxes[0].top + around.top) / 2 };
    boxes[last] = { ...boxes[last], bottom: (boxes[last].bottom + around.bottom) / 2 };
  }
  const isRow =
    boxes.length > 1
      ? boxes.some((box, i) => i > 0 && isBeside(box, boxes[i - 1]))
      : parent.kind === 'row' || parent.kind === 'gallery';
  return linesOf(boxes, boxes[0], isRow ? 'row' : 'column');
}

export type MeasuredPlaces = { open: DropLine[]; closed: (DropLine & { refusal: Refusal })[] };

/** The places where a piece fits, and the others with the reason why it does not. */
export function measurePlaces(stage: Element, root: Piece, piece: Piece, allow: Allow | undefined): MeasuredPlaces {
  const open: DropLine[] = [];
  const closed: MeasuredPlaces['closed'] = [];
  for (const line of measureLines(stage, root)) {
    const refusal = canPlace(root, piece, line.place, allow);
    if (refusal) closed.push({ ...line, refusal });
    else open.push(line);
  }
  return { open, closed };
}

/** The text drawn in an element up to a point of the screen. */
export function textBefore(element: Element, x: number, y: number): string {
  const { ownerDocument: page } = element;
  // the first is the standard, and the second what Safari has
  const position = page.caretPositionFromPoint?.(x, y);
  const range = position ? null : page.caretRangeFromPoint?.(x, y);
  const node = position?.offsetNode ?? range?.startContainer;
  const offset = position?.offset ?? range?.startOffset ?? 0;
  if (!node || !element.contains(node)) return element.textContent ?? '';
  const before = page.createRange();
  before.setStart(element, 0);
  before.setEnd(node, offset);
  return before.toString();
}
