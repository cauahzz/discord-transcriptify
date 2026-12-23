import {
  DiscordEmbed as DiscordEmbedComponent,
  DiscordEmbedDescription,
  DiscordEmbedField,
  DiscordEmbedFields,
  DiscordEmbedFooter,
} from '../discordComponents';
import { isSafeLinkTarget } from 'discord-message-markdown';
import type { APIMessage, Embed, EmbedAssetData, Message } from 'discord.js';
import React, { type CSSProperties } from 'react';
import type { RenderMessageContext } from '..';
import { calculateInlineIndex, embedMedia, embedMediaStyle, isBareEmbed } from '../../utils/embeds';
import { resolveImageUrl } from '../../utils/resolveImage';
import MessageContent, { RenderType } from './content';

type RenderEmbedContext = RenderMessageContext & {
  index: number;
  message: Message;
  /** set when the embed is not a direct child of the message element, where a slot would hide it */
  inline?: boolean;
};

const PLAY =
  'M9.25 3.35C7.87 2.45 6 3.38 6 4.96v14.08c0 1.58 1.87 2.5 3.25 1.61l10.85-7.04c1.2-.78 1.2-2.44 0-3.22L9.25 3.35Z';

/** The media of a video: a player for a file, and for a site that only plays on its own page the way there. */
function EmbedVideo({ video, poster, link }: { video: EmbedAssetData; poster?: string; link?: string | null }) {
  // only what Discord serves itself is a file; the address of any other video is a page to put in a frame
  if (video.proxyURL) {
    return <video className="discord-embed-image" src={video.proxyURL} poster={poster} controls preload="none" />;
  }

  const target = [link, video.url].find(isSafeLinkTarget);
  const picture = (
    <>
      {poster && <img className="discord-embed-image" src={poster} alt="" />}
      <span className="discord-embed-play">
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
          <path fill="currentColor" d={PLAY} />
        </svg>
      </span>
    </>
  );
  return target ? (
    <a href={target} target="_blank" rel="noopener noreferrer" aria-label="Watch the video">
      {picture}
    </a>
  ) : (
    picture
  );
}

/** A link to an image, a GIF or a video file: the media alone, as an attachment would be. */
function BareEmbed({ embed, image, slot }: { embed: Embed; image?: string; slot?: string }) {
  const { video } = embed;
  const size = embed.image ?? embed.thumbnail ?? video;
  const gif = embed.data.type === 'gifv' && video ? (video.proxyURL ?? video.url) : undefined;
  if (!image && !video) return <></>;

  return (
    <div slot={slot} className="discord-embed-bare" style={size ? (embedMediaStyle(size) as CSSProperties) : undefined}>
      {gif ? (
        <video className="discord-embed-image" src={gif} poster={image} autoPlay loop muted playsInline />
      ) : video ? (
        <EmbedVideo video={video} poster={image} link={embed.url} />
      ) : (
        <img className="discord-embed-image" src={image} alt="" />
      )}
    </div>
  );
}

export async function DiscordEmbed({ embed, context }: { embed: Embed; context: RenderEmbedContext }) {
  const message = context.message.toJSON() as APIMessage;
  const resolve = async (url: string | undefined, size?: { width?: number; height?: number }) =>
    url ? ((await resolveImageUrl(url, context.callbacks.resolveImageSrc, message, size)) ?? undefined) : undefined;

  const { large, small, video } = embedMedia(embed);

  const [authorImage, image, thumbnail, footerImage] = await Promise.all([
    resolve(embed.author?.proxyIconURL ?? embed.author?.iconURL),
    resolve(large?.proxyURL ?? large?.url, large ?? undefined),
    resolve(small?.proxyURL ?? small?.url, small ?? undefined),
    resolve(embed.footer?.proxyIconURL ?? embed.footer?.iconURL),
  ]);

  const slot = context.inline ? undefined : 'embeds';
  if (isBareEmbed(embed)) return <BareEmbed embed={embed} image={image} slot={slot} />;

  const size = large ?? video;
  const title = embed.title && (
    <MessageContent content={embed.title} context={{ ...context, type: RenderType.TITLE }} />
  );

  return (
    <DiscordEmbedComponent
      slot={slot}
      style={size ? (embedMediaStyle(size) as CSSProperties) : undefined}
      provider={embed.provider?.name}
      key={`${context.message.id}-e-${context.index}`}
      authorImage={authorImage}
      authorName={embed.author?.name}
      authorUrl={isSafeLinkTarget(embed.author?.url) ? embed.author.url : undefined}
      color={embed.hexColor ?? undefined}
      image={video ? undefined : image}
      thumbnail={thumbnail}
    >
      {/* the component would show the marks of a style and the code of an emoji; it only draws this slot around a description */}
      {title && (
        <div slot="description" className="discord-embed-title">
          <span className="discord-embed-description">
            {isSafeLinkTarget(embed.url) ? (
              <a href={embed.url} target="_blank" rel="noopener noreferrer">
                {title}
              </a>
            ) : (
              title
            )}
          </span>
        </div>
      )}

      {/* the client leaves out what a video says of itself */}
      {embed.description && embed.data.type !== 'video' && (
        <DiscordEmbedDescription slot="description">
          <MessageContent content={embed.description} context={{ ...context, type: RenderType.EMBED }} />
        </DiscordEmbedDescription>
      )}

      {embed.fields.length > 0 && (
        <DiscordEmbedFields slot="fields">
          {embed.fields.map(async (field, id) => (
            <DiscordEmbedField
              key={`${context.message.id}-e-${context.index}-f-${id}`}
              inline={field.inline}
              inlineIndex={calculateInlineIndex(embed.fields, id)}
            >
              <div className="discord-field-title">
                <MessageContent content={field.name} context={{ ...context, type: RenderType.TITLE }} />
              </div>
              <MessageContent content={field.value} context={{ ...context, type: RenderType.EMBED }} />
            </DiscordEmbedField>
          ))}
        </DiscordEmbedFields>
      )}

      {/* the component has no place for a player or a link, and the footer comes right after its own media */}
      {video && (
        <div slot="footer" className="discord-embed-media discord-embed-video">
          <EmbedVideo video={video} poster={image} link={embed.url} />
        </div>
      )}

      {embed.footer && (
        <DiscordEmbedFooter slot="footer" footerImage={footerImage} timestamp={embed.timestamp ?? undefined}>
          {embed.footer.text}
        </DiscordEmbedFooter>
      )}
    </DiscordEmbedComponent>
  );
}
