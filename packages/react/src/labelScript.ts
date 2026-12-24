const forScript = (value: unknown) =>
  JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');

/**
 * A script for a page made only on the server, where the provider has `markLabels`: it writes the labels again in the
 * language of the browser.
 *
 * `languages` has the labels of each one by its tag, such as `pt` or `pt-BR`. A longer tag only needs what differs
 * from the shorter one, and what is missing comes from `en`, which the page is written in. With a `locale`, the page
 * is already in that language and nothing is written again.
 *
 * Other scripts of the page find the choice in `window.$discordLabels`: the `language`, the `locale` for dates, the
 * `labels`, and `write(name, values)`, which gives the text of one.
 */
export function labelScript(languages: Record<string, Record<string, string>>, locale?: string): string {
  const byTag = Object.fromEntries(Object.entries(languages).map(([tag, labels]) => [tag.toLowerCase(), labels]));
  return `(() => {
  const languages = ${forScript(byTag)};
  const fixed = ${forScript(locale ?? null)};

  const own = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
  const has = (tag) => own(languages, tag);
  const isValid = (tag) => {
    try {
      return Boolean(tag && Intl.getCanonicalLocales(tag).length);
    } catch {
      return false;
    }
  };
  // from the shortest: pt, pt-br
  const known = (tag) =>
    tag.toLowerCase().split('-').map((_, i, parts) => parts.slice(0, i + 1).join('-')).filter(has);
  const asked = (fixed ? [fixed] : navigator.languages && navigator.languages.length > 0 ? Array.from(navigator.languages) : [navigator.language]).filter(isValid);
  const chosen = known(asked.find((tag) => known(tag).length > 0) || 'en');
  const labels = Object.assign({}, languages.en, ...chosen.map((tag) => languages[tag]));
  const language = chosen[chosen.length - 1] || 'en';
  // the dates are in the first language of the reader, also when the labels are not in it
  const locale = asked[0];
  const shown = (value) => (typeof value === 'number' ? value.toLocaleString(locale) : String(value));
  const write = (name, values = {}) =>
    (labels[name] ?? name).replace(/\\{(\\w+)\\}/g, (whole, key) => (own(values, key) ? shown(values[key]) : whole));
  window.$discordLabels = { language, locale, labels, write };
  // in English for someone of another country, the numbers still change
  if (fixed || (language === 'en' && locale === 'en-US')) return;

  const start = () => {
    // from the inside out, since a value that is used twice is copied with the label in it
    Array.from(document.querySelectorAll('[data-dmsg-label]')).reverse().forEach((element) => {
      const text = labels[element.getAttribute('data-dmsg-label')];
      if (text === undefined) return;
      const slots = new Map();
      Array.from(element.children).forEach((child) => {
        const slot = child.getAttribute('data-dmsg-slot');
        if (slot === null) return;
        slots.set(slot, child);
        const number = child.getAttribute('data-dmsg-number');
        if (number !== null) child.textContent = shown(Number(number));
      });
      const parts = text.split(/\\{(\\w+)\\}/);
      // the English text may have been changed to one without a value that this language needs
      if (parts.some((part, i) => i % 2 === 1 && !slots.has(part))) return;
      while (element.firstChild) element.removeChild(element.firstChild);
      // what is in the braces is moved and not written again, since it may be a link or have a label of its own
      parts.forEach((part, i) => {
        if (i % 2 === 0) return element.appendChild(document.createTextNode(part));
        const slot = slots.get(part);
        element.appendChild(slot.parentNode ? slot.cloneNode(true) : slot);
      });
    });
    document.querySelectorAll('[data-dmsg-attributes]').forEach((element) => {
      Object.entries(JSON.parse(element.getAttribute('data-dmsg-attributes'))).forEach(([attribute, [name, values]]) =>
        element.setAttribute(attribute, write(name, values))
      );
    });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();`;
}
