'use client';
import React, { createContext, useContext, useMemo, type ReactNode } from 'react';
import type { DiscordData, DiscordLabels, Highlight } from './types.js';

export const DEFAULT_LABELS: DiscordLabels = {
  spoiler: 'Spoiler',
  customizeChannels: 'Channels & Roles',
  browseChannels: 'Browse Channels',
  serverGuide: 'Server Guide',
  linkedRoles: 'Linked Roles',
  unknownUser: 'unknown-user',
  unknownRole: 'unknown role',
  unknownChannel: 'unknown',
  watchVideo: 'Watch the video',
  app: 'APP',
  edited: '(edited)',
  shop: 'Shop',
  file: 'file',
  download: 'Download',
  selectOption: 'Make a Selection',
  selectUser: 'Select User',
  selectRole: 'Select Role',
  selectMentionable: 'Select Mentionable',
  selectChannel: 'Select Channel',
  moreActions: 'More actions',
  used: 'used',
  aCommand: 'a command',
  notLoaded: 'Message could not be loaded.',
  seeAttachment: 'Click to see attachment',
  seeSticker: 'Click to see sticker',
  animatedSticker: 'Animated sticker',
  selectAnswer: 'Select one answer',
  selectAnswers: 'Select one or more answers',
  vote: 'vote',
  votes: 'votes',
  pollCloses: 'Closes',
  pollOpen: 'Open',
  finalResults: 'Final results',
  forwarded: 'Forwarded',
  message: 'Message',
  messages: 'Messages',
  seeThread: 'See Thread',
};

export type DiscordSettings = {
  data: DiscordData;
  labels: DiscordLabels;
  /** the language and the time zone of the dates; without them, those of whoever reads the page */
  locale?: string;
  timeZone?: string;
  highlight?: Highlight;
};

const DiscordContext = createContext<DiscordSettings>({ data: {}, labels: DEFAULT_LABELS });

export type DiscordProviderProps = Partial<Omit<DiscordSettings, 'labels'>> & {
  labels?: Partial<DiscordLabels>;
  children?: ReactNode;
};

/** What the components below share. Optional, and one inside another only replaces what it is given. */
export function DiscordProvider({ data, labels, locale, timeZone, highlight, children }: DiscordProviderProps) {
  const parent = useContext(DiscordContext);
  const value = useMemo(
    () => ({
      data: data ?? parent.data,
      labels: labels ? { ...parent.labels, ...labels } : parent.labels,
      locale: locale ?? parent.locale,
      timeZone: timeZone ?? parent.timeZone,
      highlight: highlight ?? parent.highlight,
    }),
    [parent, data, labels, locale, timeZone, highlight]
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
