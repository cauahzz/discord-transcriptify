'use client';
import React, { type HTMLAttributes, type ReactNode } from 'react';
import { Icon } from './icons.js';
import { MessageTime } from './MessageFrame.js';
import { SYSTEM_ICONS, type SystemIcon } from './systemIcons.js';

export type SystemMessageProps = Omit<HTMLAttributes<HTMLElement>, 'children'> & {
  /** for the scripts of a page */
  [attribute: `data-${string}`]: string | undefined;
  icon: SystemIcon;
  /** in the format of the API */
  timestamp?: string;
  /** what happened. The JSON only says of which kind it is, and the client has a sentence for each. */
  children?: ReactNode;
  accessories?: ReactNode;
};

/** A line about the channel instead of a message of someone. */
export function SystemMessage({
  icon,
  timestamp,
  children,
  accessories,
  className,
  ...attributes
}: SystemMessageProps) {
  const { paths, viewBox, color } = SYSTEM_ICONS[icon];
  return (
    <article {...attributes} className={className ? `dmsg-system-message ${className}` : 'dmsg-system-message'}>
      <Icon className="dmsg-system-message-icon" paths={paths} viewBox={viewBox} color={color} />
      <div className="dmsg-system-message-text">
        {children}
        <MessageTime timestamp={timestamp} />
      </div>
      {accessories && <div className="dmsg-message-accessories">{accessories}</div>}
    </article>
  );
}
