import type { AttachmentBuilder, Message } from 'discord.js';
import type { RenderMessageContext } from './generator';
import type { TranscriptLabels } from './labels';

export type AttachmentTypes = 'audio' | 'video' | 'image' | 'file';

export enum ExportReturnType {
  Buffer = 'buffer',
  String = 'string',
  Attachment = 'attachment',
}

export type ObjectType<T extends ExportReturnType> = T extends ExportReturnType.Buffer
  ? Buffer
  : T extends ExportReturnType.String
    ? string
    : AttachmentBuilder;

/**
 * Limits for the images that `saveImages` downloads. Resizing and
 * compression need `sharp` to be installed.
 */
export type SaveImagesOptions = Partial<{
  /** Largest image to download, in kilobytes. Bigger ones are left as links. @default 10240 */
  maxSizeKb: number;
  /**
   * Largest size of all embedded images together, in kilobytes, counted on what
   * ends up in the file. Once it is reached the remaining images are left as
   * links. This bounds the memory a transcript with many images needs. Zero or
   * less means no limit.
   * @default 51200
   */
  maxTotalSizeKb: number;
  /** How many images are downloaded and processed at the same time. Zero or less means no limit. @default 2 */
  concurrency: number;
  /** Compression quality of JPEG and WebP images, 1-100. PNG images stay lossless. @default 75 */
  quality: number;
  /** Widest an image may be before it is resized, in pixels. @default 800 */
  maxWidth: number;
  /** Tallest an image may be before it is resized, in pixels. @default 800 */
  maxHeight: number;
  /** Convert every image to WebP, which is usually smaller. GIF and SVG files are kept as they are. @default false */
  webp: boolean;
  /**
   * Keep sharp's operation cache, which holds up to 50 MB of decoded images.
   * `false` turns it off for the whole process. @default true
   */
  sharpCache: boolean;
  /**
   * Also embed avatars, custom emoji, server and role icons and server tag
   * badges, each of them once however often it is shown. @default true
   */
  assets: boolean;
}>;

/** The interactive features that `ui` can switch on and off one by one. */
export type UiOptions = Partial<{
  imagePreview: boolean;
  search: boolean;
  memberList: boolean;
  pinnedMessages: boolean;
  voicePlayer: boolean;
  threadModal: boolean;
  serverTags: boolean;
  selectMenus: boolean;
  messageActions: boolean;
  jumpToPresent: boolean;
  profileCards: boolean;
}>;

/** Limits for the voice messages that `saveVoiceMessages` downloads. */
export type SaveVoiceMessagesOptions = Partial<{
  /** Largest voice message to download, in kilobytes. Bigger ones stay as links. @default 25600 */
  maxSizeKb: number;
  /**
   * Largest size of all embedded voice messages together, in kilobytes. Once it
   * is reached the remaining ones stay as links. Zero or less means no limit.
   * @default 51200
   */
  maxTotalSizeKb: number;
}>;

/** Limits for the thread messages that `saveThreadMessages` fetches. */
export type SaveThreadMessagesOptions = Partial<{
  /**
   * Most messages to export per thread; the newest ones are kept. Below 1 means
   * no limit, as `-1` does for the main channel. The `filter` given to
   * `createTranscript` applies to thread messages too, and the limit counts
   * the messages that pass it.
   * @default 500
   */
  limit: number;
}>;

export type GenerateFromMessagesOptions<T extends ExportReturnType> = Partial<{
  /**
   * The type of object to return.
   * @default ExportReturnType.Attachment
   */
  returnType: T;

  /**
   * Downloads images and encodes them as base64 data urls.
   * Pass an object instead of `true` to change the limits.
   * @default false
   */
  saveImages: boolean | SaveImagesOptions;

  /**
   * Downloads voice messages and embeds them as base64 data urls, so the
   * transcript plays them without Discord's CDN.
   * Pass an object instead of `true` to change the limit.
   * @default false
   */
  saveVoiceMessages: boolean | SaveVoiceMessagesOptions;

  /**
   * Fetches the messages of every thread started from an exported message and
   * shows them under the thread preview. Costs extra Discord API requests,
   * one per 100 messages of each thread.
   * Pass an object instead of `true` to change the per-thread limit.
   * The `filter` of `createTranscript` applies to thread messages as well.
   * @default false
   */
  saveThreadMessages: boolean | SaveThreadMessagesOptions;

  /**
   * Asks Discord for the members behind the authors of the exported messages
   * that are not cached, so names show in their role colour. Messages fetched
   * from a channel carry no member of their own. This is one gateway request
   * per 100 authors, and a failure only leaves the names uncoloured.
   * @default true
   */
  fetchMembers: boolean;

  /**
   * Asks Discord for the server behind each invite link in the messages, so the
   * link gets the card the client shows under it, with the member counts of the
   * moment of the export. This is one request per invite, at most 100 per
   * transcript, and an invite that cannot be fetched keeps only its link.
   * @default true
   */
  fetchInvites: boolean;

  /**
   * Downloads the start of each text file, such as `.txt`, `.log` or `.js`, so
   * its card shows the first lines as the client does. At most 50 KB of a file,
   * and 100 files per transcript.
   * @default true
   */
  fetchTextFiles: boolean;

  /**
   * Interactive UI embedded in the file. `false` adds none of it.
   * Pass an object to switch single features, e.g. `{ imagePreview: false }`.
   * @default true
   */
  ui: boolean | UiOptions;

  /**
   * Callbacks for resolving channels, users, roles, invites, and image and voice sources.
   * They take precedence over the ones the enabled features provide.
   */
  callbacks: Partial<RenderMessageContext['callbacks']>;

  /**
   * The name of the file to return if returnType is ExportReturnType.Attachment.
   * @default 'transcript-{channel name}.html'
   */
  filename: string;

  /**
   * Whether to include the "Powered by discord-transcriptify" footer.
   * @default true
   */
  poweredBy: boolean;

  /**
   * The language of the texts, the dates and the numbers, as a tag such as `'pt-BR'`. Without it the page is in the one
   * of the browser of who opens it, or in English where there are no `labels` for that one. For the language of a
   * server, pass `guild.preferredLocale`.
   */
  locale: string;

  /**
   * Texts of your own, by language: `{ en: { jump: 'Go' }, fr: { … } }`. English and Brazilian Portuguese are built
   * in, and what a language leaves out is in English.
   */
  labels: Record<string, Partial<TranscriptLabels>>;

  /**
   * The text of the footer, the same in every language, where `{number}` is how many messages there are and `{s}` an
   * s when they are more than one.
   * @default 'Exported {number} message{s}.' in the language of the page
   */
  footerText: string;

  /**
   * The favicon of the page: `'guild'` uses the guild icon, or pass a url to use a custom icon.
   * @default "guild"
   */
  favicon: 'guild' | string;

  /**
   * Has no effect: the page always comes ready from the server.
   * @deprecated
   */
  hydrate: boolean;
}>;

export type CreateTranscriptOptions<T extends ExportReturnType> = Partial<
  GenerateFromMessagesOptions<T> & {
    /**
     * The max amount of messages to fetch. Omit it or use `-1` to fetch every message of the channel.
     */
    limit: number;

    /**
     * Keeps only the messages of the channel for which it returns `true`.
     * @default (() => true)
     */
    filter: (message: Message<boolean>) => boolean;
  }
>;
