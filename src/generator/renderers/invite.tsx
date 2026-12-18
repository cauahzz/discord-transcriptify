import { SnowflakeUtil } from 'discord.js';
import React from 'react';
import type { RenderMessageContext } from '..';
import { findInviteCodes, type InviteData } from '../../utils/invites';
import { parseDiscordEmoji } from '../../utils/utils';

const CDN = 'https://cdn.discordapp.com';

const BADGE =
  'M5.52995 0.431867C6.27995 0.181867 7.2 1.23199 8 1.23199C8.8 1.23199 9.75007 0.231867 10.4701 0.431867C11.19 0.631965 11.38 2.07173 12 2.52171C12.62 2.9717 14.0003 2.70184 14.4603 3.32184C14.9199 3.94191 14.2303 5.16178 14.4603 5.91169C14.6903 6.66159 15.9998 7.21166 16 8.00153C16 8.79146 14.72 9.38146 14.4798 10.0914C14.2398 10.8014 14.9198 12.0919 14.4798 12.6819C14.0397 13.2716 12.6401 13.0321 12.0202 13.482C11.4002 13.932 11.2298 15.3219 10.4798 15.5719C9.72987 15.8216 8.80967 14.7717 8.00973 14.7717C7.2098 14.7719 6.25964 15.7718 5.53971 15.5719C4.81995 15.3716 4.61982 13.9321 4 13.482C3.38 13.032 1.99971 13.3019 1.53971 12.6819C1.07975 12.0619 1.76971 10.8414 1.53971 10.0914C1.30939 9.34159 0 8.79139 0 8.00153C0.000177681 7.21159 1.2802 6.62163 1.52018 5.91169C1.76012 5.20167 1.08021 3.91183 1.52018 3.32184C1.96018 2.73184 3.36999 3.0017 4 2.52171C4.62997 2.04173 4.78003 0.681954 5.52995 0.431867Z';
const CHECK = 'M18.7 7.3a1 1 0 0 1 0 1.4l-8 8a1 1 0 0 1-1.4 0l-4-4a1 1 0 1 1 1.4-1.4l3.3 3.29 7.3-7.3a1 1 0 0 1 1.4 0Z';
const HOME =
  'm2.4 8.4 8.38-6.46a2 2 0 0 1 2.44 0l8.39 6.45a2 2 0 0 1-.79 3.54l-.32.07-.82 8.2a2 2 0 0 1-1.99 1.8H16a1 1 0 0 1-1-1v-5a3 3 0 1 0-6 0v5a1 1 0 0 1-1 1H6.31a2 2 0 0 1-1.99-1.8L3.5 12l-.32-.07a2 2 0 0 1-.79-3.54Z';
const ENVELOPE = [
  'M1.16 5.02c-.1.28.04.58.29.74l10.27 6.85a.5.5 0 0 0 .56 0l10.27-6.85c.25-.16.38-.46.29-.74A3 3 0 0 0 20 3H4a3 3 0 0 0-2.84 2.02Z',
  'M23 8.8a.5.5 0 0 0-.78-.41l-9.53 6.35c-.42.28-.96.28-1.38 0L1.78 8.39A.5.5 0 0 0 1 8.8V18a3 3 0 0 0 3 3h16a3 3 0 0 0 3-3V8.8Z',
];

type Guild = NonNullable<InviteData['guild']>;

/** Shows a card for each invite link in `content`, under the text, as the client does. */
export async function Invites({
  content,
  context,
  inline,
}: {
  content: string;
  context: RenderMessageContext;
  inline: boolean;
}) {
  const { resolveInvite } = context.callbacks;
  if (!resolveInvite) return null;

  const invites = await Promise.all(
    findInviteCodes(content).map(async (code) => ({ code, invite: await resolveInvite(code) }))
  );
  const cards = invites.flatMap(({ code, invite }) => {
    if (invite === null) return [<InvalidInvite key={code} />];
    // an invite to a group DM or from a friend has no server to show
    return invite?.guild ? [<ServerInvite key={code} code={code} invite={invite} guild={invite.guild} />] : [];
  });
  if (cards.length === 0) return null;

  return (
    <div slot={inline ? undefined : 'embeds'} className="discord-invite-cards">
      {cards}
    </div>
  );
}

function ServerInvite({ code, invite, guild }: { code: string; invite: InviteData; guild: Guild }) {
  const { profile } = invite;
  const icon = guild.icon ? `${CDN}/icons/${guild.id}/${guild.icon}.webp?size=64` : undefined;
  const created = new Date(SnowflakeUtil.timestampFrom(guild.id));
  const traits = profile?.traits ?? [];

  return (
    <div className="discord-invite-card">
      <div className="discord-invite-card-banner">
        {profile?.custom_banner_hash ? (
          <img src={`${CDN}/discovery-splashes/${guild.id}/${profile.custom_banner_hash}.jpg?size=512`} alt="" />
        ) : (
          // the client fills it with the colour of the icon; the icon itself, blown up and blurred, gives the same
          icon && <img src={icon} alt="" className="discord-invite-card-banner-icon" />
        )}
      </div>
      <div className="discord-invite-card-icon">
        {icon ? <img src={icon} alt={guild.name} /> : <span>{acronym(guild.name)}</span>}
      </div>
      <div className="discord-invite-card-info">
        <div className="discord-invite-card-title">
          <span className="discord-invite-card-name">{guild.name}</span>
          <ServerBadge guild={guild} boosted={(profile?.premium_tier ?? 0) > 0} />
          {profile?.tag && (
            <span className="discord-invite-card-tag">
              {profile.badge_hash && (
                <img src={`${CDN}/guild-tag-badges/${guild.id}/${profile.badge_hash}.png?size=32`} alt="" />
              )}
              {profile.tag}
            </span>
          )}
        </div>
        <div className="discord-invite-card-counts">
          {invite.approximate_presence_count !== undefined && (
            <span className="discord-invite-card-count discord-invite-card-count--online">
              {invite.approximate_presence_count.toLocaleString('en-US')} Online
            </span>
          )}
          {invite.approximate_member_count !== undefined && (
            <span className="discord-invite-card-count">
              {invite.approximate_member_count.toLocaleString('en-US')}{' '}
              {invite.approximate_member_count === 1 ? 'Member' : 'Members'}
            </span>
          )}
        </div>
        <div>Est. {created.toLocaleString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' })}</div>
      </div>
      {guild.description && <div className="discord-invite-card-description">{guild.description}</div>}
      {traits.length > 0 && (
        <div className="discord-invite-card-traits">
          {traits.map(({ label, emoji_id, emoji_name, emoji_animated }, index) => (
            <span key={index} className="discord-invite-card-trait">
              {/* an emoji that is not custom comes as its short name, such as "robot", which no image can be found by */}
              {emoji_id && (
                <img
                  src={parseDiscordEmoji({ id: emoji_id, name: emoji_name ?? '', animated: emoji_animated })}
                  alt=""
                />
              )}
              {label}
            </span>
          ))}
        </div>
      )}
      <a
        className="discord-invite-card-join"
        href={`https://discord.gg/${encodeURIComponent(code)}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        Join
      </a>
    </div>
  );
}

function ServerBadge({ guild, boosted }: { guild: Guild; boosted: boolean }) {
  const verified = guild.features.includes('VERIFIED');
  if (!verified && !guild.features.includes('COMMUNITY')) return null;
  const kind = verified ? 'verified' : boosted ? 'boosted' : 'community';

  return (
    <span
      className={`discord-invite-card-badge discord-invite-card-badge--${kind}`}
      title={verified ? 'Verified' : 'Community Server'}
    >
      <svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true">
        {kind === 'boosted' && (
          <linearGradient id="discord-invite-boosted" gradientTransform="rotate(45)">
            <stop offset="0" stopColor="#b473f5" />
            <stop offset="1" stopColor="#e292aa" />
          </linearGradient>
        )}
        <path fill={kind === 'boosted' ? 'url(#discord-invite-boosted)' : 'currentColor'} d={BADGE} />
      </svg>
      <svg viewBox="0 0 24 24" width={verified ? 13 : 11} height={verified ? 13 : 11} aria-hidden="true">
        <path fill={kind === 'community' ? '#4f505a' : '#fff'} d={verified ? CHECK : HOME} />
      </svg>
    </span>
  );
}

function InvalidInvite() {
  return (
    <div className="discord-invite-invalid">
      <div className="discord-invite-invalid-header">You&apos;ve been invited, but</div>
      <div className="discord-invite-invalid-body">
        <span className="discord-invite-invalid-icon">
          <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
            {ENVELOPE.map((path) => (
              <path key={path} fill="currentColor" d={path} />
            ))}
          </svg>
        </span>
        <div>
          <div className="discord-invite-invalid-title">Invalid Invite</div>
          <div className="discord-invite-invalid-hint">Ask for a new invite</div>
        </div>
      </div>
    </div>
  );
}

function acronym(name: string) {
  return name
    .replace(/'s /g, ' ')
    .split(/\s+/)
    .map((word) => Array.from(word)[0] ?? '')
    .join('');
}
