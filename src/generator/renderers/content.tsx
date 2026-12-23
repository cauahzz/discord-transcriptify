import type { MarkdownMode } from 'discord-message-markdown';
import { DiscordProvider, Markdown } from 'discord-message-react';
import { highlight } from 'discord-message-react/highlight';
import React from 'react';
import type { RenderMessageContext } from '../';
import { resolveData } from '../resolveData';

const REPLY_LENGTH = 180;

export default async function MessageContent({
  content,
  context,
  mode,
}: {
  content: string;
  context: RenderMessageContext;
  mode?: MarkdownMode;
}) {
  if (mode === 'reply' && content.length > REPLY_LENGTH) content = content.slice(0, REPLY_LENGTH) + '...';

  return (
    <DiscordProvider data={await resolveData({ content }, context, undefined, mode)} highlight={highlight}>
      <Markdown content={content} mode={mode} />
    </DiscordProvider>
  );
}
