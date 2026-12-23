import React, { type CSSProperties, type ReactNode } from 'react';
import { useEditing, type PathProps } from './editing.js';
import { isSize } from './embedLayout.js';
import { Spoiler } from './Spoiler.js';

export type MosaicItem = {
  source: string;
  isVideo?: boolean;
  description?: string | null;
  isSpoiler?: boolean;
  width?: number | null;
  height?: number | null;
  /** of the element around it */
  attributes?: PathProps;
  /** drawn in the place of the media */
  blank?: ReactNode;
};

const MAX_WIDTH = 550;
const MAX_HEIGHT = 350;

/** The room for the only item, so that what is under it does not move when it loads. */
function frameOf({ width, height }: MosaicItem): CSSProperties | undefined {
  if (!isSize(width) || !isSize(height)) return undefined;
  const scale = Math.min(1, MAX_WIDTH / width, MAX_HEIGHT / height);
  return { width: `${Math.round(width * scale)}px`, aspectRatio: `${width} / ${height}` };
}

/**
 * The mosaic of the client. One item keeps its shape. Three and four fill a block. Any other count leads with what is
 * left over from rows of three, as one wide cell or two, and draws the rest three to a row.
 */
function layoutOf(count: number): { name: string; leading: number } {
  if (count === 1) return { name: 'one', leading: 0 };
  if (count === 3) return { name: 'three', leading: 0 };
  if (count === 4) return { name: 'four', leading: 0 };
  return { name: 'rows', leading: count === 2 ? 2 : count % 3 };
}

type MosaicProps = { items: MosaicItem[]; className?: string; attributes?: PathProps };

/** Images and videos side by side, in a gallery or as the files of a message. */
export function Mosaic({ items, className, attributes }: MosaicProps) {
  const editing = useEditing();
  if (items.length === 0) return null;
  const { name, leading } = layoutOf(items.length);
  return (
    <div className={`dmsg-gallery dmsg-gallery--${name}${className ? ` ${className}` : ''}`} {...attributes}>
      {items.map((item, i) => {
        const { source, isVideo, description, isSpoiler } = item;
        const style = items.length === 1 ? frameOf(item) : undefined;
        const media = item.blank ? (
          item.blank
        ) : isVideo ? (
          <video
            className="dmsg-gallery-media dmsg-gallery-video"
            src={source}
            controls={!editing}
            preload="metadata"
            style={style}
            aria-label={description ?? undefined}
          />
        ) : (
          <img className="dmsg-gallery-media" src={source} alt={description ?? ''} loading="lazy" style={style} />
        );
        const classes = ['dmsg-gallery-item'];
        if (i < leading) classes.push(leading === 1 ? 'dmsg-gallery-item--full' : 'dmsg-gallery-item--half');
        return (
          <div key={i} className={classes.join(' ')} {...item.attributes}>
            {isSpoiler ? <Spoiler isBlock>{media}</Spoiler> : media}
          </div>
        );
      })}
    </div>
  );
}
