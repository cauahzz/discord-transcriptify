import type { APIEmbedField, Embed } from 'discord.js';

export function calculateInlineIndex(fields: APIEmbedField[], currentFieldIndex: number) {
  const startIndex = currentFieldIndex - 1;

  for (let i = startIndex; i >= 0; i--) {
    const field = fields[i];
    if (!field) continue;

    if (field.inline === false) {
      const amount = startIndex - i;
      return (amount % 3) + 1;
    }
  }

  return (currentFieldIndex % 3) + 1;
}

// the client fits the media of an embed into this box
const MEDIA_WIDTH = 400;
const MEDIA_HEIGHT = 300;
// a narrower image leaves the embed as wide as its text
const NARROWING_WIDTH = 300;
// the padding and the border on the sides of the media, without the coloured one
const FRAME = 28;

type EmbedMediaStyle = Partial<
  Record<'--dt-embed-media-width' | '--dt-embed-media-ratio' | '--dt-embed-media-fill' | '--dt-embed-width', string>
>;

/**
 * How large the media of an embed is, for the stylesheet: it cannot tell before
 * the image loads, and the embed itself is only as wide as a large one.
 */
export function embedMediaStyle(media: { width?: number | null; height?: number | null }): EmbedMediaStyle {
  // an embed that was just sent has no size yet, or a size of zero
  if (!media.width || !media.height) return {};
  const width = Math.ceil(media.width * Math.min(1, MEDIA_WIDTH / media.width, MEDIA_HEIGHT / media.height));
  return {
    '--dt-embed-media-width': `${width}px`,
    '--dt-embed-media-ratio': `${media.width} / ${media.height}`,
    '--dt-embed-media-fill': '100%',
    ...(width >= NARROWING_WIDTH ? { '--dt-embed-width': `${width + FRAME}px` } : {}),
  };
}

/**
 * What an embed shows as its large media and what as its thumbnail. For the
 * preview of a page or of a video Discord sends the image as a thumbnail, which
 * the client draws large.
 */
export function embedMedia({ data, image, thumbnail, video }: Embed) {
  const large = image ?? (video || ['article', 'image', 'gifv'].includes(data.type ?? '') ? thumbnail : null);
  return { large, small: large === thumbnail ? null : thumbnail, video };
}

/** Whether an embed is only its media, as for a link to an image or a GIF, which the client draws without a box. */
export function isBareEmbed(embed: Embed): boolean {
  const { type } = embed.data;
  if (type === 'image' || type === 'gifv') return Boolean(embed.image ?? embed.thumbnail ?? embed.video);
  return type === 'video' && Boolean(embed.video?.proxyURL) && !embed.title && !embed.author && !embed.provider;
}
