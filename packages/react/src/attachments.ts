import type { APIAttachment, APIEmbed, APIMediaGalleryItem, APIUnfurledMediaItem } from 'discord-api-types/v10';

/** How many files a gallery shows. */
export const GALLERY_LIMIT = 10;

export const ATTACHMENT_SCHEME = 'attachment://';

/** What is drawn of a file. The rest of what the API says of it is not needed. */
export type MessageAttachment = Pick<APIAttachment, 'filename' | 'url'> & Partial<APIAttachment>;

export type ResolvedMedia = {
  /** nothing when it names a file that did not come with the message */
  url?: string;
  /** the file of the message it points at, which knows its name, size and type */
  attachment?: MessageAttachment;
};

/** The file a component shows: its own address, or one of the files of the message as `attachment://<name>`. */
export function resolveMedia(
  media: Partial<APIUnfurledMediaItem> | undefined,
  attachments: MessageAttachment[]
): ResolvedMedia {
  const url = media?.url;
  if (!url) return {};
  if (!url.startsWith(ATTACHMENT_SCHEME)) {
    return { url, attachment: attachments.find((file) => file.url === url) };
  }
  const name = url.slice(ATTACHMENT_SCHEME.length);
  if (!name) return {};
  // Discord writes some characters of a name in another way when it stores the file, and the address has the new one
  const stored = encodeURIComponent(name);
  const attachment =
    attachments.find((file) => file.filename === name) ??
    attachments.find((file) => file.url.split(/[?#]/)[0].split('/').pop() === stored);
  return { url: attachment?.url, attachment };
}

const EMBED_FILES = [
  ['image', 'url'],
  ['thumbnail', 'url'],
  ['author', 'icon_url'],
  ['footer', 'icon_url'],
] as const;

/**
 * The embeds with the files they name as `attachment://<name>`, and the files that are left, since one that is in an
 * embed is not shown again on its own. It is only so before a message is sent: Discord answers with the addresses.
 */
export function placeFiles(
  embeds: APIEmbed[],
  attachments: MessageAttachment[]
): { embeds: APIEmbed[]; rest: MessageAttachment[] } {
  const used = new Set<MessageAttachment>();
  const placed = embeds.map((embed) => {
    let next = embed;
    for (const [part, name] of EMBED_FILES) {
      const media = embed[part] as Record<string, unknown> | undefined;
      const address = media?.[name];
      if (typeof address !== 'string' || !address.startsWith(ATTACHMENT_SCHEME)) continue;
      const { url = '', attachment } = resolveMedia({ url: address }, attachments);
      if (attachment) used.add(attachment);
      const size = name === 'url' ? { width: attachment?.width, height: attachment?.height } : {};
      next = { ...next, [part]: { ...media, ...size, [name]: url } } as APIEmbed;
    }
    return next;
  });
  return { embeds: placed, rest: used.size > 0 ? attachments.filter((file) => !used.has(file)) : attachments };
}

// a Photoshop file is an image and a Matroska file a video, but no browser shows them, and the client gives them a card
const SHOWN_FORMATS = {
  image: ['png', 'apng', 'jpeg', 'jpg', 'gif', 'webp', 'avif', 'bmp', 'svg+xml'],
  video: ['mp4', 'webm', 'quicktime', 'ogg', 'x-m4v'],
};

const IS_SPOILER = 1 << 3;

export function isSpoiler({ filename, flags = 0 }: MessageAttachment): boolean {
  return (flags & IS_SPOILER) !== 0 || filename.startsWith('SPOILER_');
}

/**
 * How a file is shown.
 * @param source - the address it is drawn from, which may be of a copy in another format
 */
export function attachmentKind(
  { content_type: contentType }: MessageAttachment,
  source: string
): 'image' | 'video' | 'audio' | 'file' {
  const saved = /^data:image\/([^;,]+)/i.exec(source);
  if (saved && SHOWN_FORMATS.image.includes(saved[1].toLowerCase())) return 'image';
  const [type, format = ''] = (contentType ?? '').split(';')[0].trim().toLowerCase().split('/');
  if (type === 'audio') return type;
  return (type === 'image' || type === 'video') && SHOWN_FORMATS[type].includes(format) ? type : 'file';
}

export function isVideo(item: APIMediaGalleryItem, attachment: MessageAttachment | undefined): boolean {
  return Boolean((item.media?.content_type ?? attachment?.content_type)?.startsWith('video/'));
}

/** The size of a file, as the client writes it. */
export function formatBytes(bytes: number): string {
  if (!(bytes > 0)) return '0 bytes';
  const units = ['bytes', 'KB', 'MB', 'GB', 'TB'];
  const unit = Math.min(units.length - 1, Math.max(0, Math.floor(Math.log(bytes) / Math.log(1024))));
  return `${parseFloat((bytes / 1024 ** unit).toFixed(2))} ${units[unit]}`;
}
