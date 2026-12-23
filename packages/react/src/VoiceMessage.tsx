'use client';
import React from 'react';
import { mediaSource, useDiscord } from './context.js';
import { formatDuration, waveformBars } from './waveform.js';

export type VoiceMessageProps = {
  url: string;
  /** in base64, a byte for each sample, as the API gives it */
  waveform?: string | null;
  /** in seconds */
  duration?: number | null;
};

/** A recording. It keeps the controls of the browser, which need no script; a page may put its own in their place. */
export function VoiceMessage({ url, waveform, duration }: VoiceMessageProps) {
  const source = mediaSource(useDiscord().data, url);
  return (
    <div className="dmsg-voice">
      <div className="dmsg-voice-waveform" aria-hidden="true">
        {waveformBars(waveform, duration ?? 0).map((height, i) => (
          <div key={i} className="dmsg-voice-waveform-bar" style={{ height: `${height}px` }} />
        ))}
      </div>
      {typeof duration === 'number' && <div className="dmsg-voice-duration">{formatDuration(duration)}</div>}
      {source && <audio className="dmsg-voice-player" controls preload="none" src={source} />}
    </div>
  );
}
