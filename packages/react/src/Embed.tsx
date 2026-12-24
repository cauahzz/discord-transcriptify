'use client';
import type { APIEmbed, APIEmbedVideo } from 'discord-api-types/v10';
import { isSafeLinkTarget } from 'discord-message-markdown';
import React from 'react';
import { hexColor } from './color.js';
import { Components } from './Components.js';
import { mediaSource, useDiscord } from './context.js';
import { isShown, PartText, pathProps, useEditing } from './editing.js';
import { embedImages, embedParts, fieldColumns, isBareEmbed, mediaStyle, servedUrl } from './embedLayout.js';
import { Icon, PLAY_ICON } from './icons.js';
import { useLabelAttributes } from './Label.js';
import { Markdown } from './Markdown.js';
import { DateText } from './Timestamp.js';

export type EmbedProps = {
  embed: APIEmbed;
  /** where it is in the JSON of the message, for an editor */
  path?: string;
};

function safeLink(url: string | undefined): string | undefined {
  return isSafeLinkTarget(url) ? url : undefined;
}

/** A link where there is an address to open, and only what is in it where there is none. */
function MaybeLink({ href, className, children }: { href?: string; className?: string; children: React.ReactNode }) {
  const editing = useEditing();
  if (!href) return <>{children}</>;
  // the look of a link, and nowhere to go
  if (editing) return <a className={className}>{children}</a>;
  return (
    <a className={className} href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}

/** The media of a video: a player for a file, and for a site that only plays on its own page the way there. */
function EmbedVideo({ video, poster, link }: { video: APIEmbedVideo; poster?: string; link?: string }) {
  const labels = useLabelAttributes({ 'aria-label': 'watchVideo' });
  // only what Discord serves itself is a file; the address of any other video is a page to put in a frame
  if (video.proxy_url) {
    return <video className="dmsg-embed-image" src={video.proxy_url} poster={poster} controls preload="none" />;
  }

  const target = safeLink(link) ?? safeLink(video.url);
  const picture = (
    <>
      {poster && <img className="dmsg-embed-image" src={poster} alt="" />}
      <span className="dmsg-embed-play">
        <Icon className="dmsg-embed-play-icon" paths={PLAY_ICON} />
      </span>
    </>
  );
  if (!target) return <span className="dmsg-embed-video">{picture}</span>;
  return (
    <a className="dmsg-embed-video" href={target} target="_blank" rel="noopener noreferrer" {...labels}>
      {picture}
    </a>
  );
}

/** A link to an image, a GIF or a video file: the media alone, as an attachment would be. */
function BareEmbed({ embed, image, path }: { embed: APIEmbed; image?: string; path: string }) {
  const editing = useEditing();
  const { video } = embed;
  if (!image && !video) return null;

  return (
    <div
      className="dmsg-embed-bare"
      style={mediaStyle(embed.image ?? embed.thumbnail ?? video)}
      {...pathProps(editing, path)}
    >
      {video && embed.type === 'gifv' ? (
        <video className="dmsg-embed-image" src={servedUrl(video)} poster={image} autoPlay loop muted playsInline />
      ) : video ? (
        <EmbedVideo video={video} poster={image} link={embed.url} />
      ) : (
        <img className="dmsg-embed-image" src={image} alt="" />
      )}
    </div>
  );
}

/** An embed, from the JSON of the API: one that a bot sent, or the preview Discord made of a link. */
export function Embed({ embed, path = '' }: EmbedProps) {
  const { data } = useDiscord();
  const editing = useEditing();
  const at = (part: string) => pathProps(editing, `${path}.${part}`);
  const { large, small, video } = embedParts(embed);
  const urls = embedImages(embed);
  const image = mediaSource(data, urls.large) ?? undefined;
  if (isBareEmbed(embed)) return <BareEmbed embed={embed} image={image} path={path} />;
  if (embed.components?.length) {
    const drawn = <Components components={embed.components} path={`${path}.components`} isV2 />;
    return editing ? <div {...pathProps(editing, path)}>{drawn}</div> : drawn;
  }

  const { provider, author, title, footer, timestamp } = embed;
  const audio = servedUrl(embed.audio);
  const authorIcon = mediaSource(data, urls.author);
  const footerIcon = mediaSource(data, urls.footer);
  const thumbnail = mediaSource(data, urls.small);
  const hasThumbnail = Boolean(thumbnail || (editing && small));
  // the client leaves out what a video says of itself
  const description = embed.type === 'video' ? undefined : embed.description;
  // null while it is being written
  const fields = embed.fields ?? [];
  const columns = fieldColumns(fields);
  const seconds = timestamp ? Date.parse(timestamp) / 1000 : NaN;
  const hasDate = !Number.isNaN(seconds);
  // 0 is black here, unlike in a role
  const color = hexColor(embed.color);

  return (
    <article
      className="dmsg-embed"
      style={{ ...(color ? { borderInlineStartColor: color } : {}), ...mediaStyle(large ?? video) }}
      {...pathProps(editing, path)}
    >
      <div className={hasThumbnail ? 'dmsg-embed-grid dmsg-embed-grid--thumbnail' : 'dmsg-embed-grid'}>
        {provider?.name && (
          <div className="dmsg-embed-provider">
            <MaybeLink className="dmsg-embed-provider-link" href={safeLink(provider.url)}>
              {provider.name}
            </MaybeLink>
          </div>
        )}

        {author && isShown(editing, author.name) && (
          <div className="dmsg-embed-author" {...at('author.name')}>
            {authorIcon && <img className="dmsg-embed-author-icon" src={authorIcon} alt="" />}
            <span className="dmsg-embed-author-name">
              <MaybeLink className="dmsg-embed-author-link" href={safeLink(author.url)}>
                <PartText path={`${path}.author.name`} value={author.name}>
                  {author.name}
                </PartText>
              </MaybeLink>
            </span>
          </div>
        )}

        {isShown(editing, title) && (
          <div className="dmsg-embed-title" {...at('title')}>
            <MaybeLink className="dmsg-embed-title-link" href={safeLink(embed.url)}>
              <PartText path={`${path}.title`} value={title}>
                <Markdown content={title} mode="title" />
              </PartText>
            </MaybeLink>
          </div>
        )}

        {isShown(editing, description) && (
          <div className="dmsg-embed-description" {...at('description')}>
            <PartText path={`${path}.description`} value={description}>
              <Markdown content={description} />
            </PartText>
          </div>
        )}

        {fields.length > 0 && (
          <div className="dmsg-embed-fields">
            {fields.map((field, i) => (
              <div key={i} className="dmsg-embed-field" style={{ gridColumn: columns[i] }} {...at(`fields.${i}`)}>
                <div className="dmsg-embed-field-name" {...at(`fields.${i}.name`)}>
                  <PartText path={`${path}.fields.${i}.name`} value={field.name ?? ''}>
                    <Markdown content={field.name} mode="title" />
                  </PartText>
                </div>
                <div className="dmsg-embed-field-value" {...at(`fields.${i}.value`)}>
                  <PartText path={`${path}.fields.${i}.value`} value={field.value ?? ''}>
                    <Markdown content={field.value} />
                  </PartText>
                </div>
              </div>
            ))}
          </div>
        )}

        {(video || image || (editing && embed.image)) && (
          <div className="dmsg-embed-media" {...at('image.url')}>
            {video ? (
              <EmbedVideo video={video} poster={image} link={embed.url} />
            ) : editing && !image ? (
              editing.renderBlank({ path: `${path}.image.url`, kind: 'image' })
            ) : (
              <img className="dmsg-embed-image" src={image} alt="" />
            )}
          </div>
        )}

        {audio && (
          <div className="dmsg-embed-audio">
            <audio className="dmsg-file-player" src={audio} controls preload="metadata" />
          </div>
        )}

        {thumbnail && <img className="dmsg-embed-thumbnail" src={thumbnail} alt="" {...at('thumbnail.url')} />}
        {editing && hasThumbnail && !thumbnail && (
          <div className="dmsg-embed-thumbnail" {...at('thumbnail.url')}>
            {editing.renderBlank({ path: `${path}.thumbnail.url`, kind: 'thumbnail' })}
          </div>
        )}

        {(isShown(editing, footer?.text) || hasDate) && (
          <div className="dmsg-embed-footer" {...at('footer.text')}>
            {footerIcon && <img className="dmsg-embed-footer-icon" src={footerIcon} alt="" />}
            <span className="dmsg-embed-footer-text">
              {footer && isShown(editing, footer.text) && (
                <PartText path={`${path}.footer.text`} value={footer.text}>
                  {footer.text}
                </PartText>
              )}
              {isShown(editing, footer?.text) && hasDate && <span className="dmsg-embed-footer-separator">•</span>}
              {hasDate && <DateText timestamp={seconds} format="calendar" />}
            </span>
          </div>
        )}
      </div>
    </article>
  );
}
