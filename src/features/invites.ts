import debug from 'debug';
import { makeURLSearchParams, RESTJSONErrorCodes, Routes, type Client } from 'discord.js';
import type { FeatureDescriptor } from './types';
import { MAX_GAMES, type InviteData } from 'discord-message-react';
import { isDefined } from '../utils/utils';

const log = debug('discord-transcriptify:invites');

type Game = NonNullable<InviteData['games']>[number];
type GameLookup = (id: string) => Promise<Game | undefined> | undefined;

// message authors choose the servers, so their games must not turn into any number of requests either
const MAX_GAME_LOOKUPS = 100;

// asked over REST because the Invite class of discord.js drops `profile`, which holds the banner, tag and traits
async function fetchInvite(client: Client, code: string, gameOf: GameLookup): Promise<InviteData | null | undefined> {
  try {
    const invite = (await client.rest.get(Routes.invite(encodeURIComponent(code)), {
      query: makeURLSearchParams({ with_counts: true }),
    })) as InviteData;
    const { game_application_ids: ids = [], game_activity: activity = {} } = invite.profile ?? {};
    // the client puts the games its members are playing first
    const scoreOf = (id: string) => activity[id]?.activity_score ?? 0;
    const first = [...ids].sort((a, b) => scoreOf(b) - scoreOf(a)).slice(0, MAX_GAMES);
    // the invite only has the ids of the games of a server; one that cannot be looked up is left out
    const games = (await Promise.all(first.map(gameOf))).filter(isDefined);
    return games.length > 0 ? { ...invite, games } : invite;
  } catch (err) {
    if ((err as { code?: unknown }).code === RESTJSONErrorCodes.UnknownInvite) return null;
    log(`Could not fetch an invite: ${err instanceof Error ? err.message : String(err)}`);
    return undefined;
  }
}

/** Asks once per game, however many servers have it, and stops asking after `MAX_GAME_LOOKUPS` games. */
function rememberingGames(client: Client): GameLookup {
  const known = new Map<string, Promise<Game | undefined>>();
  return (id) => {
    let game = known.get(id);
    if (!game && known.size < MAX_GAME_LOOKUPS) {
      game = fetchGame(client, id);
      known.set(id, game);
    }
    return game;
  };
}

async function fetchGame(client: Client, id: string): Promise<Game | undefined> {
  try {
    const { name, icon } = (await client.rest.get(`/applications/${encodeURIComponent(id)}/rpc`)) as Omit<Game, 'id'>;
    return { id, name, icon };
  } catch (err) {
    log(`Could not fetch a game: ${err instanceof Error ? err.message : String(err)}`);
    return undefined;
  }
}

export const invitesFeature: FeatureDescriptor = {
  key: 'invites',
  callbacks: (_features, { channel }) => {
    const gameOf = rememberingGames(channel.client);
    return { resolveInvite: (code) => fetchInvite(channel.client, code, gameOf) };
  },
};
