import type { Attachment, Awaitable, Message } from 'discord.js';
import type { TextFileData } from 'discord-message-react';

export type { TextFileData };

/**
 * Loads the start of a text file, which its card shows.
 *
 * `null` and `undefined` indicate to show the card of any other file.
 */
export type ResolveTextFileCallback = (
  attachment: Attachment,
  message: Message
) => Awaitable<TextFileData | null | undefined>;

const TEXT_TYPE = /^text\/|^application\/(?:.+\+)?(?:json|xml|javascript|x-javascript|x-sh|x-yaml|yaml|toml|sql)$/;

// Discord sends some of these with the type of another format, such as MPEG video for .ts, or with none
const TEXT_EXTENSIONS = new Set(
  (
    'txt log md csv tsv json jsonc xml yml yaml toml ini cfg conf env properties html htm css scss sass less ' +
    'js mjs cjs jsx ts mts cts tsx vue svelte py rb php pl lua sh bash zsh fish bat cmd ps1 c h cc cpp hpp cs java ' +
    'kt kts go rs swift dart r sql graphql diff patch tex'
  ).split(' ')
);

const extensionOf = (name: string | null | undefined) => /\.([^.]+)$/.exec(name ?? '')?.[1].toLowerCase() ?? '';

export function isTextFile({ name, contentType }: { name: string | null; contentType: string | null }) {
  const type = contentType?.split(';')[0].trim().toLowerCase() ?? '';
  return TEXT_TYPE.test(type) || TEXT_EXTENSIONS.has(extensionOf(name));
}
