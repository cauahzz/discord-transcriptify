import React from 'react';
import type { Format, Kind } from './core/index.js';

// drawn for this package, on a grid of 16 with lines of 1.5
const PATHS = {
  text: 'M3 4h10M8 4v9M6 13h4',
  section: 'M2.5 4.5h6M2.5 8h6M2.5 11.5h4M11 4.5h2.5v3H11z',
  gallery: 'M2.5 3.5h5v9h-5zM9.5 3.5h4v4h-4zM9.5 9.5h4v3h-4z',
  image: 'M2.5 3.5h11v9h-11zM2.5 10.5l3-3 2.5 2.5 2-2 3.5 3M10.5 6h.01',
  button: 'M2.5 5h11v6h-11zM5.5 8h5',
  select: 'M2.5 4.5h11v7h-11zM9 7.25l1.25 1.5 1.25-1.5M4.5 8h2.5',
  overflowMenu: 'M2.5 4.5h11v7h-11zM5.5 8h.01M8 8h.01M10.5 8h.01',
  collapsible: 'M2.5 2.5h11v11h-11zM2.5 6.5h11M9.5 4.25h1.5M5 9h6M5 11.25h3.5',
  collapsibleItem: 'M2.5 4.5h6M2.5 8h11M2.5 11.5h7M11 3.75l1.25 1.5 1.25-1.5',
  separator: 'M2.5 8h11M5 4.5h6M5 11.5h6',
  container: 'M3 3h10v10H3zM5.5 6h5M5.5 8.5h5',
  file: 'M4 2.5h5l3 3v8H4zM9 2.5v3h3',
  embed: 'M3 3v10M5.5 4.5h8M5.5 8h8M5.5 11.5h5',
  field: 'M2.5 4h4M2.5 7h4M9.5 4h4M9.5 7h4M2.5 11.5h11',
  row: 'M2.5 5.5h4v5h-4zM9.5 5.5h4v5h-4z',
  message: 'M2.5 3.5h11v7.5h-6l-3 2.5V11h-2z',
  unknown: 'M6 6a2 2 0 1 1 2.75 1.85c-.5.2-.75.55-.75 1.15M8 11.5h.01',
  undo: 'M5.5 3L2.5 6l3 3M2.5 6h7a3.5 3.5 0 0 1 0 7H7',
  redo: 'M10.5 3l3 3-3 3M13.5 6h-7a3.5 3.5 0 0 0 0 7H9',
  eye: 'M1.5 8S4 3.75 8 3.75 14.5 8 14.5 8 12 12.25 8 12.25 1.5 8 1.5 8zM8 6.25a1.75 1.75 0 1 1 0 3.5 1.75 1.75 0 0 1 0-3.5z',
  pencil: 'M10.5 2.75l2.75 2.75-7.5 7.5H3v-2.75zM9 4.25L11.75 7',
  code: 'M5.5 4.5L2 8l3.5 3.5M10.5 4.5L14 8l-3.5 3.5',
  copy: 'M5.5 5.5h8v8h-8zM10.5 5.5v-3h-8v8h3',
  check: 'M3 8.5l3.25 3.25L13 5',
  plus: 'M8 3v10M3 8h10',
  up: 'M8 13V3M4 7l4-4 4 4',
  down: 'M8 3v10M4 9l4 4 4-4',
  left: 'M13 8H3M7 4L3 8l4 4',
  right: 'M3 8h10M9 4l4 4-4 4',
  duplicate: 'M5.5 5.5h8v8h-8zM10.5 5.5v-3h-8v8h3M9.5 7.75v3.5M7.75 9.5h3.5',
  trash: 'M2.5 4.5h11M6 4.5v-2h4v2M4 4.5l.6 9h6.8l.6-9M6.75 7v4M9.25 7v4',
  close: 'M4 4l8 8M12 4l-8 8',
  warning: 'M8 2.5l6 11H2zM8 6.5v3.25M8 11.75h.01',
  chevron: 'M6 4l4 4-4 4',
  clear: 'M3 8a5 5 0 1 0 1.5-3.5M4.75 1.75V4.75h-3',
  bold: 'M4.5 3h4a2.4 2.4 0 0 1 0 4.8h-4zM4.5 7.8h4.6a2.6 2.6 0 0 1 0 5.2H4.5z',
  italic: 'M6.5 3h5M4.5 13h5M9.25 3l-2.5 10',
  underline: 'M4.5 2.5v5a3.5 3.5 0 0 0 7 0v-5M4 13.5h8',
  strikethrough:
    'M2.5 8h11M11 5C10.6 3.7 9.5 3 8 3 6.300 3 5 3.8 5 5.200M5 11c.4 1.300 1.500 2 3 2 1.700 0 3-.8 3-2.200',
  spoiler: 'M2 8s2.500-4 6-4 6 4 6 4-2.500 4-6 4-6-4-6-4zM3 13L13 3',
  link: 'M6.750 9.250l2.500-2.500M7.250 4.750L8.750 3.250a2.830 2.830 0 0 1 4 4l-1.500 1.500M8.750 11.250l-1.500 1.500a2.830 2.830 0 0 1-4-4l1.500-1.500',
  heading: 'M3.500 3v10M10 3v10M3.500 8H10M13 9v4',
  list: 'M6 4.500h7.500M6 8h7.500M6 11.500h7.500M3 4.500h.01M3 8h.01M3 11.500h.01',
  quote: 'M3 3.500v9M6 5h7.500M6 8h7.500M6 11h5',
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name }: { name: IconName }) {
  return (
    <svg className="dmed-icon" viewBox="0 0 16 16" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}

/** Six dots, which are filled and not drawn as a line. */
export function Grip() {
  return (
    <svg className="dmed-icon dmed-icon--filled" viewBox="0 0 16 16" aria-hidden="true">
      {[4, 8, 12].flatMap((y) => [6, 10].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.25" />))}
    </svg>
  );
}

const KIND_ICONS: Partial<Record<Kind, IconName>> = { layout: 'message', media: 'image', thumbnail: 'image' };

export function KindIcon({ kind }: { kind: Kind }) {
  return <Icon name={KIND_ICONS[kind] ?? (kind as IconName)} />;
}

export function FormatIcon({ format }: { format: Format }) {
  return <Icon name={format} />;
}
