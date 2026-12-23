'use client';
import type { APIMessage, APIUser } from 'discord-api-types/v10';
import React from 'react';
import { hexColor } from './color.js';
import { Components } from './Components.js';
import { entryOf, mediaSource, useDiscord } from './context.js';
import { Embed } from './Embed.js';
import { isBareEmbed } from './embedLayout.js';
import { Icon, VERIFIED_ICON } from './icons.js';
import { Markdown } from './Markdown.js';
import { DateText } from './Timestamp.js';

/** What is drawn of a message. A preview that is still being written has no more than this either. */
export type DrawnMessage = {
  author: Pick<APIUser, 'id' | 'username'> & Partial<APIUser>;
} & Partial<Omit<APIMessage, 'author'>>;

export type MessageProps = { message: DrawnMessage };

const COMPONENTS_V2 = 1 << 15;
const VERIFIED_BOT = 1 << 16;
const CDN = 'https://cdn.discordapp.com';

// an address, or a masked link
const ONLY_LINK = /^(?:https?:\/\/\S+|\[[^\]\n]+\]\(<?https?:\/\/[^\s)]+\))$/;

/** The avatar of a person, or the one Discord gives to who has none. */
export function avatarUrl({ id, avatar, discriminator }: DrawnMessage['author']): string {
  if (avatar) return `${CDN}/avatars/${id}/${avatar}.png?size=80`;
  if (discriminator && Number(discriminator)) return `${CDN}/embed/avatars/${Number(discriminator) % 5}.png`;
  // in the preview of a site the id may be anything
  const index = /^\d{1,20}$/.test(id) ? Number((BigInt(id) >> BigInt(22)) % BigInt(6)) : 0;
  return `${CDN}/embed/avatars/${index}.png`;
}

/** A message: who sent it and when, its text, its embeds and its components. */
export function Message({ message }: MessageProps) {
  const { data, labels } = useDiscord();
  const { author, content, embeds = [], components = [], attachments = [], flags = 0 } = message;
  const known = message.webhook_id ? undefined : entryOf(data.users, author.id);
  const avatar = mediaSource(data, known?.avatarUrl ?? avatarUrl(author));
  const color = known?.color ? hexColor(known.color) : undefined;
  const isV2 = (flags & COMPONENTS_V2) !== 0;
  const isApp = Boolean(author.bot || message.webhook_id);
  const isVerified = ((author.public_flags ?? 0) & VERIFIED_BOT) !== 0;
  const seconds = message.timestamp ? Date.parse(message.timestamp) / 1000 : NaN;
  // the client shows an image in the place of the link to it
  const isOnlyMedia = embeds.length === 1 && isBareEmbed(embeds[0]) && ONLY_LINK.test(content?.trim() ?? '');

  return (
    <article className="dmsg-message">
      {avatar && <img className="dmsg-message-avatar" src={avatar} alt="" />}
      <div className="dmsg-message-header">
        <span className="dmsg-message-author" style={color ? { color } : undefined}>
          {known?.name ?? author.global_name ?? author.username}
        </span>
        {isApp && (
          <span className="dmsg-app-tag">
            {isVerified && <Icon className="dmsg-app-tag-icon" paths={VERIFIED_ICON} viewBox="0 0 16 15.2" />}
            {labels.app}
          </span>
        )}
        {!Number.isNaN(seconds) && <DateText className="dmsg-message-time" timestamp={seconds} format="message" />}
      </div>
      {!isV2 && content && !isOnlyMedia && (
        <div className="dmsg-message-content">
          <Markdown content={content} />
          {message.edited_timestamp && <span className="dmsg-message-edited">{labels.edited}</span>}
        </div>
      )}
      {(embeds.length > 0 || components.length > 0) && (
        <div className="dmsg-message-accessories">
          {!isV2 && embeds.map((embed, i) => <Embed key={i} embed={embed} />)}
          <Components components={components} attachments={attachments} isV2={isV2 || undefined} />
        </div>
      )}
    </article>
  );
}
