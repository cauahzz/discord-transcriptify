'use client';
import { isSafeLinkTarget } from 'discord-message-markdown';
import React from 'react';
import { entryOf, useDiscord } from './context.js';
import { DOWNLOAD_ICON, Icon } from './icons.js';
import { Label, useLabelAttributes } from './Label.js';

/** The address of a file, or the one it was saved at. */
export function useFileAddress(url: string | undefined): string | undefined {
  const { data } = useDiscord();
  // an address of the data was put there by the page, and may be one of its own
  const saved = url ? entryOf(data.media, url) : undefined;
  if (saved !== undefined) return saved ?? undefined;
  return isSafeLinkTarget(url) ? url : undefined;
}

type FileLinkProps = { href: string | undefined; name: string | null | undefined };

export function FileName({ href, name }: FileLinkProps) {
  const shown = name || <Label name="file" />;
  if (!href) return <span className="dmsg-file-name">{shown}</span>;
  // a browser does not open a data url as a page
  const opening = href.startsWith('data:')
    ? { download: name ?? true }
    : { target: '_blank', rel: 'noopener noreferrer' };
  return (
    <a className="dmsg-file-name dmsg-file-link" href={href} {...opening}>
      {shown}
    </a>
  );
}

export function FileDownload({ href, name }: FileLinkProps) {
  const labels = useLabelAttributes({ 'aria-label': 'download' });
  if (!href) return null;
  return (
    <a className="dmsg-file-download" href={href} download={name ?? true} {...labels}>
      <Icon className="dmsg-file-download-icon" paths={DOWNLOAD_ICON} />
    </a>
  );
}
