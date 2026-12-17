import { DiscordReaction, DiscordReactions, DiscordSystemMessage } from '../discordComponents';
import { MessageType, type GuildMember, type Message, type User } from 'discord.js';
import React from 'react';
import type { RenderMessageContext } from '..';
import { displayName, roleColor } from '../../utils/buildProfiles';
import MessageContent, { RenderType } from './content';
import { parseDiscordEmoji } from '../../utils/utils';
import { ThreadMessages } from './threadMessages';

type SystemIcon = 'join' | 'leave' | 'call' | 'missed-call' | 'boost' | 'edit' | 'thread' | 'pin' | 'alert';

interface SystemLine {
  icon: SystemIcon;
  body: React.ReactNode;
  idPrefix?: string;
}

type SystemLineRenderer = (message: Message, context: RenderMessageContext) => SystemLine | null;

// a system message whose type has no entry is left out of the transcript
const SYSTEM_LINES: Partial<Record<MessageType, SystemLineRenderer>> = {
  [MessageType.RecipientAdd]: (message) => {
    const added = message.mentions.users.first();
    return {
      icon: 'join',
      body: (
        <>
          <Author message={message} /> added {added ? <Mentioned message={message} user={added} /> : 'someone'} to the{' '}
          {membershipPlace(message)}.
        </>
      ),
    };
  },
  [MessageType.RecipientRemove]: (message) => {
    const removed = message.mentions.users.first();
    if (!removed || removed.id === message.author.id) {
      return {
        icon: 'leave',
        body: (
          <>
            <Author message={message} /> left the {membershipPlace(message)}.
          </>
        ),
      };
    }
    return {
      icon: 'leave',
      body: (
        <>
          <Author message={message} /> removed <Mentioned message={message} user={removed} /> from the{' '}
          {membershipPlace(message)}.
        </>
      ),
    };
  },

  [MessageType.UserJoin]: (message) => ({ icon: 'join', body: <JoinMessage message={message} /> }),

  [MessageType.ChannelPinnedMessage]: (message) => ({
    icon: 'pin',
    body: (
      <>
        <Author message={message} /> pinned <i data-goto={message.reference?.messageId}>a message</i> to this channel.
        {message.reactions.cache.size > 0 && (
          <DiscordReactions slot="reactions">
            {message.reactions.cache.map((reaction, id) => (
              <DiscordReaction
                key={`${message.id}r${id}`}
                name={reaction.emoji.name!}
                emoji={parseDiscordEmoji(reaction.emoji)}
                count={reaction.count}
              />
            ))}
          </DiscordReactions>
        )}
      </>
    ),
  }),

  [MessageType.GuildBoost]: boostLine,
  [MessageType.GuildBoostTier1]: boostLine,
  [MessageType.GuildBoostTier2]: boostLine,
  [MessageType.GuildBoostTier3]: boostLine,

  [MessageType.ThreadCreated]: (message, context) => ({
    icon: 'thread',
    body: (
      <>
        <Author message={message} /> started a thread: <strong>{message.content}</strong>. See all{' '}
        <strong>threads</strong>.
        <ThreadPreviewBox message={message} context={context} />
      </>
    ),
  }),

  [MessageType.ThreadStarterMessage]: (message) => ({
    icon: 'thread',
    // the starter message has the id of the message the thread came from, which the page already uses
    idPrefix: 'ms',
    body: (
      <>
        <Author message={message} /> started a thread: <i data-goto={message.reference?.messageId}>{message.content}</i>
      </>
    ),
  }),

  [MessageType.PollResult]: (message) => {
    const fields = new Map((message.embeds[0]?.fields ?? []).map((field) => [field.name, field.value] as const));
    const question = fields.get('poll_question_text');
    const winner = fields.get('victor_answer_text');
    const winnerVotes = fields.get('victor_answer_votes');
    const totalVotes = fields.get('total_votes');

    return {
      icon: 'thread',
      body: (
        <>
          <Author message={message} />
          {"'s poll "}
          {question && <strong>{question}</strong>}
          {question && ' '}
          has closed.
          {winner && (
            <>
              {' '}
              Winner: <strong>{winner}</strong>
              {winnerVotes && ` with ${winnerVotes} ${winnerVotes === '1' ? 'vote' : 'votes'}`}
              {totalVotes && ` (${totalVotes} total)`}.
            </>
          )}
        </>
      ),
    };
  },
};

function boostLine(message: Message): SystemLine {
  return {
    icon: 'boost',
    body: (
      <>
        <Author message={message} /> boosted the server!
      </>
    ),
  };
}

export default async function SystemMessage({ message, context }: { message: Message; context: RenderMessageContext }) {
  const line = SYSTEM_LINES[message.type]?.(message, context);
  if (!line) return undefined;

  return (
    <DiscordSystemMessage
      id={`${line.idPrefix ?? 'm'}-${message.id}`}
      key={message.id}
      timestamp={message.createdAt.toISOString()}
      type={line.icon}
    >
      {line.body}
    </DiscordSystemMessage>
  );
}

function Person({ member, user }: { member: GuildMember | null; user: User }) {
  return <Highlight color={roleColor(member)}>{displayName(member, user)}</Highlight>;
}

function Author({ message }: { message: Message }) {
  return <Person member={message.member} user={message.author} />;
}

function Mentioned({ message, user }: { message: Message; user: User }) {
  return <Person member={message.mentions.members?.get(user.id) ?? null} user={user} />;
}

// Discord uses the same two types for members of a group DM and of a thread
function membershipPlace(message: Message) {
  return message.channel.isThread() ? 'thread' : 'group';
}

/**
 * The card under "started a thread": the thread's name and size, and the last
 * message in it. The thread is looked up by the id its system message points
 * at, which is also what the thread's own message block is labelled with, so
 * the modal script can open it from here.
 */
export async function ThreadPreviewBox({ message, context }: { message: Message; context: RenderMessageContext }) {
  const threadId = message.reference?.channelId;
  const thread = threadId ? message.guild?.channels.cache.get(threadId) : undefined;
  const saved = threadId ? context.threads?.get(threadId) : undefined;
  // what was collected is the newest message even when the cache holds an older one
  const last = saved?.at(-1) ?? (thread?.isThread() ? thread.lastMessage : null);
  // the thread knows its own size; the collected messages only know what was kept
  const count = thread?.isThread() && typeof thread.messageCount === 'number' ? thread.messageCount : saved?.length;
  const color = roleColor(last?.member);
  // a thread started from a message has that message's id, and the message shows the thread's messages itself
  const startedFromExported = context.messages.some(
    (other) => other.id === threadId && other.hasThread && !other.system
  );

  return (
    // the slot puts the card after the sentence and its timestamp instead of between them
    <div className="discord-thread-preview-container" slot="thread">
      <div className="discord-thread-preview-box" data-thread-id={threadId} data-thread-name={message.content}>
        <div className="discord-thread-preview-header">
          {message.content}
          {count ? <span>{`${count} message${count > 1 ? 's' : ''} ›`}</span> : null}
        </div>
        {last && (
          <div className="discord-thread-preview-message">
            <img src={last.author.displayAvatarURL({ size: 16, extension: 'png' })} alt="" />
            <strong style={color ? { color } : undefined}>{displayName(last.member, last.author)}</strong>
            <span>
              {last.content ? (
                <MessageContent
                  content={last.content.length > 128 ? last.content.substring(0, 125) + '...' : last.content}
                  context={{ ...context, type: RenderType.REPLY }}
                />
              ) : (
                <em>{last.attachments.size > 0 ? 'Attachment' : 'Message'}</em>
              )}
            </span>
          </div>
        )}
      </div>
      {threadId && saved && context.features.threadMessages.enabled && !startedFromExported && (
        <ThreadMessages
          threadId={threadId}
          name={message.content}
          starter={{ member: message.member, user: message.author }}
          messages={saved}
          total={thread?.isThread() ? thread.messageCount : undefined}
          context={context}
        />
      )}
    </div>
  );
}

function Highlight({ children, color }: { children: React.ReactNode; color?: string }) {
  return <i style={color ? { color } : undefined}>{children}</i>;
}

const allJoinMessages = [
  '{user} just joined the server - glhf!',
  '{user} just joined. Everyone, look busy!',
  '{user} just joined. Can I get a heal?',
  '{user} joined your party.',
  '{user} joined. You must construct additional pylons.',
  'Ermagherd. {user} is here.',
  'Welcome, {user}. Stay awhile and listen.',
  'Welcome, {user}. We were expecting you ( ͡° ͜ʖ ͡°)',
  'Welcome, {user}. We hope you brought pizza.',
  'Welcome {user}. Leave your weapons by the door.',
  'A wild {user} appeared.',
  'Swoooosh. {user} just landed.',
  'Brace yourselves {user} just joined the server.',
  '{user} just joined. Hide your bananas.',
  '{user} just arrived. Seems OP - please nerf.',
  '{user} just slid into the server.',
  'A {user} has spawned in the server.',
  'Big {user} showed up!',
  "Where's {user}? In the server!",
  '{user} hopped into the server. Kangaroo!!',
  '{user} just showed up. Hold my beer.',
  'Challenger approaching - {user} has appeared!',
  "It's a bird! It's a plane! Nevermind, it's just {user}.",
  "It's {user}! Praise the sun! \\\\[T]/",
  'Never gonna give {user} up. Never gonna let {user} down.',
  'Ha! {user} has joined! You activated my trap card!',
  'Cheers, love! {user} is here!',
  'Hey! Listen! {user} has joined!',
  "We've been expecting you {user}",
  "It's dangerous to go alone, take {user}!",
  "{user} has joined the server! It's super effective!",
  'Cheers, love! {user} is here!',
  '{user} is here, as the prophecy foretold.',
  "{user} has arrived. Party's over.",
  'Ready player {user}',
  '{user} is here to kick butt and chew bubblegum. And {user} is all out of gum.',
  "Hello. Is it {user} you're looking for?",
];

function JoinMessage({ message }: { message: Message }) {
  // picked from the date, so exporting the same channel twice gives the same text
  const template = allJoinMessages[message.createdTimestamp % allJoinMessages.length];

  return template
    .split('{user}')
    .flatMap((item, i) => [item, <Author message={message} key={i} />])
    .slice(0, -1);
}
