import {
  countComponents,
  countKind,
  getPart,
  getText,
  isObject,
  walk,
  type JsonObject,
  type Piece,
} from './document.js';
import { isAllowed, type Allow } from './placement.js';
import {
  BUTTON_STYLES,
  COMPONENT_TYPES,
  MAX_EMBED_TEXT,
  MAX_LAYOUT_TEXT,
  MAX_PIECES,
  OPTION_LIMITS,
  SLOTS,
  TEXT_LIMITS,
  isComponent,
  type Kind,
} from './schema.js';

export type ProblemCode =
  | 'required'
  /** a button with neither a text nor an emoji */
  | 'labelOrEmoji'
  | 'tooLong'
  | 'badUrl'
  | 'badEmoji'
  | 'duplicateId'
  | 'duplicateValue'
  /** more or fewer than a menu lets someone choose */
  | 'badRange'
  /** more or fewer pieces, or options, than Discord takes there */
  | 'tooMany'
  | 'tooFew'
  | 'notHere'
  | 'mixedRow'
  /** a number, a date or a style that Discord could not read */
  | 'badValue'
  /** another piece has the same number in `id` */
  | 'duplicateNumber'
  | 'emptyMessage'
  | 'emptyEmbed'
  | 'emptyContainer'
  | 'tooManyPieces'
  | 'tooMuchText'
  | 'notAllowed'
  | 'tooManyOfKind'
  /** the file has to be sent with the message */
  | 'needsFile'
  /** it is kept as it came, and nobody checked it */
  | 'unknownPiece';

export type Problem = {
  key: string;
  /** the part of the piece it is about, such as `label` */
  part?: string;
  code: ProblemCode;
  limit?: number;
  /** how many there are of what the limit is about */
  count?: number;
  /** a note is not a reason for Discord to refuse the message */
  level: 'error' | 'note';
};

type Report = (piece: Piece, code: ProblemCode, more?: Partial<Problem>) => void;

/** What Discord would refuse in the message as it is, from top to bottom. */
export function findProblems(root: Piece, allow?: Allow): Problem[] {
  const problems: Problem[] = [];
  const report: Report = (piece, code, more) => problems.push({ key: piece.key, code, level: 'error', ...more });

  checkTotals(root, allow, report);
  const ids = new Set<string>();
  const numbers = new Set<number>();
  for (const piece of walk(root)) {
    checkSlots(piece, report);
    checkTexts(piece, report);
    if (!isRoot(piece) && piece.kind !== 'unknown' && !isAllowed(piece.kind, allow)) report(piece, 'notAllowed');
    CHECKS[piece.kind]?.(piece, report);

    const id = getText(piece, 'custom_id');
    if (id && needsId(piece)) {
      if (ids.has(id)) report(piece, 'duplicateId', { part: 'custom_id' });
      ids.add(id);
    }
    const number = Number(getPart(piece, 'id') ?? 0);
    // a zero is the same as none, and Discord gives it one
    if (isComponent(piece.kind) && number !== 0) {
      if (numbers.has(number)) report(piece, 'duplicateNumber', { part: 'id' });
      numbers.add(number);
    }
  }
  return problems;
}

const isRoot = ({ kind }: Piece) => kind === 'message' || kind === 'layout';

const styleOf = (button: Piece) => Number(getPart(button, 'style'));

function needsId(piece: Piece): boolean {
  if (piece.kind === 'select') return true;
  return piece.kind === 'button' && styleOf(piece) !== BUTTON_STYLES.link && styleOf(piece) !== BUTTON_STYLES.premium;
}

const isMissing = (piece: Piece, part: string) => getText(piece, part).trim() === '';

const MAX_COLOR = 0xffffff;

function checkColor(piece: Piece, part: string, report: Report) {
  const color = getPart(piece, part) ?? undefined;
  if (color === undefined || color === '') return;
  const value = typeof color === 'string' || typeof color === 'number' ? Number(color) : NaN;
  if (!(Number.isInteger(value) && value >= 0 && value <= MAX_COLOR)) report(piece, 'badValue', { part });
}

const EMBED_TEXTS = ['title', 'description', 'author.name', 'footer.text'];

/** What counts towards the texts of all embeds together. */
export function countEmbedText(root: Piece): number {
  let total = 0;
  for (const piece of walk(root)) {
    const parts = piece.kind === 'embed' ? EMBED_TEXTS : piece.kind === 'field' ? ['name', 'value'] : [];
    for (const part of parts) total += getText(piece, part).length;
  }
  return total;
}

/** What counts towards the texts of a message of Components V2. */
export function countLayoutText(root: Piece): number {
  let total = 0;
  for (const piece of walk(root)) if (piece.kind === 'text') total += getText(piece, 'content').length;
  return total;
}

function checkTotals(root: Piece, allow: Allow | undefined, report: Report) {
  if (root.kind === 'layout') {
    if (root.slots.components.length === 0) report(root, 'emptyMessage');
    const pieces = countComponents(root);
    if (pieces > MAX_PIECES) report(root, 'tooManyPieces', { limit: MAX_PIECES, count: pieces });
    const text = countLayoutText(root);
    if (text > MAX_LAYOUT_TEXT) report(root, 'tooMuchText', { limit: MAX_LAYOUT_TEXT, count: text });
  } else {
    const hasOther = ['poll', 'sticker_ids', 'attachments'].some((part) => {
      const value = getPart(root, part);
      return Array.isArray(value) ? value.length > 0 : isObject(value);
    });
    const { embeds, components } = root.slots;
    if (isMissing(root, 'content') && !embeds.length && !components.length && !hasOther) report(root, 'emptyMessage');
    const text = countEmbedText(root);
    if (text > MAX_EMBED_TEXT) report(root, 'tooMuchText', { limit: MAX_EMBED_TEXT, count: text });
    if (!isMissing(root, 'content') && !isAllowed('content', allow)) report(root, 'notAllowed', { part: 'content' });
  }

  for (const [kind, limit] of Object.entries(allow ?? {})) {
    if (typeof limit !== 'number' || kind === 'content') continue;
    const count = countKind(root, kind as Kind);
    if (count <= limit) continue;
    const pieces = [...walk(root)].filter((piece) => piece.kind === kind);
    report(pieces[limit], 'tooManyOfKind', { limit, count });
  }
}

/** Only what came in from outside can have its pieces in the wrong place. */
function checkSlots(piece: Piece, report: Report) {
  for (const [slot, pieces] of Object.entries(piece.slots)) {
    const { accepts, min, max } = SLOTS[piece.kind][slot];
    const count = pieces.length;
    if (count > max) report(piece, 'tooMany', { part: slot, limit: max, count });
    if (count < min) report(piece, 'tooFew', { part: slot, limit: min, count });
    for (const inner of pieces) if (inner.kind !== 'unknown' && !accepts.includes(inner.kind)) report(inner, 'notHere');
  }
}

function checkTexts(piece: Piece, report: Report) {
  for (const [part, limit] of Object.entries(TEXT_LIMITS[piece.kind] ?? {})) {
    const count = getText(piece, part).length;
    if (count > limit) report(piece, 'tooLong', { part, limit, count });
  }
}

const isWebUrl = (url: string) => /^https?:\/\/[^\s/]\S*$/i.test(url.trim());
const isFileUrl = (url: string) => /^attachment:\/\/\S+$/i.test(url.trim());

function checkUrl(piece: Piece, part: string, report: Report, takesFiles = false) {
  const url = getText(piece, part);
  if (url.trim() === '') return;
  if (takesFiles && isFileUrl(url)) report(piece, 'needsFile', { part, level: 'note' });
  else if (!isWebUrl(url)) report(piece, 'badUrl', { part });
}

function checkMedia(piece: Piece, report: Report) {
  if (isMissing(piece, 'media.url')) report(piece, 'required', { part: 'media.url' });
  checkUrl(piece, 'media.url', report, true);
}

const CHECKS: Partial<Record<Kind, (piece: Piece, report: Report) => void>> = {
  embed(piece, report) {
    const { fields } = piece.slots;
    const shown = [...EMBED_TEXTS, 'image.url', 'thumbnail.url', 'timestamp'];
    if (fields.length === 0 && shown.every((part) => isMissing(piece, part))) report(piece, 'emptyEmbed');
    // an author or a footer is only drawn with its text, and Discord asks for it
    for (const [text, ...rest] of [
      ['author.name', 'author.url', 'author.icon_url'],
      ['footer.text', 'footer.icon_url'],
    ]) {
      if (isMissing(piece, text) && rest.some((part) => !isMissing(piece, part)))
        report(piece, 'required', { part: text });
    }
    checkColor(piece, 'color', report);
    const date = getPart(piece, 'timestamp');
    if (date && Number.isNaN(Date.parse(String(date)))) report(piece, 'badValue', { part: 'timestamp' });
    checkUrl(piece, 'url', report);
    checkUrl(piece, 'author.url', report);
    for (const part of ['author.icon_url', 'footer.icon_url', 'image.url', 'thumbnail.url'])
      checkUrl(piece, part, report, true);
  },
  field(piece, report) {
    for (const part of ['name', 'value']) if (isMissing(piece, part)) report(piece, 'required', { part });
  },
  row(piece, report) {
    const menus = piece.slots.components.filter(({ kind }) => kind === 'select');
    if (menus.length > 0 && piece.slots.components.length > 1) report(piece, 'mixedRow');
  },
  button(piece, report) {
    const style = styleOf(piece);
    if (!(Object.values(BUTTON_STYLES) as number[]).includes(style)) report(piece, 'badValue', { part: 'style' });
    if (style === BUTTON_STYLES.premium) {
      if (isMissing(piece, 'sku_id')) report(piece, 'required', { part: 'sku_id' });
      return;
    }
    if (isMissing(piece, 'label') && !getPart(piece, 'emoji')) report(piece, 'labelOrEmoji', { part: 'label' });
    checkEmoji(piece, 'emoji', getPart(piece, 'emoji'), report);
    if (style === BUTTON_STYLES.link) {
      if (isMissing(piece, 'url')) report(piece, 'required', { part: 'url' });
      // a button may also open the app itself
      else if (!/^discord:\/\/\S+$/i.test(getText(piece, 'url'))) checkUrl(piece, 'url', report);
    } else if (isMissing(piece, 'custom_id')) report(piece, 'required', { part: 'custom_id' });
  },
  select(piece, report) {
    if (isMissing(piece, 'custom_id')) report(piece, 'required', { part: 'custom_id' });
    const isOwnList = getPart(piece, 'type') === COMPONENT_TYPES.stringSelect;
    const options = isOwnList ? optionsOf(piece) : [];
    if (isOwnList) checkOptions(piece, options, report);
    checkRange(piece, isOwnList ? options : undefined, report);
  },
  text(piece, report) {
    if (isMissing(piece, 'content')) report(piece, 'required', { part: 'content' });
  },
  thumbnail: checkMedia,
  media: checkMedia,
  file(piece, report) {
    const url = getText(piece, 'file.url');
    if (isFileUrl(url)) report(piece, 'needsFile', { part: 'file.url', level: 'note' });
    else report(piece, /^(attachment:\/\/)?\s*$/i.test(url) ? 'required' : 'badUrl', { part: 'file.url' });
  },
  container(piece, report) {
    checkColor(piece, 'accent_color', report);
    if (piece.slots.components.length === 0) report(piece, 'emptyContainer');
  },
  unknown(piece, report) {
    report(piece, 'unknownPiece', { level: 'note' });
  },
};

export function optionsOf(menu: Piece): JsonObject[] {
  const options = getPart(menu, 'options');
  return Array.isArray(options) ? options.map((option) => (isObject(option) ? option : {})) : [];
}

function checkEmoji(piece: Piece, part: string, emoji: unknown, report: Report) {
  if (emoji === undefined || emoji === null) return;
  const { id, name } = isObject(emoji) ? emoji : {};
  if (!id && !name) report(piece, 'badEmoji', { part });
  // the name of a custom emoji is a word, and without its id Discord does not know which one it is
  else if (!id && typeof name === 'string' && /^[\w:<>]+$/.test(name) && !/^[\d#*]\uFE0F?\u20E3$/.test(name))
    report(piece, 'badEmoji', { part });
}

function checkOptions(menu: Piece, options: JsonObject[], report: Report) {
  const { count } = OPTION_LIMITS;
  if (options.length === 0) report(menu, 'tooFew', { part: 'options', limit: 1, count: 0 });
  if (options.length > count) report(menu, 'tooMany', { part: 'options', limit: count, count: options.length });
  const values = new Set<unknown>();
  options.forEach((option, i) => {
    for (const name of ['label', 'value', 'description'] as const) {
      const text = option[name];
      const length = typeof text === 'string' ? text.trim().length : 0;
      const part = `options.${i}.${name}`;
      if (length === 0 && name !== 'description') report(menu, 'required', { part });
      if (length > OPTION_LIMITS[name]) report(menu, 'tooLong', { part, limit: OPTION_LIMITS[name], count: length });
    }
    checkEmoji(menu, `options.${i}.emoji`, option.emoji, report);
    if (option.value && values.has(option.value)) report(menu, 'duplicateValue', { part: `options.${i}.value` });
    values.add(option.value);
  });
}

function checkRange(menu: Piece, options: JsonObject[] | undefined, report: Report) {
  const min = Number(getPart(menu, 'min_values') ?? 1);
  const max = Number(getPart(menu, 'max_values') ?? 1);
  const most = Math.min(OPTION_LIMITS.count, options?.length || OPTION_LIMITS.count);
  if (!(min >= 0 && min <= max)) report(menu, 'badRange', { part: 'min_values' });
  if (!(max >= 1 && max <= most)) report(menu, 'badRange', { part: 'max_values', limit: most });
  const chosen = options?.filter((option) => option.default === true).length ?? 0;
  if (chosen > max) report(menu, 'badRange', { part: 'options', limit: max, count: chosen });
}
