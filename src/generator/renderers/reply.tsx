import { DiscordReply } from '../discordComponents';
import { type GuildMember, type Message, MessageReferenceType, type User, UserFlags } from 'discord.js';
import type { RenderMessageContext } from '..';
import React from 'react';
import { displayName, roleColor } from '../../utils/buildProfiles';
import { commandInvocation } from '../../utils/commandInvocation';
import MessageContent, { RenderType } from './content';

function authorProps(member: GuildMember | null, user: User) {
  return {
    author: displayName(member, user),
    avatar: user.avatarURL({ size: 32 }) ?? undefined,
    roleColor: roleColor(member),
    verified: user.flags?.has(UserFlags.VerifiedBot),
  };
}

export default async function MessageReply({ message, context }: { message: Message; context: RenderMessageContext }) {
  if (!message.reference) return null;
  // a forward also carries a reference, but it is rendered from its snapshot
  if (message.reference.type === MessageReferenceType.Forward) return null;
  if (message.reference.guildId !== message.guild?.id) return null;

  // a reply that pings its author lists them among the mentions, and the client marks the name with an @
  const pinged = (userId: string) => message.mentions.users.has(userId);

  const referencedId = message.reference.messageId;
  const exported = context.messages.find((m) => m.id === referencedId);
  // discord.js caches the message a reply points at, so one older than the export still shows; a partial one
  // has no author to show
  const cached = referencedId ? message.channel.messages.cache.get(referencedId) : undefined;
  const referencedMessage = exported ?? (cached?.partial ? undefined : cached);

  if (!referencedMessage) {
    const repliedUser = message.mentions.repliedUser;
    const author = repliedUser
      ? {
          ...authorProps(message.guild?.members.cache.get(repliedUser.id) ?? null, repliedUser),
          bot: repliedUser.bot,
          mentions: pinged(repliedUser.id),
        }
      : {};
    return (
      <DiscordReply slot="reply" {...author}>
        <em>Message could not be loaded.</em>
      </DiscordReply>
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
    <DiscordReply
      slot="reply"
      {...authorProps(referencedMessage.member, referencedMessage.author)}
      edited={!isCommand && referencedMessage.editedAt !== null}
      attachment={referencedMessage.attachments.size > 0}
      bot={!isCrossPost && referencedMessage.author.bot}
      op={isOp}
      server={isCrossPost ?? undefined}
      command={isCommand}
      mentions={pinged(referencedMessage.author.id)}
    >
      {referencedMessage.content ? (
        <span data-goto={goto}>
          <MessageContent content={referencedMessage.content} context={{ ...context, type: RenderType.REPLY }} />
        </span>
      ) : isCommand ? (
        placeholder('command')
      ) : referencedMessage.stickers?.size > 0 && referencedMessage.attachments.size === 0 ? (
        placeholder('sticker')
      ) : (
        placeholder('attachment')
      )}
    </DiscordReply>
  );
}
