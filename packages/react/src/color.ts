/** A color of the API as CSS. Anything else, which JSON that someone wrote may have, is no color. */
export function hexColor(color: number | null | undefined): string | undefined {
  if (typeof color !== 'number' || !Number.isInteger(color) || color < 0 || color > 0xffffff) return undefined;
  return `#${color.toString(16).padStart(6, '0')}`;
}
