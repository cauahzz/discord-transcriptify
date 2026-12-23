'use client';
import type { GuildNavigationNode } from 'discord-message-markdown';
import React, { type ReactNode } from 'react';
import { entryOf, useDiscord } from './context.js';
import { CHANNEL_LIST_ICON, channelIcon, Icon, SERVER_GUIDE_ICON } from './icons.js';

function hexColor(color: number): string {
  return `#${color.toString(16).padStart(6, '0')}`;
}

export function Mention({ children }: { children: ReactNode }) {
  return <span className="dmsg-mention">{children}</span>;
}

export function UserMention({ id }: { id: string }) {
  const user = entryOf(useDiscord().data.users, id);
  return (
    <span className="dmsg-mention" data-user-id={id}>
      @{user ? user.name : `<@${id}>`}
    </span>
  );
}

export function RoleMention({ id, isPlain = false }: { id: string; isPlain?: boolean }) {
  const role = entryOf(useDiscord().data.roles, id);
  const color = role?.color && !isPlain ? hexColor(role.color) : undefined;
  return (
    <span
      className={color ? 'dmsg-mention dmsg-mention--colored' : 'dmsg-mention'}
      // the hexadecimal digits at the end are the 10% the client leaves of the color behind the name
      style={color ? { color, backgroundColor: `${color}1a` } : undefined}
      data-role-id={id}
    >
      @{role ? role.name : `<@&${id}>`}
    </span>
  );
}

export function ChannelMention({ id }: { id: string }) {
  const channel = entryOf(useDiscord().data.channels, id);
  return (
    <span className="dmsg-mention" data-channel-id={id}>
      <Icon className="dmsg-mention-icon" paths={channelIcon(channel?.type)} />
      {channel ? channel.name : `<#${id}>`}
    </span>
  );
}

export function GuildNavigation({ node, isPlain }: { node: GuildNavigationNode; isPlain?: boolean }) {
  const { data, labels } = useDiscord();
  if (node.roleId && entryOf(data.roles, node.roleId)) return <RoleMention id={node.roleId} isPlain={isPlain} />;

  const names = {
    customize: labels.customizeChannels,
    browse: labels.browseChannels,
    guide: labels.serverGuide,
    'linked-roles': labels.linkedRoles,
  };
  return (
    <span className="dmsg-mention">
      <Icon className="dmsg-mention-icon" paths={node.navigation === 'guide' ? SERVER_GUIDE_ICON : CHANNEL_LIST_ICON} />
      {names[node.navigation]}
    </span>
  );
}
