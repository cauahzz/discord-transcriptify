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
};

/** The components of a message: buttons, menus and everything of Components V2. */
export function Components({ components, attachments = [], isV2 }: ComponentsProps) {
  if (!components?.length) return null;
  const hasColumn = isV2 ?? components.some((component) => component.type !== ACTION_ROW);
  return (
    <div className={hasColumn ? 'dmsg-components dmsg-components--v2' : 'dmsg-components'}>
      {components.map((component, i) => (
        <Component key={i} component={component} attachments={attachments} />
      ))}
    </div>
  );
}

type Drawn<T> = { component: T; attachments: MessageAttachment[] };

// one of a type that is not known yet, or that has no place here, is left out
function Component({ component, attachments }: Drawn<APIMessageTopLevelComponent | APIComponentInContainer>) {
  if (component.type === ACTION_ROW) {
    return (
      <div className="dmsg-action-row">
        {component.components?.map((control, i) => (
          <Control key={i} component={control} />
        ))}
      </div>
    );
  }
  if (component.type === SECTION) return <Section component={component} attachments={attachments} />;
  if (component.type === TEXT_DISPLAY) {
    return (
      <div className="dmsg-text-display">
        <Markdown content={component.content ?? ''} />
      </div>
    );
  }
  if (component.type === MEDIA_GALLERY) return <MediaGallery items={component.items} attachments={attachments} />;
  if (component.type === FILE) return <File component={component} attachments={attachments} />;
  if (component.type === SEPARATOR) return <Separator component={component} />;
  if (component.type === CONTAINER) return <Container component={component} attachments={attachments} />;
  return null;
}

function Control({ component }: { component: APIComponentInMessageActionRow }) {
  if (component.type === BUTTON) return <Button component={component} />;
  if (
    component.type === STRING_SELECT ||
    component.type === USER_SELECT ||
    component.type === ROLE_SELECT ||
    component.type === MENTIONABLE_SELECT ||
    component.type === CHANNEL_SELECT
  ) {
    return <SelectMenu component={component} />;
  }
  return null;
}

function File({ component, attachments }: Drawn<APIFileComponent>) {
  const { url, attachment } = resolveMedia(component.file, attachments);
  const name = attachment?.filename ?? component.name ?? fileNameOf(component.file?.url);
  const card = <FileCard url={url} name={name} size={attachment?.size ?? component.size} />;
  return component.spoiler ? <Spoiler isBlock>{card}</Spoiler> : card;
}

function Separator({ component }: { component: APISeparatorComponent }) {
  const classes = ['dmsg-separator'];
  if (component.spacing === LARGE_SPACING) classes.push('dmsg-separator--large');
  if (component.divider !== false) classes.push('dmsg-separator--divider');
  return <div className={classes.join(' ')} />;
}

function Container({ component, attachments }: Drawn<APIContainerComponent>) {
  const color = component.accent_color ? hexColor(component.accent_color) : undefined;
  const container = (
    <div
      className={color ? 'dmsg-container dmsg-container--accent' : 'dmsg-container'}
      style={color ? ({ '--dmsg-accent': color } as CSSProperties) : undefined}
    >
      {component.components?.map((nested, i) => (
        <Component key={i} component={nested} attachments={attachments} />
      ))}
    </div>
  );
  return component.spoiler ? <Spoiler isBlock>{container}</Spoiler> : container;
}

function Section({ component, attachments }: Drawn<APISectionComponent>) {
  const { accessory } = component;
  return (
    <div className="dmsg-section">
      <div className={accessory?.type === BUTTON ? 'dmsg-section-text dmsg-section-text--button' : 'dmsg-section-text'}>
        {component.components?.map((nested, i) => (
          <Component key={i} component={nested} attachments={attachments} />
        ))}
      </div>
      {accessory?.type === BUTTON && <Button component={accessory} />}
      {accessory?.type === THUMBNAIL && <Thumbnail component={accessory} attachments={attachments} />}
    </div>
  );
}

function Thumbnail({ component, attachments }: Drawn<APIThumbnailComponent>) {
  const { data } = useDiscord();
  const source = mediaSource(data, resolveMedia(component.media, attachments).url);
  if (!source) return null;
  const image = <img className="dmsg-thumbnail" src={source} alt={component.description ?? ''} />;
  return component.spoiler ? <Spoiler isBlock>{image}</Spoiler> : image;
}

// for a file that is not among those of the message
function fileNameOf(url: string | undefined): string | undefined {
  // one that is still to be sent with the message
  if (url?.startsWith(ATTACHMENT_SCHEME)) return url.slice(ATTACHMENT_SCHEME.length) || undefined;
  try {
    return decodeURIComponent(new URL(url ?? '').pathname.split('/').pop() ?? '') || undefined;
  } catch {
    return undefined;
  }
}
