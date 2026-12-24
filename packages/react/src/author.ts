import type { APIUser } from 'discord-api-types/v10';
import type { ReactNode } from 'react';
import { entryOf } from './context.js';
import type { DiscordData } from './types.js';

export type JsonAuthor = Pick<APIUser, 'id' | 'username'> & Partial<APIUser>;

/** Who a line or a message is from, as its header shows them. */
export type MessageAuthor = {
  name: string;
  /** without one, there is no picture */
  avatarUrl?: string | null;
  color?: number;
  isApp?: boolean;
  isVerified?: boolean;
  /** in the place of the word for an app */
  appLabel?: ReactNode;
  serverTag?: { text: string; badgeUrl?: string };
  roleIcon?: { url: string; name?: string };
};

const VERIFIED_BOT = 1 << 16;
const CDN = 'https://cdn.discordapp.com';

/** The avatar of a person, or the one Discord gives to who has none. */
export function avatarUrl({ id, avatar, discriminator }: JsonAuthor): string {
  if (avatar) return `${CDN}/avatars/${id}/${avatar}.png?size=80`;
  if (discriminator && Number(discriminator)) return `${CDN}/embed/avatars/${Number(discriminator) % 5}.png`;
  // in the preview of a site the id may be anything
  const index = /^\d{1,20}$/.test(id) ? Number((BigInt(id) >> BigInt(22)) % BigInt(6)) : 0;
  return `${CDN}/embed/avatars/${index}.png`;
}

function serverTagOf({ primary_guild: guild }: JsonAuthor): MessageAuthor['serverTag'] {
  if (!guild?.identity_enabled || !guild.tag) return undefined;
  const { identity_guild_id: id, badge, tag } = guild;
  return { text: tag, badgeUrl: id && badge ? `${CDN}/guild-tag-badges/${id}/${badge}.png?size=32` : undefined };
}

/** The author of a message in the JSON, with what the data knows of them. */
export function authorOf(author: JsonAuthor, data: DiscordData, isWebhook: boolean): MessageAuthor {
  // one webhook posts under any number of names, so its id says nothing
  const known = isWebhook ? undefined : entryOf(data.users, author.id);
  return {
    name: known?.name ?? author.global_name ?? author.username,
    avatarUrl: known?.avatarUrl ?? avatarUrl(author),
    color: known?.color,
    isApp: Boolean(author.bot || isWebhook),
    isVerified: ((author.public_flags ?? 0) & VERIFIED_BOT) !== 0,
    serverTag: serverTagOf(author),
    roleIcon: known?.roleIcon,
  };
}
