import React from 'react';
import { type MessageActionRowComponent, ComponentType, SelectMenuDefaultValueType } from 'discord.js';
import type { RenderMessageContext } from '../..';
import { parseDiscordEmoji } from '../../../utils/utils';
import { getSelectTypeLabel } from './utils';

type SelectMenuComponent = Exclude<MessageActionRowComponent, { type: ComponentType.Button }>;

interface MenuOption {
  label: React.ReactNode;
  description?: string;
  emoji?: { url: string; name: string };
  /** what the client draws before a user, role or channel value */
  picture?: { kind: 'avatar'; src: string } | { kind: 'role'; color: string } | { kind: 'channel' };
  selected: boolean;
}

// the client's role icon, filled with the role's colour, and its default when a role has none
const ROLE_ICON =
  'M20.3 5.41h-.39c-.84 0-1.52-.65-1.52-1.46v-.3c0-.9-.77-1.65-1.71-1.65H7.31c-.94 0-1.71.74-1.71 1.65v.3c0 .81-.68 1.46-1.52 1.46H3.7c-.94 0-1.7.73-1.7 1.64v3.52l.01.49c.05 3.11.94 4.69 2.92 6.63C6.72 19.46 11.58 22 11.99 22c.41 0 5.27-2.54 7.06-4.31 1.98-1.95 2.92-3.53 2.92-6.63L22 7.05c0-.9-.76-1.64-1.7-1.64Zm-8.32.03a3.15 3.15 0 1 1-.01 6.3 3.15 3.15 0 0 1 .01-6.3Zm4.52 11.67c-.97.68-2.86 1.62-3.87 2.11-.42.2-.91.2-1.33 0a40.17 40.17 0 0 1-3.82-2.1.87.87 0 0 1-.37-.85c.42-2.69 2.46-3.21 4.89-3.21 2.43 0 4.4.68 4.87 3.08a.97.97 0 0 1-.38.98l.01-.01Z';
const DEFAULT_ROLE_COLOR = '#99aab5';
const CHANNEL_ICON =
  'M10.99 3.16A1 1 0 1 0 9 2.84L8.15 8H4a1 1 0 0 0 0 2h3.82l-.67 4H3a1 1 0 1 0 0 2h3.82l-.8 4.84a1 1 0 0 0 1.97.32L8.85 16h4.97l-.8 4.84a1 1 0 0 0 1.97.32l.86-5.16H20a1 1 0 1 0 0-2h-3.82l.67-4H21a1 1 0 1 0 0-2h-3.82l.8-4.84a1 1 0 1 0-1.97-.32L15.15 8h-4.97l.8-4.84ZM14.15 14l.67-4H9.85l-.67 4h4.97Z';
const CLOSE_ICON =
  'M17.3 18.7a1 1 0 0 0 1.4-1.4L13.42 12l5.3-5.3a1 1 0 0 0-1.42-1.4L12 10.58l-5.3-5.3a1 1 0 0 0-1.4 1.42L10.58 12l-5.3 5.3a1 1 0 1 0 1.42 1.4L12 13.42l5.3 5.3Z';
const CHEVRON_ICON =
  'M5.3 9.3a1 1 0 0 1 1.4 0l5.3 5.29 5.3-5.3a1 1 0 1 1 1.4 1.42l-6 6a1 1 0 0 1-1.4 0l-6-6a1 1 0 0 1 0-1.42Z';

const Icon = ({ path, size, className, fill }: { path: string; size: number; className?: string; fill?: string }) => (
  <svg className={className} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    <path fill={fill ?? 'currentColor'} d={path} />
  </svg>
);

function Picture({ option, size }: { option: MenuOption; size: number }) {
  const picture = option.picture;
  if (!picture) return null;
  if (picture.kind === 'avatar') {
    return <img src={picture.src} alt="" className="discord-select-menu-avatar" width={size} height={size} />;
  }
  return picture.kind === 'role' ? (
    <Icon path={ROLE_ICON} size={size} fill={picture.color} />
  ) : (
    <Icon path={CHANNEL_ICON} size={size} />
  );
}

// a value the bot can no longer see keeps the mention syntax, as the message text does
async function defaultValue(
  value: { id: string; type: SelectMenuDefaultValueType },
  context: RenderMessageContext
): Promise<MenuOption | null> {
  const { callbacks, channel } = context;
  switch (value.type) {
    case SelectMenuDefaultValueType.User: {
      const user = await callbacks.resolveUser(value.id);
      const member = 'guild' in channel ? channel.guild.members.cache.get(value.id) : undefined;
      return {
        label: member?.nickname ?? user?.displayName ?? user?.username ?? `<@${value.id}>`,
        picture: user
          ? { kind: 'avatar', src: (member ?? user).displayAvatarURL({ size: 32, extension: 'png' }) }
          : undefined,
        selected: true,
      };
    }
    case SelectMenuDefaultValueType.Role: {
      const role = await callbacks.resolveRole(value.id);
      return {
        label: role?.name ?? `<@&${value.id}>`,
        picture: { kind: 'role', color: role && role.color !== 0 ? role.hexColor : DEFAULT_ROLE_COLOR },
        selected: true,
      };
    }
    case SelectMenuDefaultValueType.Channel: {
      const found = await callbacks.resolveChannel(value.id);
      const name = found && 'name' in found ? found.name : null;
      return { label: name ?? `<#${value.id}>`, picture: { kind: 'channel' }, selected: true };
    }
    default:
      return null;
  }
}

async function menuOptions(component: SelectMenuComponent, context: RenderMessageContext): Promise<MenuOption[]> {
  if (component.type === ComponentType.StringSelect) {
    return (component.options ?? []).map((option) => ({
      label: option.label,
      description: option.description ?? undefined,
      emoji: option.emoji ? { url: parseDiscordEmoji(option.emoji), name: option.emoji.name ?? '' } : undefined,
      selected: Boolean(option.default),
    }));
  }

  // the other selects list what the client fills in; a message only knows the values picked in advance
  const values = await Promise.all((component.data.default_values ?? []).map((value) => defaultValue(value, context)));
  return values.filter((value): value is MenuOption => value !== null);
}

async function DiscordSelectMenu({
  component,
  context,
}: {
  component: SelectMenuComponent;
  context: RenderMessageContext;
}) {
  const placeholder = component.placeholder || getSelectTypeLabel(component.type);
  const options = await menuOptions(component, context);
  // like the client, the field shows what is already chosen and falls back to the placeholder
  const chosen = options.filter((option) => option.selected);
  const isString = component.type === ComponentType.StringSelect;
  // the client draws the values of a select that takes several as removable chips
  const asPills = !isString && chosen.length > 0 && (component.maxValues ?? 1) > 1;
  const classes = `discord-select-menu${component.disabled ? ' discord-select-menu-disabled' : ''}`;

  const field = asPills ? (
    <ul className="discord-select-menu-pills">
      {chosen.map((option, idx) => (
        <li key={idx} className="discord-select-menu-pill">
          <Picture option={option} size={16} />
          <span className="discord-select-menu-pill-label">{option.label}</span>
          <Icon path={CLOSE_ICON} size={16} className="discord-select-menu-pill-remove" />
        </li>
      ))}
    </ul>
  ) : (
    <div className={`discord-select-menu-label${chosen.length > 0 ? ' has-value' : ''}`}>
      {chosen.length > 0
        ? chosen.map((option, idx) => (
            <React.Fragment key={idx}>
              {idx > 0 && ', '}
              {option.emoji && (
                <img
                  src={option.emoji.url}
                  alt={option.emoji.name}
                  className="discord-select-menu-value-emoji"
                  draggable={false}
                />
              )}
              {option.picture && (
                <span className="discord-select-menu-value-picture">
                  <Picture option={option} size={24} />
                </span>
              )}
              {option.label}
            </React.Fragment>
          ))
        : placeholder}
    </div>
  );

  const control = (
    <>
      {field}
      <div className="discord-select-menu-icons">
        {/* the client offers to clear a user, role or channel value */}
        {!isString && !asPills && chosen.length > 0 && <Icon path={CLOSE_ICON} size={16} />}
        <Icon path={CHEVRON_ICON} size={18} className="discord-select-menu-chevron" />
      </div>
    </>
  );

  // a disabled menu does not open in the client either
  if (options.length === 0 || component.disabled) {
    return (
      <div className={classes}>
        <div className={`discord-select-menu-control${asPills ? ' has-pills' : ''}`}>{control}</div>
      </div>
    );
  }

  // details and summary open and close without a script, so the options can be read in any transcript
  return (
    <details className={classes}>
      <summary className={`discord-select-menu-control${asPills ? ' has-pills' : ''}`}>{control}</summary>
      <div className="discord-select-menu-options" role="listbox" aria-label={placeholder}>
        {options.map((option, idx) => (
          <div
            key={idx}
            className={`discord-select-menu-option${option.selected ? ' is-selected' : ''}`}
            role="option"
            aria-selected={option.selected ? 'true' : 'false'}
          >
            {option.emoji && (
              <img
                src={option.emoji.url}
                alt={option.emoji.name}
                className="discord-select-menu-option-emoji"
                draggable={false}
              />
            )}
            <Picture option={option} size={24} />
            <div className="discord-select-menu-option-copy">
              <span className="discord-select-menu-option-label">{option.label}</span>
              {option.description && (
                <span className="discord-select-menu-option-description">{option.description}</span>
              )}
            </div>
          </div>
        ))}
      </div>
    </details>
  );
}

export default DiscordSelectMenu;
