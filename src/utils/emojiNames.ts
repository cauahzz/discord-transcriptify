import { EMOJI_NAMES } from '../static/emojiNames';

const TONES = ['light', 'medium_light', 'medium', 'medium_dark', 'dark'];
const TONED = /^(.+?)_(?:tone([1-5])|(light|medium_light|medium|medium_dark|dark)_skin_tone)$/;
const FIRST_TONE = 0x1f3fb;
const TAKES_TONE = /\p{Emoji_Modifier_Base}/u;
const PERSON = /[👨👩🧑]/u;

let emojis: Map<string, string> | undefined;

/** The emoji Discord calls by this name, such as "robot". */
export function emojiByName(name: string): string | undefined {
  // few transcripts ask for a name, so the table is only read once one does
  emojis ??= new Map(
    EMOJI_NAMES.trim()
      .split('\n')
      .flatMap((line) => {
        const [emoji, ...names] = line.split(' ');
        return names.map((each): [string, string] => [each, emoji]);
      })
  );

  const plain = emojis.get(name);
  if (plain) return plain;

  const [, base, number, word] = TONED.exec(name) ?? [];
  const tone = String.fromCodePoint(FIRST_TONE + (number ? Number(number) - 1 : TONES.indexOf(word)));
  // the first character takes the tone, and so does each other person of a couple
  const toned = [...(emojis.get(base) ?? '')].map((character, index) =>
    (index === 0 ? TAKES_TONE : PERSON).test(character) ? character + tone : character
  );

  // the tone stands where the request for the coloured form was
  return toned[0]?.endsWith(tone) ? toned.join('').replaceAll(`${tone}\uFE0F`, tone) : undefined;
}
