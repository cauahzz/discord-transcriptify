import type { TimestampStyle } from 'discord-message-markdown';

/**
 * The styles of the markdown, and three of the client. `message` is beside a name, where today is only the hour,
 * `calendar`, as under an embed, says that it is today, and `month` is when a server was made.
 */
export type DateStyle = TimestampStyle | 'message' | 'calendar' | 'month';

/**
 * A date as the client writes it. `browserScript` puts the source of this function in a page, so it can only use what
 * is inside it.
 */
export function formatTimestamp(
  timestamp: number,
  format: DateStyle = 'f',
  locale?: string,
  timeZone?: string
): string {
  const date = new Date(timestamp * 1000);
  const styles: Record<string, Intl.DateTimeFormatOptions> = {
    t: { timeStyle: 'short' },
    T: { timeStyle: 'medium' },
    d: { dateStyle: 'short' },
    D: { dateStyle: 'long' },
    f: { dateStyle: 'long', timeStyle: 'short' },
    F: { dateStyle: 'full', timeStyle: 'short' },
    s: { dateStyle: 'short', timeStyle: 'short' },
    S: { dateStyle: 'short', timeStyle: 'medium' },
    month: { month: 'short', year: 'numeric' },
  };

  const relative = (language?: string) => {
    const seconds = timestamp - Date.now() / 1000;
    const distance = Math.abs(seconds);
    const days = distance / 86400;
    // where the client goes from one unit to the next
    const [amount, unit]: [number, Intl.RelativeTimeFormatUnit] =
      distance < 45
        ? [Math.round(distance), 'second']
        : distance < 2700
          ? [Math.max(1, Math.round(distance / 60)), 'minute']
          : distance < 79200
            ? [Math.max(1, Math.round(distance / 3600)), 'hour']
            : days < 26
              ? [Math.max(1, Math.round(days)), 'day']
              : days < 320
                ? [Math.max(1, Math.round(days / 30.44)), 'month']
                : [Math.max(1, Math.round(days / 365.25)), 'year'];
    const formatter = new Intl.RelativeTimeFormat(language, { numeric: 'always' });
    const words: Record<string, { one: Record<string, string>; past: string; future: string }> = {
      en: {
        one: {
          second: 'a few seconds',
          minute: 'a minute',
          hour: 'an hour',
          day: 'a day',
          month: 'a month',
          year: 'a year',
        },
        past: '% ago',
        future: 'in %',
      },
      pt: {
        one: {
          second: 'poucos segundos',
          minute: 'um minuto',
          hour: 'uma hora',
          day: 'um dia',
          month: 'um mês',
          year: 'um ano',
        },
        past: 'há %',
        future: 'em %',
      },
    };
    const known = words[formatter.resolvedOptions().locale.slice(0, 2)];
    // the client says "a month ago", and the browser only knows "1 month ago" and "last month"
    if (known && (unit === 'second' || amount === 1)) {
      return (seconds < 0 ? known.past : known.future).replace('%', known.one[unit]);
    }
    return formatter.format(seconds < 0 ? -amount : amount, unit);
  };

  const absolute = (options: Intl.DateTimeFormatOptions, day: Date, language?: string, zone?: string) =>
    new Intl.DateTimeFormat(language, { ...options, timeZone: zone }).format(day);

  // the last two days by their name, and any other by its date
  const sent = (language?: string, zone?: string) => {
    const dayOf = (day: Date) => absolute(styles.d, day, language, zone);
    const daysAgo = [0, 1].find((days) => dayOf(new Date(Date.now() - days * 86400000)) === dayOf(date));
    if (daysAgo === undefined) return absolute(styles.s, date, language, zone);
    if (daysAgo === 0 && format === 'message') return absolute(styles.t, date, language, zone);
    const formatter = new Intl.RelativeTimeFormat(language, { numeric: 'auto' });
    const day = formatter.format(-daysAgo, 'day');
    const between: Record<string, string> = { en: ' at ', pt: ' às ' };
    return (
      day.charAt(0).toUpperCase() +
      day.slice(1) +
      (between[formatter.resolvedOptions().locale.slice(0, 2)] ?? ' ') +
      absolute(styles.t, date, language, zone)
    );
  };

  const write = (language?: string, zone?: string) => {
    if (format === 'R') return relative(language);
    if (format === 'message' || format === 'calendar') return sent(language, zone);
    return absolute(styles[format] ?? styles.f, date, language, zone);
  };

  if (Number.isNaN(date.getTime())) return String(timestamp);
  try {
    return write(locale, timeZone);
  } catch {
    // a language or a time zone that does not exist
    return write();
  }
}
