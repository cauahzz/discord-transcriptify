import { ChannelType, type Channel } from 'discord.js';
import { DiscordProvider, styles, useLabelAttributes } from 'discord-message-react';
import React, { type ReactNode } from 'react';
import type { RenderMessageContext } from '.';
import MessageContent from './renderers/content';
import { Label, type LabelName } from './renderers/label';
import DiscordMessage from './renderers/message';
import { globalStyles } from './renderers/components/styles';
import { PAGE_LABELS } from '../labels';
import { buildMemberGroups } from '../utils/memberGroups';
import { findContinuations } from '../utils/messageGroups';
import { buildProfileCards } from '../utils/profileCards';
import { buildSearchIndex } from '../utils/searchIndex';
import { serializeForScript } from '../utils/utils';

const GLYPH_THREAD =
  'M12 2.81a1 1 0 0 1 0-1.41l.36-.36a1 1 0 0 1 1.41 0l9.2 9.2a1 1 0 0 1 0 1.4l-.7.7a1 1 0 0 1-1.3.13l-9.54-6.72a1 1 0 0 1-.08-1.58l1-1L12 2.8ZM12 21.2a1 1 0 0 1 0 1.41l-.35.35a1 1 0 0 1-1.41 0l-9.2-9.19a1 1 0 0 1 0-1.41l.7-.7a1 1 0 0 1 1.3-.12l9.54 6.72a1 1 0 0 1 .07 1.58l-1 1 .35.36ZM15.66 16.8a1 1 0 0 1-1.38.28l-8.49-5.66A1 1 0 1 1 6.9 9.76l8.49 5.65a1 1 0 0 1 .27 1.39ZM17.1 14.25a1 1 0 1 0 1.11-1.66L9.73 6.93a1 1 0 0 0-1.11 1.66l8.49 5.66Z';
const GLYPH_VOICE =
  'M12 3a1 1 0 0 1 1 1v10.38a3 3 0 1 1-2 2.83V8.62l-6 1.2v6.59a3 3 0 1 1-2 2.8V7a1 1 0 0 1 .8-.98l8-1.6A1 1 0 0 1 12 3Z';
const GLYPH_FORUM = 'M5 3h14a2 2 0 0 1 2 2v14l-4-3H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm2 4v2h10V7H7Zm0 4v2h7v-2H7Z';
const GLYPH_OTHER =
  'M5.47 3.47a.75.75 0 0 1 1.06 0L8.06 5h4.88l1.53-1.53a.75.75 0 1 1 1.06 1.06L14.06 6h2.19a.75.75 0 0 1 0 1.5h-3.69L11.31 12h3.94a.75.75 0 0 1 0 1.5h-4.44l-.72 2.53a.75.75 0 0 1-1.44-.41l.6-2.12H4.75a.75.75 0 0 1 0-1.5h4.94l1.25-4.5H6.75a.75.75 0 0 1 0-1.5h4.6l.72-2.53a.75.75 0 0 1 .41-.5Z';
const TOOL_PINS =
  'M19.38 11.38a3 3 0 0 0 4.24 0l.03-.03a.5.5 0 0 0 0-.7L13.35.35a.5.5 0 0 0-.7 0l-.03.03a3 3 0 0 0 0 4.24L13 5l-2.92 2.92-3.65-.34a2 2 0 0 0-1.6.58l-.62.63a1 1 0 0 0 0 1.42l9.58 9.58a1 1 0 0 0 1.42 0l.63-.63a2 2 0 0 0 .58-1.6l-.34-3.64L19 11l.38.38ZM9.07 17.07a.5.5 0 0 1-.08.77l-5.15 3.43a.5.5 0 0 1-.63-.06l-.42-.42a.5.5 0 0 1-.06-.63L6.16 15a.5.5 0 0 1 .77-.08l2.14 2.14Z';
const TOOL_MEMBERS =
  'M14.5 8a3 3 0 1 0-2.7-4.3c-.2.4.06.86.44 1.12a5 5 0 0 1 2.14 3.08c.01.06.06.1.12.1ZM18.44 17.27c.15.43.54.73 1 .73h1.06c.83 0 1.5-.67 1.5-1.5a7.5 7.5 0 0 0-6.5-7.43c-.55-.08-.99.38-1.1.92-.06.3-.15.6-.26.87-.23.58-.05 1.3.47 1.63a9.53 9.53 0 0 1 3.83 4.78ZM12.5 9a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM2 20.5a7.5 7.5 0 0 1 15 0c0 .83-.67 1.5-1.5 1.5a.2.2 0 0 1-.2-.16c-.2-.96-.56-1.87-.88-2.54-.1-.23-.42-.15-.42.1v2.1a.5.5 0 0 1-.5.5h-8a.5.5 0 0 1-.5-.5v-2.1c0-.25-.31-.33-.42-.1-.32.67-.67 1.58-.88 2.54a.2.2 0 0 1-.2.16A1.5 1.5 0 0 1 2 20.5Z';

/** Without a name when it is of someone who is not known. */
function channelName(channel: Channel) {
  if (!channel.isDMBased()) return channel.name;
  return channel.type === ChannelType.DM ? channel.recipient?.tag : undefined;
}

function HeaderBar({ name, url, children }: { name?: string; url?: string; children: ReactNode }) {
  const labels = useLabelAttributes({ 'data-channel-name': name ? undefined : 'unknownRecipient' });
  // the search script reads the channel name from here for its placeholder
  return (
    <div className="discord-transcript-header-bar" data-channel-name={name} {...labels} data-channel-url={url}>
      {children}
    </div>
  );
}

function HeaderChannelGlyph({ channel }: { channel: Channel }) {
  if (channel.isDMBased() && channel.type === ChannelType.DM && channel.recipient) {
    return (
      <img
        src={channel.recipient.displayAvatarURL({ size: 64 })}
        alt={channel.recipient.username}
        className="discord-transcript-header-avatar"
      />
    );
  }

  if (!channel.isThread() && !channel.isVoiceBased() && channel.type !== ChannelType.GuildForum) {
    return (
      <span className="discord-transcript-header-glyph discord-transcript-header-glyph--hash" aria-hidden="true">
        #
      </span>
    );
  }

  const path = channel.isThread()
    ? GLYPH_THREAD
    : channel.isVoiceBased()
      ? GLYPH_VOICE
      : channel.type === ChannelType.GuildForum
        ? GLYPH_FORUM
        : GLYPH_OTHER;

  return (
    <span className="discord-transcript-header-glyph" aria-hidden="true">
      <svg width="20" height="20" viewBox="0 0 24 24">
        <path fill="currentColor" d={path} />
      </svg>
    </span>
  );
}

function HeaderServerIcon({ channel }: { channel: Channel }) {
  if (channel.isDMBased()) return null;
  const icon = channel.guild.iconURL({ size: 128 });
  if (!icon) return null;
  return <img src={icon} alt={channel.guild.name} className="discord-transcript-header-server-icon" />;
}

function HeaderTool({
  label,
  path,
  action,
  hideOnMobile = false,
}: {
  label: LabelName;
  path: string;
  action: string;
  hideOnMobile?: boolean;
}) {
  const labels = useLabelAttributes({ 'aria-label': label, title: label });
  return (
    <button
      type="button"
      className={`discord-transcript-header-tool${hideOnMobile ? ' discord-transcript-header-tool--hide-mobile' : ''}`}
      {...labels}
      aria-expanded="false"
      data-transcript-action={action}
    >
      <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
        <path fill="currentColor" d={path} />
      </svg>
    </button>
  );
}

/**
 * The core transcript component.
 * The scripts of its features expect window.$discordMessage.profiles, which the page around it sets.
 */
export default async function DiscordMessages({
  messages,
  channel,
  callbacks,
  language,
  ...options
}: RenderMessageContext) {
  const { uiPinnedMessages, uiMemberList, uiSearch, uiThreadModal, uiMessageActions, uiProfileCards } =
    options.features;
  // the list of threads opens them in the dialog, so it needs both the script and something saved
  const showThreads = uiThreadModal.enabled && (options.threads?.size ?? 0) > 0;
  const savedThreads = options.features.threadMessages.enabled ? options.threads : undefined;
  const continuations = findContinuations(messages);
  const name = channelName(channel);
  const count = messages.length;
  const context = { messages, channel, callbacks, language, ...options };

  return (
    // on its own it has no script that reads the marks, and the provider around it may have the rest of the labels
    <DiscordProvider
      labels={language?.labels ?? PAGE_LABELS}
      locale={language?.locale}
      markLabels={language && !language.locale}
    >
      <main className="discord-transcript">
        <style dangerouslySetInnerHTML={{ __html: styles + globalStyles }} />
        <HeaderBar
          name={name}
          url={
            uiMessageActions.enabled
              ? `https://discord.com/channels/${channel.isDMBased() ? '@me' : channel.guild.id}/${channel.id}`
              : undefined
          }
        >
          <div className="discord-transcript-header-main">
            <HeaderServerIcon channel={channel} />
            <span className="discord-transcript-header-guild">
              {channel.isDMBased() ? <Label name="directMessages" /> : channel.guild.name}
            </span>
            <HeaderChannelGlyph channel={channel} />
            <div className="discord-transcript-header-copy">
              <span className="discord-transcript-header-title">{name ?? <Label name="unknownRecipient" />}</span>
              <span className="discord-transcript-header-separator" aria-hidden="true">
                -
              </span>
              <span className="discord-transcript-header-topic">
                {channel.isThread() ? (
                  <Label
                    name="threadChannel"
                    values={{ channel: channel.parent?.name ?? <Label name="unknownParent" /> }}
                  />
                ) : channel.isDMBased() ? (
                  <Label name="directMessages" />
                ) : channel.isVoiceBased() ? (
                  <Label name="voiceChannel" values={{ channel: channel.name }} />
                ) : channel.type === ChannelType.GuildCategory ? (
                  <Label name="categoryChannel" />
                ) : 'topic' in channel && channel.topic ? (
                  <MessageContent content={channel.topic} context={context} mode="reply" />
                ) : (
                  <Label name="channelStart" values={{ channel: channel.name }} />
                )}
              </span>
            </div>
          </div>
          {(showThreads || uiPinnedMessages.enabled || uiMemberList.enabled || uiSearch.enabled) && (
            <div className="discord-transcript-header-tools">
              {showThreads && (
                <div className="discord-transcript-threads-anchor">
                  <HeaderTool label="threads" action="threads" path={GLYPH_THREAD} />
                </div>
              )}
              {uiPinnedMessages.enabled && (
                <div className="discord-transcript-pins-anchor">
                  <HeaderTool label="pinnedMessages" action="pins" path={TOOL_PINS} />
                </div>
              )}
              {uiMemberList.enabled && <HeaderTool label="memberList" action="members" path={TOOL_MEMBERS} />}
              {uiSearch.enabled && <div className="discord-transcript-header-search-slot" />}
            </div>
          )}
        </HeaderBar>
        {uiSearch.enabled && (
          <script
            type="application/json"
            className="discord-transcript-search-index"
            dangerouslySetInnerHTML={{
              __html: serializeForScript(buildSearchIndex(messages, savedThreads)),
            }}
          />
        )}
        {uiMemberList.enabled && (
          <script
            type="application/json"
            className="discord-transcript-member-groups"
            dangerouslySetInnerHTML={{
              __html: serializeForScript(buildMemberGroups(messages, savedThreads)),
            }}
          />
        )}
        {uiProfileCards.enabled && (
          <script
            type="application/json"
            className="discord-transcript-profile-cards"
            dangerouslySetInnerHTML={{
              __html: serializeForScript(buildProfileCards(messages, savedThreads)),
            }}
          />
        )}
        {messages.map((message) => (
          <DiscordMessage
            message={message}
            context={context}
            isContinuation={continuations.has(message)}
            key={message.id}
          />
        ))}
        <footer className="discord-transcript-footer">
          <span className="discord-transcript-footer-pill">
            {options.footerText ? (
              options.footerText.replaceAll('{number}', count.toString()).replaceAll('{s}', count > 1 ? 's' : '')
            ) : (
              <Label name={count > 1 ? 'exportedMessages' : 'exportedMessage'} values={{ count }} />
            )}
            {options.poweredBy ? (
              <>
                <span className="discord-transcript-footer-pill-separator"> | </span>
                <span className="discord-transcript-footer-powered">
                  <Label
                    name="poweredBy"
                    values={{
                      link: <a href="https://github.com/cauahzz/discord-transcriptify">discord-transcriptify</a>,
                    }}
                  />
                </span>
              </>
            ) : null}
          </span>
        </footer>
      </main>
    </DiscordProvider>
  );
}
