'use client';
import type { APIStickerItem } from 'discord-api-types/v10';
import React from 'react';
import { mediaSource, useDiscord } from './context.js';
import { Label } from './Label.js';

const SIZE = 160;
const LOTTIE = 3;
const GIF = 4;

/** The address of the image of a sticker, or nothing for the kind that only a player can show. */
export function stickerUrl({ id, format_type: format }: Pick<APIStickerItem, 'id' | 'format_type'>) {
  if (format === LOTTIE) return undefined;
  const base = `https://media.discordapp.net/stickers/${id}`;
  return format === GIF ? `${base}.gif` : `${base}.png?size=${SIZE}`;
}

export function Sticker({ sticker }: { sticker: APIStickerItem }) {
  const { data } = useDiscord();
  const url = stickerUrl(sticker);
  if (!url) {
    return (
      <div className="dmsg-sticker dmsg-sticker--unshown">
        <span className="dmsg-sticker-name">{sticker.name}</span>
        <span className="dmsg-sticker-hint">
          <Label name="animatedSticker" />
        </span>
      </div>
    );
  }
  const source = mediaSource(data, url);
  return source ? <img className="dmsg-sticker" src={source} alt={sticker.name} width={SIZE} height={SIZE} /> : null;
}
