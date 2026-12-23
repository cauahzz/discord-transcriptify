import type { Place } from './document.js';

export type Point = { x: number; y: number };
export type Box = { left: number; top: number; right: number; bottom: number };

/** Where a place is on the screen: a line between two pieces, or a whole box for a place that is an empty box. */
export type DropLine = { place: Place; box: Box };

export type Direction = 'column' | 'row';

/**
 * The line of each place of a list: before the first piece, between every two, and after the last.
 * @param boxes - of the pieces, in order
 * @param around - of what holds them
 * @param direction - `row` for pieces side by side, which may take more than one line
 */
export function linesOf(boxes: Box[], around: Box, direction: Direction): Box[] {
  if (boxes.length === 0) return [around];
  return Array.from({ length: boxes.length + 1 }, (_, i) => {
    const before = boxes[i - 1];
    const after = boxes[i];
    if (direction === 'column') {
      const y = before && after ? (before.bottom + after.top) / 2 : before ? before.bottom : after.top;
      const near = after ?? before;
      return { left: near.left, right: Math.max(near.right, before?.right ?? 0), top: y, bottom: y };
    }
    const isSameLine = before && after && after.top < before.bottom && before.top < after.bottom;
    const x = isSameLine ? (before.right + after.left) / 2 : after ? after.left : before.right;
    // the end of a line and the start of the next are the same place, drawn where the next piece is
    const { top, bottom } = after ?? before;
    return { left: x, right: x, top, bottom };
  });
}

/** How far a point is from a box; nothing inside it. */
export function distanceTo({ x, y }: Point, { left, top, right, bottom }: Box): number {
  return Math.hypot(Math.max(left - x, 0, x - right), Math.max(top - y, 0, y - bottom));
}

/** The nearest line, within reach. Of two at the same distance, the shortest: it is the more precise of them. */
export function nearestLine(lines: readonly DropLine[], point: Point, reach = Infinity): DropLine | null {
  let nearest: DropLine | null = null;
  let shortest = reach;
  const size = ({ box }: DropLine) => box.right - box.left + (box.bottom - box.top);
  for (const line of lines) {
    const distance = distanceTo(point, line.box);
    if (distance > shortest || (distance === shortest && nearest && size(line) >= size(nearest))) continue;
    nearest = line;
    shortest = distance;
  }
  return nearest;
}
