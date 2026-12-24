'use client';
import React, { type HTMLAttributes, type ReactNode } from 'react';
import type { MessageAuthor } from './author.js';
import { AppTag, AuthorName } from './AuthorParts.js';
import { mediaSource, useDiscord } from './context.js';
import { Label } from './Label.js';
import { DateText } from './Timestamp.js';

export type MessageFrameProps = Omit<HTMLAttributes<HTMLElement>, 'children' | 'content'> & {
  /** for the scripts of a page */
  [attribute: `data-${string}`]: string | undefined;
  author: MessageAuthor;
  /** in the format of the API */
  timestamp?: string;
  /** what the message is about: the one it replies to, or the command it answers */
  above?: ReactNode;
  /** its text */
  children?: ReactNode;
  /** what is under the text: embeds, files, reactions… */
  accessories?: ReactNode;
  isEdited?: boolean;
  /** of the same author as the message right before it, whose name and picture are not repeated */
  isContinuation?: boolean;
  /** mentions whoever reads it */
  isHighlighted?: boolean;
};

export function MessageTime({ timestamp }: { timestamp: string | undefined }) {
  const seconds = timestamp ? Date.parse(timestamp) / 1000 : NaN;
  if (Number.isNaN(seconds)) return null;
  return <DateText className="dmsg-message-time" timestamp={seconds} format="message" />;
}

export function EditedMark() {
  return (
    <span className="dmsg-message-edited">
      <Label name="edited" />
    </span>
  );
}

/** What is around any message: who sent it, when, and the places for the rest. */
export function MessageFrame({
  author,
  timestamp,
  above,
  children,
  accessories,
  isEdited = false,
  isContinuation = false,
  isHighlighted = false,
  className,
  ...attributes
}: MessageFrameProps) {
  const { data } = useDiscord();
  const avatar = mediaSource(data, author.avatarUrl);
  const roleIcon = mediaSource(data, author.roleIcon?.url);
  const classes = ['dmsg-message'];
  if (isContinuation) classes.push('dmsg-message--continuation');
  if (isHighlighted) classes.push('dmsg-message--highlighted');
  if (className) classes.push(className);
  const hasText = children !== undefined && children !== null && children !== false;

  return (
    <article {...attributes} className={classes.join(' ')}>
      {above}
      <div className="dmsg-message-body">
        {avatar && <img className="dmsg-message-avatar" src={avatar} alt="" />}
        <div className="dmsg-message-header">
          <AuthorName author={author} className="dmsg-message-author" />
          <AppTag author={author} />
          {roleIcon && <img className="dmsg-message-role-icon" src={roleIcon} alt="" title={author.roleIcon?.name} />}
          <MessageTime timestamp={timestamp} />
        </div>
        {(hasText || isEdited) && (
          <div className="dmsg-message-content">
            {children}
            {isEdited && <EditedMark />}
          </div>
        )}
      </div>
      {accessories && <div className="dmsg-message-accessories">{accessories}</div>}
    </article>
  );
}
