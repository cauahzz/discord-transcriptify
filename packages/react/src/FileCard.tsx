'use client';
import React from 'react';
import { formatBytes } from './attachments.js';
import { pathProps, useEditing } from './editing.js';
import { FileIcon } from './FileIcon.js';
import { FileDownload, FileName, useFileAddress } from './FileLinks.js';

export type FileCardProps = {
  url?: string;
  name?: string | null;
  /** in bytes */
  size?: number;
  /** adds a player under the name */
  isAudio?: boolean;
  /** where it is in the JSON of the message, for an editor */
  path?: string;
};

/** A file that is not shown in the message: its name, which opens it, and a button that downloads it. */
export function FileCard({ url, name, size, isAudio = false, path = '' }: FileCardProps) {
  const editing = useEditing();
  const href = useFileAddress(url);
  return (
    <div className={isAudio ? 'dmsg-file dmsg-file--audio' : 'dmsg-file'} {...pathProps(editing, path)}>
      <FileIcon name={name} isAudio={isAudio} />
      <div className="dmsg-file-text">
        <FileName href={href} name={name} />
        {size !== undefined && <div className="dmsg-file-size">{formatBytes(size)}</div>}
      </div>
      <FileDownload href={href} name={name} />
      {isAudio && href && <audio className="dmsg-file-player" controls preload="metadata" src={href} />}
    </div>
  );
}
