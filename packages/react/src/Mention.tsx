'use client';
import type { GuildNavigationNode } from 'discord-message-markdown';
import React, { type ReactNode } from 'react';
import { hexColor } from './color.js';
import { entryOf, useDiscord } from './context.js';
import { CHANNEL_LIST_ICON, channelIcon, Icon, SERVER_GUIDE_ICON } from './icons.js';
import { Label } from './Label.js';

export function Mention({ children }: { children: ReactNode }) {
  return <span className="dmsg-mention">{children}</span>;
}

export function UserMention({ id }: { id: string }) {
  const { data } = useDiscord();
  return (
    <span className="dmsg-mention" data-user-id={id}>
      @{entryOf(data.users, id)?.name ?? <Label name="unknownUser" />}
    </span>
  );
}

export function RoleMention({ id, isPlain = false }: { id: string; isPlain?: boolean }) {
  const { data } = useDiscord();
  const role = entryOf(data.roles, id);
  // the client leaves this one as text, unlike a user or a channel
  if (!role)
    return (
      <span data-role-id={id}>
        @<Label name="unknownRole" />
      </span>
    );
  const color = role.color && !isPlain ? hexColor(role.color) : undefined;
  return (
    <span
      className={color ? 'dmsg-mention dmsg-mention--colored' : 'dmsg-mention'}
      // the hexadecimal digits at the end are the 10% the client leaves of the color behind the name
      style={color ? { color, backgroundColor: `${color}1a` } : undefined}
      data-role-id={id}
    >
      @{role.name}
    </span>
  );
}

export function ChannelMention({ id }: { id: string }) {
  const { data } = useDiscord();
  const channel = entryOf(data.channels, id);
  return (
    <span className="dmsg-mention" data-channel-id={id}>
      <Icon className="dmsg-mention-icon" paths={channelIcon(channel?.type)} />
      {channel ? (
        channel.name
      ) : (
        <em>
          <Label name="unknownChannel" />
        </em>
      )}
    </span>
  );
}

export function GuildNavigation({ node, isPlain }: { node: GuildNavigationNode; isPlain?: boolean }) {
  const { data } = useDiscord();
  if (node.roleId && entryOf(data.roles, node.roleId)) return <RoleMention id={node.roleId} isPlain={isPlain} />;

  const names = {
    customize: 'customizeChannels',
    browse: 'browseChannels',
    guide: 'serverGuide',
    'linked-roles': 'linkedRoles',
  };
  return (
    <span className="dmsg-mention">
      <Icon className="dmsg-mention-icon" paths={node.navigation === 'guide' ? SERVER_GUIDE_ICON : CHANNEL_LIST_ICON} />
      <Label name={names[node.navigation]} />
    </span>
  );
}
