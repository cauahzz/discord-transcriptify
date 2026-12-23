'use client';
import { isSafeLinkTarget } from 'discord-message-markdown';
import React from 'react';
import { formatBytes } from './attachments.js';
import { entryOf, useDiscord } from './context.js';
import { FileIcon } from './FileIcon.js';
import { DOWNLOAD_ICON, Icon } from './icons.js';

export type FileCardProps = {
  url?: string;
  name?: string | null;
  /** in bytes */
  size?: number;
};

/** A file that is not shown in the message: its name, which opens it, and a button that downloads it. */
export function FileCard({ url, name, size }: FileCardProps) {
  const { data, labels } = useDiscord();
  // an address of the data was put there by the page, and may be one of its own
  const saved = url ? entryOf(data.media, url) : undefined;
  const href = saved === undefined ? (isSafeLinkTarget(url) ? url : undefined) : (saved ?? undefined);
  // a browser does not open a data url as a page
  const opening = href?.startsWith('data:')
    ? { download: name ?? true }
    : { target: '_blank', rel: 'noopener noreferrer' };

  return (
    <div className="dmsg-file">
      <FileIcon name={name} />
      <div className="dmsg-file-text">
        {href ? (
          <a className="dmsg-file-name dmsg-file-link" href={href} {...opening}>
            {name || labels.file}
          </a>
        ) : (
          <span className="dmsg-file-name">{name || labels.file}</span>
        )}
        {size !== undefined && <div className="dmsg-file-size">{formatBytes(size)}</div>}
      </div>
      {href && (
        <a className="dmsg-file-download" href={href} download={name ?? true} aria-label={labels.download}>
          <Icon className="dmsg-file-download-icon" paths={DOWNLOAD_ICON} />
        </a>
      )}
    </div>
  );
}
