import type {
  APIComponentInCollapsibleItem,
  APIComponentInContainer,
  APIEmbed,
  APIMessageTopLevelComponent,
  APIThumbnailComponent,
} from 'discord-api-types/v10';
import { parseMarkdown, type MarkdownMode, type MarkdownNode } from 'discord-message-markdown';
import { COMPONENTS_V2 } from './flags.js';
import {
  ACTION_ROW,
  COLLAPSIBLE,
  CONTAINER,
  MEDIA_GALLERY,
  SECTION,
  TEXT_DISPLAY,
  THUMBNAIL,
} from './componentTypes.js';
import {
  attachmentKind,
  GALLERY_LIMIT,
  isVideo,
  placeFiles,
  resolveMedia,
  type MessageAttachment,
} from './attachments.js';
import { embedImages, embedParts } from './embedLayout.js';
import { emojiUrl } from './emoji.js';
import { findInviteCodes } from './invites.js';

const sizeOf = (media: { width?: number | null; height?: number | null } | undefined) => ({
  width: media?.width ?? undefined,
  height: media?.height ?? undefined,
});

/** What a message names by an id or by an address, each one once. */
export type References = {
  users: string[];
  roles: string[];
  channels: string[];
  /** the images of the message, with the size the JSON gives them */
  media: MediaReference[];
  /** the addresses of the emoji in the text */
  emojis: string[];
  /** the codes of the invites that have a card */
  invites: string[];
};

export type MediaReference = { url: string; width?: number; height?: number };

export type ReferencedMessage = {
  author?: { id: string };
  webhook_id?: string;
  /** the message it replies to */
  referenced_message?: ReferencedMessage | null;
  /** the messages it forwards */
  message_snapshots?: { message: ReferencedMessage }[] | null;
  flags?: number;
  content?: string | null;
  embeds?: APIEmbed[] | null;
  components?: APIMessageTopLevelComponent[] | null;
  attachments?: MessageAttachment[] | null;
};

/** What the line over a reply shows of the message it answers. */
const lineOf = ({ author, webhook_id, content }: ReferencedMessage): ReferencedMessage => ({
  author,
  webhook_id,
  content,
});

/**
 * What has to be known to draw a message, so that it can be looked up before: the ids become the `users`, `roles` and
 * `channels` of the data, and the addresses the keys of its `media`.
 * @param mode - how the content is going to be drawn, since the same text can say less in one line
 */
export function findReferences(message: ReferencedMessage, mode?: MarkdownMode): References {
  // null while they are being written
  const { content } = message;
  const components = message.components ?? [];
  const attachments = message.attachments ?? [];
  const { embeds } = placeFiles(message.embeds ?? [], attachments);
  const users = new Set<string>();
  const roles = new Set<string>();
  const channels = new Set<string>();
  const emojis = new Set<string>();
  const invites = new Set<string>();
  const media = new Map<string, MediaReference>();

  const visit = (node: MarkdownNode) => {
    if (node.type === 'user') users.add(node.id);
    else if (node.type === 'role') roles.add(node.id);
    else if (node.type === 'channel') channels.add(node.id);
    else if (node.type === 'guildNavigation' && node.roleId) roles.add(node.roleId);
    else if (node.type === 'customEmoji' || node.type === 'unicodeEmoji') emojis.add(emojiUrl(node));
    else if (node.type === 'list') node.items.forEach((item) => item.forEach(visit));
    else if ('content' in node && Array.isArray(node.content)) node.content.forEach(visit);
  };
  const read = (text: string | null | undefined, mode?: MarkdownMode) => {
    if (text) parseMarkdown(text, mode).forEach(visit);
  };

  const show = (url: string | undefined, { width, height }: { width?: number; height?: number } = {}) => {
    if (!url) return;
    // the same image may be a small icon in one place and a large one in another
    const known = media.get(url);
    if (!known || (width ?? 0) > (known.width ?? 0)) media.set(url, { url, width, height });
  };

  if (message.author && !message.webhook_id) users.add(message.author.id);
  read(content, mode);
  const isV2 = ((message.flags ?? 0) & COMPONENTS_V2) !== 0;
  if (content && mode !== 'reply' && !isV2) findInviteCodes(content).forEach((code) => invites.add(code));
  for (const embed of embeds) {
    read(embed.title, 'title');
    // the client leaves out what a video says of itself
    if (embed.type !== 'video') read(embed.description);
    embed.fields?.forEach((field) => {
      read(field.name, 'title');
      read(field.value);
    });
    const { large, small } = embedParts(embed);
    const images = embedImages(embed);
    show(images.author);
    show(images.large, large);
    show(images.small, small);
    show(images.footer);
  }

  const explore = (
    component:
      APIMessageTopLevelComponent | APIComponentInContainer | APIComponentInCollapsibleItem | APIThumbnailComponent
  ) => {
    if (component.type === ACTION_ROW) {
      component.components?.forEach((control) => {
        if (!('default_values' in control)) return;
        control.default_values?.forEach(({ id, type }) => {
          if (type === 'user') users.add(id);
          else if (type === 'role') roles.add(id);
          else channels.add(id);
        });
      });
    } else if (component.type === CONTAINER) {
      component.components?.forEach(explore);
    } else if (component.type === COLLAPSIBLE) {
      component.items?.forEach((item) => item.components?.forEach(explore));
    } else if (component.type === SECTION) {
      component.components?.forEach(explore);
      if (component.accessory?.type === THUMBNAIL) explore(component.accessory);
    } else if (component.type === TEXT_DISPLAY) {
      read(component.content);
    } else if (component.type === THUMBNAIL) {
      show(resolveMedia(component.media, attachments).url, sizeOf(component.media));
    } else if (component.type === MEDIA_GALLERY) {
      component.items?.slice(0, GALLERY_LIMIT).forEach((item) => {
        const { url, attachment } = resolveMedia(item.media, attachments);
        if (!isVideo(item, attachment)) show(url, sizeOf(item.media));
      });
    }
  };
  components.forEach(explore);
  embeds.forEach((embed) => embed.components?.forEach(explore));

  // with components they are drawn only where one of them asks for a file
  if (!isV2) {
    attachments.forEach((attachment) => {
      if (attachmentKind(attachment, attachment.url) === 'image') show(attachment.url, sizeOf(attachment));
    });
  }

  const inside = [
    ...(message.message_snapshots ?? []).map((snapshot) => findReferences(snapshot.message)),
    ...(message.referenced_message ? [findReferences(lineOf(message.referenced_message), 'reply')] : []),
  ];
  for (const found of inside) {
    found.users.forEach((id) => users.add(id));
    found.roles.forEach((id) => roles.add(id));
    found.channels.forEach((id) => channels.add(id));
    found.emojis.forEach((url) => emojis.add(url));
    found.invites.forEach((code) => invites.add(code));
    found.media.forEach((entry) => show(entry.url, entry));
  }

  return {
    users: [...users],
    roles: [...roles],
    channels: [...channels],
    media: [...media.values()],
    emojis: [...emojis],
    invites: [...invites],
  };
}
