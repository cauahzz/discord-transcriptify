// the two letters of every flag, under their first one; other pairs are drawn as two letters
const FLAGS = Object.fromEntries(
  (
    'ACDEFGILMOQRSTUWXZ BABDEFGHIJLMNOQRSTVWYZ CACDFGHIKLMNOPQRUVWXYZ DEGJKMOZ EACEGHRSTU FIJKMOR ' +
    'GABDEFGHILMNPQRSTUWY HKMNRTU ICDELMNOQRST JEMOP KEGHIMNPRWYZ LABCIKRSTUVY MACDEFGHKLMNOPQRSTUVWXYZ ' +
    'NACEFGILOPRUZ OM PAEFGHKLMNRSTWY QA REOSUW SABCDEGHIJKLMNORSTVXYZ TACDFGHJKLMNORTVWZ UAGMNSYZ VACEGINU ' +
    'WFS XK YET ZAMW'
  )
    .split(' ')
    .map((letters) => [letters[0], letters.slice(1)])
);
const FLAG_LETTER = 0x1f1e6;

const KEYCAP = /[0-9#*]\uFE0F?\u20E3/y;
const FLAG = /([\u{1F1E6}-\u{1F1FF}])([\u{1F1E6}-\u{1F1FF}])?/uy;
// the flags of England, Scotland and Wales spell their region in tags
const TAGGED_FLAG = /\u{1F3F4}[\u{E0020}-\u{E007E}]+\u{E007F}/uy;

// characters that are text until a selector asks for the emoji
const TEXT_BY_DEFAULT = '[\\u00A9\\u00AE\\u2122\\u265F]\\uFE0F';
const TONED = '\\p{Emoji_Modifier_Base}\\p{Emoji_Modifier}';
// the last range is where Unicode puts new emoji, so one newer than the engine is still read
const PLAIN =
  '(?![\\u00A9\\u00AE\\u2122\\u265F])' +
  '(?:(?=\\p{Extended_Pictographic})\\p{Emoji}|\\p{Emoji_Modifier}|[\\u{1F6D8}\\u{1FA70}-\\u{1FAFF}])(?!\\uFE0E)\\uFE0F?';
const PART = `(?:${TEXT_BY_DEFAULT}|${TONED}|${PLAIN})`;
const PICTURE = new RegExp(`${PART}(?:\\u200D${PART})*`, 'uy');

function matchAt(expression: RegExp, source: string, at: number): RegExpExecArray | null {
  expression.lastIndex = at;
  return expression.exec(source);
}

function letterOf(symbol: string): string {
  return String.fromCharCode(symbol.codePointAt(0)! - FLAG_LETTER + 65);
}

/** The emoji of Unicode that starts at `at`, whole. */
export function matchEmoji(source: string, at: number): string | null {
  const code = source.charCodeAt(at);
  if (code < 0xa9) return matchAt(KEYCAP, source, at)?.[0] ?? null;

  const flag = matchAt(FLAG, source, at);
  if (flag) {
    const [pair, first, second] = flag;
    return second && FLAGS[letterOf(first)]?.includes(letterOf(second)) ? pair : first;
  }
  return (matchAt(TAGGED_FLAG, source, at) ?? matchAt(PICTURE, source, at))?.[0] ?? null;
}
