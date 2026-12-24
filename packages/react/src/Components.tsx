'use client';
import type {
  APICollapsibleItem,
  APIComponentInCollapsibleItem,
  APIComponentInContainer,
  APIComponentInMessageActionRow,
  APIContainerComponent,
  APIFileComponent,
  APIMessageTopLevelComponent,
  APISectionComponent,
  APISeparatorComponent,
  APIThumbnailComponent,
} from 'discord-api-types/v10';
import React, { type CSSProperties } from 'react';
import { hexColor } from './color.js';
import { ATTACHMENT_SCHEME, resolveMedia, type MessageAttachment } from './attachments.js';
import { Button } from './Button.js';
import { Collapsible } from './Collapsible.js';
import {
  ACTION_ROW,
  BUTTON,
  CHANNEL_SELECT,
  COLLAPSIBLE,
  CONTAINER,
  FILE,
  LARGE_SPACING,
  MEDIA_GALLERY,
  MENTIONABLE_SELECT,
  OVERFLOW_MENU,
  ROLE_SELECT,
  SECTION,
  SEPARATOR,
  STRING_SELECT,
  TEXT_DISPLAY,
  THUMBNAIL,
  USER_SELECT,
} from './componentTypes.js';
import { mediaSource, useDiscord } from './context.js';
import { PartText, pathProps, useEditing } from './editing.js';
import { FileCard } from './FileCard.js';
import { Markdown } from './Markdown.js';
import { MediaGallery } from './MediaGallery.js';
import { OverflowMenu } from './OverflowMenu.js';
import { SelectMenu } from './SelectMenu.js';
import { Spoiler } from './Spoiler.js';

export type ComponentsProps = {
  components: APIMessageTopLevelComponent[];
  /** the files of the message, which its components may show */
  attachments?: MessageAttachment[];
  /** whether the message has the flag of Components V2; without it, whether there is more than rows of buttons */
  isV2?: boolean;
  /** where they are in the JSON of the message, for an editor */
  path?: string;
};

/** The components of a message: buttons, menus and everything of Components V2. */
export function Components({ components, attachments = [], isV2, path = 'components' }: ComponentsProps) {
  if (!components?.length) return null;
  const hasColumn = isV2 ?? components.some((component) => component.type !== ACTION_ROW);
  return (
    <div className={hasColumn ? 'dmsg-components dmsg-components--v2' : 'dmsg-components'}>
      {components.map((component, i) => (
        <Component key={i} component={component} attachments={attachments} path={`${path}.${i}`} />
      ))}
    </div>
  );
}

type Drawn<T> = { component: T; attachments: MessageAttachment[]; path: string };

// one of a type that is not known yet, or that has no place here, is left out
function Component({
  component,
  attachments,
  path,
}: Drawn<APIMessageTopLevelComponent | APIComponentInContainer | APIComponentInCollapsibleItem>) {
  const editing = useEditing();
  const drawn = { attachments, path };
  if (component.type === ACTION_ROW) {
    return (
      <div className="dmsg-action-row" {...pathProps(editing, path)}>
        {component.components?.map((control, i) => (
          <Control key={i} component={control} path={`${path}.components.${i}`} />
        ))}
      </div>
    );
  }
  if (component.type === SECTION) return <Section component={component} {...drawn} />;
  if (component.type === TEXT_DISPLAY) {
    return (
      <div className="dmsg-text-display" {...pathProps(editing, path)}>
        <PartText path={`${path}.content`} value={component.content ?? ''}>
          <Markdown content={component.content ?? ''} />
        </PartText>
      </div>
    );
  }
  if (component.type === MEDIA_GALLERY) return <MediaGallery items={component.items} {...drawn} />;
  if (component.type === FILE) return <File component={component} {...drawn} />;
  if (component.type === SEPARATOR) return <Separator component={component} path={path} />;
  if (component.type === CONTAINER) return <Container component={component} {...drawn} />;
  if (component.type === COLLAPSIBLE) {
    return (
      <Collapsible
        component={component}
        path={path}
        renderItem={(item, itemPath) => <CollapsibleContent item={item} attachments={attachments} path={itemPath} />}
      />
    );
  }
  return <Unknown path={path} />;
}

/** Nothing, except for an editor: it is in the JSON, so it can be moved and taken out. */
function Unknown({ path }: { path: string }) {
  const editing = useEditing();
  return editing && <div {...pathProps(editing, path)}>{editing.renderBlank({ path, kind: 'unknown' })}</div>;
}

function Control({ component, path }: { component: APIComponentInMessageActionRow; path: string }) {
  if (component.type === BUTTON) return <Button component={component} path={path} />;
  if (component.type === OVERFLOW_MENU) return <OverflowMenu component={component} path={path} />;
  if (
    component.type === STRING_SELECT ||
    component.type === USER_SELECT ||
    component.type === ROLE_SELECT ||
    component.type === MENTIONABLE_SELECT ||
    component.type === CHANNEL_SELECT
  ) {
    return <SelectMenu component={component} path={path} />;
  }
  return <Unknown path={path} />;
}

function File({ component, attachments, path }: Drawn<APIFileComponent>) {
  const { url, attachment } = resolveMedia(component.file, attachments);
  const name = attachment?.filename ?? component.name ?? fileNameOf(component.file?.url);
  const card = <FileCard url={url} name={name} size={attachment?.size ?? component.size} path={path} />;
  return component.spoiler ? <Spoiler isBlock>{card}</Spoiler> : card;
}

function Separator({ component, path }: { component: APISeparatorComponent; path: string }) {
  const editing = useEditing();
  const classes = ['dmsg-separator'];
  if (component.spacing === LARGE_SPACING) classes.push('dmsg-separator--large');
  if (component.divider !== false) classes.push('dmsg-separator--divider');
  return <div className={classes.join(' ')} {...pathProps(editing, path)} />;
}

function Container({ component, attachments, path }: Drawn<APIContainerComponent>) {
  const editing = useEditing();
  const color = component.accent_color ? hexColor(component.accent_color) : undefined;
  const container = (
    <div
      className={color ? 'dmsg-container dmsg-container--accent' : 'dmsg-container'}
      style={color ? ({ '--dmsg-accent': color } as CSSProperties) : undefined}
      {...pathProps(editing, path)}
    >
      {component.components?.map((nested, i) => (
        <Component key={i} component={nested} attachments={attachments} path={`${path}.components.${i}`} />
      ))}
      {!component.components?.length && editing?.renderBlank({ path, kind: 'container' })}
    </div>
  );
  return component.spoiler ? <Spoiler isBlock>{container}</Spoiler> : container;
}

function CollapsibleContent({
  item,
  attachments,
  path,
}: {
  item: APICollapsibleItem;
  attachments: MessageAttachment[];
  path: string;
}) {
  const editing = useEditing();
  if (!item.components?.length) return <>{editing?.renderBlank({ path, kind: 'collapsibleItem' })}</>;
  return (
    <>
      {item.components.map((nested, i) => (
        <Component key={i} component={nested} attachments={attachments} path={`${path}.components.${i}`} />
      ))}
    </>
  );
}

// about what fits in a line of the widest message, beside a button
const LINE_LENGTH = 70;
const CONTROL_LINES = 2;
// by the number of the size, 0 when there is none
const THUMBNAIL_LINES = [4, 4, 3, 3, 2];

// a message has no more than this, and reading what someone pasted in an editor takes much longer than its length
const MAX_TEXT = 4000;

function linesOf(content: string | null | undefined): number[] {
  const read = (content ?? '')
    .slice(0, MAX_TEXT)
    .replace(/\]\([^)\s]*\)/g, '')
    // a mention, an emoji or a date, whose code is longer than what is shown
    .replace(/<(?:a?:\w+:|[@#t][&!:]?)[^>\s]*>/g, '@mention');
  return read.split('\n').map((line) => Math.ceil(line.length / LINE_LENGTH) || 1);
}

/**
 * Whether the text of a section goes on under what is beside it, as in the client once it is taller. The client
 * measures it; a page made on the server cannot, so the lines are counted by the length of what is read.
 */
function goesUnder({ components, accessory }: APISectionComponent): boolean {
  if (!accessory) return false;
  const lines = (components ?? []).flatMap((text) => linesOf(text.content));
  const beside = accessory.type === THUMBNAIL ? (THUMBNAIL_LINES[accessory.size ?? 0] ?? 4) : CONTROL_LINES;
  return lines.some((count) => count > 1) && lines.reduce((sum, count) => sum + count, 0) > beside;
}

function Section({ component, attachments, path }: Drawn<APISectionComponent>) {
  const editing = useEditing();
  const texts = component.components ?? [];
  const isWrapped = goesUnder(component);
  const accessory = <Accessory key="accessory" component={component} attachments={attachments} path={path} />;
  const classes = ['dmsg-section'];
  if (isWrapped) classes.push('dmsg-section--wrapped');
  return (
    <div className={classes.join(' ')} {...pathProps(editing, path)}>
      {/* a float comes before the text around it; an editor always has it here, or the text would lose its focus */}
      {(isWrapped || editing) && accessory}
      <div key="text" className="dmsg-section-text">
        {texts.map((nested, i) => (
          <Component key={i} component={nested} attachments={attachments} path={`${path}.components.${i}`} />
        ))}
      </div>
      {!isWrapped && !editing && accessory}
    </div>
  );
}

function Accessory({ component: { accessory }, attachments, path }: Drawn<APISectionComponent>) {
  if (!accessory) return null;
  const isThumbnail = accessory.type === THUMBNAIL;
  return (
    <div className={isThumbnail ? 'dmsg-accessory' : 'dmsg-accessory dmsg-accessory--control'}>
      {accessory.type === THUMBNAIL ? (
        <Thumbnail component={accessory} attachments={attachments} path={`${path}.accessory`} />
      ) : (
        <Control component={accessory} path={`${path}.accessory`} />
      )}
    </div>
  );
}

// by the number of the API; the responsive ones shrink where there is little room
const THUMBNAIL_SIZES: Record<number, string> = {
  1: 'dmsg-thumbnail--large',
  2: 'dmsg-thumbnail--medium-responsive',
  3: 'dmsg-thumbnail--medium',
  4: 'dmsg-thumbnail--small',
};

function Thumbnail({ component, attachments, path }: Drawn<APIThumbnailComponent>) {
  const { data } = useDiscord();
  const editing = useEditing();
  const source = mediaSource(data, resolveMedia(component.media, attachments).url);
  const size = THUMBNAIL_SIZES[component.size ?? 0];
  const className = size ? `dmsg-thumbnail ${size}` : 'dmsg-thumbnail';
  if (!source) {
    return (
      editing && (
        <div className={className} {...pathProps(editing, path)}>
          {editing.renderBlank({ path, kind: 'thumbnail' })}
        </div>
      )
    );
  }
  const image = (
    <img className={className} src={source} alt={component.description ?? ''} {...pathProps(editing, path)} />
  );
  return component.spoiler ? <Spoiler isBlock>{image}</Spoiler> : image;
}

// the name of a file that is not in the attachments of the message
function fileNameOf(url: string | undefined): string | undefined {
  // a file that is sent along with the message only has its name here
  if (url?.startsWith(ATTACHMENT_SCHEME)) return url.slice(ATTACHMENT_SCHEME.length) || undefined;
  try {
    return decodeURIComponent(new URL(url ?? '').pathname.split('/').pop() ?? '') || undefined;
  } catch {
    return undefined;
  }
}
