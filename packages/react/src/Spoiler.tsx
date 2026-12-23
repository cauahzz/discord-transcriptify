'use client';
import React, { useState, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import { useDiscord } from './context.js';

export type SpoilerProps = {
  children?: ReactNode;
  /** for anything that is not text, which has a label over it */
  isBlock?: boolean;
};

/** What is behind a bar until someone asks for it. */
export function Spoiler({ children, isBlock = false }: SpoilerProps) {
  const { labels } = useDiscord();
  const [isRevealed, setIsRevealed] = useState(false);
  const Tag = isBlock ? 'div' : 'span';
  const className = isBlock ? 'dmsg-spoiler dmsg-spoiler--block' : 'dmsg-spoiler';
  if (isRevealed) return <Tag className={className}>{children}</Tag>;

  const reveal = () => setIsRevealed(true);
  return (
    <Tag
      className={`${className} dmsg-spoiler--hidden`}
      // drawn by the stylesheet, so that it is not part of the text
      data-label={isBlock ? labels.spoiler : undefined}
      role="button"
      tabIndex={0}
      aria-label={labels.spoiler}
      aria-expanded={false}
      onClick={(event: MouseEvent) => {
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
    </Tag>
  );
}
