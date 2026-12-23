'use client';
import React from 'react';
import { attachmentKind, isSpoiler, type MessageAttachment } from './attachments.js';
import { entryOf, mediaSource, useDiscord } from './context.js';
import { FileCard } from './FileCard.js';
import { Mosaic, type MosaicItem } from './Mosaic.js';
import { Spoiler } from './Spoiler.js';
import { TextFileCard } from './TextFileCard.js';

/** The files of a message: the images and the videos together, and a card for each of the others under them. */
export function Attachments({ attachments }: { attachments: MessageAttachment[] }) {
  const { data } = useDiscord();
  const media: MosaicItem[] = [];
  const files: React.ReactNode[] = [];

  attachments.forEach((attachment, i) => {
    const { url, filename, size, width, height } = attachment;
    const source = mediaSource(data, url);
    if (!source) return;
    const kind = attachmentKind(attachment, source);
    if (kind === 'image' || kind === 'video') {
      media.push({
        source,
        isVideo: kind === 'video',
        description: attachment.description ?? filename,
        isSpoiler: isSpoiler(attachment),
        width,
        height,
      });
      return;
    }
    const text = entryOf(data.textFiles, url);
    const card = text ? (
      <TextFileCard url={url} name={filename} size={size} file={text} />
    ) : (
      <FileCard url={url} name={filename} size={size} isAudio={kind === 'audio'} />
    );
    files.push(
      <div key={i} className="dmsg-attachment-file">
        {isSpoiler(attachment) ? <Spoiler isBlock>{card}</Spoiler> : card}
      </div>
    );
  });

  return (
    <>
      <Mosaic items={media} className="dmsg-attachment-media" />
      {files.length > 0 && <div className="dmsg-attachment-files">{files}</div>}
    </>
  );
}
