'use client';
import type { TimestampStyle } from 'discord-message-markdown';
import React, { useEffect, useState } from 'react';
import { useDiscord } from './context.js';
import { formatTimestamp, type DateStyle } from './formatTimestamp.js';

const UPDATE_EVERY = 30_000;

// what a server writes for the styles that depend on when they are read
const ABSOLUTE: Partial<Record<DateStyle, DateStyle>> = { R: 'f', message: 's', calendar: 's' };

/** A date that is written again in the browser, which knows the language and the time zone of the reader. */
export function DateText({
  timestamp,
  format,
  className,
}: {
  timestamp: number;
  format: DateStyle;
  className?: string;
}) {
  const { locale, timeZone } = useDiscord();
  // the first drawing in the browser has to be what the server wrote
  const [isInBrowser, setIsInBrowser] = useState(false);
  const [, setTick] = useState(0);

  useEffect(() => {
    setIsInBrowser(true);
    if (format !== 'R') return;
    const timer = setInterval(() => setTick((tick) => tick + 1), UPDATE_EVERY);
    return () => clearInterval(timer);
  }, [format]);

  const write = (style: DateStyle) =>
    isInBrowser
      ? formatTimestamp(timestamp, style, locale, timeZone)
      : formatTimestamp(timestamp, ABSOLUTE[style] ?? style, locale ?? 'en-US', timeZone ?? 'UTC');

  const date = new Date(timestamp * 1000);
  return (
    <time
      className={className}
      dateTime={Number.isNaN(date.getTime()) ? undefined : date.toISOString()}
      data-dmsg-format={format}
      data-dmsg-locale={locale}
      data-dmsg-zone={timeZone}
      title={format === 'month' ? undefined : write('F')}
    >
      {write(format)}
    </time>
  );
}

export type TimestampProps = {
  /** in seconds, as in the markdown */
  timestamp: number;
  format?: TimestampStyle;
};

export function Timestamp({ timestamp, format = 'f' }: TimestampProps) {
  return <DateText className="dmsg-time" timestamp={timestamp} format={format} />;
}
