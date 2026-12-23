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
  inline = false,
}: {
  embed: EmbedType;
  context: RenderMessageContext;
  message: Message;
  /** set when the embed is not a direct child of the message element, where a slot would hide it */
  inline?: boolean;
}) {
  const data = await resolveData({ embeds: [embed] }, context, message.toJSON() as APIMessage);

  return (
    <div slot={inline ? undefined : 'embeds'} className="discord-embed-slot">
      <DiscordProvider data={data} highlight={highlight}>
        <Embed embed={embed} />
      </DiscordProvider>
    </div>
  );
}
