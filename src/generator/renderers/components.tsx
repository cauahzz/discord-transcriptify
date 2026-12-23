import {
  MessageFlags,
  type APIMessage,
  type APIMessageTopLevelComponent,
  type Attachment,
  type Message,
  type TopLevelComponent,
} from 'discord.js';
import { Components, DiscordProvider } from 'discord-message-react';
import { highlight } from 'discord-message-react/highlight';
import React from 'react';
import type { RenderMessageContext } from '..';
import { resolveData } from '../resolveData';
import { ownAddresses, toMessageAttachment } from './attachment';

export async function MessageComponents({
  components: source,
  attachments: files,
  isV2,
  context,
  message,
}: {
  components: TopLevelComponent[];
  /** the files the components may point at; a forward has its own */
  attachments: ReadonlyMap<string, Attachment>;
  isV2: boolean;
  context: RenderMessageContext;
  message: Message;
}) {
  const components = source.map((component) => component.toJSON() as APIMessageTopLevelComponent);
  const attachments = [...files.values()].map(toMessageAttachment);
  const data = await resolveData(
    // with this flag only the files that a component points at are asked for: the rest are of `MessageAttachments`
    { components, attachments, flags: MessageFlags.IsComponentsV2 },
    context,
    message.toJSON() as APIMessage
  );

  return (
    <DiscordProvider
      data={{ ...data, media: { ...ownAddresses(files.values()), ...data.media } }}
      highlight={highlight}
    >
      <Components components={components} attachments={attachments} isV2={isV2} />
    </DiscordProvider>
  );
}
