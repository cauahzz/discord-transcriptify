import type { APIMessage, Embed as EmbedType, Message } from 'discord.js';
import { DiscordProvider, Embed } from 'discord-message-react';
import { highlight } from 'discord-message-react/highlight';
import React from 'react';
import type { RenderMessageContext } from '..';
import { resolveData } from '../resolveData';

export async function DiscordEmbed({
  embed: { data: embed },
  context,
  message,
}: {
  embed: EmbedType;
  context: RenderMessageContext;
  message: Message;
}) {
  const data = await resolveData({ embeds: [embed] }, context, message.toJSON() as APIMessage);

  return (
    <DiscordProvider data={data} highlight={highlight}>
      <Embed embed={embed} />
    </DiscordProvider>
  );
}
