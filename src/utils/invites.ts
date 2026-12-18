import type { Awaitable } from 'discord.js';

/**
 * What an invite card shows, as Discord's API returns it for an invite with
 * counts. `profile` is newer than the rest, so everything in it is optional.
 */
export type InviteData = {
  code: string;
  guild?: {
    id: string;
    name: string;
    icon: string | null;
    description: string | null;
    features: string[];
  };
  /** the first games of `profile.game_application_ids`; Discord's answer does not name them, the built-in lookup adds them */
  games?: { id: string; name: string; icon: string | null }[];
  profile?: {
    custom_banner_hash?: string | null;
    tag?: string | null;
    badge_hash?: string | null;
    premium_tier?: number;
    game_application_ids?: string[];
    game_activity?: Record<string, { activity_score?: number; activity_level?: number } | undefined>;
    traits?: { label: string; emoji_id?: string | null; emoji_name?: string | null; emoji_animated?: boolean }[];
  } | null;
  approximate_member_count?: number;
  approximate_presence_count?: number;
};

/**
 * Looks up an invite by its code.
 *
 * `null` indicates that the invite is invalid or has expired, which has a card of its own.
 * `undefined` indicates to show no card, only the link.
 */
export type ResolveInviteCallback = (code: string) => Awaitable<InviteData | null | undefined>;

// message authors choose the links, so one transcript must not turn into any number of requests
const MAX_LOOKUPS = 100;
const MAX_CARDS_PER_MESSAGE = 10;

/** How many games a card shows before it counts the rest. */
export const MAX_GAMES = 5;

const CODE = /(`+)[^]*?\1/g;
const INVITE_LINK =
  /(?<![\w./@-])(?:https?:\/\/)?(?:(?:www|ptb|canary)\.)?(?:discord\.gg\/(?:invite\/)?|discord(?:app)?\.com\/invite\/)([\w-]{2,})/gi;

/**
 * The codes of the invites in a message, each once, in the order they appear.
 * The client reads them from the raw text, so a masked link, a spoiler, a link
 * in angle brackets and one without a scheme all count, and only code does not.
 */
export function findInviteCodes(content: string): string[] {
  const codes = new Set<string>();
  for (const [, code] of content.replace(CODE, ' ').matchAll(INVITE_LINK)) codes.add(code);
  return [...codes].slice(0, MAX_CARDS_PER_MESSAGE);
}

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
