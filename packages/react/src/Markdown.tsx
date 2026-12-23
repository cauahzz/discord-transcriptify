'use client';
import { isSafeLinkTarget, parseMarkdown, type MarkdownMode, type MarkdownNode } from 'discord-message-markdown';
import React, { useMemo } from 'react';
import { CodeBlock } from './CodeBlock.js';
import { mediaSource, useDiscord } from './context.js';
import { useEditing } from './editing.js';
import { emojiUrl } from './emoji.js';
import { ChannelMention, GuildNavigation, Mention, RoleMention, UserMention } from './Mention.js';
import { Spoiler } from './Spoiler.js';
import { Timestamp } from './Timestamp.js';

export type MarkdownProps = {
  /** nothing is drawn while there is none, as in a field that is still being written */
  content: string | null | undefined;
  mode?: MarkdownMode;
};

// a message of only this many emoji shows them large
const LARGE_EMOJI_LIMIT = 25;

function isEmoji(node: MarkdownNode): boolean {
  return node.type === 'customEmoji' || node.type === 'unicodeEmoji';
}

function hasOnlyEmoji(nodes: MarkdownNode[]): boolean {
  const emoji = nodes.filter(isEmoji).length;
  return (
    emoji > 0 &&
    emoji <= LARGE_EMOJI_LIMIT &&
    nodes.every((node) => isEmoji(node) || node.type === 'br' || (node.type === 'text' && node.content.trim() === ''))
  );
}

/** The text of a message, or of any part of one, with everything Discord draws in it. */
export function Markdown({ content, mode = 'message' }: MarkdownProps) {
  const nodes = useMemo(() => parseMarkdown(content ?? '', mode), [content, mode]);
  const classes = ['dmsg-markdown'];
  if (mode === 'reply') classes.push('dmsg-markdown--inline');
  if (mode === 'message' && hasOnlyEmoji(nodes)) classes.push('dmsg-markdown--large-emoji');
  return (
    <span className={classes.join(' ')}>
      <Nodes nodes={nodes} isInline={mode === 'reply'} />
    </span>
  );
}

type NodesProps = {
  nodes: MarkdownNode[];
  /** a heading may contain another, which HTML does not allow */
  isInHeading?: boolean;
  /** the single line above a reply, where a block has no line of its own */
  isInline: boolean;
};

function Nodes({ nodes, isInline, isInHeading = false }: NodesProps) {
  return (
    <>
      {nodes.map((node, i) => (
        <Node
          key={i}
          node={node}
          isInline={isInline}
          isInHeading={isInHeading}
          isFirst={i === 0}
          isLast={i === nodes.length - 1}
        />
      ))}
    </>
  );
}

type NodeProps = Omit<Required<NodesProps>, 'nodes'> & { node: MarkdownNode; isFirst: boolean; isLast: boolean };

function Node({ node, isInline, isInHeading, isFirst, isLast }: NodeProps) {
  const { data } = useDiscord();
  const editing = useEditing();

  switch (node.type) {
    case 'text':
      return node.content;

    case 'br':
      return isInline ? ' ' : <br />;

    case 'strong':
      return (
        <strong className="dmsg-strong">
          <Nodes nodes={node.content} isInline={isInline} isInHeading={isInHeading} />
        </strong>
      );

    case 'em':
      return (
        <em className="dmsg-em">
          <Nodes nodes={node.content} isInline={isInline} isInHeading={isInHeading} />
        </em>
      );

    case 'underline':
      return (
        <u className="dmsg-underline">
          <Nodes nodes={node.content} isInline={isInline} isInHeading={isInHeading} />
        </u>
      );

    case 'strikethrough':
      return (
        <s className="dmsg-strikethrough">
          <Nodes nodes={node.content} isInline={isInline} isInHeading={isInHeading} />
        </s>
      );

    case 'spoiler':
      return (
        <Spoiler>
          <Nodes nodes={node.content} isInline={isInline} isInHeading={isInHeading} />
        </Spoiler>
      );

    case 'link': {
      const content = <Nodes nodes={node.content} isInline={isInline} isInHeading={isInHeading} />;
      if (!isSafeLinkTarget(node.target)) return content;
      // without an address it looks the same and leads nowhere
      if (editing) return <a className="dmsg-link">{content}</a>;
      return (
        <a className="dmsg-link" href={node.target} title={node.title} target="_blank" rel="noopener noreferrer">
          {content}
        </a>
      );
    }

    case 'heading': {
      const content = <Nodes nodes={node.content} isInline={isInline} isInHeading />;
      if (isInline) return <span className="dmsg-heading--inline">{content}</span>;
      const Heading = isInHeading ? 'span' : (`h${node.level}` as const);
      // by its place and not by :first-child, which does not see the text before it
      const classes = ['dmsg-heading', `dmsg-heading--${node.level}`];
      if (isFirst) classes.push('dmsg-heading--first');
      if (isLast) classes.push('dmsg-heading--last');
      return <Heading className={classes.join(' ')}>{content}</Heading>;
    }

    case 'subtext': {
      const content = <Nodes nodes={node.content} isInline={isInline} isInHeading={isInHeading} />;
      if (isInline) return <>{content} </>;
      return <small className="dmsg-subtext">{content}</small>;
    }

    case 'blockQuote': {
      const content = <Nodes nodes={node.content} isInline={isInline} isInHeading={isInHeading} />;
      // in one line, only a space keeps the quote apart from what follows it
      if (isInline) return <>{content} </>;
      return (
        <div className="dmsg-quote">
          <div className="dmsg-quote-bar" />
          <blockquote className="dmsg-quote-text">
            {content}
            {/* a browser hides the last line break of a block, and a quote may end in a blank line */}
            {(node.content[node.content.length - 1]?.type ?? 'br') === 'br' && <br />}
          </blockquote>
        </div>
      );
    }

    case 'list': {
      const items = node.items.map((item, i) => (
        <li key={i} className="dmsg-list-item">
          <Nodes nodes={item} isInline={isInline} />
        </li>
      ));
      if (node.start === null) return <ul className="dmsg-list">{items}</ul>;

      // the client makes room for the longest number
      const digits = String(node.start + items.length - 1).length;
      return (
        <ol
          className="dmsg-list dmsg-list--ordered"
          start={node.start}
          style={{ marginLeft: `${(0.4 + 0.6 * digits).toFixed(1)}em` }}
        >
          {items}
        </ol>
      );
    }

    case 'inlineCode':
      return <code className="dmsg-inline-code">{node.content}</code>;

    case 'codeBlock':
      if (isInline) return <code className="dmsg-inline-code">{node.content}</code>;
      return <CodeBlock code={node.content} language={node.language} />;

    case 'user':
      return <UserMention id={node.id} />;

    case 'role':
      return <RoleMention id={node.id} isPlain={isInline} />;

    case 'channel':
      return <ChannelMention id={node.id} />;

    case 'everyone':
    case 'here':
      return <Mention>@{node.type}</Mention>;

    case 'slashCommand':
      return <Mention>/{node.fullName}</Mention>;

    case 'guildNavigation':
      return <GuildNavigation node={node} isPlain={isInline} />;

    case 'customEmoji':
    case 'unicodeEmoji': {
      const written = node.type === 'customEmoji' ? `:${node.name}:` : node.name;
      const source = mediaSource(data, emojiUrl(node));
      if (source === null) return written;
      return <img className="dmsg-emoji" src={source} alt={written} title={written} draggable={false} />;
    }

    case 'timestamp':
      return <Timestamp timestamp={node.timestamp} format={node.format} />;
  }
}
