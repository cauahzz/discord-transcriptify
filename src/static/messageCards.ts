/** The marks of a channel and of a thread, wherever a place is named. */
export const GLYPH_CHANNEL =
  'M10.99 3.16A1 1 0 1 0 9 2.84L8.15 8H4a1 1 0 0 0 0 2h3.82l-.67 4H3a1 1 0 1 0 0 2h3.82l-.8 4.84a1 1 0 0 0 1.97.32L8.85 16h4.97l-.8 4.84a1 1 0 0 0 1.97.32l.86-5.16H20a1 1 0 1 0 0-2h-3.82l.67-4H21a1 1 0 1 0 0-2h-3.82l.8-4.84a1 1 0 1 0-1.97-.32L15.15 8h-4.97l.8-4.84ZM14.15 14l.67-4H9.85l-.67 4h4.97Z';
export const GLYPH_THREAD =
  'M12 2.81a1 1 0 0 1 0-1.41l.36-.36a1 1 0 0 1 1.41 0l9.2 9.2a1 1 0 0 1 0 1.4l-.7.7a1 1 0 0 1-1.3.13l-9.54-6.72a1 1 0 0 1-.08-1.58l1-1L12 2.8ZM12 21.2a1 1 0 0 1 0 1.41l-.35.35a1 1 0 0 1-1.41 0l-9.2-9.19a1 1 0 0 1 0-1.41l.7-.7a1 1 0 0 1 1.3-.12l9.54 6.72a1 1 0 0 1 .07 1.58l-1 1 .35.36ZM15.66 16.8a1 1 0 0 1-1.38.28l-8.49-5.66A1 1 0 1 1 6.9 9.76l8.49 5.65a1 1 0 0 1 .27 1.39ZM17.1 14.25a1 1 0 1 0 1.11-1.66L9.73 6.93a1 1 0 0 0-1.11 1.66l8.49 5.66Z';

/**
 * Messages shown a second time in a panel, as the results of a search and the
 * pinned messages are: a whole message in a card that leads to the original.
 * Part of the prelude, which hands `card`, `cards` and `place` to the features.
 */
export const messageCards = String.raw`
  const LEFT_OUT =
    'script, style, audio, .dmsg-thread, .discord-message-actions, .discord-thread-messages, .discord-voice-play-button, .discord-audio-player';
  // clicking a card goes to its message, not to the ones it answers or names
  const LINKS_ELSEWHERE = ['id', 'autoplay', 'for', 'data-goto', 'data-open-pins'];
  // a spoiler in it stays hidden, and is not a button
  const ANSWERS_BY = ['role', 'tabindex', 'aria-label', 'aria-expanded'];
  // with these, the scripts would count the copy as another message of the page
  const COUNTED_BY = ['data-author-id', 'data-author-name', 'data-timestamp', 'data-pinned'];
  const copy = (message) => {
    const result = message.cloneNode(true);
    result.querySelectorAll(LEFT_OUT).forEach((node) => node.remove());
    [result].concat(Array.from(result.querySelectorAll('*'))).forEach((node) => {
      // what is drawn in an image may be made of parts that name each other by id
      if (!node.closest('svg')) LINKS_ELSEWHERE.forEach((name) => node.removeAttribute(name));
      // a link must not take the reader away from the page and the results in it
      if (node.matches('a[href]')) node.setAttribute('target', '_blank');
      if (node.matches('button, input, summary, video, select')) node.setAttribute('tabindex', '-1');
    });
    result.querySelectorAll('.dmsg-spoiler--hidden').forEach((node) => ANSWERS_BY.forEach((name) => node.removeAttribute(name)));
    result.querySelectorAll('[data-user-id]').forEach((node) => node.removeAttribute('data-user-id'));
    COUNTED_BY.forEach((name) => result.removeAttribute(name));
    return result;
  };

  /** a message in a card; the name is of its author, for who only hears the button */
  const card = (message, name) => {
    const result = document.createElement('div');
    result.className = 'discord-transcript-result';
    const still = copy(message);
    ['dmsg-message--continuation', 'is-jumped'].forEach((state) => still.classList.remove(state));
    result.appendChild(still);
    const jump = document.createElement('button');
    jump.className = 'discord-transcript-result-jump';
    jump.setAttribute('type', 'button');
    jump.setAttribute('aria-label', name ? api.label('jumpToMessageFrom', { user: name }) : api.label('jumpToMessage'));
    jump.textContent = api.label('jump');
    result.appendChild(jump);
    return result;
  };

  /** the clicks and the arrow keys of the cards in an element */
  const cards = (container, jump) => {
    container.addEventListener('click', (event) => {
      // what a copy of a message would do is left to the message itself; only its links work here
      const target = event.target.closest('.discord-transcript-result');
      if (!target || event.target.closest('a[href]')) return;
      event.preventDefault();
      const selection = window.getSelection ? String(window.getSelection()) : '';
      if (!selection || event.target.closest('.discord-transcript-result-jump')) jump(target);
    });
    container.addEventListener('keydown', (event) => {
      const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
      const buttons = Array.from(container.querySelectorAll('.discord-transcript-result-jump'));
      const at = buttons.indexOf(event.target);
      if (!step || at < 0) return;
      event.preventDefault();
      if (buttons[at + step]) buttons[at + step].focus();
    });
  };

  /** the line above the cards of one channel or thread */
  const place = (name, inThread) => {
    const heading = document.createElement('div');
    heading.className = 'discord-transcript-results-place';
    heading.innerHTML =
      '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="' +
      (inThread ? '${GLYPH_THREAD}' : '${GLYPH_CHANNEL}') +
      '"/></svg><span></span>';
    heading.querySelector('span').textContent = name;
    return heading;
  };
`;
