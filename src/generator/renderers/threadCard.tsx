import type { Message } from 'discord.js';
import { ThreadCard } from 'discord-message-react';
import React, { type ReactNode } from 'react';
import type { RenderMessageContext } from '..';
import { authorOf } from '../../utils/buildProfiles';
import { emptyMessageLabel, formatDate, threadNotice } from '../../utils/utils';
import MessageContent from './content';
import { Label } from './label';

const PREVIEW_LENGTH = 128;

/** The way into a thread, with its last message. The thread modal script opens the saved messages from it. */
export function DiscordThreadCard({
  threadId,
  name,
  count,
  isArchived,
  last,
  fallback,
  context,
}: {
  threadId?: string;
  name: string;
  count?: number | null;
  isArchived: boolean;
  last?: Message | null;
  /** said when there is no message to show */
  fallback?: ReactNode;
  context: RenderMessageContext;
}) {
  const notice = threadNotice(count, isArchived);
  const shown = notice ? undefined : last;
  const content = shown?.content ?? '';

  return (
    <ThreadCard
      data-thread-id={threadId}
      data-thread-name={name}
      name={name}
      messageCount={count}
      author={
        shown ? authorOf(shown.member, shown.author, { serverTags: context.features.uiServerTags.enabled }) : undefined
      }
      time={
        shown && (
          <time dateTime={shown.createdAt.toISOString()} data-relative-time={shown.createdAt.toISOString()}>
            {formatDate(shown.createdAt, context.language?.locale)}
          </time>
        )
      }
    >
      {content ? (
        <MessageContent
          content={content.length > PREVIEW_LENGTH ? content.substring(0, PREVIEW_LENGTH - 3) + '...' : content}
          context={context}
          mode="reply"
        />
      ) : shown ? (
        // what the client shows for any message without text, files or not
        <em>
          <Label name={emptyMessageLabel(shown)} />
        </em>
      ) : (
        (notice && <Label name={notice} />) || fallback
      )}
    </ThreadCard>
  );
}
