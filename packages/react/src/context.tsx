'use client';
import React, { createContext, useContext, useMemo, type ReactNode } from 'react';
import { DEFAULT_LABELS } from './labels.js';
import type { DiscordData, DiscordLabels, Highlight } from './types.js';

export type DiscordSettings = {
  data: DiscordData;
  labels: DiscordLabels;
  /** the language and the time zone of the dates; without them, those of whoever reads the page */
  locale?: string;
  timeZone?: string;
  highlight?: Highlight;
  /** says in the HTML which label each text is, so that `labelScript` can write it in the language of the reader */
  markLabels?: boolean;
};

const DiscordContext = createContext<DiscordSettings>({ data: {}, labels: DEFAULT_LABELS });

export type DiscordProviderProps = Partial<Omit<DiscordSettings, 'labels'>> & {
  labels?: Partial<DiscordLabels>;
  children?: ReactNode;
};

/** What the components below share. Optional, and one inside another only replaces what it is given. */
export function DiscordProvider({
  data,
  labels,
  locale,
  timeZone,
  highlight,
  markLabels,
  children,
}: DiscordProviderProps) {
  const parent = useContext(DiscordContext);
  const value = useMemo(
    () => ({
      data: data ?? parent.data,
      labels: labels ? { ...parent.labels, ...labels } : parent.labels,
      locale: locale ?? parent.locale,
      timeZone: timeZone ?? parent.timeZone,
      highlight: highlight ?? parent.highlight,
      markLabels: markLabels ?? parent.markLabels,
    }),
    [parent, data, labels, locale, timeZone, highlight, markLabels]
  );
  return <DiscordContext.Provider value={value}>{children}</DiscordContext.Provider>;
}

export function useDiscord(): DiscordSettings {
  return useContext(DiscordContext);
}

/** An entry of the data. The ids come from the message, and one like `toString` must not find what it did not bring. */
export function entryOf<T>(entries: Record<string, T> | undefined, key: string): T | undefined {
  return entries && Object.prototype.hasOwnProperty.call(entries, key) ? entries[key] : undefined;
}

/** The address an image is drawn from, or null when it is left out. */
export function mediaSource(data: DiscordData, url: string | null | undefined): string | null {
  if (!url) return null;
  const source = entryOf(data.media, url);
  return source === undefined ? url : source;
}
