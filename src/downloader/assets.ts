import type { APIMessage } from 'discord.js';
import type { ResolveImageCallback } from './images';
import { resolveImageUrl } from '../utils/resolveImage';

/**
 * A quoted url of an image Discord hosts for a user, server, role or emoji, as
 * an attribute or a profile field holds it. Message text cannot match: React
 * and `serializeForScript` escape the quotes and brackets in it.
 */
const ASSET_URL =
  /(?:([\w-]+)="|":")(https:\/\/cdn\.discordapp\.com\/(?:avatars|embed\/avatars|guilds|icons|channel-icons|app-icons|role-icons|guild-tag-badges|discovery-splashes|emojis)\/[\w./-]+(?:\?(?:[\w=-]|&amp;|\\u0026|&)*)?)"/g;

const ICON_LINK = /<link\b[^>]*\brel="icon"[^>]*>/;

/** What may go inside the `url()` of a style element; a content type comes from a server. */
const EMBEDDED_IMAGE = /^data:image\/[\w.+-]+;base64,[\w+/=]+$/;

/** Pixels asked for when the page names no size: the power of two above an emoji drawn at 48 on a dense screen. */
const DEFAULT_SIZE = 128;

type Asset = {
  /** every url the page uses for this image; they only differ in their query */
  urls: Set<string>;
  size: number;
};

function findAssets(html: string) {
  const assets = new Map<string, Asset>();
  for (const [, attribute, written] of html.matchAll(ASSET_URL)) {
    // a link to an image is not an image; the favicon is the one href that is, and is added below
    if (attribute !== 'href') addAsset(assets, written);
  }
  const icon = iconUrl(html);
  if (icon) addAsset(assets, icon.written);
  return assets;
}

function iconUrl(html: string) {
  const link = ICON_LINK.exec(html);
  if (!link) return null;
  for (const match of link[0].matchAll(ASSET_URL)) {
    if (match[1] === 'href') return { written: match[2], at: link.index + match.index + 'href="'.length };
  }
  return null;
}

function unescapeUrl(written: string) {
  return written.replace(/&amp;|\\u0026/g, '&');
}

function addAsset(assets: Map<string, Asset>, written: string) {
  const url = unescapeUrl(written);
  const { pathname, searchParams } = new URL(url);
  const asset = assets.get(pathname) ?? { urls: new Set<string>(), size: 0 };
  asset.urls.add(url);
  asset.size = Math.max(asset.size, Number(searchParams.get('size')) || DEFAULT_SIZE);
  assets.set(pathname, asset);
}

/**
 * Embeds the avatars, custom emoji, icons and badges of a rendered page.
 *
 * These repeat far more than attachments do, so instead of a copy in every
 * `src`, each image is written once, in a style rule that replaces the content
 * of every `<img>` with its url. The urls stay in the page, so the components
 * and scripts that read them keep working, and an image that could not be
 * downloaded still loads from Discord.
 */
export async function embedAssets(page: Buffer, resolveImageSrc: ResolveImageCallback): Promise<Buffer> {
  // one character per byte, so a position in the string is a position in the page
  const html = page.toString('latin1');
  const head = html.indexOf('</head>');
  if (head === -1) return page;

  const embedded = new Map<string, string>();
  const rules = await Promise.all(
    Array.from(findAssets(html), async ([pathname, { urls, size }]) => {
      const source = new URL([...urls][0]);
      source.searchParams.set('size', String(size));
      // these images belong to no message
      const image = await resolveImageUrl(source.href, resolveImageSrc, {} as APIMessage);
      if (!image || !EMBEDDED_IMAGE.test(image)) return '';

      embedded.set(pathname, image);
      const images = Array.from(urls, (url) => `img[src="${url}"]`).join(',');
      // once its url is dead, an inline image is laid out like its alt text and ignores the width and height
      // of the page's styles, so it cannot stay inline; `:where` lets any other rule still set its display
      return `:where(${images}){content:url("${image}");display:inline-block}`;
    })
  );
  if (embedded.size === 0) return page;

  // a style rule does not reach the favicon, so its link takes the image itself
  const icon = iconUrl(html);
  const iconImage = icon && embedded.get(new URL(unescapeUrl(icon.written)).pathname);
  const style = Buffer.from(`<style>${rules.join('')}</style>`);
  if (!icon || !iconImage || icon.at > head) return Buffer.concat([page.subarray(0, head), style, page.subarray(head)]);

  return Buffer.concat([
    page.subarray(0, icon.at),
    Buffer.from(iconImage),
    page.subarray(icon.at + icon.written.length, head),
    style,
    page.subarray(head),
  ]);
}
