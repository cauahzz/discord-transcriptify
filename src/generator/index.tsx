import {
  type APIAttachment,
  type APIMessage,
  type Awaitable,
  type Channel,
  type Message,
  type Role,
  type User,
} from 'discord.js';
import { prerenderToNodeStream } from 'react-dom/static';
import { browserScript, labelScript } from 'discord-message-react';
import React from 'react';
import { buildProfiles } from '../utils/buildProfiles';
import { finishInvites, pageLanguage, scrollToMessage, showThreadAges } from '../static/client';
import { prelude as clientPrelude } from '../static/prelude';
import DiscordMessages from './transcript';
import type { ResolveImageCallback } from '../downloader/images';
import type { ResolveInviteCallback } from '../utils/invites';
import type { ResolveTextFileCallback } from '../utils/textFiles';
import { serializeForScript, streamToBuffer } from '../utils/utils';
import { activeFeatures, type ResolvedFeatures } from '../features';
import { resolveLanguage, type TranscriptLanguage } from '../labels';

export type RenderMessageContext = {
  messages: Message[];
  channel: Channel;

  callbacks: {
    resolveImageSrc: ResolveImageCallback;
    resolveVoiceSrc: (attachment: APIAttachment, message: APIMessage) => Awaitable<string | null | undefined>;
    resolveChannel: (channelId: string) => Awaitable<Channel | null>;
    resolveUser: (userId: string) => Awaitable<User | null>;
    resolveRole: (roleId: string) => Awaitable<Role | null>;
    /** without it, invite links get no card */
    resolveInvite?: ResolveInviteCallback;
    /** without it, a text file has the card of any other file */
    resolveTextFile?: ResolveTextFileCallback;
  };

  poweredBy?: boolean;
  footerText?: string;
  features: ResolvedFeatures;
  /** the texts of the page; in English when `DiscordMessages` is used without it */
  language?: TranscriptLanguage;
  favicon: 'guild' | string;
  /** @deprecated changes nothing: the page always comes ready from the server */
  hydrate?: boolean;
  /** collected thread messages by parent message id; optional because `DiscordMessages` takes this type as its props */
  threads?: Map<string, Message[]>;
  /** a `filter` was in effect, so the collected thread messages cannot be compared with the thread's own count */
  filtered?: boolean;
};

export default async function render({
  messages,
  channel,
  callbacks,
  language = resolveLanguage(),
  ...options
}: RenderMessageContext): Promise<Buffer> {
  const featureScripts = activeFeatures(options.features).flatMap((feature) => {
    const script = feature.clientScript?.(options.features);
    return script ? [{ key: feature.key, script }] : [];
  });

  // only the scripts of the features read the profiles
  const profiles =
    featureScripts.length > 0 &&
    (await buildProfiles(messages, options.features.threadMessages.enabled ? options.threads : undefined, {
      serverTags: options.features.uiServerTags.enabled,
    }));

  const { prelude } = await prerenderToNodeStream(
    <html lang={language.textLocale}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />

        <link
          rel="icon"
          type="image/png"
          href={
            options.favicon === 'guild'
              ? channel.isDMBased()
                ? undefined
                : (channel.guild.iconURL({ size: 16, extension: 'png' }) ?? undefined)
              : options.favicon
          }
        />

        {channel.isDMBased() ? (
          <title data-dmsg-label="directMessages">{language.labels.directMessages}</title>
        ) : (
          <title>{channel.name}</title>
        )}

        {/* before the scripts that write a text */}
        <script
          dangerouslySetInnerHTML={{
            __html: labelScript(language.languages, language.locale) + (language.locale ? '' : pageLanguage),
          }}
        />

        <script
          dangerouslySetInnerHTML={{
            __html: scrollToMessage,
          }}
        />

        <script dangerouslySetInnerHTML={{ __html: showThreadAges }} />
        <script dangerouslySetInnerHTML={{ __html: browserScript }} />

        {callbacks.resolveInvite && <script dangerouslySetInnerHTML={{ __html: finishInvites }} />}

        {/* scripts of the enabled features, after the prelude they share */}
        {featureScripts.length > 0 && <script dangerouslySetInnerHTML={{ __html: clientPrelude }} />}
        {featureScripts.map(({ key, script }) => (
          <script key={key} dangerouslySetInnerHTML={{ __html: script }} />
        ))}

        {profiles && (
          <script
            dangerouslySetInnerHTML={{ __html: `window.$discordMessage={profiles:${serializeForScript(profiles)}}` }}
          />
        )}
      </head>

      <body
        style={{
          margin: 0,
          minHeight: '100vh',
        }}
      >
        <DiscordMessages messages={messages} channel={channel} callbacks={callbacks} language={language} {...options} />
      </body>
    </html>
  );

  // kept as bytes: the page holds every embedded image, and a caller that wants a Buffer
  // would otherwise pay for a string copy and then a second Buffer copy of all of it
  return streamToBuffer(prelude);
}
