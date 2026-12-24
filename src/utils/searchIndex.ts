import { type APIMessageComponent, ComponentType, type Message, type User } from 'discord.js';
import { displayName } from './buildProfiles';

/** What the `has:` filter of the search can ask for, named as the client names it. */
export type SearchContent = 'image' | 'video' | 'link' | 'file' | 'embed' | 'sound' | 'poll' | 'sticker' | 'forward';

export type SearchIndex = {
  users: Record<string, { name: string; username: string; avatar: string; bot?: true }>;
  /** the name of each exported thread, by id, empty when it is not known */
  threads: Record<string, string>;
  messages: Record<
    string,
    {
      author: string;
      /** left out when there is nothing to say, as are the three below */
      has?: SearchContent[];
      mentions?: string[];
      webhook?: true;
      thread?: string;
    }
  >;
};

const LINK = /https?:\/\/[^\s<]/i;
const EXTENSIONS = {
  image: /\.(?:png|jpe?g|gif|webp|avif|bmp)$/i,
  video: /\.(?:mp4|webm|mov|mkv)$/i,
  sound: /\.(?:mp3|ogg|wav|flac|m4a|opus)$/i,
};

type BodySource = Pick<Message, 'content' | 'attachments' | 'embeds' | 'components' | 'stickers'>;

/** The kind of a file, from its content type or, for an old one without any, from its name. */
function mediaKind(name: string, contentType?: string | null): 'image' | 'video' | 'sound' | undefined {
  const type = contentType?.split('/')[0];
  if (type === 'audio') return 'sound';
  if (type === 'image' || type === 'video') return type;
  if (contentType) return undefined;
  return (['image', 'video', 'sound'] as const).find((kind) => EXTENSIONS[kind].test(name));
}

// by its number, since the older versions of discord.js do not have a name for it
const COLLAPSIBLE = 24;

function addComponent(component: APIMessageComponent, has: Set<SearchContent>) {
  if (component.type === COLLAPSIBLE) {
    component.items?.forEach((item) => item.components?.forEach((child) => addComponent(child, has)));
  }
  if (component.type === ComponentType.Container || component.type === ComponentType.Section) {
    component.components?.forEach((child) => addComponent(child, has));
  }
  if (component.type === ComponentType.Section && component.accessory?.type === ComponentType.Thumbnail) {
    has.add('image');
  }
  if (component.type === ComponentType.TextDisplay && LINK.test(component.content)) has.add('link');
  if (component.type === ComponentType.File) has.add('file');
  if (component.type === ComponentType.MediaGallery) {
    for (const { media } of component.items) {
      has.add(mediaKind(media.url.split('?')[0], media.content_type) === 'video' ? 'video' : 'image');
    }
  }
}

function addBody(source: BodySource, has: Set<SearchContent>) {
  if (LINK.test(source.content)) has.add('link');
  if (source.embeds.length > 0) has.add('embed');
  if (source.stickers.size > 0) has.add('sticker');

  for (const attachment of source.attachments.values()) {
    has.add('file');
    const kind = mediaKind(attachment.name, attachment.contentType);
    if (kind) has.add(kind);
  }
  for (const embed of source.embeds) {
    if (embed.image || embed.data.type === 'image') has.add('image');
    if (embed.video) has.add('video');
    if (embed.data.audio) has.add('sound');
    embed.data.components?.forEach((component) => addComponent(component, has));
  }
  for (const component of source.components) addComponent(component.toJSON() as APIMessageComponent, has);
}

/**
 * What the search filters need and the page does not show: who wrote and who is
 * mentioned in each message, and what it carries. It is worked out here because
 * a rendered message no longer says, for instance, that a bot answered through
 * a webhook, or which of two people called Alex it mentions.
 */
export function buildSearchIndex(messages: Message[], threads?: Map<string, Message[]>): SearchIndex {
  const index: SearchIndex = { users: {}, threads: {}, messages: {} };

  const addUser = (user: User, member: Message['member']) => {
    index.users[user.id] ??= {
      name: displayName(member, user),
      username: user.username,
      avatar: (member ?? user).displayAvatarURL({ size: 64 }),
      ...(user.bot ? { bot: true } : {}),
    };
  };

  const add = (message: Message, thread?: string) => {
    addUser(message.author, message.member);
    for (const user of message.mentions.users.values()) {
      addUser(user, message.mentions.members?.get(user.id) ?? null);
    }

    const has = new Set<SearchContent>();
    // a system message uses embeds and content to carry its data, which are not something it shows
    if (!message.system) {
      addBody(message, has);
      const forwarded = message.messageSnapshots?.first();
      if (forwarded) {
        has.add('forward');
        addBody(forwarded, has);
      }
      if (message.poll) has.add('poll');
    }

    const mentions = [...message.mentions.users.keys()];
    index.messages[message.id] = {
      author: message.author.id,
      ...(has.size > 0 ? { has: [...has] } : {}),
      ...(mentions.length > 0 ? { mentions } : {}),
      // a reply to an interaction goes through the webhook of the app, but the client counts it as the bot's
      ...(message.webhookId && message.webhookId !== message.applicationId ? { webhook: true } : {}),
      ...(thread ? { thread } : {}),
    };
  };

  // the threads first: a starter message has the id of the message it came from, whose own entry has to win
  for (const [parentId, saved] of threads ?? []) {
    for (const message of saved) {
      const channel = message.channel;
      index.threads[message.channelId] ??= (channel?.isThread() && channel.name) || '';
      if (message.id !== parentId) add(message, message.channelId);
    }
  }
  for (const message of messages) add(message);

  return index;
}
