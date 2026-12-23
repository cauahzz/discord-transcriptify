'use client';
import React, { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';

type PopoverProps = {
  label: string;
  style?: CSSProperties;
  className?: string;
  onClose: () => void;
  children: ReactNode;
};

/** A short list over the page, which goes away with Escape or a click anywhere else. */
export function Popover({ label, style, className, onClose, children }: PopoverProps) {
  const box = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  // before anything in here takes the focus
  const [opener] = useState(() => document.activeElement);
  useEffect(() => {
    close.current = onClose;
  });

  useEffect(() => {
    const element = box.current!;
    element.querySelector<HTMLElement>('button')?.focus({ preventScroll: true });
    const onPress = (event: PointerEvent) => {
      if (!(event.target instanceof Element) || element.contains(event.target)) return;
      // the button that opened it closes it by itself
      if (!event.target.closest('[aria-expanded="true"]')) close.current();
    };
    document.addEventListener('pointerdown', onPress, true);
    return () => {
      document.removeEventListener('pointerdown', onPress, true);
      // whoever opened it goes on from where they were, unless they already went elsewhere
      if (element.isConnected) return;
      if (document.activeElement === document.body && opener instanceof HTMLElement)
        opener.focus({ preventScroll: true });
    };
  }, [opener]);

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      onClose();
      return;
    }
    const step = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
    if (step === 0) return;
    event.preventDefault();
    event.stopPropagation();
    const items = [...box.current!.querySelectorAll<HTMLElement>('button')];
    const index = items.indexOf(document.activeElement as HTMLElement);
    items[(index + step + items.length) % items.length]?.focus();
  };

  return (
    <div
      ref={box}
      className={className ? `dmed-popover ${className}` : 'dmed-popover'}
      role="group"
      aria-label={label}
      style={style}
      onKeyDown={onKeyDown}
      onClick={(event) => event.stopPropagation()}
    >
      {children}
    </div>
  );
}
