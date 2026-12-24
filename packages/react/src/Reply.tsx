'use client';
import React, { type ReactNode } from 'react';
import type { MessageAuthor } from './author.js';
import { AppTag, AuthorName } from './AuthorParts.js';
import { mediaSource, useDiscord } from './context.js';
import { COMMAND_ICON, Icon, IMAGE_ICON } from './icons.js';
import { Label } from './Label.js';
import { EditedMark } from './MessageFrame.js';

function LineAvatar({ author }: { author: MessageAuthor }) {
  const avatar = mediaSource(useDiscord().data, author.avatarUrl);
  return avatar ? <img className="dmsg-reply-avatar" src={avatar} alt="" /> : null;
}

export type ReplyProps = {
  /** without one, only the text is shown */
  author?: MessageAuthor;
  /** the reply notified them, which puts an @ before the name */
  isPinged?: boolean;
  isEdited?: boolean;
  /** the message has a file, which this line does not show */
  hasAttachment?: boolean;
  /** what the message says, or a note in its place */
  children?: ReactNode;
};

/** The line over a reply, with the message it answers. */
export function Reply({ author, isPinged = false, isEdited = false, hasAttachment = false, children }: ReplyProps) {
  return (
    <div className="dmsg-reply">
      {author && (
        <>
          <LineAvatar author={author} />
          <AppTag author={author} />
          <AuthorName author={author} className="dmsg-reply-author" prefix={isPinged ? '@' : ''} />
        </>
      )}
      <div className="dmsg-reply-text">{children}</div>
      {isEdited && <EditedMark />}
      {hasAttachment && <Icon className="dmsg-reply-icon" paths={IMAGE_ICON} />}
    </div>
  );
}

/** The line over the answer to a command, with who used it. */
export function CommandLine({ user, command }: { user: MessageAuthor; command?: string }) {
  return (
    <div className="dmsg-reply dmsg-reply--command">
      <LineAvatar author={user} />
      <AuthorName author={user} className="dmsg-reply-author" />
      {/* between two parts of a flex line, a space alone is not drawn */}
      <span>
        {' '}
        <Label name="used" />{' '}
      </span>
      <span className="dmsg-command">
        <Icon className="dmsg-command-icon" paths={COMMAND_ICON} />
        {command ?? <Label name="aCommand" />}
      </span>
    </div>
  );
}
