import { MessageType, type GuildMember, type Message, type User } from 'discord.js';
import { Reactions, SystemMessage as Line, type LabelValues, type SystemIcon } from 'discord-message-react';
import React from 'react';
import type { RenderMessageContext } from '..';
import { displayName, roleColor } from '../../utils/buildProfiles';
import MessageContent from './content';
import { Label, type LabelName } from './label';
import { DiscordThreadCard } from './threadCard';
import { ThreadMessages } from './threadMessages';

interface SystemLine {
  icon: SystemIcon;
  body: React.ReactNode;
  /** what goes under the sentence and its time */
  below?: React.ReactNode;
  idPrefix?: string;
}

type SystemLineRenderer = (message: Message, context: RenderMessageContext) => SystemLine | null;

type Sentence = LabelName | [name: LabelName, values: LabelValues];

// most lines are a sentence about its author
function authorDid(
  icon: SystemIcon,
  sentence: (message: Message, context: RenderMessageContext) => Sentence
): SystemLineRenderer {
  return (message, context) => {
    const said = sentence(message, context);
    const [name, values] = typeof said === 'string' ? [said, undefined] : said;
    return { icon, body: <Label name={name} values={{ user: <Author message={message} />, ...values }} /> };
  };
}

// the four boost types differ only in the level the server reached, if any
function boosted(level?: number): SystemLineRenderer {
  return (message) => ({
    icon: 'boost',
    body: (
      <>
        <Label
          name={message.content ? 'boostedTimes' : 'boosted'}
          values={{ user: <Author message={message} />, count: <strong>{message.content}</strong> }}
        />
        {level && (
          <>
            {' '}
            <Label
              name="boostLevel"
              values={{
                server: <GuildName message={message} />,
                level: (
                  <strong>
                    <Label name="level" values={{ level }} />
                  </strong>
                ),
              }}
            />
          </>
        )}
      </>
    ),
  });
}

// in the order of the client
const WELCOMES = [
  'welcome1',
  'welcome2',
  'welcome3',
  'welcome4',
  'welcome5',
  'welcome6',
  'welcome7',
  'welcome8',
  'welcome9',
  'welcome10',
  'welcome11',
  'welcome12',
  'welcome13',
] as const;

// a system message whose type has no entry is left out of the transcript
const SYSTEM_LINES: Partial<Record<MessageType, SystemLineRenderer>> = {
  // picked from the date as the client does, so the line matches what Discord showed
  [MessageType.UserJoin]: authorDid('join', (message) => WELCOMES[message.createdTimestamp % WELCOMES.length]),

  [MessageType.RecipientAdd]: authorDid('join', (message) => {
    const added = message.mentions.users.first();
    return [
      message.channel.isThread() ? 'addedToThread' : 'addedToGroup',
      { other: added ? <Mentioned message={message} user={added} /> : <Label name="someone" /> },
    ];
  }),

  [MessageType.RecipientRemove]: authorDid('leave', (message) => {
    const removed = message.mentions.users.first();
    const isThread = message.channel.isThread();
    if (!removed || removed.id === message.author.id) return isThread ? 'leftThread' : 'leftGroup';
    return [
      isThread ? 'removedFromThread' : 'removedFromGroup',
      { other: <Mentioned message={message} user={removed} /> },
    ];
  }),

  [MessageType.Call]: (message, context) => {
    const call = message.call;
    const ended = call?.endedTimestamp;
    // a call nobody else picked up is one the other side missed
    const missed = ended != null && call != null && call.participants.length <= 1;
    return authorDid(missed ? 'missed-call' : 'call', () =>
      ended == null
        ? 'startedCall'
        : ['startedCallThatLasted', { duration: <Duration milliseconds={ended - message.createdTimestamp} /> }]
    )(message, context);
  },

  [MessageType.ChannelNameChange]: authorDid('edit', (message) => {
    // a group DM whose name was cleared sends the change with no content
    if (!message.content) return 'removedGroupName';
    const forumPost = message.channel.isThread() && message.channel.parent?.isThreadOnly();
    return [forumPost ? 'changedPostTitle' : 'changedChannelName', { name: <strong>{message.content}</strong> }];
  }),

  [MessageType.ChannelIconChange]: authorDid('edit', () => 'changedChannelIcon'),

  [MessageType.ChannelPinnedMessage]: authorDid('pin', (message) => [
    'pinned',
    {
      message: (
        <strong data-goto={message.reference?.messageId}>
          <Label name="pinnedLink" />
        </strong>
      ),
      pins: (
        <strong data-open-pins="">
          <Label name="pinsLink" />
        </strong>
      ),
    },
  ]),

  [MessageType.GuildBoost]: boosted(),
  [MessageType.GuildBoostTier1]: boosted(1),
  [MessageType.GuildBoostTier2]: boosted(2),
  [MessageType.GuildBoostTier3]: boosted(3),

  [MessageType.ChannelFollowAdd]: authorDid('join', (message) => [
    'followed',
    { channel: <strong>{message.content}</strong> },
  ]),

  [MessageType.ThreadCreated]: (message, context) => ({
    ...authorDid('thread', () => [
      'startedThread',
      {
        thread: <strong>{message.content}</strong>,
        threads: (
          <strong>
            <Label name="threadsLink" />
          </strong>
        ),
      },
    ])(message, context)!,
    below: <ThreadPreview message={message} context={context} />,
  }),

  [MessageType.ThreadStarterMessage]: (message, context) => {
    // this message has no text of its own; discord.js caches the one the thread came from in the thread
    const startedFrom = message.reference?.messageId
      ? message.channel.messages.cache.get(message.reference.messageId)
      : undefined;
    return {
      ...authorDid('thread', () => [
        'startedThreadFrom',
        {
          message: (
            <strong data-goto={message.reference?.messageId}>
              {startedFrom?.content || <Label name="firstMessageNotLoaded" />}
            </strong>
          ),
        },
      ])(message, context)!,
      // the starter message has the id of the message the thread came from, which the page already uses
      idPrefix: 'ms',
    };
  },

  [MessageType.AutoModerationAction]: authorDid('alert', (message) => {
    const fields = embedFields(message);
    const rule = fields.get('rule_name');
    const channelId = fields.get('channel_id');
    // named in plain text: a mention pill does not fit the line
    const channel = channelId ? message.client.channels.cache.get(channelId) : undefined;
    const channelName = channel && 'name' in channel ? channel.name : undefined;
    const values = { channel: <strong>#{channelName}</strong>, rule: <strong>{rule}</strong> };
    if (channelName) return [rule ? 'flaggedInChannelForRule' : 'flaggedInChannel', values];
    return [rule ? 'flaggedForRule' : 'flagged', values];
  }),

  [MessageType.RoleSubscriptionPurchase]: authorDid('boost', (message) => {
    const subscription = message.roleSubscriptionData;
    if (!subscription) return 'subscribed';
    const count = subscription.totalMonthsSubscribed;
    return [
      subscription.isRenewal ? 'subscriptionRenewed' : 'subscriptionJoined',
      {
        tier: <strong>{subscription.tierName}</strong>,
        server: <GuildName message={message} />,
        duration: <Label name={count === 1 ? 'month' : 'months'} values={{ count }} />,
      },
    ];
  }),

  [MessageType.StageStart]: authorDid('call', (message) => [
    'stageStarted',
    { topic: <strong>{message.content}</strong> },
  ]),
  [MessageType.StageEnd]: authorDid('call', (message) => ['stageEnded', { topic: <strong>{message.content}</strong> }]),
  [MessageType.StageSpeaker]: authorDid('call', () => 'stageSpeaker'),
  [MessageType.StageTopic]: authorDid('edit', (message) => [
    'stageTopic',
    { topic: <strong>{message.content}</strong> },
  ]),

  [MessageType.GuildIncidentAlertModeEnabled]: authorDid('alert', (message, context) => {
    // the content is when the actions expire, drawn like a timestamp in a message
    const until = Date.parse(message.content);
    if (Number.isNaN(until)) return 'securityEnabled';
    return [
      'securityEnabledUntil',
      { date: <MessageContent content={`<t:${Math.floor(until / 1000)}:f>`} context={context} /> },
    ];
  }),
  [MessageType.GuildIncidentAlertModeDisabled]: authorDid('alert', () => 'securityDisabled'),
  [MessageType.GuildIncidentReportRaid]: authorDid('alert', (message) => [
    'raidReported',
    { server: <GuildName message={message} /> },
  ]),
  [MessageType.GuildIncidentReportFalseAlarm]: authorDid('alert', (message) => [
    'falseAlarmReported',
    { server: <GuildName message={message} /> },
  ]),

  [MessageType.PollResult]: (message) => {
    const fields = embedFields(message);
    const question = fields.get('poll_question_text');
    const winner = fields.get('victor_answer_text');
    const winnerVotes = fields.get('victor_answer_votes');
    const totalVotes = fields.get('total_votes');
    const votes = winnerVotes === '1' ? 'pollWinnerVote' : 'pollWinnerVotes';

    return {
      icon: 'thread',
      body: (
        <>
          <Label
            name={question ? 'pollClosed' : 'untitledPollClosed'}
            values={{ user: <Author message={message} />, question: <strong>{question}</strong> }}
          />
          {winner && (
            <>
              {' '}
              <Label
                name={!winnerVotes ? 'pollWinner' : totalVotes ? votes : `${votes}Alone`}
                values={{ answer: <strong>{winner}</strong>, count: winnerVotes, total: totalVotes }}
              />
            </>
          )}
        </>
      ),
    };
  },
};

function GuildName({ message }: { message: Message }) {
  return message.guild?.name ?? <Label name="theServer" />;
}

// some system messages carry their data as the fields of an embed the client never shows
function embedFields(message: Message) {
  return new Map((message.embeds[0]?.fields ?? []).map((field) => [field.name, field.value] as const));
}

// worded like the client's own call log
function Duration({ milliseconds }: { milliseconds: number }) {
  const minutes = Math.round(milliseconds / 60_000);
  if (milliseconds < 45_000) return <Label name="aFewSeconds" />;
  if (milliseconds < 90_000) return <Label name="aMinute" />;
  if (minutes < 45) return <Label name="minutes" values={{ count: minutes }} />;
  if (minutes < 90) return <Label name="anHour" />;
  return <Label name="hours" values={{ count: Math.round(milliseconds / 3_600_000) }} />;
}

export default function SystemMessage({ message, context }: { message: Message; context: RenderMessageContext }) {
  const line = SYSTEM_LINES[message.type]?.(message, context);
  if (!line) return undefined;

  return (
    <Line
      id={`${line.idPrefix ?? 'm'}-${message.id}`}
      timestamp={message.createdAt.toISOString()}
      data-timestamp={message.createdAt.toISOString()}
      icon={line.icon}
      accessories={
        (line.below || message.reactions.cache.size > 0) && (
          <>
            {line.below}
            <Reactions reactions={[...message.reactions.cache.values()]} />
          </>
        )
      }
    >
      {line.body}
    </Line>
  );
}

function Person({ member, user }: { member: GuildMember | null; user: User }) {
  const color = roleColor(member);
  return <strong style={color ? { color } : undefined}>{displayName(member, user)}</strong>;
}

function Author({ message }: { message: Message }) {
  return <Person member={message.member} user={message.author} />;
}

function Mentioned({ message, user }: { message: Message; user: User }) {
  return <Person member={message.mentions.members?.get(user.id) ?? null} user={user} />;
}

/**
 * The card under "started a thread": the thread's name and size, and the last
 * message in it. The thread is looked up by the id its system message points
 * at, which is also what the thread's own message block is labelled with, so
 * the modal script can open it from here.
 */
function ThreadPreview({ message, context }: { message: Message; context: RenderMessageContext }) {
  const threadId = message.reference?.channelId;
  const channel = threadId ? message.guild?.channels.cache.get(threadId) : undefined;
  const thread = channel?.isThread() ? channel : undefined;
  const saved = threadId ? context.threads?.get(threadId) : undefined;
  // a thread started from a message has that message's id, and the message shows the thread's messages itself
  const startedFromExported = context.messages.some(
    (other) => other.id === threadId && other.hasThread && !other.system
  );

  return (
    <>
      <DiscordThreadCard
        threadId={threadId}
        name={message.content}
        // the thread knows its own size; the collected messages only know what was kept
        count={thread?.messageCount ?? saved?.length}
        isArchived={Boolean(thread?.archived)}
        // what was collected is the newest message even when the cache holds an older one
        last={saved?.at(-1) ?? thread?.lastMessage}
        context={context}
      />
      {threadId && saved && context.features.threadMessages.enabled && !startedFromExported && (
        <ThreadMessages
          threadId={threadId}
          name={message.content}
          starter={{ member: message.member, user: message.author }}
          messages={saved}
          total={thread?.messageCount}
          context={context}
        />
      )}
    </>
  );
}
