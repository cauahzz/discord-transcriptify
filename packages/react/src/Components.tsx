'use client';
import type {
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
import {
  ACTION_ROW,
  BUTTON,
  CHANNEL_SELECT,
  CONTAINER,
  FILE,
  LARGE_SPACING,
  MEDIA_GALLERY,
  MENTIONABLE_SELECT,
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
function Component({ component, attachments, path }: Drawn<APIMessageTopLevelComponent | APIComponentInContainer>) {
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
  return <Unknown path={path} />;
}

/** Nothing, except for an editor: it is in the JSON, so it can be moved and taken out. */
function Unknown({ path }: { path: string }) {
  const editing = useEditing();
  return editing && <div {...pathProps(editing, path)}>{editing.renderBlank({ path, kind: 'unknown' })}</div>;
}

function Control({ component, path }: { component: APIComponentInMessageActionRow; path: string }) {
  if (component.type === BUTTON) return <Button component={component} path={path} />;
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

function Section({ component, attachments, path }: Drawn<APISectionComponent>) {
  const editing = useEditing();
  const { accessory } = component;
  const accessoryPath = `${path}.accessory`;
  return (
    <div className="dmsg-section" {...pathProps(editing, path)}>
      <div className={accessory?.type === BUTTON ? 'dmsg-section-text dmsg-section-text--button' : 'dmsg-section-text'}>
        {component.components?.map((nested, i) => (
          <Component key={i} component={nested} attachments={attachments} path={`${path}.components.${i}`} />
        ))}
      </div>
      {accessory?.type === BUTTON && <Button component={accessory} path={accessoryPath} />}
      {accessory?.type === THUMBNAIL && (
        <Thumbnail component={accessory} attachments={attachments} path={accessoryPath} />
      )}
    </div>
  );
}

function Thumbnail({ component, attachments, path }: Drawn<APIThumbnailComponent>) {
  const { data } = useDiscord();
  const editing = useEditing();
  const source = mediaSource(data, resolveMedia(component.media, attachments).url);
  if (!source) {
    return (
      editing && (
        <div className="dmsg-thumbnail" {...pathProps(editing, path)}>
          {editing.renderBlank({ path, kind: 'thumbnail' })}
        </div>
      )
    );
  }
  const image = (
    <img className="dmsg-thumbnail" src={source} alt={component.description ?? ''} {...pathProps(editing, path)} />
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
