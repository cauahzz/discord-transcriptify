import React from 'react';
import type { APIAttachment, APIMessage, Attachment as AttachmentType, Message } from 'discord.js';
import type { RenderMessageContext } from '..';

// a bar for about every second, as many as the widest message of the client has room for
const MAX_BARS = 42;
const barCount = (seconds: number) => Math.min(MAX_BARS, Math.round(6 + 0.966 * seconds));
const MIN_BAR_HEIGHT = 4;
const MAX_BAR_HEIGHT = 24;

/**
 * Bar heights in pixels for a Discord waveform (base64, one byte per sample).
 * A missing or undecodable waveform gives flat bars rather than none, so the
 * message still reads as a voice message.
 */
export function waveformBars(waveform: string | null | undefined, seconds: number): number[] {
  const count = barCount(seconds);
  const bytes = waveform ? Buffer.from(waveform, 'base64') : Buffer.alloc(0);
  if (bytes.length === 0) return Array.from({ length: count }, () => MIN_BAR_HEIGHT);

  return Array.from({ length: count }, (_, index) => {
    const start = Math.floor((index * bytes.length) / count);
    const samples = bytes.subarray(start, Math.max(start + 1, Math.floor(((index + 1) * bytes.length) / count)));
    const average = samples.reduce((sum, value) => sum + value, 0) / samples.length;
    return Math.max(MIN_BAR_HEIGHT, Math.round((average / 255) * MAX_BAR_HEIGHT));
  });
}

export function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

/**
 * Renders a voice message attachment. The `<audio>` keeps its native controls,
 * so the message plays offline, under a strict CSP and without the player
 * script; the script hides the controls and drives the play button instead.
 */
export async function VoiceMessage({
  attachment,
  context,
  message,
}: {
  attachment: AttachmentType;
  context: RenderMessageContext;
  message: Message;
}) {
  const resolved = await context.callbacks.resolveVoiceSrc(
    attachment.toJSON() as APIAttachment,
    message.toJSON() as APIMessage
  );
  const src = resolved ?? attachment.url;

  // waveform and duration only exist on newer discord.js 14.x releases
  const { waveform, duration } = attachment as { waveform?: string | null; duration?: number | null };

  return (
    <div className="discord-voice-message" slot="attachment">
      <button type="button" className="discord-voice-play-button" aria-label="Play voice message">
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <path
            className="discord-voice-icon-play"
            fill="currentColor"
            d="M9.25 3.35C7.87 2.45 6 3.38 6 4.96v14.08c0 1.58 1.87 2.5 3.25 1.61l10.85-7.04a1.9 1.9 0 0 0 0-3.22L9.25 3.35Z"
          />
          <path
            className="discord-voice-icon-pause"
            fill="currentColor"
            d="M6 4a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1V5a1 1 0 0 0-1-1H6ZM15 4a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1V5a1 1 0 0 0-1-1h-3Z"
          />
        </svg>
      </button>
      <div className="discord-voice-waveform" aria-hidden="true">
        {waveformBars(waveform, duration ?? 0).map((height, index) => (
          <div className="discord-voice-waveform-bar" style={{ height: `${height}px` }} key={index} />
        ))}
      </div>
      {typeof duration === 'number' && <div className="discord-voice-duration">{formatDuration(duration)}</div>}
      <audio controls preload="none" src={src} />
    </div>
  );
}
