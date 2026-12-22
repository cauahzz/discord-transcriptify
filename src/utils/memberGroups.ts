import { type Message, PermissionFlagsBits, UserFlags } from 'discord.js';

/** How the client sorts the member list, for the people who wrote in the transcript. */
export type MemberGroups = {
  /** the roles shown apart from the others, highest first, each with the ids of its authors */
  groups: Array<{ name: string; members: string[] }>;
  /** the apps among the authors, and whether Discord verified them */
  apps: Record<string, { verified: boolean }>;
  /** the owner of the server, when the client would show the crown */
  owner?: string;
};

/**
 * What the member list needs and a message does not show: the role each author
 * is listed under. Whoever has none, or is no longer in the server, is left out
 * and goes to the group at the end of the list.
 */
export function buildMemberGroups(messages: Message[], threads?: Map<string, Message[]>): MemberGroups {
  const roles = new Map<string, { name: string; position: number; members: Set<string> }>();
  const apps: MemberGroups['apps'] = {};

  for (const message of [...messages, ...[...(threads?.values() ?? [])].flat()]) {
    const { author, member } = message;
    if (author.bot || message.webhookId) {
      apps[author.id] ??= { verified: author.flags?.has(UserFlags.VerifiedBot) ?? false };
    }

    const role = member?.roles.hoist;
    // everyone has the role of the server itself, which is not a group whatever its settings say
    if (!role || role.id === message.guildId) continue;
    const group = roles.get(role.id) ?? { name: role.name, position: role.position, members: new Set() };
    group.members.add(author.id);
    roles.set(role.id, group);
  }

  const guild = messages[0]?.guild;
  // the client leaves the crown out of a server where a role of its own already shows who is in charge
  const crowned = guild?.roles.cache.every(
    (role) => !role.hoist || !role.permissions.has(PermissionFlagsBits.Administrator)
  );

  return {
    groups: [...roles.values()]
      .sort((a, b) => b.position - a.position)
      .map(({ name, members }) => ({ name, members: [...members] })),
    apps,
    ...(guild && crowned ? { owner: guild.ownerId } : {}),
  };
}
