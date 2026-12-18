import { MessageFlags, type APIMessageComponentEmoji, type Emoji, type Message } from 'discord.js';
import twemoji from 'twemoji';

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
export function formatDate(date: Date) {
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

/**
 * What a thread card says in place of the last message, or undefined to show it.
 * A last message that is merely not cached is no reason: it may well be recent.
 */
export function threadNotice(count: number | null | undefined, archived: boolean) {
  if (count === 0) return 'There are no messages in this thread yet.';
  if (archived) return 'There are no recent messages in this thread.';
  return undefined;
}

/** What a thread card says for a last message without text. */
export function emptyMessageLabel(message: Message) {
  if (message.stickers.size > 0) return 'Click to see sticker';
  if (hasFlag(message.flags, MessageFlags.IsVoiceMessage)) return 'Click to see voice message';
  return 'Click to see attachment';
}

export function formatBytes(bytes: number, decimals = 2) {
  if (bytes === 0) return '0 Bytes';

  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB'];

  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

export function parseDiscordEmoji(emoji: Emoji | APIMessageComponentEmoji) {
  if (emoji.id) {
    return `https://cdn.discordapp.com/emojis/${emoji.id}.${emoji.animated ? 'gif' : 'png'}`;
  }

  const codepoints = twemoji.convert
    .toCodePoint(
      emoji.name!.indexOf(String.fromCharCode(0x200d)) < 0 ? emoji.name!.replace(/\uFE0F/g, '') : emoji.name!
    )
    .toLowerCase();

  return `https://cdnjs.cloudflare.com/ajax/libs/twemoji/14.0.2/svg/${codepoints}.svg`;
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

// message data can carry any scheme, and React only defuses javascript:, which still leaves a dead link
const SAFE_LINK_PROTOCOLS = new Set(['http:', 'https:', 'mailto:', 'discord:']);

export function isSafeLinkTarget(target: unknown): target is string {
  if (typeof target !== 'string') return false;
  try {
    return SAFE_LINK_PROTOCOLS.has(new URL(target).protocol);
  } catch {
    return false;
  }
}
