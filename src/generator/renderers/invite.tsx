import { SnowflakeUtil } from 'discord.js';
import React from 'react';
import type { RenderMessageContext } from '..';
import { findInviteCodes, MAX_GAMES, type InviteData } from '../../utils/invites';
import { emojiByName } from '../../utils/emojiNames';
import { parseDiscordEmoji } from '../../utils/utils';

const CDN = 'https://cdn.discordapp.com';
/** The `activity_level` of the games that the client marks with a flame. */
const MUCH_PLAYED = 2;

const BADGE =
  'M5.52995 0.431867C6.27995 0.181867 7.2 1.23199 8 1.23199C8.8 1.23199 9.75007 0.231867 10.4701 0.431867C11.19 0.631965 11.38 2.07173 12 2.52171C12.62 2.9717 14.0003 2.70184 14.4603 3.32184C14.9199 3.94191 14.2303 5.16178 14.4603 5.91169C14.6903 6.66159 15.9998 7.21166 16 8.00153C16 8.79146 14.72 9.38146 14.4798 10.0914C14.2398 10.8014 14.9198 12.0919 14.4798 12.6819C14.0397 13.2716 12.6401 13.0321 12.0202 13.482C11.4002 13.932 11.2298 15.3219 10.4798 15.5719C9.72987 15.8216 8.80967 14.7717 8.00973 14.7717C7.2098 14.7719 6.25964 15.7718 5.53971 15.5719C4.81995 15.3716 4.61982 13.9321 4 13.482C3.38 13.032 1.99971 13.3019 1.53971 12.6819C1.07975 12.0619 1.76971 10.8414 1.53971 10.0914C1.30939 9.34159 0 8.79139 0 8.00153C0.000177681 7.21159 1.2802 6.62163 1.52018 5.91169C1.76012 5.20167 1.08021 3.91183 1.52018 3.32184C1.96018 2.73184 3.36999 3.0017 4 2.52171C4.62997 2.04173 4.78003 0.681954 5.52995 0.431867Z';
const CHECK = 'M18.7 7.3a1 1 0 0 1 0 1.4l-8 8a1 1 0 0 1-1.4 0l-4-4a1 1 0 1 1 1.4-1.4l3.3 3.29 7.3-7.3a1 1 0 0 1 1.4 0Z';
const HANDSHAKE = [
  'M10.5906 6.39993L9.19223 7.29993C8.99246 7.39993 8.89258 7.39993 8.69281 7.29993C8.59293 7.19993 8.39317 7.09993 8.29328 6.99993C7.89375 6.89993 7.5941 6.99993 7.29445 7.19993L6.79504 7.49993L4.29797 9.19993C3.69867 9.49993 2.99949 9.39993 2.69984 8.79993C2.30031 8.29993 2.50008 7.59993 2.99949 7.19993L5.99598 5.19993C6.79504 4.69993 7.79387 4.49993 8.69281 4.69993C9.49188 4.89993 10.0912 5.29993 10.5906 5.89993C10.7904 6.09993 10.6905 6.29993 10.5906 6.39993Z',
  'M13.4871 7.79985C13.4871 8.19985 13.2874 8.59985 12.9877 8.79985L9.89135 10.7999C9.29206 11.1999 8.69276 11.3999 7.99358 11.3999C7.69393 11.3999 7.49417 11.3999 7.19452 11.2999C6.39545 11.0999 5.79616 10.6999 5.29674 10.0999C5.19686 9.89985 5.29674 9.69985 5.39663 9.59985L6.79499 8.69985C6.89487 8.59985 7.09463 8.59985 7.19452 8.69985C7.39428 8.79985 7.59405 8.89985 7.69393 8.99985C8.09346 8.99985 8.39311 8.99985 8.69276 8.79985L9.39194 8.39985L11.3896 6.99985L11.6892 6.79985C12.1887 6.49985 12.9877 6.59985 13.2874 7.09985C13.4871 7.39985 13.4871 7.59985 13.4871 7.79985Z',
];
const GLOBE_BADGE =
  'M24 12c0 1.2-1.95 2.1-2.25 3.15-.3 1.05.6 3 0 3.9-.6.9-2.85.45-3.75 1.2-.9.75-1.2 2.7-2.25 3.15-1.05.45-2.55-1.2-3.75-1.2-1.2 0-2.7 1.5-3.75 1.2C7.2 23.1 6.9 20.85 6 20.25c-.9-.6-3-.3-3.75-1.2-.75-.9.3-2.7 0-3.9C1.95 13.95 0 13.2 0 12s1.95-2.1 2.25-3.15c.3-1.05-.6-3 0-3.9.6-.9 2.85-.45 3.75-1.2C6.9 3 7.2 1.05 8.25.6 9.3.15 10.8 1.8 12 1.8c1.2 0 2.7-1.5 3.75-1.2C16.8.9 17.1 3 18 3.75c.9.75 3 .3 3.75 1.2.75.9-.3 2.7 0 3.9.3 1.2 2.25 1.95 2.25 3.15Z';
const GLOBE = [
  'M17.69 12A5.69 5.69 0 1 0 12 17.69V19a7 7 0 1 1 0-14 7 7 0 0 1 0 14v-1.31A5.69 5.69 0 0 0 17.69 12Z',
  'M13.87 12c0-1.79-.33-3.35-.81-4.4C12.52 6.41 12.05 6.3 12 6.3c-.05 0-.52.1-1.05 1.28a11.03 11.03 0 0 0-.82 4.41c0 1.79.33 3.35.82 4.4.53 1.18 1 1.29 1.05 1.29V19c-1.76 0-3.18-3.13-3.18-7S10.24 5 12 5c1.76 0 3.18 3.13 3.18 7s-1.42 7-3.18 7v-1.31c.05 0 .52-.1 1.06-1.28.48-1.06.8-2.62.8-4.41Z',
  'M17.73 11.32v1.32H6.27v-1.32h11.46Z',
];
const HOME =
  'm2.4 8.4 8.38-6.46a2 2 0 0 1 2.44 0l8.39 6.45a2 2 0 0 1-.79 3.54l-.32.07-.82 8.2a2 2 0 0 1-1.99 1.8H16a1 1 0 0 1-1-1v-5a3 3 0 1 0-6 0v5a1 1 0 0 1-1 1H6.31a2 2 0 0 1-1.99-1.8L3.5 12l-.32-.07a2 2 0 0 1-.79-3.54Z';
const ENVELOPE = [
  'M1.16 5.02c-.1.28.04.58.29.74l10.27 6.85a.5.5 0 0 0 .56 0l10.27-6.85c.25-.16.38-.46.29-.74A3 3 0 0 0 20 3H4a3 3 0 0 0-2.84 2.02Z',
  'M23 8.8a.5.5 0 0 0-.78-.41l-9.53 6.35c-.42.28-.96.28-1.38 0L1.78 8.39A.5.5 0 0 0 1 8.8V18a3 3 0 0 0 3 3h16a3 3 0 0 0 3-3V8.8Z',
];

type Trait = NonNullable<NonNullable<InviteData['profile']>['traits']>[number];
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

/** An emoji that is not custom comes as its short name, such as "robot". */
function traitEmoji({ emoji_id, emoji_name, emoji_animated }: Trait) {
  if (emoji_id) return parseDiscordEmoji({ id: emoji_id, name: emoji_name ?? '', animated: emoji_animated });

  const emoji = emoji_name ? emojiByName(emoji_name) : undefined;
  return emoji && parseDiscordEmoji({ name: emoji });
}

function ServerInvite({ code, invite, guild }: { code: string; invite: InviteData; guild: Guild }) {
  const { profile } = invite;
  const icon = guild.icon ? `${CDN}/icons/${guild.id}/${guild.icon}.webp?size=64` : undefined;
  const created = new Date(SnowflakeUtil.timestampFrom(guild.id));
  const traits = profile?.traits ?? [];
  const games = (invite.games ?? []).slice(0, MAX_GAMES);
  const gameCount = Math.max(games.length, profile?.game_application_ids?.length ?? 0);
  const gameIcons = games.filter((game) => game.icon);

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
      {(guild.description || games.length > 0 || traits.length > 0) && (
        <div className="discord-invite-card-body">
          {guild.description && (
            <div className="discord-invite-card-description" title={guild.description}>
              {guild.description}
            </div>
          )}
          {games.length > 0 && (
            <div className="discord-invite-card-games">
              {gameIcons.map(({ id, name, icon: gameIcon }) => (
                <span key={id} className="discord-invite-card-game">
                  <img src={`${CDN}/app-icons/${id}/${gameIcon}.png?size=64`} alt={name} title={name} />
                  {(profile?.game_activity?.[id]?.activity_level ?? 0) >= MUCH_PLAYED && (
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#e38a56"
                        d="M3 14a9 9 0 1 0 18 0c0-2.63-.61-5.22-1.79-7.58L18.2 4.38a.7.7 0 0 0-1.3.18l-.78 3.9a.66.66 0 0 1-1.27.11L12.22 1.6a.9.9 0 0 0-1.48-.33l-4.2 4.2A12.07 12.07 0 0 0 3 14Zm9.26-.84a.57.57 0 0 0-1-.23L9.6 15a3.08 3.08 0 1 0 5.12.48c-.14-.26-.5-.28-.71-.06L13 16.5l-.74-3.34Z"
                      />
                    </svg>
                  )}
                </span>
              ))}
              {gameCount === 1 && games[0].name}
              {/* one without an icon is counted, not drawn as nothing */}
              {gameCount > 1 && gameCount > gameIcons.length && <span>+{gameCount - gameIcons.length}</span>}
            </div>
          )}
          {traits.length > 0 && (
            <div className="discord-invite-card-traits">
              {traits.map((trait, index) => {
                const emoji = traitEmoji(trait);
                return (
                  <span key={index} className="discord-invite-card-trait">
                    {emoji && <img src={emoji} alt="" />}
                    {trait.label}
                  </span>
                );
              })}
            </div>
          )}
        </div>
      )}
      <a
        className="discord-invite-card-join"
        href={`https://discord.gg/${encodeURIComponent(code)}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        {guild.features.includes('MEMBER_VERIFICATION_MANUAL_APPROVAL') ? 'Apply to Join' : 'Join'}
      </a>
    </div>
  );
}

// in the order the client decides: a server can have several of these features and shows one badge
function badgeOf(features: string[], boosted: boolean) {
  const verified = features.includes('VERIFIED');
  const partnered = features.includes('PARTNERED');
  if (verified) return { kind: 'verified', title: partnered ? 'Verified & Partnered' : 'Verified' } as const;
  if (partnered) return { kind: 'partnered', title: 'Discord Partner' } as const;
  if (features.includes('DISCOVERABLE')) return { kind: 'discoverable', title: 'Discoverable Server' } as const;
  if (features.includes('COMMUNITY')) {
    return { kind: boosted ? 'boosted' : 'community', title: 'Community Server' } as const;
  }
  return null;
}

function ServerBadge({ guild, boosted }: { guild: Guild; boosted: boolean }) {
  const badge = badgeOf(guild.features, boosted);
  if (!badge) return null;
  const { kind, title } = badge;
  const className = `discord-invite-card-badge discord-invite-card-badge--${kind}`;

  if (kind === 'discoverable') {
    return (
      <span className={className} title={title}>
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <path fill="currentColor" d={GLOBE_BADGE} />
          {GLOBE.map((path) => (
            <path key={path} fill="#000" d={path} />
          ))}
        </svg>
      </span>
    );
  }

  const size = kind === 'verified' || kind === 'partnered' ? 13 : 11;
  const glyph = kind === 'verified' ? [CHECK] : kind === 'partnered' ? HANDSHAKE : [HOME];
  return (
    <span className={className} title={title}>
      <svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true">
        {kind === 'boosted' && (
          <linearGradient id="discord-invite-boosted" gradientTransform="rotate(45)">
            <stop offset="0" stopColor="#b473f5" />
            <stop offset="1" stopColor="#e292aa" />
          </linearGradient>
        )}
        <path fill={kind === 'boosted' ? 'url(#discord-invite-boosted)' : 'currentColor'} d={BADGE} />
      </svg>
      <svg viewBox={kind === 'partnered' ? '0 0 16 16' : '0 0 24 24'} width={size} height={size} aria-hidden="true">
        {glyph.map((path) => (
          <path key={path} fill={kind === 'community' ? '#4f505a' : '#fff'} d={path} />
        ))}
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
