import { isObject, type JsonObject } from './document.js';
import { KIND_OF_TYPE } from './schema.js';

// the API gives each of these names the same type wherever it is
const TEXTS = new Set([
  ...['content', 'title', 'description', 'name', 'value', 'label', 'placeholder', 'text', 'custom_id', 'sku_id'],
  ...['url', 'proxy_url', 'icon_url', 'proxy_icon_url'],
]);
const OBJECTS = new Set([
  ...['author', 'footer', 'provider', 'image', 'thumbnail', 'video', 'media', 'file', 'emoji', 'accessory'],
  ...['poll', 'question', 'poll_media', 'results'],
]);
const LISTS = new Set([
  ...['embeds', 'fields', 'components', 'items', 'options', 'default_values'],
  ...['sticker_items', 'answers', 'answer_counts'],
]);
const COMPONENT_PLACES = new Set(['components', 'accessory']);

/**
 * The JSON with every known part of the type it should have, since a page that draws an object as a text stops working.
 * A number becomes a text where one goes, and what fits nowhere is left out: Discord would refuse the message for it.
 */
export function withKnownTypes(json: JsonObject): JsonObject {
  return Object.fromEntries(
    Object.entries(json).flatMap(([name, value]) => {
      const read = readValue(name, value);
      return read === undefined ? [] : [[name, read]];
    })
  );
}

function readValue(name: string, value: unknown): unknown {
  if (value === null) return value;
  if (TEXTS.has(name)) {
    if (typeof value === 'string') return value;
    return typeof value === 'number' || typeof value === 'boolean' ? String(value) : undefined;
  }
  if (name === 'count') return typeof value === 'number' ? value : undefined;
  // what a component of a new kind has under these names may be something else
  const read = (inner: JsonObject) =>
    COMPONENT_PLACES.has(name) && !KIND_OF_TYPE[Number(inner.type)] ? inner : withKnownTypes(inner);
  if (OBJECTS.has(name)) return isObject(value) ? read(value) : undefined;
  if (name === 'groups') return listOf(value)?.map(readGroup);
  if (LISTS.has(name)) return listOf(value)?.map(read);
  return value;
}

const listOf = (value: unknown) => (Array.isArray(value) ? value.filter(isObject) : undefined);

/** The actions of a menu, which are read as such even without the number of their type. */
function readGroup(group: JsonObject): JsonObject {
  const read = withKnownTypes(group);
  return { ...read, ...('components' in read && { components: listOf(group.components)?.map(withKnownTypes) ?? [] }) };
}

/** Whether it has more levels than the limit, without going any further down than that. */
export function isDeeperThan(value: unknown, limit: number): boolean {
  if (typeof value !== 'object' || value === null) return false;
  return limit === 0 || Object.values(value).some((inner) => isDeeperThan(inner, limit - 1));
}
