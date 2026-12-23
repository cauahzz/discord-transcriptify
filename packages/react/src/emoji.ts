// the emoji the client draws, at a version that never changes on the CDN
const EMOJI_IMAGES = 'https://cdn.jsdelivr.net/gh/jdecked/twemoji@17.0.3/assets/svg';

// a character that is text by itself, with neither the selector nor the skin tone that makes it an emoji
const UNSELECTED = /(?!\p{Emoji_Presentation})\p{Emoji}(?![\uFE0F\p{Emoji_Modifier}])/gu;

const JOINER = '\u200D';
const EYE = '\u{1F441}';

export type EmojiSource = { id?: string | null; name?: string | null; animated?: boolean | null };

/** The address of the image of an emoji, custom or not, as it comes in the JSON of the API. */
export function emojiUrl({ id, name, animated }: EmojiSource): string {
  if (id) return `https://cdn.discordapp.com/emojis/${id}.${animated ? 'gif' : 'png'}`;

  const characters = name ?? '';
  // the files of joined emoji keep the variation selectors in their names, except for the eye in a speech bubble
  const keepsSelectors = characters.includes(JOINER) && !characters.startsWith(EYE);
  const written = keepsSelectors ? characters.replace(UNSELECTED, '$&\uFE0F') : characters.replace(/\uFE0F/g, '');
  const codePoints = Array.from(written, (character) => character.codePointAt(0)!.toString(16));
  return `${EMOJI_IMAGES}/${codePoints.join('-')}.svg`;
}
