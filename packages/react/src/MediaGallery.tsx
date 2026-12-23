'use client';
import type { APIMediaGalleryItem } from 'discord-api-types/v10';
import React from 'react';
import { GALLERY_LIMIT, isVideo, resolveMedia, type MessageAttachment } from './attachments.js';
import { mediaSource, useDiscord } from './context.js';
import { Mosaic } from './Mosaic.js';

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
    if (!source) return [];
    return [
      { source, isVideo: isVideo(item, attachment), description: item.description, isSpoiler: item.spoiler ?? false },
    ];
  });
  return <Mosaic items={shown} />;
}
