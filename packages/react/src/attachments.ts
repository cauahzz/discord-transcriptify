import type { APIAttachment, APIMediaGalleryItem, APIUnfurledMediaItem } from 'discord-api-types/v10';

/** How many files a gallery shows. */
export const GALLERY_LIMIT = 10;

const ATTACHMENT_SCHEME = 'attachment://';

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
  // Discord writes some characters of a name in another way when it stores the file
  const attachment = attachments.find(
    (file) => file.filename === name || file.url.includes(`/${encodeURIComponent(name)}`)
  );
  return { url: attachment?.url, attachment };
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
