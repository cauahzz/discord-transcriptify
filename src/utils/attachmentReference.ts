import type { Attachment } from 'discord.js';

const ATTACHMENT_SCHEME = 'attachment://';

export interface ResolvedMedia {
  url: string;
  /** the message attachment the URL points at, which knows the file's name, size and type */
  attachment?: Attachment;
}

/**
 * Turns a Components V2 media URL into one a page can load. A component may
 * point at one of the message's own files as `attachment://<name>`, or by its
 * CDN URL.
 */
export function resolveAttachmentReference(
  url: string,
  attachments: ReadonlyMap<string, Attachment> | undefined
): ResolvedMedia {
  const files = [...(attachments?.values() ?? [])];

  if (url.startsWith(ATTACHMENT_SCHEME)) {
    const name = url.slice(ATTACHMENT_SCHEME.length);
    const attachment = files.find((file) => file.name === name || file.url.includes(encodeURIComponent(name)));
    return attachment ? { url: attachment.url, attachment } : { url };
  }

  return { url, attachment: files.find((file) => file.url === url) };
}
