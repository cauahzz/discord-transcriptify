// a bar for about every second, as many as the widest message of the client has room for
const MAX_BARS = 42;
const barCount = (seconds: number) => Math.max(1, Math.min(MAX_BARS, Math.round(6 + 0.966 * seconds) || 1));
const MIN_BAR_HEIGHT = 4;
const MAX_BAR_HEIGHT = 24;

function samplesOf(waveform: string | null | undefined): number[] {
  if (!waveform) return [];
  try {
    return Array.from(atob(waveform), (character) => character.charCodeAt(0));
  } catch {
    // not base64
    return [];
  }
}

/** The heights in pixels of the bars. A recording without a waveform has flat ones, and still reads as a recording. */
export function waveformBars(waveform: string | null | undefined, seconds: number): number[] {
  const count = barCount(seconds);
  const all = samplesOf(waveform);
  if (all.length === 0) return Array.from({ length: count }, () => MIN_BAR_HEIGHT);

  return Array.from({ length: count }, (_, index) => {
    const start = Math.floor((index * all.length) / count);
    const samples = all.slice(start, Math.max(start + 1, Math.floor(((index + 1) * all.length) / count)));
    const average = samples.reduce((sum, value) => sum + value, 0) / samples.length;
    return Math.max(MIN_BAR_HEIGHT, Math.round((average / 255) * MAX_BAR_HEIGHT));
  });
}

export function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.round(seconds) || 0);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}
