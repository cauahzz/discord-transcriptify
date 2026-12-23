import type { MessageAttachment } from 'discord-message-react';
import { isObject, own, type JsonObject } from '../core/document.js';

const EMBED_FILES = [
  ['image', 'url'],
  ['thumbnail', 'url'],
  ['author', 'icon_url'],
  ['footer', 'icon_url'],
];

const SCHEME = 'attachment://';

const listOf = (value: unknown) => (Array.isArray(value) ? value.filter(isObject) : []);

// a page in plain JavaScript may give a file that is still being sent, which has no address yet
const storedName = ({ url }: Partial<MessageAttachment>) => url?.split(/[?#]/)[0].split('/').pop();

/**
 * The files a message with embeds names, in an embed or in its own list. Any other would be drawn under the text, where
 * nothing in the editor can choose it or take it out.
 */
export function namedFiles(message: JsonObject, files?: MessageAttachment[] | null): MessageAttachment[] {
  const all = files ?? [];
  const names = listOf(own(message, 'embeds'))
    .flatMap((embed) => EMBED_FILES.map(([part, name]) => own(own(embed, part), name)))
    .filter((address): address is string => typeof address === 'string' && address.startsWith(SCHEME))
    // half of an emoji, which encodeURIComponent throws on
    .map((address) => address.slice(SCHEME.length).replace(/\p{Surrogate}/gu, '\ufffd'));
  // one file for each name, the same the embed is drawn with, or another with that name would be left on its own
  const placed = new Set(
    names.map((name) => {
      // Discord writes some characters of a name in another way in the address of the file
      const stored = encodeURIComponent(name);
      return all.find(({ filename }) => filename === name) ?? all.find((file) => storedName(file) === stored);
    })
  );
  const listed = listOf(own(message, 'attachments'));
  return all.filter(
    (file) =>
      placed.has(file) ||
      listed.some(({ id, filename }) => filename === file.filename || (file.id !== undefined && id === file.id))
  );
}
