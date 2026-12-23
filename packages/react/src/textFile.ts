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

/** What the card shows of a file, with the notes the client puts on what is left out. */
export function previewOf({ text, bytesLeft = 0 }: TextFileData) {
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  const count = lines.length.toLocaleString('en-US');
  let rest: string | undefined;
  if (bytesLeft > 0) rest = `... (${formatBytes(bytesLeft)} left)`;
  else if (lines.length > MAX_LINES) rest = `... (${lines.length - MAX_LINES} lines left)`;

  return {
    text: lines.slice(0, MAX_LINES).join('\n'),
    rest,
    /** Names the button that expands the card, which a file that fits does not have. */
    expand:
      lines.length > COLLAPSED_LINES || bytesLeft > 0
        ? `Expand (${bytesLeft > 0 ? `more than ${count}` : count} lines)`
        : undefined,
  };
}
