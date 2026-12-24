import type { GuildMember, Message, User } from 'discord.js';
import { useLabelAttributes } from 'discord-message-react';
import React from 'react';
import type { RenderMessageContext } from '..';
import { displayName, roleColor } from '../../utils/buildProfiles';
import { findContinuations } from '../../utils/messageGroups';
import { Label } from './label';
import DiscordMessage from './message';

// the total is only comparable when nothing was filtered out; a thread reports it as null when unknown
function ThreadSummary({ collected, total }: { collected: number; total?: number | null }) {
  if (typeof total === 'number' && total > collected) {
    return <Label name="lastThreadMessages" values={{ count: collected, total }} />;
  }
  return <Label name={collected > 1 ? 'threadMessages' : 'threadMessage'} values={{ count: collected }} />;
}

/**
 * The saved messages of a thread, as a collapsible block that needs no script.
 * The thread modal script finds it by `data-thread-id` and shows its messages
 * in a dialog instead.
 */
export function ThreadMessages({
  threadId,
  name,
  starter,
  messages,
  total,
  context,
}: {
  threadId: string;
  name?: string | null;
  /** whoever started the thread: the author of the message it hangs from */
  starter?: { member: GuildMember | null; user: User };
  messages: Message[];
  /** how many messages the thread itself reports, which can be more than were saved */
  total?: number | null;
  context: RenderMessageContext;
}) {
  const last = messages[messages.length - 1];
  const continuations = findContinuations(messages);
  const lastText = last.content.length > 100 ? last.content.substring(0, 97) + '...' : last.content;
  const labels = useLabelAttributes({
    'data-last-text': lastText ? undefined : last.attachments.size > 0 ? 'attachment' : 'message',
  });

  // the page scripts read these to head the thread panel and to fill the list of threads
  return (
    <details
      className="discord-thread-messages"
      data-thread-id={threadId}
      data-thread-name={name ?? undefined}
      data-thread-starter={starter ? displayName(starter.member, starter.user) : undefined}
      data-thread-starter-color={roleColor(starter?.member)}
      data-thread-starter-avatar={starter?.user.displayAvatarURL({ size: 32, extension: 'png' })}
      data-last-author={displayName(last.member, last.author)}
      data-last-color={roleColor(last.member)}
      data-last-avatar={last.author.displayAvatarURL({ size: 16, extension: 'png' })}
      data-last-text={lastText || undefined}
      {...labels}
      data-last-timestamp={last.createdAt.toISOString()}
    >
      <summary>
        <ThreadSummary collected={messages.length} total={context.filtered ? undefined : total} />
      </summary>
      <div className="discord-thread-message-list">
        {messages.map((message) => (
          <DiscordMessage
            key={message.id}
            message={message}
            context={context}
            isContinuation={continuations.has(message)}
          />
        ))}
      </div>
    </details>
  );
}
