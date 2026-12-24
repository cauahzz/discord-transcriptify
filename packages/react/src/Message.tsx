'use client';
import type { APIMessage, APIMessageSnapshotFields } from 'discord-api-types/v10';
import React, { type ReactNode } from 'react';
import { authorOf, type JsonAuthor } from './author.js';
import { Attachments } from './AttachmentList.js';
import { placeFiles } from './attachments.js';
import { Components } from './Components.js';
import { entryOf, useDiscord } from './context.js';
import { EditingProvider, isShown, PartText, pathProps, useEditing, type Editing } from './editing.js';
import { Embed } from './Embed.js';
import { isBareEmbed } from './embedLayout.js';
import { COMPONENTS_V2, VOICE_MESSAGE } from './flags.js';
import { Forwarded } from './Forwarded.js';
import { InvalidInvite, InviteCard } from './InviteCard.js';
import { findInviteCodes } from './invites.js';
import { Label } from './Label.js';
import { Markdown } from './Markdown.js';
import { EditedMark, MessageFrame } from './MessageFrame.js';
import { Poll } from './Poll.js';
import { Reactions } from './Reactions.js';
import { CommandLine, Reply } from './Reply.js';
import { Sticker } from './Sticker.js';
import { ThreadCard } from './ThreadCard.js';
import { VoiceMessage } from './VoiceMessage.js';

/** What is drawn of a message. A preview that is still being written has no more than this either. */
export type DrawnMessage = {
  author: JsonAuthor;
} & Partial<Omit<APIMessage, 'author'>>;

export type MessageProps = {
  message: DrawnMessage;
  /** of the same author as the message right before it, whose name and picture are not repeated */
  isContinuation?: boolean;
};

// an address, or a masked link
const ONLY_LINK = /^(?:https?:\/\/\S+|\[[^\]\n]+\]\(<?https?:\/\/[^\s)]+\))$/;

/** Whether the text is only the link to the image under it, which the client shows in the place of the link. */
export function isOnlyMedia({ content, embeds }: Pick<DrawnMessage, 'content' | 'embeds'>): boolean {
  return embeds?.length === 1 && isBareEmbed(embeds[0]) && ONLY_LINK.test(content?.trim() ?? '');
}

/** The cards of the invites in a text, for the ones the data has. */
export function Invites({ content }: { content: string }) {
  const { data } = useDiscord();
  return (
    <>
      {findInviteCodes(content).map((code) => {
        const invite = entryOf(data.invites, code);
        if (invite === undefined) return null;
        return invite ? <InviteCard key={code} code={code} invite={invite} /> : <InvalidInvite key={code} />;
      })}
    </>
  );
}

type Body = DrawnMessage | APIMessageSnapshotFields;

/** The text and what is under it, which a message has of its own or of the one it forwards. */
function partsOf(body: Body, editing: Editing | null = null): { text: ReactNode; accessories: ReactNode[] } {
  const { content, flags = 0 } = body;
  const attachments = body.attachments ?? [];
  const { embeds, rest } = placeFiles(body.embeds ?? [], attachments);
  const components = body.components ?? [];
  const accessories: ReactNode[] = [];

  // a message made of components has no other content
  if ((flags & COMPONENTS_V2) !== 0) {
    accessories.push(<Components key="components" components={components} attachments={attachments} isV2 />);
    return { text: undefined, accessories };
  }

  if (content && findInviteCodes(content).length > 0) accessories.push(<Invites key="invites" content={content} />);
  if ((flags & VOICE_MESSAGE) !== 0) {
    attachments.forEach(({ url, waveform, duration_secs: duration }, i) =>
      accessories.push(<VoiceMessage key={`voice-${i}`} url={url} waveform={waveform} duration={duration} />)
    );
  } else if (rest.length > 0) {
    accessories.push(<Attachments key="attachments" attachments={rest} />);
  }
  embeds.forEach((embed, i) => accessories.push(<Embed key={`embed-${i}`} embed={embed} path={`embeds.${i}`} />));
  body.sticker_items?.forEach((sticker) =>
    accessories.push(<Sticker key={`sticker-${sticker.id}`} sticker={sticker} />)
  );
  if (components.length > 0) {
    accessories.push(<Components key="components" components={components} attachments={attachments} />);
  }
  if (editing) {
    if (!isShown(editing, content)) return { text: undefined, accessories };
    const text = (
      <div {...pathProps(editing, 'content')}>
        <PartText path="content" value={content}>
          <Markdown content={content} />
        </PartText>
        {/* inside, or it would be on a line of its own */}
        {body.edited_timestamp && <EditedMark />}
      </div>
    );
    return { text, accessories };
  }
  return { text: content && !isOnlyMedia(body) ? <Markdown content={content} /> : undefined, accessories };
}

const isWebhook = ({ webhook_id, interaction_metadata, interaction }: DrawnMessage) =>
  // the answer to a command comes through a webhook too, but from the app itself
  Boolean(webhook_id && !interaction_metadata && !interaction);

/** What the message is about: the command it answers, or the message it replies to. */
function Above({ message }: { message: DrawnMessage }) {
  const { data } = useDiscord();
  // the newer of the two does not say which command it was
  const user = message.interaction?.user ?? message.interaction_metadata?.user;
  const isCommand = message.interaction || Number(message.interaction_metadata?.type) === 2;
  if (user && isCommand) {
    return <CommandLine user={authorOf(user, data, false)} command={message.interaction?.name} />;
  }

  // a forward has a reference as well
  if (!message.message_reference || message.message_snapshots?.length) return null;
  const replied: DrawnMessage | null | undefined = message.referenced_message;
  // a pin or a followed channel refers to a message without showing it
  if (replied === undefined) return null;
  if (replied === null)
    return (
      <Reply>
        <em>
          <Label name="notLoaded" />
        </em>
      </Reply>
    );
  return (
    <Reply
      author={authorOf(replied.author, data, isWebhook(replied))}
      isPinged={message.mentions?.some(({ id }) => id === replied.author.id)}
      isEdited={Boolean(replied.edited_timestamp)}
      hasAttachment={Boolean(replied.attachments?.length)}
    >
      {replied.content ? (
        <Markdown content={replied.content} mode="reply" />
      ) : (
        <em>
          <Label name={replied.sticker_items?.length ? 'seeSticker' : 'seeAttachment'} />
        </em>
      )}
    </Reply>
  );
}

/**
 * A message, from the JSON of the API. The lines about the channel, such as a pin or someone who joined, only have a
 * number in the JSON, and are for `SystemMessage`.
 */
export function Message({ message, isContinuation }: MessageProps) {
  const { data } = useDiscord();
  const editing = useEditing();
  const { poll, thread, reactions } = message;
  const snapshots = message.message_snapshots ?? [];
  const { text, accessories } = snapshots.length > 0 ? { text: undefined, accessories: [] } : partsOf(message, editing);

  snapshots.forEach(({ message: snapshot }, i) => {
    const forwarded = partsOf(snapshot);
    accessories.push(
      <Forwarded key={`forwarded-${i}`} timestamp={snapshot.timestamp}>
        {/* its paths would be read as those of the message that forwards it */}
        <EditingProvider value={null}>
          {forwarded.text}
          {forwarded.accessories}
        </EditingProvider>
      </Forwarded>
    );
  });
  if (poll) accessories.push(<Poll key="poll" poll={poll} />);
  if (reactions?.length) accessories.push(<Reactions key="reactions" reactions={reactions} />);
  if (thread && 'name' in thread && thread.name) {
    const count = 'message_count' in thread ? thread.message_count : undefined;
    accessories.push(<ThreadCard key="thread" name={thread.name} messageCount={count} />);
  }

  return (
    <MessageFrame
      author={authorOf(message.author, data, isWebhook(message))}
      timestamp={message.timestamp}
      above={<Above message={message} />}
      accessories={accessories.length > 0 ? accessories : undefined}
      isEdited={Boolean(message.edited_timestamp) && !(editing && text)}
      isContinuation={isContinuation}
      isHighlighted={message.mention_everyone}
    >
      {text}
    </MessageFrame>
  );
}
