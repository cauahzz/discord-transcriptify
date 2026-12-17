import { ComponentType } from 'discord.js';
import type { CSSProperties } from 'react';
import { baseImageStyle, containerStyle } from './styles';

const SELECT_LABEL_MAP = {
  [ComponentType.UserSelect]: 'Select User',
  [ComponentType.RoleSelect]: 'Select Role',
  [ComponentType.MentionableSelect]: 'Select Mentionable',
  [ComponentType.ChannelSelect]: 'Select Channel',
  [ComponentType.StringSelect]: 'Make a Selection',
} as const;

export function getSelectTypeLabel(type: ComponentType): string {
  return SELECT_LABEL_MAP[type as keyof typeof SELECT_LABEL_MAP] ?? 'Select Option';
}

/*
 * The client's mosaic, as measured in the client. One item keeps its own shape, up to 350px tall.
 * Three and four items fill a block 350px tall. Any other count leads with the items left over
 * from rows of three, as one full-width or two half-width cells, and draws the rest as squares
 * three to a row. Leading cells are square but never taller than 280px, which is why a pair is
 * 298x280 in a 600px gallery and square in a 550px one.
 */
const BLOCK_HEIGHT = 350;
const LEAD_MAX_HEIGHT = '280px';

function leadingCells(count: number) {
  return count === 2 ? 2 : count % 3;
}

/** `maxWidth` is the gallery's cap, which sets the shape of the 350px block. */
export function getGalleryLayout(count: number, maxWidth: number): CSSProperties {
  switch (count) {
    case 1:
      return { display: 'block', width: 'fit-content' };
    case 3:
      return {
        ...containerStyle,
        gridTemplateColumns: '2fr 1fr',
        gridTemplateRows: '1fr 1fr',
        aspectRatio: `${maxWidth} / ${BLOCK_HEIGHT}`,
      };
    case 4:
      return {
        ...containerStyle,
        gridTemplateColumns: '1fr 1fr',
        gridTemplateRows: '1fr 1fr',
        aspectRatio: `${maxWidth} / ${BLOCK_HEIGHT}`,
      };
    default:
      // six columns, so a row holds one, two or three cells
      return { ...containerStyle, gridTemplateColumns: 'repeat(6, minmax(0, 1fr))' };
  }
}

export function getImageStyle(idx: number, count: number): CSSProperties {
  if (count === 1 || count === 4) return baseImageStyle;
  if (count === 3) return idx === 0 ? { ...baseImageStyle, gridRow: '1 / span 2' } : baseImageStyle;

  const lead = leadingCells(count);
  if (idx < lead) {
    // a set width keeps the cell full width when the height cap applies, instead of shrinking it square
    return {
      ...baseImageStyle,
      gridColumn: `span ${6 / lead}`,
      width: '100%',
      aspectRatio: '1',
      maxHeight: LEAD_MAX_HEIGHT,
    };
  }
  return { ...baseImageStyle, gridColumn: 'span 2', aspectRatio: '1' };
}

/** The style of the image or video inside a cell. */
export function getGalleryMediaStyle(count: number, video = false): CSSProperties {
  if (count === 1) {
    return { display: 'block', width: 'auto', height: 'auto', maxWidth: '100%', maxHeight: `${BLOCK_HEIGHT}px` };
  }
  // the client crops an image to its cell but letterboxes a video
  return { display: 'block', width: '100%', height: '100%', objectFit: video ? 'contain' : 'cover' };
}
