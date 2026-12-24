import { formatTimestamp } from './formatTimestamp.js';
import { alignMenu } from './useMenu.js';

/**
 * A script for a page made only on the server, where no React answers to the reader: it reveals the spoilers
 * and writes the dates in the language and the time zone of the browser. A page that is hydrated does not need it.
 */
export const browserScript = `(() => {
  const format = ${formatTimestamp.toString()};
  // a spoiler without a role is in a copy of the message, where a click belongs to the card around it
  const HIDDEN = 'dmsg-spoiler--hidden';

  const reveal = (event) => {
    const spoiler = event.target instanceof Element ? event.target.closest('.' + HIDDEN + '[role]') : null;
    if (!spoiler) return;
    event.preventDefault();
    event.stopPropagation();
    spoiler.classList.remove(HIDDEN);
    ['role', 'tabindex', 'aria-label', 'aria-expanded', 'data-label'].forEach((name) => spoiler.removeAttribute(name));
  };
  document.addEventListener('click', reveal, true);
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') reveal(event);
  }, true);

  const writeTimes = (selector) =>
    document.querySelectorAll(selector).forEach((time) => {
      const seconds = Date.parse(time.getAttribute('datetime')) / 1000;
      if (Number.isNaN(seconds)) return;
      const locale = time.getAttribute('data-dmsg-locale') || (window.$discordLabels || {}).locale;
      const zone = time.getAttribute('data-dmsg-zone') || undefined;
      time.textContent = format(seconds, time.getAttribute('data-dmsg-format'), locale, zone);
      if (time.hasAttribute('title')) time.setAttribute('title', format(seconds, 'F', locale, zone));
    });
  const start = () => {
    writeTimes('[data-dmsg-format]');
    if (document.querySelector('[data-dmsg-format="R"]')) {
      setInterval(() => writeTimes('[data-dmsg-format="R"]'), 30000);
    }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();`;

/**
 * Closes an open menu on a click elsewhere or on Escape, as the client does, and keeps its list inside the page. For
 * any page, hydrated or not.
 */
export const menuScript = `(() => {
  const MENU = 'details.dmsg-select, details.dmsg-overflow';
  const OPEN = 'details.dmsg-select[open], details.dmsg-overflow[open]';
  const align = ${alignMenu.toString()};
  const closeMenus = (except) =>
    document.querySelectorAll(OPEN).forEach((menu) => {
      if (menu !== except) menu.removeAttribute('open');
    });
  document.addEventListener('click', (event) => {
    closeMenus(event.target instanceof Element ? event.target.closest(MENU) : null);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !document.querySelector(OPEN)) return;
    event.preventDefault();
    closeMenus(null);
  });
  // this event stays in its element, so it is only seen on the way there
  document.addEventListener('toggle', (event) => {
    if (event.target instanceof Element && event.target.matches(MENU)) align(event.target);
  }, true);
})();`;
