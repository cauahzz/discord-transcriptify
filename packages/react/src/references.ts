import type { APIEmbed } from 'discord-api-types/v10';
import { parseMarkdown, type MarkdownMode, type MarkdownNode } from 'discord-message-markdown';
import { embedImages, embedParts } from './embedLayout.js';
import { emojiUrl } from './emoji.js';

/** What a message names by an id or by an address, each one once. */
export type References = {
  users: string[];
  roles: string[];
  channels: string[];
  /** the images of the message, with the size the JSON gives them */
  media: MediaReference[];
  /** the addresses of the emoji in the text */
  emojis: string[];
};

export type MediaReference = { url: string; width?: number; height?: number };

export type ReferencedMessage = { content?: string; embeds?: APIEmbed[] };

/**
 * What has to be known to draw a message, so that it can be looked up before: the ids become the `users`, `roles` and
 * `channels` of the data, and the addresses the keys of its `media`.
 */
export function findReferences({ content, embeds = [] }: ReferencedMessage): References {
  const users = new Set<string>();
  const roles = new Set<string>();
  const channels = new Set<string>();
  const emojis = new Set<string>();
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
  const read = (text: string | undefined, mode?: MarkdownMode) => {
    if (text) parseMarkdown(text, mode).forEach(visit);
  };

  const show = (url: string | undefined, { width, height }: { width?: number; height?: number } = {}) => {
    if (url && !media.has(url)) media.set(url, { url, width, height });
  };

  read(content);
  for (const embed of embeds) {
    read(embed.title, 'title');
    read(embed.description);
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

  return {
    users: [...users],
    roles: [...roles],
    channels: [...channels],
    media: [...media.values()],
    emojis: [...emojis],
  };
}
