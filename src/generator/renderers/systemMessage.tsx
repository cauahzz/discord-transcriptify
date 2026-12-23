import { DiscordReaction, DiscordReactions, DiscordSystemMessage } from '../discordComponents';
import { MessageType, type GuildMember, type Message, type User } from 'discord.js';
import { emojiUrl } from 'discord-message-react';
import React from 'react';
import type { RenderMessageContext } from '..';
import { displayName, roleColor } from '../../utils/buildProfiles';
import MessageContent from './content';
import { emptyMessageLabel, formatDate, threadNotice } from '../../utils/utils';
import { ThreadMessages } from './threadMessages';

type SystemIcon = 'join' | 'leave' | 'call' | 'missed-call' | 'boost' | 'edit' | 'thread' | 'pin' | 'alert';

interface SystemLine {
  icon: SystemIcon;
  body: React.ReactNode;
  idPrefix?: string;
}

type SystemLineRenderer = (message: Message, context: RenderMessageContext) => SystemLine | null;

// most lines are the author followed by what they did
function authorDid(
  icon: SystemIcon,
  action: (message: Message, context: RenderMessageContext) => React.ReactNode
): SystemLineRenderer {
  return (message, context) => ({
    icon,
    body: (
      <>
        <Author message={message} /> {action(message, context)}
      </>
    ),
  });
}

// the four boost types differ only in the level the server reached, if any
function boosted(level?: number): SystemLineRenderer {
  return authorDid('boost', (message) => (
    <>
      just boosted the server
      {message.content && (
        <>
          {' '}
          <strong>{message.content}</strong> times
        </>
      )}
      !
      {level && (
        <>
          {' '}
          {guildName(message)} has achieved <strong>Level {level}!</strong>
        </>
      )}
    </>
  ));
}

// a system message whose type has no entry is left out of the transcript
const SYSTEM_LINES: Partial<Record<MessageType, SystemLineRenderer>> = {
  [MessageType.UserJoin]: (message) => ({ icon: 'join', body: <JoinMessage message={message} /> }),

  [MessageType.RecipientAdd]: authorDid('join', (message) => {
    const added = message.mentions.users.first();
    return (
      <>
        added {added ? <Mentioned message={message} user={added} /> : 'someone'} to the {membershipPlace(message)}.
      </>
    );
  }),

  [MessageType.RecipientRemove]: authorDid('leave', (message) => {
    const removed = message.mentions.users.first();
    if (!removed || removed.id === message.author.id) return `left the ${membershipPlace(message)}.`;
    return (
      <>
        removed <Mentioned message={message} user={removed} /> from the {membershipPlace(message)}.
      </>
    );
  }),

  [MessageType.Call]: (message) => {
    const call = message.call;
    // a call nobody else picked up is one the other side missed
    const missed = call?.endedTimestamp != null && call.participants.length <= 1;
    const lasted =
      call?.endedTimestamp != null
        ? ` that lasted ${humanizeDuration(call.endedTimestamp - message.createdTimestamp)}`
        : '';
    return {
      icon: missed ? 'missed-call' : 'call',
      body: (
        <>
          <Author message={message} /> started a call{lasted}.
        </>
      ),
    };
  },

  [MessageType.ChannelNameChange]: authorDid('edit', (message) => {
    // a group DM whose name was cleared sends the change with no content
    if (!message.content) return 'removed the custom group name.';
    const forumPost = message.channel.isThread() && message.channel.parent?.isThreadOnly();
    return (
      <>
        changed the {forumPost ? 'post title' : 'channel name'}: <strong>{message.content}</strong>.
      </>
    );
  }),

  [MessageType.ChannelIconChange]: authorDid('edit', () => 'changed the channel icon.'),

  [MessageType.ChannelPinnedMessage]: authorDid('pin', (message) => (
    <>
      pinned <i data-goto={message.reference?.messageId}>a message</i> to this channel. See all{' '}
      <i data-open-pins="">pinned messages</i>.
      {message.reactions.cache.size > 0 && (
        <DiscordReactions slot="reactions">
          {message.reactions.cache.map((reaction, id) => (
            <DiscordReaction
              key={`${message.id}r${id}`}
              name={reaction.emoji.name!}
              emoji={emojiUrl(reaction.emoji)}
              count={reaction.count}
            />
          ))}
        </DiscordReactions>
      )}
    </>
  )),

  [MessageType.GuildBoost]: boosted(),
  [MessageType.GuildBoostTier1]: boosted(1),
  [MessageType.GuildBoostTier2]: boosted(2),
  [MessageType.GuildBoostTier3]: boosted(3),

  [MessageType.ChannelFollowAdd]: authorDid('join', (message) => (
    <>
      has added <strong>{message.content}</strong> to this channel. Its most important updates will show up here.
    </>
  )),

  [MessageType.ThreadCreated]: authorDid('thread', (message, context) => (
    <>
      started a thread: <strong>{message.content}</strong>. See all <strong>threads</strong>.
      <ThreadPreviewBox message={message} context={context} />
    </>
  )),

  [MessageType.ThreadStarterMessage]: (message) => {
    // this message has no text of its own; discord.js caches the one the thread came from in the thread
    const startedFrom = message.reference?.messageId
      ? message.channel.messages.cache.get(message.reference.messageId)
      : undefined;
    return {
      icon: 'thread',
      // the starter message has the id of the message the thread came from, which the page already uses
      idPrefix: 'ms',
      body: (
        <>
          <Author message={message} /> started a thread:{' '}
          <i data-goto={message.reference?.messageId}>
            {startedFrom?.content || "Sorry, we couldn't load the first message in this thread"}
          </i>
        </>
      ),
    };
  },

  [MessageType.AutoModerationAction]: (message) => {
    const fields = embedFields(message);
    const rule = fields.get('rule_name');
    const channelId = fields.get('channel_id');
    // named in plain text: a mention pill does not fit the line
    const channel = channelId ? message.client.channels.cache.get(channelId) : undefined;
    const channelName = channel && 'name' in channel ? channel.name : undefined;
    return {
      icon: 'alert',
      body: (
        <>
          AutoMod flagged a message from <Author message={message} />
          {channelName && (
            <>
              {' in '}
              <strong>#{channelName}</strong>
            </>
          )}
          {rule && (
            <>
              {' for the rule '}
              <strong>{rule}</strong>
            </>
          )}
          .
        </>
      ),
    };
  },

  [MessageType.RoleSubscriptionPurchase]: authorDid('boost', (message) => {
    const subscription = message.roleSubscriptionData;
    if (!subscription) return 'joined a server subscription!';
    const months = subscription.totalMonthsSubscribed;
    return (
      <>
        {subscription.isRenewal ? 'renewed' : 'joined'} <strong>{subscription.tierName}</strong> and has been a
        subscriber of {guildName(message)} for {months} {months === 1 ? 'month' : 'months'}!
      </>
    );
  }),

  [MessageType.StageStart]: authorDid('call', (message) => (
    <>
      started <strong>{message.content}</strong>
    </>
  )),
  [MessageType.StageEnd]: authorDid('call', (message) => (
    <>
      ended <strong>{message.content}</strong>
    </>
  )),
  [MessageType.StageSpeaker]: authorDid('call', () => 'is now a speaker.'),
  [MessageType.StageTopic]: authorDid('edit', (message) => (
    <>
      changed the Stage topic: <strong>{message.content}</strong>
    </>
  )),

  [MessageType.GuildIncidentAlertModeEnabled]: authorDid('alert', (message, context) => {
    // the content is when the actions expire, drawn like a timestamp in a message
    const until = Date.parse(message.content);
    if (Number.isNaN(until)) return 'enabled security actions.';
    return (
      <>
        enabled security actions until{' '}
        <span className="discord-system-date">
          <MessageContent content={`<t:${Math.floor(until / 1000)}:f>`} context={context} />
        </span>
        .
      </>
    );
  }),
  [MessageType.GuildIncidentAlertModeDisabled]: authorDid('alert', () => 'disabled security actions.'),
  [MessageType.GuildIncidentReportRaid]: authorDid('alert', (message) => `reported a raid in ${guildName(message)}.`),
  [MessageType.GuildIncidentReportFalseAlarm]: authorDid(
    'alert',
    (message) => `reported a false alarm in ${guildName(message)}.`
  ),

  [MessageType.PollResult]: (message) => {
    const fields = embedFields(message);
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

function guildName(message: Message) {
  return message.guild?.name ?? 'the server';
}

// some system messages carry their data as the fields of an embed the client never shows
function embedFields(message: Message) {
  return new Map((message.embeds[0]?.fields ?? []).map((field) => [field.name, field.value] as const));
}

// worded like the client's own call log
function humanizeDuration(milliseconds: number) {
  const minutes = Math.round(milliseconds / 60_000);
  const hours = Math.round(milliseconds / 3_600_000);
  if (milliseconds < 45_000) return 'a few seconds';
  if (milliseconds < 90_000) return 'a minute';
  if (minutes < 45) return `${minutes} minutes`;
  if (minutes < 90) return 'an hour';
  return `${hours} hours`;
}

export default async function SystemMessage({ message, context }: { message: Message; context: RenderMessageContext }) {
  const line = SYSTEM_LINES[message.type]?.(message, context);
  if (!line) return undefined;

  return (
    <DiscordSystemMessage
      id={`${line.idPrefix ?? 'm'}-${message.id}`}
      key={message.id}
      timestamp={message.createdAt.toISOString()}
      data-timestamp={message.createdAt.toISOString()}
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
  const notice = threadNotice(count, Boolean(thread?.isThread() && thread.archived));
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
          <span>{count ? `${count} Message${count > 1 ? 's' : ''} ›` : 'See Thread ›'}</span>
        </div>
        {notice && <div className="discord-thread-preview-message">{notice}</div>}
        {!notice && last && (
          <div className="discord-thread-preview-message">
            <img src={last.author.displayAvatarURL({ size: 16, extension: 'png' })} alt="" />
            {last.author.bot && <b className="discord-thread-preview-app">APP</b>}
            <strong style={color ? { color } : undefined}>{displayName(last.member, last.author)}</strong>
            <span>
              {last.content ? (
                <MessageContent
                  content={last.content.length > 128 ? last.content.substring(0, 125) + '...' : last.content}
                  context={context}
                  mode="reply"
                />
              ) : (
                <em>{emptyMessageLabel(last)}</em>
              )}
            </span>
            <time dateTime={last.createdAt.toISOString()} data-relative-time={last.createdAt.toISOString()}>
              {formatDate(last.createdAt)}
            </time>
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

// the client's current welcome lines, in its order: it picks one by the message timestamp
const allJoinMessages = [
  '{user} joined the party.',
  '{user} is here.',
  'Welcome, {user}. We hope you brought pizza.',
  'A wild {user} appeared.',
  '{user} just landed.',
  '{user} just slid into the server.',
  '{user} just showed up!',
  'Welcome {user}. Say hi!',
  '{user} hopped into the server.',
  'Everyone welcome {user}!',
  "Glad you're here, {user}.",
  'Good to see you, {user}.',
  'Yay you made it, {user}!',
];

function JoinMessage({ message }: { message: Message }) {
  // picked from the date as the client does, so the line matches what Discord showed
  const template = allJoinMessages[message.createdTimestamp % allJoinMessages.length];

  return template
    .split('{user}')
    .flatMap((item, i) => [item, <Author message={message} key={i} />])
    .slice(0, -1);
}
