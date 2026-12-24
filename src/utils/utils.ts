import { MessageFlags, type Message } from 'discord.js';

export function isDefined<T>(value: T | undefined | null): value is T {
  return value !== undefined && value !== null;
}

/**
 * `flags.has(undefined)` throws, and the constants for newer flags are undefined on older discord.js 14.x releases.
 */
export function hasFlag(flags: { has(flag: never): boolean } | null | undefined, flag: unknown): boolean {
  return flags != null && flag !== undefined && flags.has(flag as never);
}

/** A date for a page that cannot know the time zone of who reads it; the page script replaces it where it can. */
export function formatDate(date: Date, locale = 'en-US') {
  return date.toLocaleDateString(locale, { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

/**
 * The label of what a thread card says in place of the last message, or undefined to show it.
 * A last message that is merely not cached is no reason: it may well be recent.
 */
export function threadNotice(count: number | null | undefined, archived: boolean) {
  if (count === 0) return 'noThreadMessages';
  if (archived) return 'noRecentThreadMessages';
  return undefined;
}

/** The label of what a thread card says for a last message without text. */
export function emptyMessageLabel(message: Message) {
  if (message.stickers.size > 0) return 'seeSticker';
  if (hasFlag(message.flags, MessageFlags.IsVoiceMessage)) return 'seeVoiceMessage';
  return 'seeAttachment';
}

/** Reads a stream to the end and returns its content in a single buffer. */
export function streamToBuffer(stream: NodeJS.ReadableStream) {
  const chunks: Buffer[] = [];

  return new Promise<Buffer>((resolve, reject) => {
    stream.on('data', (chunk) => chunks.push(chunk));
    stream.on('error', reject);
    stream.on('end', () => resolve(Buffer.concat(chunks)));
  });
}

/**
 * JSON for embedding inside a `<script>` element. `JSON.stringify` leaves `<`
 * alone, so a string holding `</script>` would end the block and let whatever
 * follows run as page script; the escapes below are plain JSON, so
 * `JSON.parse` still returns the original value. U+2028/U+2029 are valid in
 * JSON but were line terminators in JavaScript source before ES2019.
 */
export function serializeForScript(value: unknown) {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

/**
 * A URL as it is safe to print. Discord CDN URLs carry signature parameters
 * (`ex`, `is`, `hm`) that grant access to the file, so the query string never
 * reaches a log; error output drops the path as well.
 */
export function describeUrl(url: string, { includePath = true } = {}) {
  try {
    const { host, pathname } = new URL(url);
    return includePath ? `${host}${pathname}` : host;
  } catch {
    return '[invalid url]';
  }
}
