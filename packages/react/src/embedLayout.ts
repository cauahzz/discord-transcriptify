import type { APIEmbed, APIEmbedField, APIEmbedVideo } from 'discord-api-types/v10';
import type { CSSProperties } from 'react';

export type EmbedMedia = { url: string; proxy_url?: string; width?: number; height?: number };

const COLUMNS = 12;
const FIELDS_PER_ROW = 3;

/** The columns each field takes: those side by side share the width, up to three of them. */
export function fieldColumns(fields: APIEmbedField[]): string[] {
  const columns: string[] = [];
  let row = 0;
  const closeRow = () => {
    for (let i = 0; i < row; i++) {
      const width = COLUMNS / row;
      columns.push(`${i * width + 1} / ${(i + 1) * width + 1}`);
    }
    row = 0;
  };
  for (const field of fields) {
    if (!field.inline) {
      closeRow();
      columns.push(`1 / ${COLUMNS + 1}`);
    } else if (++row === FIELDS_PER_ROW) {
      closeRow();
    }
  }
  closeRow();
  return columns;
}

// the client fits the media of an embed into this box
const MEDIA_WIDTH = 400;
const MEDIA_HEIGHT = 300;
// a narrower image leaves the embed as wide as its text
const NARROWING_WIDTH = 300;
// the padding and the borders on the sides of the media
const FRAME = 32;

// it goes into a style, and the JSON may be what someone wrote
export const isSize = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value > 0;

/**
 * How large the media of an embed is, for the stylesheet: it cannot tell before the image loads, and the embed itself
 * is only as wide as a large one.
 */
export function mediaStyle(media: { width?: number; height?: number } | undefined): CSSProperties | undefined {
  // an embed that was just sent has no size yet, or a size of zero
  if (!isSize(media?.width) || !isSize(media.height)) return undefined;
  const width = Math.ceil(media.width * Math.min(1, MEDIA_WIDTH / media.width, MEDIA_HEIGHT / media.height));
  return {
    '--dmsg-media-width': `${width}px`,
    '--dmsg-media-ratio': `${media.width} / ${media.height}`,
    '--dmsg-media-fill': '100%',
    ...(width >= NARROWING_WIDTH ? { '--dmsg-embed-width': `${width + FRAME}px` } : {}),
  } as CSSProperties;
}

/** The address of a file as Discord serves it, which it does for longer than the page it came from. */
export function servedUrl(media: { url?: string; proxy_url?: string } | undefined): string | undefined {
  return media?.proxy_url || media?.url || undefined;
}

export type EmbedParts = { large?: EmbedMedia; small?: EmbedMedia; video?: APIEmbedVideo };

/**
 * What an embed shows as its large media and what as its thumbnail. For the preview of a page or of a video Discord
 * sends the image as a thumbnail, which the client draws large.
 */
export function embedParts({ type, image, thumbnail, video }: APIEmbed): EmbedParts {
  const isPreview = Boolean(video) || type === 'article' || type === 'image' || type === 'gifv';
  const large = image ?? (isPreview ? thumbnail : undefined);
  return { large, small: large === thumbnail ? undefined : thumbnail, video };
}

/** Whether an embed is only its media, as for a link to an image or a GIF, which the client draws without a box. */
export function isBareEmbed({ type, image, thumbnail, video, title, author, provider }: APIEmbed): boolean {
  if (type === 'image' || type === 'gifv') return Boolean(image ?? thumbnail ?? video);
  return type === 'video' && Boolean(video?.proxy_url) && !title && !author && !provider;
}

/** The addresses of the images of an embed, by the part of it they are in. */
export function embedImages(embed: APIEmbed) {
  const { large, small } = embedParts(embed);
  return {
    author: embed.author?.proxy_icon_url || embed.author?.icon_url,
    footer: embed.footer?.proxy_icon_url || embed.footer?.icon_url,
    large: servedUrl(large),
    small: servedUrl(small),
  };
}
