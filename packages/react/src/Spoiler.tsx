'use client';
import React, { useState, type KeyboardEvent, type ReactNode } from 'react';
import { useDiscord } from './context.js';

/** A text behind a bar, until someone asks for it. */
export function Spoiler({ children }: { children?: ReactNode }) {
  const { labels } = useDiscord();
  const [isRevealed, setIsRevealed] = useState(false);
  if (isRevealed) return <span className="dmsg-spoiler">{children}</span>;

  const reveal = () => setIsRevealed(true);
  return (
    <span
      className="dmsg-spoiler dmsg-spoiler--hidden"
      role="button"
      tabIndex={0}
      aria-label={labels.spoiler}
      aria-expanded={false}
      onClick={(event) => {
        // what is behind the bar does not answer to the click that removes it
        event.preventDefault();
        event.stopPropagation();
        reveal();
      }}
      onKeyDown={(event: KeyboardEvent) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        reveal();
      }}
    >
      {children}
    </span>
  );
}
