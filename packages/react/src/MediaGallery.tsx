'use client';
import type { APIMediaGalleryItem } from 'discord-api-types/v10';
import React from 'react';
import { GALLERY_LIMIT, isVideo, resolveMedia, type MessageAttachment } from './attachments.js';
import { mediaSource, useDiscord } from './context.js';
import { pathProps, useEditing } from './editing.js';
import { Mosaic } from './Mosaic.js';

export function MediaGallery({
  items = [],
  attachments,
  path = '',
}: {
  items?: APIMediaGalleryItem[];
  attachments: MessageAttachment[];
  /** where it is in the JSON of the message, for an editor */
  path?: string;
}) {
  const editing = useEditing();
  const { data } = useDiscord();
  // the shape follows what is drawn, or an image that was left out would leave a hole
  const shown = items.slice(0, GALLERY_LIMIT).flatMap((item, i) => {
    const { url, attachment } = resolveMedia(item.media, attachments);
    const source = mediaSource(data, url);
    const itemPath = `${path}.items.${i}`;
    if (!source && !editing) return [];
    return [
      {
        source: source ?? '',
        isVideo: isVideo(item, attachment),
        description: item.description,
        isSpoiler: item.spoiler ?? false,
        attributes: pathProps(editing, itemPath),
        blank: source ? undefined : editing?.renderBlank({ path: itemPath, kind: 'media' }),
      },
    ];
  });
  return <Mosaic items={shown} attributes={pathProps(editing, path)} />;
}
