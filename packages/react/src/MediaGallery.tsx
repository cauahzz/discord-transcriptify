'use client';
import type { APIMediaGalleryItem } from 'discord-api-types/v10';
import React from 'react';
import { GALLERY_LIMIT, isVideo, resolveMedia, type MessageAttachment } from './attachments.js';
import { mediaSource, useDiscord } from './context.js';
import { Spoiler } from './Spoiler.js';

/**
 * The mosaic of the client. One item keeps its shape. Three and four fill a block. Any other count leads with what is
 * left over from rows of three, as one wide cell or two, and draws the rest three to a row.
 */
function layoutOf(count: number): { name: string; leading: number } {
  if (count === 1) return { name: 'one', leading: 0 };
  if (count === 3) return { name: 'three', leading: 0 };
  if (count === 4) return { name: 'four', leading: 0 };
  return { name: 'rows', leading: count === 2 ? 2 : count % 3 };
}

export function MediaGallery({
  items = [],
  attachments,
}: {
  items?: APIMediaGalleryItem[];
  attachments: MessageAttachment[];
}) {
  const { data } = useDiscord();
  // the shape follows what is drawn, or an image that was left out would leave a hole
  const shown = items.slice(0, GALLERY_LIMIT).flatMap((item) => {
    const { url, attachment } = resolveMedia(item.media, attachments);
    const source = mediaSource(data, url);
    return source ? [{ item, source, isVideo: isVideo(item, attachment) }] : [];
  });
  if (shown.length === 0) return null;

  const { name, leading } = layoutOf(shown.length);
  return (
    <div className={`dmsg-gallery dmsg-gallery--${name}`}>
      {shown.map(({ item, source, isVideo }, i) => {
        const media = isVideo ? (
          <video
            className="dmsg-gallery-media dmsg-gallery-video"
            src={source}
            controls
            preload="metadata"
            aria-label={item.description ?? undefined}
          />
        ) : (
          <img className="dmsg-gallery-media" src={source} alt={item.description ?? ''} loading="lazy" />
        );
        const classes = ['dmsg-gallery-item'];
        if (i < leading) classes.push(leading === 1 ? 'dmsg-gallery-item--full' : 'dmsg-gallery-item--half');
        return (
          <div key={i} className={classes.join(' ')}>
            {item.spoiler ? <Spoiler isBlock>{media}</Spoiler> : media}
          </div>
        );
      })}
    </div>
  );
}
