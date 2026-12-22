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
import type { RuleTypesExtended } from 'discord-markdown-parser';
import { ChannelType, type APIMessageComponentEmoji } from 'discord.js';
import React from 'react';
import type { ASTNode } from 'simple-markdown';
import { ASTNode as MessageASTNodes } from 'simple-markdown';
import type { SingleASTNode } from 'simple-markdown';
import type { RenderMessageContext } from '../';
import { parseMarkdown } from '../../utils/markdown';
import { isSafeLinkTarget, parseDiscordEmoji } from '../../utils/utils';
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

// the parser throws on some input, such as </:id> with no command name, and one message must not stop the export
function parseOrText(content: string, type: RenderType): SingleASTNode[] {
  try {
    return parseMarkdown(content, type === RenderType.REPLY ? 'preview' : type === RenderType.TITLE ? 'title' : 'full');
  } catch {
    return [{ type: 'text', content }];
  }
}

export default async function MessageContent({ content, context }: { content: string; context: RenderContentContext }) {
  if (context.type === RenderType.REPLY && content.length > 180) content = content.slice(0, 180) + '...';

  // Discord takes masked links in any message now, not only in embeds and webhooks
  const parsed = parseOrText(content, context.type);

  const isOnlyEmojis = parsed.every(
    (node) => ['emoji', 'twemoji'].includes(node.type) || (node.type === 'text' && node.content.trim().length === 0)
  );
  if (isOnlyEmojis && context.type !== RenderType.TITLE) {
    const emojis = parsed.filter((node) => ['emoji', 'twemoji'].includes(node.type));
    if (emojis.length <= 25) {
      context._internal = {
        largeEmojis: true,
      };
    }
  }

  return <MessageASTNodes nodes={parsed} context={context} />;
}

async function MessageASTNodes({
  nodes,
  context,
}: {
  nodes: ASTNode;
  context: RenderContentContext;
}): Promise<React.JSX.Element> {
  if (Array.isArray(nodes)) {
    return (
      <>
        {nodes.map((node, i) => (
          <MessageSingleASTNode node={node} context={context} key={i} />
        ))}
      </>
    );
  } else {
    return <MessageSingleASTNode node={nodes} context={context} />;
  }
}

export async function MessageSingleASTNode({ node, context }: { node: SingleASTNode; context: RenderContentContext }) {
  if (!node) return null;

  const type = node.type as RuleTypesExtended | 'list';

  switch (type) {
    case 'text':
      return node.content;

    case 'link':
    case 'url':
    case 'autolink':
      if (!isSafeLinkTarget(node.target)) {
        return <MessageASTNodes nodes={node.content} context={context} />;
      }
      return (
        <a href={node.target} target="_blank" rel="noopener noreferrer">
          <MessageASTNodes nodes={node.content} context={context} />
        </a>
      );

    case 'blockQuote':
      if (context.type === RenderType.REPLY) {
        return <MessageASTNodes nodes={node.content} context={context} />;
      }

      return (
        <DiscordQuote>
          <MessageASTNodes nodes={node.content} context={context} />
        </DiscordQuote>
      );

    case 'list': {
      const items = (node.items as ASTNode[]).map((item, i) => (
        <li key={i}>
          <MessageASTNodes nodes={item} context={context} />
        </li>
      ));
      if (!node.ordered) return <ul className="discord-list">{items}</ul>;

      // the client makes room for the longest number
      const digits = String(node.start + items.length - 1).length;
      return (
        <ol className="discord-list" start={node.start} style={{ marginLeft: `${(0.4 + 0.6 * digits).toFixed(1)}em` }}>
          {items}
        </ol>
      );
    }

    case 'br':
    case 'newline':
      if (context.type === RenderType.REPLY) return ' ';
      return <br />;

    case 'channel': {
      const id = node.id as string;
      const channel = await context.callbacks.resolveChannel(id);

      return (
        <DiscordMention type={channel ? (channel.isDMBased() ? 'channel' : getChannelType(channel.type)) : 'channel'}>
          {channel ? (channel.isDMBased() ? 'DM Channel' : channel.name) : `<#${id}>`}
        </DiscordMention>
      );
    }

    case 'role': {
      const id = node.id as string;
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
      const id = node.id as string;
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
          {type}
        </DiscordMention>
      );

    case 'slashCommand':
      return <DiscordMention type="slash">{String(node.fullName ?? node.name ?? '')}</DiscordMention>;

    case 'guildNavigation': {
      const labels: Record<string, string> = {
        customize: 'Channels & Roles',
        browse: 'Browse Channels',
        guide: 'Server Guide',
        'linked-roles': 'Linked Roles',
      };
      const navigation = String(node.navigation ?? '');
      if (navigation === 'linked-roles' && typeof node.roleId === 'string') {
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
            {(navigation === 'guide' ? GUIDE_ICON : CHANNELS_ICON).map((path) => (
              <path key={path} fillRule="evenodd" d={path} />
            ))}
          </svg>
          {labels[navigation] ?? navigation}
        </span>
      );
    }

    case 'codeBlock':
      if (context.type !== RenderType.REPLY) {
        if (node.lang?.toLowerCase() === 'ansi') return <AnsiCodeBlock code={node.content} />;
        return <DiscordCodeBlock language={node.lang} code={node.content} />;
      }
      return <DiscordInlineCode>{node.content}</DiscordInlineCode>;

    case 'inlineCode':
      return <DiscordInlineCode>{node.content}</DiscordInlineCode>;

    case 'em':
      return (
        <DiscordItalic>
          <MessageASTNodes nodes={node.content} context={context} />
        </DiscordItalic>
      );

    case 'strong':
      return (
        <DiscordBold>
          <MessageASTNodes nodes={node.content} context={context} />
        </DiscordBold>
      );

    case 'underline':
      return (
        <DiscordUnderlined>
          <MessageASTNodes nodes={node.content} context={context} />
        </DiscordUnderlined>
      );

    case 'strikethrough':
      return (
        <s>
          <MessageASTNodes nodes={node.content} context={context} />
        </s>
      );

    case 'emoticon':
      return typeof node.content === 'string' ? (
        node.content
      ) : (
        <MessageASTNodes nodes={node.content} context={context} />
      );

    case 'spoiler':
      return (
        <DiscordSpoiler>
          <MessageASTNodes nodes={node.content} context={context} />
        </DiscordSpoiler>
      );

    case 'emoji':
    case 'twemoji':
      return (
        <DiscordCustomEmoji
          name={node.name}
          url={parseDiscordEmoji(node as APIMessageComponentEmoji)}
          embedEmoji={context.type === RenderType.EMBED || context.type === RenderType.TITLE}
          largeEmoji={context._internal?.largeEmojis}
        />
      );

    case 'timestamp':
      // the component takes a time without a format as the hour alone, and Discord as the date and the hour
      return <DiscordTime timestamp={parseInt(node.timestamp) * 1000} format={node.format ?? 'f'} />;

    case 'heading': {
      const level = (node.level as number) || 2;
      const sizes: Record<number, string> = {
        1: '1.5em',
        2: '1.25em',
        3: '1.1em',
        4: '1em',
        5: '0.9em',
        6: '0.85em',
      };
      return (
        <strong style={{ fontSize: sizes[level] || '1.25em', display: 'block', margin: '4px 0' }}>
          <MessageASTNodes nodes={node.content} context={context} />
        </strong>
      );
    }

    case 'subtext':
      return (
        <span style={{ fontSize: '0.85em', opacity: 0.75, display: 'block' }}>
          <MessageASTNodes nodes={node.content} context={context} />
        </span>
      );

    case 'escape':
      return typeof node.content === 'string' ? node.content : null;

    default:
      return typeof node.content === 'string' ? (
        node.content
      ) : (
        <MessageASTNodes nodes={node.content} context={context} />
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
