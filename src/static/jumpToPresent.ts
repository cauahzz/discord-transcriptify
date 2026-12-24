/**
 * The way back to the end of the conversation, in the words of the client. A
 * transcript opens at its start and is read from there, so the bar makes way
 * for who scrolls down and comes back for who goes up or was taken elsewhere.
 */
export const enableJumpToPresent = `
(() => {
  const t = window.__transcript;
  // how many pages from the end the messages are old, and how far a scroll goes before it has a direction
  const PAGES = 2;
  const TURN = 24;
  const SETTLE = 2000;

  const bar = document.createElement('div');
  bar.className = 'discord-transcript-present';
  bar.innerHTML =
    '<span>' + t.html('olderMessages') + '</span><button type="button">' + t.html('jumpToPresent') + '</button>';

  t.onReady(() => {
    const page = document.scrollingElement || document.documentElement;
    const messages = document.querySelector('.discord-transcript');
    if (!messages) return;
    messages.appendChild(bar);

    const left = () => page.scrollHeight - window.innerHeight - window.scrollY;
    let turned = window.scrollY;
    let down = false;
    const update = () => {
      const y = window.scrollY;
      if (Math.abs(y - turned) > TURN) {
        // a search or a pin goes a long way at once, which is not someone reading on
        down = y > turned && y - turned < window.innerHeight;
        turned = y;
      }
      bar.classList.toggle('is-open', !down && left() > PAGES * window.innerHeight);
    };

    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    // images that load make the page longer
    window.addEventListener('load', update);
    update();

    bar.querySelector('button').addEventListener('click', () => {
      const toEnd = () => window.scrollTo(0, page.scrollHeight);
      // the images near the end only load now and push it further down
      const stop = () => {
        document.removeEventListener('load', toEnd, true);
        ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach((type) => window.removeEventListener(type, stop));
      };
      document.addEventListener('load', toEnd, true);
      ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach((type) => window.addEventListener(type, stop, { passive: true }));
      setTimeout(stop, SETTLE);
      toEnd();
    });
  });
})();
`;
