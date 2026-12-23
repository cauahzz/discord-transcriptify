import type { APIMessage } from 'discord.js';
import { findReferences, type DiscordData, type ReferencedMessage } from 'discord-message-react';
import type { RenderMessageContext } from '.';
import { resolveImageUrl } from '../utils/resolveImage';

type Entry<T> = [string, T] | null;

async function resolveEach<T>(ids: string[], resolve: (id: string) => Promise<T | null>): Promise<Record<string, T>> {
  const entries = await Promise.all(
    ids.map(async (id): Promise<Entry<T>> => {
      const value = await resolve(id);
      return value === null ? null : [id, value];
    })
  );
  return Object.fromEntries(entries.filter((entry) => entry !== null));
}

/**
 * Looks up what the components need to draw a part of a message, through the callbacks. One part at a time, so that
 * the images of the whole channel are never held together.
 */
export async function resolveData(
  part: ReferencedMessage,
  { callbacks, channel }: RenderMessageContext,
  /** whose images are in the part */
  message?: APIMessage
): Promise<DiscordData> {
  const references = findReferences(part);

  const [users, roles, channels, media] = await Promise.all([
    resolveEach(references.users, async (id) => {
      const user = await callbacks.resolveUser(id);
      // in a server the client shows the member's nickname
      const nickname = 'guild' in channel ? channel.guild.members.cache.get(id)?.nickname : undefined;
      const name = nickname ?? user?.displayName ?? user?.username;
      return name ? { name } : null;
    }),
    resolveEach(references.roles, async (id) => {
      const role = await callbacks.resolveRole(id);
      return role && { name: role.name, color: parseInt(role.hexColor.slice(1), 16) };
    }),
    resolveEach(references.channels, async (id) => {
      const mentioned = await callbacks.resolveChannel(id);
      if (!mentioned) return null;
      return mentioned.isDMBased() ? { name: 'DM Channel' } : { name: mentioned.name, type: mentioned.type };
    }),
    // null here is an answer: the callback asked for the image to be left out
    message
      ? Promise.all(
          references.media.map(async ({ url, ...size }) => [
            url,
            await resolveImageUrl(url, callbacks.resolveImageSrc, message, size),
          ])
        ).then((entries) => Object.fromEntries(entries))
      : undefined,
  ]);

  return { users, roles, channels, media };
}
