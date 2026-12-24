'use client';
import React, { useState, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import { useEditing } from './editing.js';
import { useLabelAttributes } from './Label.js';

export type SpoilerProps = {
  children?: ReactNode;
  /** for anything that is not text, which has a label over it */
  isBlock?: boolean;
};

/** What is behind a bar until someone asks for it. */
export function Spoiler({ children, isBlock = false }: SpoilerProps) {
  // the one over a block is drawn by the stylesheet, so that it is not part of the text
  const labels = useLabelAttributes({ 'data-label': isBlock ? 'spoiler' : undefined, 'aria-label': 'spoiler' });
  const editing = useEditing();
  const [isRevealed, setIsRevealed] = useState(false);
  const Tag = isBlock ? 'div' : 'span';
  const className = isBlock ? 'dmsg-spoiler dmsg-spoiler--block' : 'dmsg-spoiler';
  // what is behind a block is there to be edited
  if (isRevealed || (editing && isBlock)) return <Tag className={className}>{children}</Tag>;
  if (editing) return <Tag className={`${className} dmsg-spoiler--hidden`}>{children}</Tag>;

  const reveal = () => setIsRevealed(true);
  return (
    <Tag
      className={`${className} dmsg-spoiler--hidden`}
      role="button"
      tabIndex={0}
      {...labels}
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
