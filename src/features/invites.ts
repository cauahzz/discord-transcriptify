import debug from 'debug';
import { makeURLSearchParams, RESTJSONErrorCodes, Routes, type Client } from 'discord.js';
import type { FeatureDescriptor } from './types';
import type { InviteData } from '../utils/invites';

const log = debug('discord-transcriptify:invites');

// asked over REST because the Invite class of discord.js drops `profile`, which holds the banner, tag and traits
async function fetchInvite(client: Client, code: string): Promise<InviteData | null | undefined> {
  try {
    return (await client.rest.get(Routes.invite(encodeURIComponent(code)), {
      query: makeURLSearchParams({ with_counts: true }),
    })) as InviteData;
  } catch (err) {
    if ((err as { code?: unknown }).code === RESTJSONErrorCodes.UnknownInvite) return null;
    log(`Could not fetch an invite: ${err instanceof Error ? err.message : String(err)}`);
    return undefined;
  }
}

export const invitesFeature: FeatureDescriptor = {
  key: 'invites',
  callbacks: (_features, { channel }) => ({
    resolveInvite: (code) => fetchInvite(channel.client, code),
  }),
};
