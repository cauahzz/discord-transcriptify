import type { APIAttachment, APIMessage, Attachment, Message } from 'discord.js';
import {
  attachmentKind,
  Attachments,
  DiscordProvider,
  VoiceMessage,
  type DiscordData,
  type MessageAttachment,
} from 'discord-message-react';
import { highlight } from 'discord-message-react/highlight';
import React from 'react';
import type { RenderMessageContext } from '..';
import { isTextFile } from '../../utils/textFiles';

// Attachment#toJSON of discord.js has its own names for these
export const toMessageAttachment = (attachment: Attachment): MessageAttachment => ({
  filename: attachment.name,
  url: attachment.url,
  proxy_url: attachment.proxyURL,
  size: attachment.size,
  content_type: attachment.contentType ?? undefined,
  description: attachment.description ?? undefined,
  width: attachment.width,
  height: attachment.height,
  flags: attachment.flags?.bitfield,
});

/**
 * The address of each file as one the page vouches for: whoever calls may have put the file itself there, or a path of
 * their own, which the components do not take from a message.
 */
export const ownAddresses = (files: Iterable<Attachment>) =>
  Object.fromEntries(Array.from(files, ({ url }) => [url, url]));

async function textOf(attachment: Attachment, message: Message, context: RenderMessageContext) {
  try {
    return await context.callbacks.resolveTextFile?.(attachment, message);
  } catch {
    // a callback that fails costs the preview, not the transcript
    return undefined;
  }
}

/**
 * @param attachments - the attachments to render; a forwarded message passes its snapshot's
 * @param message - the message they are shown in
 */
export async function MessageAttachments({
  attachments,
  message,
  context,
}: {
  attachments: ReadonlyMap<string, Attachment>;
  message: Message;
  context: RenderMessageContext;
}) {
  const files = [...attachments.values()];
  const media: NonNullable<DiscordData['media']> = ownAddresses(files);
  const textFiles: NonNullable<DiscordData['textFiles']> = {};

  await Promise.all(
    files.map(async (file) => {
      // asked for every image, shown or not: it may save the file, leave it out or convert it to a format that is shown
      if (file.contentType?.toLowerCase().startsWith('image/')) {
        const downloaded = await context.callbacks.resolveImageSrc(
          file.toJSON() as APIAttachment,
          message.toJSON() as APIMessage
        );
        // null means the caller wants the image left out of the transcript
        if (downloaded !== undefined) media[file.url] = downloaded;
        if (downloaded === null) return;
      }
      // a file may have the name of a text and be drawn as something else
      const kind = attachmentKind(toMessageAttachment(file), media[file.url] ?? file.url);
      if (kind !== 'file' || !isTextFile(file)) return;
      const text = await textOf(file, message, context);
      if (text) textFiles[file.url] = text;
    })
  );

  return (
    <DiscordProvider data={{ media, textFiles }} highlight={highlight}>
      <Attachments attachments={files.map(toMessageAttachment)} />
    </DiscordProvider>
  );
}

export async function VoiceAttachment({
  attachment,
  message,
  context,
}: {
  attachment: Attachment;
  message: Message;
  context: RenderMessageContext;
}) {
  const resolved = await context.callbacks.resolveVoiceSrc(
    attachment.toJSON() as APIAttachment,
    message.toJSON() as APIMessage
  );
  // waveform and duration only exist on newer discord.js 14.x releases
  const { waveform, duration } = attachment as { waveform?: string | null; duration?: number | null };

  return <VoiceMessage url={resolved ?? attachment.url} waveform={waveform} duration={duration} />;
}
