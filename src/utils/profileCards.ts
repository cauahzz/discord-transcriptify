import { type GuildMember, type Message, type User, UserFlags } from 'discord.js';
import { displayName } from './buildProfiles';

/** What the card of a person shows beyond the name and the avatar of their messages. */
export type ProfileCards = {
  roles: Record<string, { name: string; color?: string }>;
  users: Record<
    string,
    {
      name: string;
      /** the username, with the number that only apps still have */
      username: string;
      /** left out for an author, whose messages already carry it */
      avatar?: string;
      banner?: string;
      app?: { verified: boolean };
      joined?: string;
      /** ids of roles, highest first */
      roles?: string[];
    }
  >;
};

/**
 * The people a reader can click on: who wrote and who is mentioned. A webhook
 * is left out, as it is nobody and may have another name in each message.
 */
export function buildProfileCards(messages: Message[], threads?: Map<string, Message[]>): ProfileCards {
  const cards: ProfileCards = { roles: {}, users: {} };
  const all = [...messages, ...[...(threads?.values() ?? [])].flat()];

  const add = (user: User, member: GuildMember | null, wrote: boolean) => {
    if (cards.users[user.id]) return;
    const banner = user.hexAccentColor;
    // everyone has the role of the server itself, which the client does not list
    const roles = [...(member?.roles.cache.values() ?? [])]
      .filter((role) => role.id !== member?.guild.id)
      .sort((a, b) => b.position - a.position);
    for (const role of roles) {
      cards.roles[role.id] ??= {
        name: role.name,
        ...(role.hexColor !== '#000000' ? { color: role.hexColor } : {}),
      };
    }

    cards.users[user.id] = {
      name: displayName(member, user),
      username: user.tag,
      ...(wrote ? {} : { avatar: (member ?? user).displayAvatarURL({ size: 64 }) }),
      ...(banner ? { banner } : {}),
      ...(user.bot ? { app: { verified: user.flags?.has(UserFlags.VerifiedBot) ?? false } } : {}),
      ...(member?.joinedAt ? { joined: member.joinedAt.toISOString() } : {}),
      ...(roles.length > 0 ? { roles: roles.map((role) => role.id) } : {}),
    };
  };

  for (const message of all) {
    // a reply to an interaction goes through the webhook of the app, which is still the app
    if (message.webhookId && message.webhookId !== message.applicationId) continue;
    // the author of a system line is only named in it, so nothing else on the page has the avatar
    if (!message.system) add(message.author, message.member, true);
  }
  for (const message of all) {
    for (const user of message.mentions.users.values()) {
      add(user, message.mentions.members?.get(user.id) ?? message.guild?.members.cache.get(user.id) ?? null, false);
    }
  }

  return cards;
}
