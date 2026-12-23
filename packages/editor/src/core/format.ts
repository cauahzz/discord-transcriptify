export const FORMATS = [
  'bold',
  'italic',
  'underline',
  'strikethrough',
  'spoiler',
  'code',
  'link',
  'heading',
  'list',
  'quote',
] as const;

export type Format = (typeof FORMATS)[number];

/** A text and what is selected in it. */
export type Edited = { value: string; start: number; end: number };

const MARKS: Partial<Record<Format, string>> = {
  bold: '**',
  italic: '*',
  underline: '__',
  strikethrough: '~~',
  spoiler: '||',
  code: '`',
};

/** Writes the marks of a format around what is selected, or takes them out if they are there. */
export function applyFormat(edited: Edited, format: Format): Edited {
  if (format === 'heading') return changeLines(edited, nextHeading);
  if (format === 'list') return togglePrefix(edited, '- ');
  if (format === 'quote') return togglePrefix(edited, '> ');
  if (format === 'link') return addLink(edited);
  const { value, start, end } = edited;
  if (format === 'code' && value.slice(start, end).includes('\n')) return wrap(edited, '```\n', '\n```');
  return toggleMark(edited, MARKS[format]!);
}

/** A mark next to a space is not read as one, so the spaces stay outside. */
function trimmed({ value, start, end }: Edited): Edited {
  while (start < end && /\s/.test(value[start])) start++;
  while (end > start && /\s/.test(value[end - 1])) end--;
  return { value, start, end };
}

function toggleMark(edited: Edited, mark: string): Edited {
  const { value, start, end } = trimmed(edited);
  const selected = value.slice(start, end);
  const { length } = mark;

  if (hasMark(value.slice(0, start), value.slice(end), mark)) {
    const without = value.slice(0, start - length) + selected + value.slice(end + length);
    return { value: without, start: start - length, end: end - length };
  }
  const inside = selected.slice(length, -length || undefined);
  if (selected.length > length * 2 && hasMark(selected.slice(0, length), selected.slice(-length), mark, inside)) {
    return { value: value.slice(0, start) + inside + value.slice(end), start, end: start + inside.length };
  }
  return wrap({ value, start, end }, mark, mark);
}

/** Whether a text ends and the next begins with the mark. One `*` of two is bold, and not italic. */
function hasMark(before: string, after: string, mark: string, inside = ''): boolean {
  if (!before.endsWith(mark) || !after.startsWith(mark)) return false;
  if (mark !== '*') return true;
  const count = (/\*+$/.exec(before)?.[0].length ?? 0) + (/^\*+/.exec(inside)?.[0].length ?? 0);
  return count % 2 === 1;
}

function wrap({ value, start, end }: Edited, before: string, after: string): Edited {
  return {
    value: value.slice(0, start) + before + value.slice(start, end) + after + value.slice(end),
    start: start + before.length,
    end: end + before.length,
  };
}

const ADDRESS = 'https://';

/** Leaves selected what is still to be written: the address, or the text when the address is what was selected. */
function addLink(edited: Edited): Edited {
  const { value, start, end } = trimmed(edited);
  const selected = value.slice(start, end);
  const isAddress = /^https?:\/\/\S+$/.test(selected);
  const label = isAddress ? '' : selected;
  const address = isAddress ? selected : ADDRESS;
  const link = `[${label}](${address})`;
  const from = isAddress || !label ? start + 1 : start + label.length + 3;
  return {
    value: value.slice(0, start) + link + value.slice(end),
    start: from,
    end: isAddress || !label ? from : from + address.length,
  };
}

function changeLines({ value, start, end }: Edited, change: (lines: string[]) => string[]): Edited {
  const from = value.lastIndexOf('\n', start - 1) + 1;
  const next = value.indexOf('\n', end);
  const to = next < 0 ? value.length : next;
  const lines = value.slice(from, to).split('\n');
  const changed = change(lines);
  const text = changed.join('\n');
  const shift = changed[0].length - lines[0].length;
  return {
    value: value.slice(0, from) + text + value.slice(to),
    start: Math.max(from, start + shift),
    end: Math.max(from, end + text.length - (to - from)),
  };
}

const togglePrefix = (edited: Edited, prefix: string): Edited =>
  changeLines(edited, (lines) =>
    lines.every((line) => line.startsWith(prefix))
      ? lines.map((line) => line.slice(prefix.length))
      : lines.map((line) => (line.startsWith(prefix) ? line : prefix + line))
  );

/** From a text to the largest heading, down to the smallest, and back to a text. */
function nextHeading(lines: string[]): string[] {
  const level = /^(#{1,3}) /.exec(lines[0])?.[1].length ?? 0;
  const mark = level === 3 ? '' : `${'#'.repeat(level + 1)} `;
  return lines.map((line) => mark + line.replace(/^#{1,3} /, ''));
}
