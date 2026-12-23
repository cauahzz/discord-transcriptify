import type { APIMessage, APIMessageTopLevelComponent, Attachment, Message, TopLevelComponent } from 'discord.js';
import { Components, DiscordProvider, type MessageAttachment } from 'discord-message-react';
import { highlight } from 'discord-message-react/highlight';
import React from 'react';
import type { RenderMessageContext } from '..';
import { resolveData } from '../resolveData';

// Attachment#toJSON of discord.js has its own names for these
const toMessageAttachment = ({ name, url, proxyURL, size, contentType }: Attachment): MessageAttachment => ({
  filename: name,
  url,
  proxy_url: proxyURL,
  size,
  content_type: contentType ?? undefined,
});

export async function MessageComponents({
  components: source,
  attachments: files,
  isV2,
  context,
  message,
  inline = false,
}: {
  components: TopLevelComponent[];
  /** the files the components may point at; a forward has its own */
  attachments: ReadonlyMap<string, Attachment>;
  isV2: boolean;
  context: RenderMessageContext;
  message: Message;
  /** set when they are not a direct child of the message element, where a slot would hide them */
  inline?: boolean;
}) {
  const components = source.map((component) => component.toJSON() as APIMessageTopLevelComponent);
  const attachments = [...files.values()].map(toMessageAttachment);
  const data = await resolveData({ components, attachments }, context, message.toJSON() as APIMessage);

  return (
    <div slot={inline ? undefined : 'components'} className="discord-components-slot">
      <DiscordProvider data={data} highlight={highlight}>
        <Components components={components} attachments={attachments} isV2={isV2} />
      </DiscordProvider>
    </div>
  );
}
