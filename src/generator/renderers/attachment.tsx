import { DiscordAttachment, DiscordAttachments, DiscordSpoiler } from '../discordComponents';
import React from 'react';
import {
  type APIAttachment,
  type APIMessage,
  type Attachment as AttachmentType,
  type Collection,
  type Message,
} from 'discord.js';
import type { RenderMessageContext } from '..';
import type { AttachmentTypes } from '../../types';
import { formatBytes } from '../../utils/utils';
import { AttachmentGallery } from './components/AttachmentGallery';
import { VoiceMessage } from './voice';
import { FileIcon } from './fileIcons';
import { TextFileCard } from './textFile';
import { isTextFile } from '../../utils/textFiles';

/**
 * @param attachments - the attachments to render; a forwarded message passes its snapshot's
 * @param message - the message they are shown in
 * @param isVoiceMessage - read from the same source as the attachments: a forward carries the flag on its snapshot, not on the message
 * @param inline - set when not a direct child of the message element, where a slot would hide them
 */
export async function Attachments(props: {
  attachments: Collection<string, AttachmentType>;
  message: Message;
  context: RenderMessageContext;
  isVoiceMessage: boolean;
  inline?: boolean;
}) {
  if (props.attachments.size === 0) return <></>;

  const all = [...props.attachments.values()];
  if (
    all.length >= 2 &&
    !props.isVoiceMessage &&
    all.every((attachment) => getAttachmentType(attachment) === 'image')
  ) {
    return (
      <AttachmentGallery attachments={all} message={props.message} context={props.context} inline={props.inline} />
    );
  }

  return (
    <DiscordAttachments slot={props.inline ? undefined : 'attachments'}>
      {props.attachments.map((attachment, id) => (
        <Attachment
          attachment={attachment}
          message={props.message}
          context={props.context}
          isVoiceMessage={props.isVoiceMessage}
          key={id}
        />
      ))}
    </DiscordAttachments>
  );
}

// a Photoshop file is an image and a Matroska file a video, but no browser shows them, and the client gives them a card
const SHOWN_FORMATS = {
  image: ['png', 'apng', 'jpeg', 'jpg', 'gif', 'webp', 'avif', 'bmp', 'svg+xml'],
  video: ['mp4', 'webm', 'quicktime', 'ogg', 'x-m4v'],
};

function mediaTypeOf(attachment: AttachmentType) {
  return attachment.contentType?.split(';')[0].trim().toLowerCase() ?? '';
}

function getAttachmentType(attachment: AttachmentType): AttachmentTypes {
  const [type, format = ''] = mediaTypeOf(attachment).split('/');
  if (type === 'audio') return type;
  if ((type === 'image' || type === 'video') && SHOWN_FORMATS[type].includes(format)) return type;
  return 'file';
}

async function textOf(attachment: AttachmentType, message: Message, context: RenderMessageContext) {
  try {
    return await context.callbacks.resolveTextFile?.(attachment, message);
  } catch {
    // a callback that fails costs the preview, not the transcript
    return undefined;
  }
}

export async function Attachment({
  attachment,
  context,
  message,
  isVoiceMessage,
}: {
  attachment: AttachmentType;
  context: RenderMessageContext;
  message: Message;
  isVoiceMessage: boolean;
}) {
  if (isVoiceMessage) {
    return <VoiceMessage attachment={attachment} context={context} message={message} />;
  }

  let url = attachment.url;
  const name = attachment.name;
  const width = attachment.width;
  const height = attachment.height;

  let type = getAttachmentType(attachment);

  // asked for every image, shown or not: it may save the file, leave it out or convert it to a format that is shown
  if (mediaTypeOf(attachment).startsWith('image/')) {
    const downloaded = await context.callbacks.resolveImageSrc(
      attachment.toJSON() as APIAttachment,
      message.toJSON() as APIMessage
    );

    // null means the caller wants the image left out of the transcript
    if (downloaded === null) return <></>;
    url = downloaded ?? url;
    const saved = /^data:image\/([^;,]+)/i.exec(url);
    if (saved && SHOWN_FORMATS.image.includes(saved[1].toLowerCase())) type = 'image';
  }

  const text = type === 'file' && isTextFile(attachment) ? await textOf(attachment, message, context) : undefined;

  const rendered = text ? (
    <TextFileCard url={url} name={name} size={formatBytes(attachment.size)} file={text} />
  ) : type === 'file' || type === 'audio' ? (
    <FileCard url={url} name={name} size={formatBytes(attachment.size)} audio={type === 'audio'} />
  ) : (
    <DiscordAttachment
      type={type}
      size={formatBytes(attachment.size)}
      key={attachment.id}
      slot="attachment"
      url={url}
      alt={name ?? undefined}
      width={width ?? undefined}
      height={height ?? undefined}
    />
  );

  return attachment.spoiler ? (
    <DiscordSpoiler key={attachment.id} slot="attachment">
      {rendered}
    </DiscordSpoiler>
  ) : (
    rendered
  );
}

export function FileName({ url, name }: { url: string; name: string | null }) {
  return (
    // browsers refuse to open a data url as a page, so an embedded file is downloaded
    <a
      className="discord-custom-file-name"
      href={url}
      {...(url.startsWith('data:') ? { download: name ?? true } : { target: '_blank', rel: 'noopener noreferrer' })}
    >
      {name ?? 'file'}
    </a>
  );
}

export function FileDownload({ url, name, size = 24 }: { url: string; name: string | null; size?: number }) {
  return (
    <a className="discord-custom-file-download" href={url} download={name ?? true} aria-label="Download">
      <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true">
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M16.293 9.29289C16.6835 8.90237 17.3167 8.90237 17.7072 9.29289C18.0977 9.68342 18.0977 10.3166 17.7072 10.7071L12.7072 15.7071C12.3167 16.0976 11.6835 16.0976 11.293 15.7071L6.29297 10.7071C5.90244 10.3166 5.90244 9.68342 6.29297 9.29289C6.68349 8.90237 7.31666 8.90237 7.70718 9.29289L11.0001 12.5858V2C11.0001 1.44772 11.4478 1 12.0001 1C12.5524 1 13.0001 1.44772 13.0001 2V12.5858L16.293 9.29289ZM3 19C2.44772 19 2 19.4477 2 20C2 20.5523 2.44772 21 3 21H21C21.5523 21 22 20.5523 22 20C22 19.4477 21.5523 19 21 19H3Z"
        />
      </svg>
    </a>
  );
}

// the slot keeps the card in the attachments grid; the name is the link and the arrow downloads
export function FileCard({
  url,
  name,
  size,
  slotted = true,
  audio = false,
}: {
  url: string;
  name: string | null;
  size?: string;
  /** off when the card sits inside another element, where a slot would hide it */
  slotted?: boolean;
  /** adds a player under the name */
  audio?: boolean;
}) {
  return (
    <div
      className={`discord-custom-file-base${audio ? ' discord-audio-card' : ''}`}
      slot={slotted ? 'attachment' : undefined}
    >
      <div className="discord-custom-file-icon">
        <FileIcon name={name} audio={audio} />
      </div>
      <div className="discord-custom-file-inner">
        <FileName url={url} name={name} />
        {size && <div className="discord-custom-file-size">{size}</div>}
      </div>
      <FileDownload url={url} name={name} />
      {audio && <audio controls preload="metadata" src={url} />}
    </div>
  );
}
