import { DiscordProvider, findInviteCodes, Invites, type InviteData } from 'discord-message-react';
import React from 'react';
import type { RenderMessageContext } from '..';
import { emojiByName } from '../../utils/emojiNames';

/** Gives the emoji of the traits as characters: one that is not custom comes as its short name, such as "robot". */
function withEmoji(invite: InviteData): InviteData {
  if (!invite.profile?.traits) return invite;
  const traits = invite.profile.traits.map((trait) =>
    trait.emoji_id || !trait.emoji_name ? trait : { ...trait, emoji_name: emojiByName(trait.emoji_name) }
  );
  return { ...invite, profile: { ...invite.profile, traits } };
}

/** Shows a card for each invite link in `content`, under the text, as the client does. */
export async function MessageInvites({ content, context }: { content: string; context: RenderMessageContext }) {
  const { resolveInvite } = context.callbacks;
  if (!resolveInvite) return null;

  const invites = await Promise.all(
    findInviteCodes(content).map(async (code) => [code, await resolveInvite(code)] as const)
  );
  // without an entry, which is what an invite that could not be looked up has, the link stays alone
  const known = invites.flatMap(([code, invite]) =>
    invite === undefined ? [] : [[code, invite && withEmoji(invite)] as const]
  );

  return (
    <DiscordProvider data={{ invites: Object.fromEntries(known) }}>
      <Invites content={content} />
    </DiscordProvider>
  );
}
