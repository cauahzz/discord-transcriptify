import type { Awaitable } from 'discord.js';
import type { InviteData } from 'discord-message-react';

export type { InviteData };

/**
 * Looks up an invite by its code.
 *
 * `null` indicates that the invite is invalid or has expired, which has a card of its own.
 * `undefined` indicates to show no card, only the link.
 */
export type ResolveInviteCallback = (code: string) => Awaitable<InviteData | null | undefined>;

// message authors choose the links, so one transcript must not turn into any number of requests
const MAX_LOOKUPS = 100;

/** Asks once per code, however many messages share it, and stops asking after `MAX_LOOKUPS` codes. */
export function rememberingInvites(resolve: ResolveInviteCallback): ResolveInviteCallback {
  const known = new Map<string, Promise<InviteData | null | undefined>>();
  return (code) => {
    let invite = known.get(code);
    if (!invite) {
      if (known.size >= MAX_LOOKUPS) return undefined;
      // a callback that fails costs its card, not the transcript
      invite = (async () => resolve(code))().catch(() => undefined);
      known.set(code, invite);
    }
    return invite;
  };
}
