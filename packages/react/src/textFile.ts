import { formatBytes } from './attachments.js';

/** The start of a text file, as much of it as was loaded for its card. */
export type TextFileData = {
  text: string;
  /** Bytes of the file that `text` leaves out. */
  bytesLeft?: number;
};

/** Lines a card shows before it is expanded, and at most. */
const COLLAPSED_LINES = 6;
const MAX_LINES = 100;

/** A label and what goes in it. */
type Note = [name: string, values: Record<string, string | number>];

/** What the card shows of a file, with the notes the client puts on what is left out. */
export function previewOf({ text, bytesLeft = 0 }: TextFileData) {
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  const linesLeft = lines.length - MAX_LINES;
  let rest: Note | undefined;
  if (bytesLeft > 0) rest = ['sizeLeft', { size: formatBytes(bytesLeft) }];
  else if (linesLeft > 0) rest = [linesLeft === 1 ? 'lineLeft' : 'linesLeft', { count: linesLeft }];
  const expand: Note = [bytesLeft > 0 ? 'expandMoreLines' : 'expandLines', { count: lines.length }];

  return {
    text: lines.slice(0, MAX_LINES).join('\n'),
    rest,
    /** Names the button that expands the card, which a file that fits does not have. */
    expand: lines.length > COLLAPSED_LINES || bytesLeft > 0 ? expand : undefined,
  };
}
