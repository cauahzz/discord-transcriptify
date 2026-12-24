'use client';
import type { APIMenuActionItemComponent, APIOverflowMenuComponent } from 'discord-api-types/v10';
import { isSafeLinkTarget } from 'discord-message-markdown';
import React from 'react';
import { ComponentEmoji } from './Button.js';
import { DANGER_ITEM } from './componentTypes.js';
import { useDiscord } from './context.js';
import { pathProps, useEditing } from './editing.js';
import { Icon, LEAVE_ICON, MORE_ICON } from './icons.js';
import { alignMenu, useMenu } from './useMenu.js';

const BUTTON_CLASS = 'dmsg-button dmsg-button--secondary dmsg-overflow-button';

function Item({ item }: { item: APIMenuActionItemComponent }) {
  const target = 'url' in item && isSafeLinkTarget(item.url) ? item.url : undefined;
  const classes = ['dmsg-overflow-item'];
  if (item.style === DANGER_ITEM) classes.push('dmsg-overflow-item--danger');
  if (item.disabled) classes.push('dmsg-overflow-item--disabled');
  const className = classes.join(' ');
  const content = (
    <>
      {item.emoji && <ComponentEmoji className="dmsg-overflow-emoji" emoji={item.emoji} />}
      <span className="dmsg-overflow-text">
        <span>{item.label}</span>
        {item.description && <span className="dmsg-overflow-description">{item.description}</span>}
      </span>
      {target && <Icon className="dmsg-overflow-leave" paths={LEAVE_ICON} />}
    </>
  );
  // nothing happens on a click here, so only a link is a control
  if (!target || item.disabled) {
    return (
      <div className={className} role="menuitem" aria-disabled={item.disabled || undefined}>
        {content}
      </div>
    );
  }
  return (
    <a className={className} role="menuitem" href={target} target="_blank" rel="noopener noreferrer">
      {content}
    </a>
  );
}

export type OverflowMenuProps = {
  component: APIOverflowMenuComponent;
  /** where it is in the JSON of the message, for an editor */
  path?: string;
};

/** The button of three dots, which opens a list of actions, so that they can be read. */
export function OverflowMenu({ component, path = '' }: OverflowMenuProps) {
  const editing = useEditing();
  const { labels } = useDiscord();
  const menu = useMenu();
  const dots = <Icon className="dmsg-overflow-dots" paths={MORE_ICON} />;
  // null while it is being written
  const groups = (component.groups ?? []).filter((group) => group?.components?.length);

  if (editing || groups.length === 0) {
    return (
      <span className={BUTTON_CLASS} role="img" aria-label={labels.moreActions} {...pathProps(editing, path)}>
        {dots}
      </span>
    );
  }
  return (
    <details ref={menu} className="dmsg-overflow" onToggle={(event) => alignMenu(event.currentTarget)}>
      <summary className={BUTTON_CLASS} aria-label={labels.moreActions}>
        {dots}
      </summary>
      <div className="dmsg-overflow-list" role="menu" aria-label={labels.moreActions}>
        {groups.map((group, i) => (
          <div key={i} className="dmsg-overflow-group" role="group" aria-label={group.label}>
            {group.label && <div className="dmsg-overflow-heading">{group.label}</div>}
            {group.components.map((item, j) => (
              <Item key={j} item={item} />
            ))}
          </div>
        ))}
      </div>
    </details>
  );
}
