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
  // A component draws itself again around what a copy of it already shows. The copy of a message is made of
  // elements the components do not know, and the rules that name a component are repeated for them once.
  const STILL = 'still-';
  let styled = false;
  const styleCopies = () => {
    if (styled) return;
    styled = true;
    const COMPONENT = /(^|[\s>+~,(])(discord-)/g;
    const rewrite = (rules) =>
      Array.from(rules)
        .map((rule) => {
          if (rule.selectorText) {
            const selector = rule.selectorText.replace(COMPONENT, '$1' + STILL + '$2');
            return selector === rule.selectorText ? '' : selector + '{' + rule.style.cssText + '}';
          }
          const nested = rule.media ? rewrite(rule.cssRules) : '';
          return nested && '@media ' + rule.media.mediaText + '{' + nested + '}';
        })
        .join('');
    const style = document.createElement('style');
    style.textContent = Array.from(document.styleSheets || [])
      .map((sheet) => {
        try {
          return rewrite(sheet.cssRules);
        } catch {
          return '';
        }
      })
      .join('');
    document.head.appendChild(style);
  };

  const LEFT_OUT = 'script, style, discord-thread, .discord-message-actions, .discord-thread-messages, .discord-thread-preview-container';
  const copy = (node) => {
    const name = node.localName || node.tagName.toLowerCase();
    const component = name.startsWith('discord-');
    const drawing = Boolean(node.closest('svg'));
    const result = drawing
      ? document.createElementNS(node.namespaceURI, name)
      : document.createElement(component ? STILL + name : name);
    Array.from(node.attributes).forEach((attribute) => {
      // what a component was given, such as an image as text, is already drawn inside it
      if (component && !/^(class|style|title|role|hidden)$/.test(attribute.name)) return;
      // clicking a card goes to its message, not to the ones it answers or names
      if (!drawing && /^(id|slot|autoplay|for|data-goto|data-open-pins)$/.test(attribute.name)) return;
      result.setAttribute(attribute.name, attribute.value);
    });
    // a link must not take the reader away from the page and the results in it
    if (name === 'a' && node.hasAttribute('href')) result.setAttribute('target', '_blank');
    if (/^(button|input|summary|audio|video|select)$/.test(name)) result.setAttribute('tabindex', '-1');
    node.childNodes.forEach((child) => {
      if (child.nodeType === 3) result.appendChild(document.createTextNode(child.data ?? child.textContent));
      else if (child.nodeType === 1 && !child.matches(LEFT_OUT)) result.appendChild(copy(child));
    });
    return result;
  };

  /** a message in a card; the name is of its author, for who only hears the button */
  const card = (message, name) => {
    styleCopies();
    const result = document.createElement('div');
    result.className = 'discord-transcript-result';
    const list = document.createElement(STILL + 'discord-messages');
    list.className = 'discord-messages hydrated';
    const still = copy(message);
    ['discord-message-continuation', 'discord-message-has-thread', 'is-jumped'].forEach((state) => still.classList.remove(state));
    list.appendChild(still);
    result.appendChild(list);
    const jump = document.createElement('button');
    jump.className = 'discord-transcript-result-jump';
    jump.setAttribute('type', 'button');
    jump.setAttribute('aria-label', 'Jump to message' + (name ? ' from ' + name : ''));
    jump.textContent = 'Jump';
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
