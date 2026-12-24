'use client';
import type { ButtonStyle, APIButtonComponent, APIMessageComponentEmoji } from 'discord-api-types/v10';
import { isSafeLinkTarget } from 'discord-message-markdown';
import React from 'react';
import { PREMIUM_BUTTON } from './componentTypes.js';
import { mediaSource, useDiscord } from './context.js';
import { isShown, PartText, pathProps, useEditing } from './editing.js';
import { emojiUrl } from './emoji.js';
import { Icon, LAUNCH_ICON, SHOP_ICON } from './icons.js';
import { Label } from './Label.js';

const STYLES: Partial<Record<ButtonStyle, string>> = {
  1: 'primary',
  2: 'secondary',
  3: 'success',
  4: 'danger',
  5: 'secondary',
  6: 'primary',
};

export function ComponentEmoji({ emoji, className }: { emoji: APIMessageComponentEmoji; className: string }) {
  const { data } = useDiscord();
  // an emoji that was deleted keeps an id and loses its name
  const source = emoji.id || emoji.name ? mediaSource(data, emojiUrl({ ...emoji, name: emoji.name ?? '' })) : null;
  return source && <img className={className} src={source} alt="" draggable={false} />;
}

export type ButtonProps = {
  component: APIButtonComponent;
  /** where it is in the JSON of the message, for an editor */
  path?: string;
};

export function Button({ component, path = '' }: ButtonProps) {
  const editing = useEditing();
  const emoji = 'emoji' in component ? component.emoji : undefined;
  const label = 'label' in component ? component.label : undefined;
  const target = 'url' in component && isSafeLinkTarget(component.url) ? component.url : undefined;
  // the API only gives the id of the product, without its name or price
  const isPremium = component.style === PREMIUM_BUTTON;
  // a style Discord adds later is still a button
  const classes = ['dmsg-button', `dmsg-button--${STYLES[component.style] ?? 'secondary'}`];
  if (component.disabled) classes.push('dmsg-button--disabled');

  const content = (
    <>
      {emoji && <ComponentEmoji className="dmsg-button-icon" emoji={emoji} />}
      {isPremium && !emoji && <Icon className="dmsg-button-icon" paths={SHOP_ICON} />}
      <span className="dmsg-button-label">
        {editing && !isPremium && isShown(editing, label ?? (emoji ? undefined : '')) ? (
          <PartText path={`${path}.label`} value={label ?? ''}>
            {label}
          </PartText>
        ) : (
          (label ?? (isPremium ? <Label name="shop" /> : null))
        )}
      </span>
      {target && <Icon className="dmsg-button-launch" paths={LAUNCH_ICON} />}
    </>
  );

  // nothing happens on a click here, so only a link is a control
  if (!target || component.disabled || editing) {
    return (
      <span className={classes.join(' ')} {...pathProps(editing, path)}>
        {content}
      </span>
    );
  }
  return (
    <a className={classes.join(' ')} href={target} target="_blank" rel="noopener noreferrer">
      {content}
    </a>
  );
}
