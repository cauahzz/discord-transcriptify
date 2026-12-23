import {
  DiscordBold,
  DiscordCodeBlock,
  DiscordCustomEmoji,
  DiscordInlineCode,
  DiscordItalic,
  DiscordMention,
  DiscordQuote,
  DiscordSpoiler,
  DiscordTime,
  DiscordUnderlined,
} from '../discordComponents';
import { isSafeLinkTarget, parseMarkdown, type MarkdownMode, type MarkdownNode } from 'discord-message-markdown';
import { ChannelType } from 'discord.js';
import React from 'react';
import type { RenderMessageContext } from '../';
import { parseDiscordEmoji } from '../../utils/utils';
import AnsiCodeBlock from './components/AnsiCodeBlock';

const CHANNELS_ICON = [
  'M18.5 23c.88 0 1.7-.25 2.4-.69l1.4 1.4a1 1 0 0 0 1.4-1.42l-1.39-1.4A4.5 4.5 0 1 0 18.5 23Zm0-2a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z',
  'M3 3a1 1 0 0 0 0 2h18a1 1 0 1 0 0-2H3ZM2 8a1 1 0 0 1 1-1h18a1 1 0 1 1 0 2H3a1 1 0 0 1-1-1ZM3 11a1 1 0 1 0 0 2h11a1 1 0 1 0 0-2H3ZM2 16a1 1 0 0 1 1-1h8a1 1 0 1 1 0 2H3a1 1 0 0 1-1-1ZM3 19a1 1 0 1 0 0 2h8a1 1 0 1 0 0-2H3Z',
];
const GUIDE_ICON = [
  'M11 3a1 1 0 1 1 2 0v2h5.75c.16 0 .3.07.4.2l2.63 3.5a.5.5 0 0 1 0 .6l-2.63 3.5a.5.5 0 0 1-.4.2H13v5h2a2 2 0 0 1 2 2v1a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1v-1c0-1.1.9-2 2-2h2v-5H2.8a.5.5 0 0 1-.44-.72L3.9 9.22a.5.5 0 0 0 0-.44L2.36 5.72A.5.5 0 0 1 2.81 5H11V3Z',
];

export enum RenderType {
  EMBED,
  /** the title of an embed or the name of one of its fields */
  TITLE,
  REPLY,
  NORMAL,
  WEBHOOK,
}

type RenderContentContext = RenderMessageContext & {
  type: RenderType;

  _internal?: {
    largeEmojis?: boolean;
  };
};

const MODES: Partial<Record<RenderType, MarkdownMode>> = {
  [RenderType.REPLY]: 'reply',
  [RenderType.TITLE]: 'title',
};

export default async function MessageContent({ content, context }: { content: string; context: RenderContentContext }) {
  if (context.type === RenderType.REPLY && content.length > 180) content = content.slice(0, 180) + '...';

  // Discord takes masked links in any message now, not only in embeds and webhooks
  const parsed = parseMarkdown(content, MODES[context.type]);

  const isEmoji = (node: MarkdownNode) => node.type === 'customEmoji' || node.type === 'unicodeEmoji';
  const isOnlyEmojis = parsed.every(
    (node) => isEmoji(node) || (node.type === 'text' && node.content.trim().length === 0)
  );
  if (isOnlyEmojis && context.type !== RenderType.TITLE) {
    const emojis = parsed.filter(isEmoji);
    if (emojis.length <= 25) {
      context._internal = {
        largeEmojis: true,
      };
    }
  }

  return <MarkdownNodes nodes={parsed} context={context} />;
}

async function MarkdownNodes({ nodes, context }: { nodes: MarkdownNode[]; context: RenderContentContext }) {
  return (
    <>
      {nodes.map((node, i) => (
        <SingleMarkdownNode node={node} context={context} key={i} />
      ))}
    </>
  );
}

async function SingleMarkdownNode({ node, context }: { node: MarkdownNode; context: RenderContentContext }) {
  switch (node.type) {
    case 'text':
      return node.content;

    case 'link':
      if (!isSafeLinkTarget(node.target)) {
        return <MarkdownNodes nodes={node.content} context={context} />;
      }
      return (
        <a href={node.target} target="_blank" rel="noopener noreferrer">
          <MarkdownNodes nodes={node.content} context={context} />
        </a>
      );

    case 'blockQuote':
      if (context.type === RenderType.REPLY) {
        // in one line, only a space keeps the quote apart from what follows it
        return (
          <>
            <MarkdownNodes nodes={node.content} context={context} />{' '}
          </>
        );
      }

      return (
        <DiscordQuote>
          <MarkdownNodes nodes={node.content} context={context} />
          {/* a browser hides the last line break of a block, and a quote may end in a blank line */}
          {(node.content.at(-1)?.type ?? 'br') === 'br' && <br />}
        </DiscordQuote>
      );

    case 'list': {
      const items = node.items.map((item, i) => (
        <li key={i}>
          <MarkdownNodes nodes={item} context={context} />
        </li>
      ));
      if (node.start === null) return <ul className="discord-list">{items}</ul>;

      // the client makes room for the longest number
      const digits = String(node.start + items.length - 1).length;
      return (
        <ol className="discord-list" start={node.start} style={{ marginLeft: `${(0.4 + 0.6 * digits).toFixed(1)}em` }}>
          {items}
        </ol>
      );
    }

    case 'br':
      if (context.type === RenderType.REPLY) return ' ';
      return <br />;

    case 'channel': {
      const { id } = node;
      const channel = await context.callbacks.resolveChannel(id);

      return (
        <DiscordMention type={channel ? (channel.isDMBased() ? 'channel' : getChannelType(channel.type)) : 'channel'}>
          {channel ? (channel.isDMBased() ? 'DM Channel' : channel.name) : `<#${id}>`}
        </DiscordMention>
      );
    }

    case 'role': {
      const { id } = node;
      const role = await context.callbacks.resolveRole(id);

      return (
        <DiscordMention
          type="role"
          color={context.type === RenderType.REPLY || !role || role.hexColor === '#000000' ? undefined : role.hexColor}
        >
          {role ? role.name : `<@&${id}>`}
        </DiscordMention>
      );
    }

    case 'user': {
      const { id } = node;
      const user = await context.callbacks.resolveUser(id);
      // in a server the client shows the member's nickname
      const member = 'guild' in context.channel ? context.channel.guild.members.cache.get(id) : undefined;

      return (
        <DiscordMention type="user" data-user-id={context.features.uiProfileCards.enabled ? id : undefined}>
          {member?.nickname ?? (user ? (user.displayName ?? user.username) : `<@${id}>`)}
        </DiscordMention>
      );
    }

    case 'here':
    case 'everyone':
      return (
        <DiscordMention type={'role'} highlight>
          {node.type}
        </DiscordMention>
      );

    case 'slashCommand':
      return <DiscordMention type="slash">{node.fullName}</DiscordMention>;

    case 'guildNavigation': {
      const labels = {
        customize: 'Channels & Roles',
        browse: 'Browse Channels',
        guide: 'Server Guide',
        'linked-roles': 'Linked Roles',
      };
      if (node.roleId) {
        const role = await context.callbacks.resolveRole(node.roleId);
        if (role) {
          return (
            <DiscordMention
              type="role"
              color={context.type === RenderType.REPLY || role.hexColor === '#000000' ? undefined : role.hexColor}
            >
              {role.name}
            </DiscordMention>
          );
        }
      }
      return (
        <span className="discord-mention discord-guild-navigation">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
            {(node.navigation === 'guide' ? GUIDE_ICON : CHANNELS_ICON).map((path) => (
              <path key={path} fillRule="evenodd" d={path} />
            ))}
          </svg>
          {labels[node.navigation]}
        </span>
      );
    }

    case 'codeBlock':
      if (context.type !== RenderType.REPLY) {
        if (node.language.toLowerCase() === 'ansi') return <AnsiCodeBlock code={node.content} />;
        return <DiscordCodeBlock language={node.language} code={node.content} />;
      }
      return <DiscordInlineCode>{node.content}</DiscordInlineCode>;

    case 'inlineCode':
      return <DiscordInlineCode>{node.content}</DiscordInlineCode>;

    case 'em':
      return (
        <DiscordItalic>
          <MarkdownNodes nodes={node.content} context={context} />
        </DiscordItalic>
      );

    case 'strong':
      return (
        <DiscordBold>
          <MarkdownNodes nodes={node.content} context={context} />
        </DiscordBold>
      );

    case 'underline':
      return (
        <DiscordUnderlined>
          <MarkdownNodes nodes={node.content} context={context} />
        </DiscordUnderlined>
      );

    case 'strikethrough':
      return (
        <s>
          <MarkdownNodes nodes={node.content} context={context} />
        </s>
      );

    case 'spoiler':
      return (
        <DiscordSpoiler>
          <MarkdownNodes nodes={node.content} context={context} />
        </DiscordSpoiler>
      );

    case 'customEmoji':
    case 'unicodeEmoji':
      return (
        <DiscordCustomEmoji
          name={node.name}
          url={parseDiscordEmoji(node)}
          embedEmoji={context.type === RenderType.EMBED || context.type === RenderType.TITLE}
          largeEmoji={context._internal?.largeEmojis}
        />
      );

    case 'timestamp':
      // the component does not know the two short dates with an hour, so they are drawn as their halves
      if (node.format === 's' || node.format === 'S') {
        return (
          <span className="discord-time discord-time-halves">
            <DiscordTime timestamp={node.timestamp * 1000} format="d" />
            {', '}
            <DiscordTime timestamp={node.timestamp * 1000} format={node.format === 's' ? 't' : 'T'} />
          </span>
        );
      }
      // the component takes a time without a format as the hour alone, and Discord as the date and the hour
      return <DiscordTime timestamp={node.timestamp * 1000} format={node.format ?? 'f'} />;

    case 'heading': {
      const sizes = { 1: '1.5em', 2: '1.25em', 3: '1.1em' };
      return (
        <strong style={{ fontSize: sizes[node.level], display: 'block', margin: '4px 0' }}>
          <MarkdownNodes nodes={node.content} context={context} />
        </strong>
      );
    }

    case 'subtext':
      return (
        <span style={{ fontSize: '0.85em', opacity: 0.75, display: 'block' }}>
          <MarkdownNodes nodes={node.content} context={context} />
        </span>
      );
  }
}

export function getChannelType(channelType: ChannelType): 'channel' | 'voice' | 'thread' | 'forum' {
  switch (channelType) {
    case ChannelType.GuildCategory:
    case ChannelType.GuildAnnouncement:
    case ChannelType.GuildText:
    case ChannelType.DM:
    case ChannelType.GroupDM:
    case ChannelType.GuildDirectory:
    case ChannelType.GuildMedia:
      return 'channel';
    case ChannelType.GuildVoice:
    case ChannelType.GuildStageVoice:
      return 'voice';
    case ChannelType.PublicThread:
    case ChannelType.PrivateThread:
    case ChannelType.AnnouncementThread:
      return 'thread';
    case ChannelType.GuildForum:
      return 'forum';
    default:
      return 'channel';
  }
}
