'use client';
import React from 'react';
import type { MessageAuthor } from './author.js';
import { hexColor } from './color.js';
import { mediaSource, useDiscord } from './context.js';
import { Icon, VERIFIED_ICON } from './icons.js';
import { Label } from './Label.js';

export function AppTag({ author }: { author: MessageAuthor }) {
  if (!author.isApp && !author.appLabel) return null;
  return (
    <span className="dmsg-app-tag">
      {author.isVerified && <Icon className="dmsg-app-tag-icon" paths={VERIFIED_ICON} viewBox="0 0 16 15.2" />}
      {author.appLabel ?? <Label name="app" />}
    </span>
  );
}

/** The name of a server that a person wears next to their own. */
export function ServerTag({ text, badgeUrl }: { text: string; badgeUrl?: string }) {
  const { data } = useDiscord();
  const badge = mediaSource(data, badgeUrl);
  return (
    <span className="dmsg-server-tag">
      {badge && <img className="dmsg-server-tag-badge" src={badge} alt="" />}
      {text}
    </span>
  );
}

export function AuthorName({
  author,
  className,
  prefix = '',
}: {
  author: MessageAuthor;
  className: string;
  prefix?: string;
}) {
  const color = author.color ? hexColor(author.color) : undefined;
  return (
    <>
      <span className={className} style={color ? { color } : undefined}>
        {prefix + author.name}
      </span>
      {author.serverTag && <ServerTag {...author.serverTag} />}
    </>
  );
}
