import { MessageFlags, MessageReferenceType, type Message as MessageType } from 'discord.js';
import { CommandLine, Forwarded, isOnlyMedia, MessageFrame, Reactions } from 'discord-message-react';
import React from 'react';
import type { RenderMessageContext } from '..';
import { authorOf, displayName } from '../../utils/buildProfiles';
import { commandInvocation } from '../../utils/commandInvocation';
import { continuesGroup } from '../../utils/messageGroups';
import { hasFlag } from '../../utils/utils';
import { MessageAttachments, VoiceAttachment } from './attachment';
import { MessageComponents } from './components';
import MessageContent from './content';
import { DiscordEmbed } from './embed';
import { MessageInvites } from './invite';
import DiscordPoll from './poll';
import MessageReply from './reply';
import { DiscordSticker } from './sticker';
import DiscordSystemMessage from './systemMessage';
import { DiscordThreadCard } from './threadCard';
import { ThreadMessages } from './threadMessages';

// the part of a message that a forwarded snapshot carries as well
type MessageBodySource = Pick<MessageType, 'content' | 'attachments' | 'embeds' | 'components' | 'flags'> & {
  /** missing on a snapshot built by an older discord.js */
  stickers?: MessageType['stickers'];
};

/**
 * The text of a message and what is under it.
 * @param source - where they come from: the message itself, or the snapshot it forwards
 */
function bodyOf(source: MessageBodySource, message: MessageType, context: RenderMessageContext) {
  const isV2 = hasFlag(source.flags, MessageFlags.IsComponentsV2);
  const accessories: React.ReactNode[] = [];
  const components = source.components.length > 0 && (
    <MessageComponents
      key="components"
      components={source.components}
      attachments={source.attachments}
      isV2={isV2}
      message={message}
      context={context}
    />
  );
  // components V2 messages carry no content, attachments, stickers or embeds of their own
  if (isV2) return { text: undefined, accessories: components ? [components] : [] };

  const { content } = source;
  if (content && context.callbacks.resolveInvite) {
    accessories.push(<MessageInvites key="invites" content={content} context={context} />);
  }
  if (hasFlag(source.flags, MessageFlags.IsVoiceMessage)) {
    source.attachments.forEach((attachment) =>
      accessories.push(
        <VoiceAttachment key={attachment.id} attachment={attachment} message={message} context={context} />
      )
    );
  } else if (source.attachments.size > 0) {
    accessories.push(
      <MessageAttachments key="attachments" attachments={source.attachments} message={message} context={context} />
    );
  }
  source.embeds.forEach((embed, index) =>
    accessories.push(<DiscordEmbed key={`embed-${index}`} embed={embed} context={context} message={message} />)
  );
  source.stickers?.forEach((sticker) =>
    accessories.push(<DiscordSticker key={sticker.id} sticker={sticker} message={message} context={context} />)
  );
  if (components) accessories.push(components);

  const replacesText = isOnlyMedia({ content, embeds: source.embeds.map(({ data }) => data) });
  // the client shows the image in the place of its link; the stylesheet does it, so an image that was left out keeps the link
  const text = content ? <MessageContent content={content} context={context} /> : undefined;
  return { text: replacesText ? <span className="discord-embed-source">{text}</span> : text, accessories };
}

export default function DiscordMessage({
  message,
  context,
  previous,
}: {
  message: MessageType;
  context: RenderMessageContext;
  /** the message drawn right above this one in the same sequence, which decides whether they group */
  previous?: MessageType;
}) {
  if (message.system) return <DiscordSystemMessage message={message} context={context} />;

  const { features } = context;
  const authorOptions = { serverTags: features.uiServerTags.enabled };
  // a forward has no content of its own; what it shows lives in the snapshot
  const forwarded =
    message.reference?.type === MessageReferenceType.Forward ? message.messageSnapshots?.first() : undefined;
  const isCrosspost = !forwarded && message.reference && message.reference.guildId !== message.guild?.id;
  const invocation = commandInvocation(message);
  const { text, accessories } = bodyOf(forwarded ?? message, message, context);
  const parts = forwarded
    ? [
        <Forwarded
          key="forwarded"
          timestamp={forwarded.createdTimestamp ? new Date(forwarded.createdTimestamp).toISOString() : undefined}
        >
          {text}
          {accessories}
        </Forwarded>,
      ]
    : accessories;

  if (message.poll) parts.push(<DiscordPoll key="poll" poll={message.poll} />);
  if (message.reactions.cache.size > 0) {
    parts.push(<Reactions key="reactions" reactions={[...message.reactions.cache.values()]} />);
  }

  const thread = message.hasThread ? message.thread : null;
  const saved = features.threadMessages.enabled && message.hasThread ? context.threads?.get(message.id) : undefined;
  const threadId = thread?.id ?? message.id;
  if (thread) {
    parts.push(
      <DiscordThreadCard
        key="thread"
        threadId={threadId}
        name={thread.name}
        count={thread.messageCount}
        isArchived={Boolean(thread.archived)}
        // what was collected is the newest message even when the cache holds an older one, or none
        last={saved?.at(-1) ?? thread.lastMessage}
        fallback="Thread messages not saved."
        context={context}
      />
    );
  }
  if (saved) {
    parts.push(
      <ThreadMessages
        key="thread-messages"
        threadId={threadId}
        name={thread?.name}
        starter={{ member: message.member, user: message.author }}
        messages={saved}
        total={thread?.messageCount}
        context={context}
      />
    );
  }

  return (
    <MessageFrame
      id={`m-${message.id}`}
      author={{
        ...authorOf(message.member, message.author, authorOptions),
        appLabel: isCrosspost ? 'SERVER' : undefined,
      }}
      timestamp={message.createdAt.toISOString()}
      isEdited={message.editedAt !== null}
      isContinuation={continuesGroup(message, previous)}
      isHighlighted={message.mentions.everyone}
      above={
        <>
          <MessageReply message={message} context={context} />
          {invocation && (
            <CommandLine
              user={authorOf(
                message.guild?.members.cache.get(invocation.user.id) ?? null,
                invocation.user,
                authorOptions
              )}
              command={invocation.command}
            />
          )}
        </>
      }
      accessories={parts.length > 0 ? parts : undefined}
      data-author-id={message.author.id}
      data-author-name={displayName(message.member, message.author)}
      data-pinned={message.pinned ? 'true' : undefined}
      data-timestamp={message.createdAt.toISOString()}
    >
      {forwarded ? undefined : text}
    </MessageFrame>
  );
}
