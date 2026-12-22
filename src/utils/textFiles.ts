import type { Attachment, Awaitable, Message } from 'discord.js';

/** The start of a text file, as much of it as the client loads for its card. */
export type TextFileData = {
  text: string;
  /** Bytes of the file that `text` leaves out. */
  bytesLeft?: number;
};

/**
 * Loads the start of a text file, which its card shows.
 *
 * `null` and `undefined` indicate to show the card of any other file.
 */
export type ResolveTextFileCallback = (
  attachment: Attachment,
  message: Message
) => Awaitable<TextFileData | null | undefined>;

/** Lines a card shows before it is expanded, and at most. */
const COLLAPSED_LINES = 6;
const MAX_LINES = 100;

const TEXT_TYPE = /^text\/|^application\/(?:.+\+)?(?:json|xml|javascript|x-javascript|x-sh|x-yaml|yaml|toml|sql)$/;

// Discord sends some of these with the type of another format, such as MPEG video for .ts, or with none
const TEXT_EXTENSIONS = new Set(
  (
    'txt log md csv tsv json jsonc xml yml yaml toml ini cfg conf env properties html htm css scss sass less ' +
    'js mjs cjs jsx ts mts cts tsx vue svelte py rb php pl lua sh bash zsh fish bat cmd ps1 c h cc cpp hpp cs java ' +
    'kt kts go rs swift dart r sql graphql diff patch tex'
  ).split(' ')
);

export const extensionOf = (name: string | null | undefined) => /\.([^.]+)$/.exec(name ?? '')?.[1].toLowerCase() ?? '';

export function isTextFile({ name, contentType }: { name: string | null; contentType: string | null }) {
  const type = contentType?.split(';')[0].trim().toLowerCase() ?? '';
  return TEXT_TYPE.test(type) || TEXT_EXTENSIONS.has(extensionOf(name));
}

/** What the card shows of a file, with the notes the client puts on what is left out. */
export function previewOf({ text, bytesLeft = 0 }: TextFileData, formatSize: (bytes: number) => string) {
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  const count = lines.length.toLocaleString('en-US');
  let rest: string | undefined;
  if (bytesLeft > 0) rest = `... (${formatSize(bytesLeft)} left)`;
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
