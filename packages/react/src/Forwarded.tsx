'use client';
import React, { type ReactNode } from 'react';
import { useDiscord } from './context.js';
import { FORWARD_ICON, Icon } from './icons.js';
import { DateText } from './Timestamp.js';

/** What is around a message that was forwarded, which has the text and the rest in it but not who wrote them. */
export function Forwarded({ timestamp, children }: { timestamp?: string; children?: ReactNode }) {
  const { labels } = useDiscord();
  const seconds = timestamp ? Date.parse(timestamp) / 1000 : NaN;
  return (
    <div className="dmsg-forwarded">
      <div className="dmsg-forwarded-label">
        <Icon className="dmsg-forwarded-icon" paths={FORWARD_ICON} />
        {labels.forwarded}
      </div>
      {children}
      {!Number.isNaN(seconds) && (
        <div className="dmsg-forwarded-footer">
          <DateText timestamp={seconds} format="calendar" />
        </div>
      )}
    </div>
  );
}
