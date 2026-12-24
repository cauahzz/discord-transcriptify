'use client';
import React, { type HTMLAttributes, type ReactNode } from 'react';
import type { MessageAuthor } from './author.js';
import { AppTag, AuthorName } from './AuthorParts.js';
import { mediaSource, useDiscord } from './context.js';
import { Label } from './Label.js';

export type ThreadCardProps = Omit<HTMLAttributes<HTMLElement>, 'children'> & {
  /** for the scripts of a page */
  [attribute: `data-${string}`]: string | undefined;
  name: string;
  messageCount?: number | null;
  /** who wrote the last message, when it is known */
  author?: MessageAuthor;
  /** when the last message was written */
  time?: ReactNode;
  /** the last message, or what is said when there is none to show */
  children?: ReactNode;
};

/** The way into a thread, under the message it started from. */
export function ThreadCard({ name, messageCount, author, time, children, className, ...attributes }: ThreadCardProps) {
  const { data } = useDiscord();
  const avatar = mediaSource(data, author?.avatarUrl);
  return (
    <div {...attributes} className={className ? `dmsg-thread ${className}` : 'dmsg-thread'}>
      <div className="dmsg-thread-header">
        <span className="dmsg-thread-name">{name}</span>
        <span className="dmsg-thread-count">
          {messageCount ? (
            <>
              {`${messageCount} `}
              <Label name={messageCount === 1 ? 'message' : 'messages'} />
            </>
          ) : (
            <Label name="seeThread" />
          )}
          {' ›'}
        </span>
      </div>
      {(author || children) && (
        <div className="dmsg-thread-last">
          {author && (
            <>
              {avatar && <img className="dmsg-thread-avatar" src={avatar} alt="" />}
              <AppTag author={author} />
              <AuthorName author={author} className="dmsg-reply-author" />
            </>
          )}
          <span className="dmsg-thread-text">{children}</span>
          {time && <span className="dmsg-thread-time">{time}</span>}
        </div>
      )}
    </div>
  );
}
