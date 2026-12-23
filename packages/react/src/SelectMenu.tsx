'use client';
import type { APIMessageComponentEmoji, APISelectMenuComponent } from 'discord-api-types/v10';
import React, { useEffect, useRef } from 'react';
import { hexColor } from './color.js';
import { ComponentEmoji } from './Button.js';
import { CHANNEL_SELECT, MENTIONABLE_SELECT, ROLE_SELECT, STRING_SELECT, USER_SELECT } from './componentTypes.js';
import { entryOf, mediaSource, useDiscord } from './context.js';
import { pathProps, useEditing } from './editing.js';
import { channelIcon, CHEVRON_ICON, CLOSE_ICON, Icon, ROLE_ICON } from './icons.js';
import type { DiscordData, DiscordLabels } from './types.js';

type Option = {
  label: string;
  description?: string;
  emoji?: APIMessageComponentEmoji;
  /** what the client draws before a user, a role or a channel */
  picture?: React.ReactNode;
  isSelected: boolean;
};

const DEFAULT_ROLE_COLOR = '#99aab5';

const PLACEHOLDERS: Record<number, keyof DiscordLabels> = {
  [STRING_SELECT]: 'selectOption',
  [USER_SELECT]: 'selectUser',
  [ROLE_SELECT]: 'selectRole',
  [MENTIONABLE_SELECT]: 'selectMentionable',
  [CHANNEL_SELECT]: 'selectChannel',
};

function optionsOf(component: APISelectMenuComponent, data: DiscordData): Option[] {
  if (component.type === STRING_SELECT) {
    return (component.options ?? []).map(({ label, description, emoji, default: isDefault }) => ({
      label,
      description,
      emoji,
      isSelected: Boolean(isDefault),
    }));
  }

  // the client fills the other menus; a message only knows the values that were chosen in advance
  return (component.default_values ?? []).map(({ id, type }) => {
    if (type === 'user') {
      const user = entryOf(data.users, id);
      const avatar = mediaSource(data, user?.avatarUrl);
      return {
        label: user?.name ?? `<@${id}>`,
        picture: avatar && <img className="dmsg-select-avatar" src={avatar} alt="" />,
        isSelected: true,
      };
    }
    if (type === 'role') {
      const role = entryOf(data.roles, id);
      const color = (role?.color ? hexColor(role.color) : undefined) ?? DEFAULT_ROLE_COLOR;
      return {
        label: role?.name ?? `<@&${id}>`,
        picture: <Icon className="dmsg-select-picture" paths={ROLE_ICON} color={color} />,
        isSelected: true,
      };
    }
    const channel = entryOf(data.channels, id);
    return {
      label: channel?.name ?? `<#${id}>`,
      picture: <Icon className="dmsg-select-picture" paths={channelIcon(channel?.type)} />,
      isSelected: true,
    };
  });
}

export type SelectMenuProps = {
  component: APISelectMenuComponent;
  /** where it is in the JSON of the message, for an editor */
  path?: string;
};

/** A menu that opens, so that its options can be read, and where nothing can be chosen. */
export function SelectMenu({ component, path = '' }: SelectMenuProps) {
  const editing = useEditing();
  const { data, labels } = useDiscord();
  const menu = useRef<HTMLDetailsElement>(null);

  // it opens and closes by itself; the client also closes it from anywhere else
  useEffect(() => {
    const closeFrom = (event: Event) => {
      const element = menu.current;
      if (element?.open && !(event.target instanceof Node && element.contains(event.target))) element.open = false;
    };
    const closeWith = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && menu.current) menu.current.open = false;
    };
    document.addEventListener('click', closeFrom);
    document.addEventListener('keydown', closeWith);
    return () => {
      document.removeEventListener('click', closeFrom);
      document.removeEventListener('keydown', closeWith);
    };
  }, []);

  const placeholder = component.placeholder || labels[PLACEHOLDERS[component.type] ?? 'selectOption'];
  const options = optionsOf(component, data);
  const chosen = options.filter((option) => option.isSelected);
  const isString = component.type === STRING_SELECT;
  // what can be more than one is a chip each
  const isMultiple = (component.max_values ?? 1) > 1;
  const hasPills = isMultiple && chosen.length > 0;
  const controlClasses = ['dmsg-select-control'];
  if (hasPills) controlClasses.push(isString ? 'dmsg-select-control--tags' : 'dmsg-select-control--pills');
  else if (isMultiple && !isString) controlClasses.push('dmsg-select-control--multiple');
  const controlClass = controlClasses.join(' ');

  const control = (
    <>
      {hasPills ? (
        <ul className="dmsg-select-pills">
          {chosen.map((option, i) => (
            <li key={i} className="dmsg-select-pill">
              {option.emoji && <ComponentEmoji className="dmsg-select-emoji" emoji={option.emoji} />}
              {option.picture}
              <span>{option.label}</span>
              {!isString && <Icon className="dmsg-select-remove" paths={CLOSE_ICON} />}
            </li>
          ))}
        </ul>
      ) : chosen.length === 0 ? (
        <span className="dmsg-select-value dmsg-select-value--empty">{placeholder}</span>
      ) : (
        <span className={isString ? 'dmsg-select-value' : 'dmsg-select-value dmsg-select-value--pictured'}>
          {chosen.map((option, i) => (
            <React.Fragment key={i}>
              {i > 0 && ', '}
              {option.emoji && <ComponentEmoji className="dmsg-select-emoji" emoji={option.emoji} />}
              {option.picture}
              {option.label}
            </React.Fragment>
          ))}
        </span>
      )}
      <span className="dmsg-select-icons">
        {!isString && !hasPills && chosen.length > 0 && <Icon className="dmsg-select-clear" paths={CLOSE_ICON} />}
        <Icon className="dmsg-select-chevron" paths={CHEVRON_ICON} />
      </span>
    </>
  );

  if (options.length === 0 || component.disabled || editing) {
    return (
      <div
        className={component.disabled ? 'dmsg-select dmsg-select--disabled' : 'dmsg-select'}
        {...pathProps(editing, path)}
      >
        <div className={controlClass}>{control}</div>
      </div>
    );
  }

  return (
    <details ref={menu} className="dmsg-select">
      <summary className={controlClass}>{control}</summary>
      <div className="dmsg-select-options" role="listbox" aria-label={placeholder}>
        {options.map((option, i) => (
          <div
            key={i}
            className={option.isSelected ? 'dmsg-select-option dmsg-select-option--selected' : 'dmsg-select-option'}
            role="option"
            aria-selected={option.isSelected}
          >
            {option.emoji && <ComponentEmoji className="dmsg-select-option-emoji" emoji={option.emoji} />}
            {option.picture}
            <span className="dmsg-select-option-text">
              <span className="dmsg-select-option-label">{option.label}</span>
              {option.description && <span className="dmsg-select-option-description">{option.description}</span>}
            </span>
          </div>
        ))}
      </div>
    </details>
  );
}
