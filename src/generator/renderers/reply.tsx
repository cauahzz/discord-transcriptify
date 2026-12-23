import { type Message, MessageReferenceType } from 'discord.js';
import { Reply } from 'discord-message-react';
import React from 'react';
import type { RenderMessageContext } from '..';
import { authorOf } from '../../utils/buildProfiles';
import { commandInvocation } from '../../utils/commandInvocation';
import MessageContent from './content';

export default function MessageReply({ message, context }: { message: Message; context: RenderMessageContext }) {
  if (!message.reference) return null;
  // a forward also carries a reference, but it is rendered from its snapshot
  if (message.reference.type === MessageReferenceType.Forward) return null;
  if (message.reference.guildId !== message.guild?.id) return null;

  const options = { serverTags: context.features.uiServerTags.enabled };
  // a reply that pings its author lists them among the mentions, and the client marks the name with an @
  const pinged = (userId: string) => message.mentions.users.has(userId);

  const referencedId = message.reference.messageId;
  const exported = context.messages.find((m) => m.id === referencedId);
  // discord.js caches the message a reply points at, so one older than the export still shows; a partial one
  // has no author to show
  const cached = referencedId ? message.channel.messages.cache.get(referencedId) : undefined;
  const referencedMessage = exported ?? (cached?.partial ? undefined : cached);

  if (!referencedMessage) {
    const user = message.mentions.repliedUser;
    const member = (user && message.guild?.members.cache.get(user.id)) ?? null;
    return (
      <Reply author={user ? authorOf(member, user, options) : undefined} isPinged={Boolean(user && pinged(user.id))}>
        <em>Message could not be loaded.</em>
      </Reply>
    );
  }

  const isCrossPost = referencedMessage.reference && referencedMessage.reference.guildId !== message.guild?.id;
  const isCommand = commandInvocation(referencedMessage) !== null;
  const isOp = message.channel?.isThread() && referencedMessage.author.id === message.channel.ownerId;
  // only a message on the page can be jumped to
  const goto = exported ? referencedMessage.id : undefined;
  const placeholder = (what: string) => (
    <em data-goto={goto}>{goto ? `Click to see ${what}.` : what.charAt(0).toUpperCase() + what.slice(1)}</em>
  );

  return (
    <Reply
      author={{
        ...authorOf(referencedMessage.member, referencedMessage.author, options),
        appLabel: isCrossPost ? 'SERVER' : isOp && !referencedMessage.author.bot ? 'OP' : undefined,
      }}
      isPinged={pinged(referencedMessage.author.id)}
      isEdited={!isCommand && referencedMessage.editedAt !== null}
      hasAttachment={referencedMessage.attachments.size > 0}
    >
      {referencedMessage.content ? (
        <span data-goto={goto}>
          <MessageContent content={referencedMessage.content} context={context} mode="reply" />
        </span>
      ) : isCommand ? (
        placeholder('command')
      ) : referencedMessage.stickers?.size > 0 && referencedMessage.attachments.size === 0 ? (
        placeholder('sticker')
      ) : (
        placeholder('attachment')
      )}
    </Reply>
  );
}
