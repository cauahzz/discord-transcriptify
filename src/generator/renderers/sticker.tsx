import type { APIMessage, Message, Sticker as StickerType } from 'discord.js';
import { DiscordProvider, Sticker, stickerUrl } from 'discord-message-react';
import React from 'react';
import type { RenderMessageContext } from '..';
import { resolveImageUrl } from '../../utils/resolveImage';

const STICKER_SIZE = 160;

export async function DiscordSticker({
  sticker: { id, name, format },
  message,
  context,
}: {
  sticker: StickerType;
  message: Message;
  context: RenderMessageContext;
}) {
  const sticker = { id, name, format_type: format };
  const url = stickerUrl(sticker);
  const media = url && {
    [url]: await resolveImageUrl(url, context.callbacks.resolveImageSrc, message.toJSON() as APIMessage, {
      width: STICKER_SIZE,
      height: STICKER_SIZE,
      filename: name,
    }),
  };

  return (
    <DiscordProvider data={{ media: media || undefined }}>
      <Sticker sticker={sticker} />
    </DiscordProvider>
  );
}
