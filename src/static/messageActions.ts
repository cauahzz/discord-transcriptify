/**
 * The bar over the message under the pointer. The client has it for a longer
 * list of actions; what is left for a transcript is what it can copy, and those
 * three are buttons here, as they are in the client while Shift is held.
 */
export const enableMessageActions = String.raw`
(() => {
  const t = window.__transcript;
  const MESSAGE = 'discord-message, discord-system-message';
  const COPIED_FOR = 1500;
  // what is inside the text of a message in the page without being part of it
  const NOT_TEXT = [
    'script, style, svg, button, details, audio, video',
    'discord-embed, discord-attachment, discord-attachments, discord-reactions, discord-invite',
    '.discord-attachment-gallery, .discord-media-gallery, .discord-invite, .discord-poll',
    '.discord-message-edited, .discord-forwarded-label, .discord-forwarded-meta',
  ].join(',');
  const BLOCK = /^(div|p|ul|ol|li|pre|blockquote|discord-quote|discord-code-block)$/;

  const GLYPHS = {
    text: ['M3 16a1 1 0 0 1-1-1v-5a8 8 0 0 1 8-8h5a1 1 0 0 1 1 1v.5a.5.5 0 0 1-.5.5H10a6 6 0 0 0-6 6v5.5a.5.5 0 0 1-.5.5H3Z', 'M6 18a4 4 0 0 0 4 4h8a4 4 0 0 0 4-4v-4h-3a5 5 0 0 1-5-5V6h-4a4 4 0 0 0-4 4v8Z', 'M21.73 12a3 3 0 0 0-.6-.88l-4.25-4.24a3 3 0 0 0-.88-.61V9a3 3 0 0 0 3 3h2.73Z'],
    link: ['M16.32 14.72a1 1 0 0 1 0-1.41l2.51-2.51a3.98 3.98 0 0 0-5.62-5.63l-2.52 2.51a1 1 0 0 1-1.41-1.41l2.52-2.52a5.98 5.98 0 0 1 8.45 8.46l-2.52 2.51a1 1 0 0 1-1.41 0ZM7.68 9.29a1 1 0 0 1 0 1.41l-2.52 2.51a3.98 3.98 0 1 0 5.63 5.63l2.51-2.52a1 1 0 0 1 1.42 1.42l-2.52 2.51a5.98 5.98 0 0 1-8.45-8.45l2.51-2.51a1 1 0 0 1 1.42 0Z', 'M14.7 10.7a1 1 0 0 0-1.4-1.4l-4 4a1 1 0 1 0 1.4 1.4l4-4Z'],
    id: ['M5 2a3 3 0 0 0-3 3v14a3 3 0 0 0 3 3h14a3 3 0 0 0 3-3V5a3 3 0 0 0-3-3H5Zm1.5 5.5h2v9h-2v-9Zm4 0h3.1c2.6 0 4.4 1.7 4.4 4.5s-1.8 4.5-4.4 4.5h-3.1v-9Zm2 1.7v5.6h1c1.5 0 2.4-1 2.4-2.8s-.9-2.8-2.4-2.8h-1Z'],
    done: ['M21.7 5.3a1 1 0 0 1 0 1.4l-12 12a1 1 0 0 1-1.4 0l-6-6a1 1 0 1 1 1.4-1.4L9 16.58l11.3-11.3a1 1 0 0 1 1.4 0Z'],
  };
  const LABELS = { text: 'Copy Text', link: 'Copy Message Link', id: 'Copy Message ID' };
  const glyph = (name) =>
    '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">' +
    GLYPHS[name].map((d) => '<path fill="currentColor" fill-rule="evenodd" d="' + d + '"/>').join('') +
    '</svg>';

  const bar = document.createElement('div');
  bar.className = 'discord-message-actions';
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', 'Message Actions');

  let current = null;
  let timer = 0;

  /** what is written in a message, with the emoji and the breaks its elements stand for */
  const textOf = (root) => {
    let text = '';
    const breakLine = () => {
      if (text && !text.endsWith('\n')) text += '\n';
    };
    const walk = (node) => {
      if (node.nodeType === 3) {
        text += node.data ?? node.textContent;
        return;
      }
      if (node.nodeType !== 1 || node.matches(NOT_TEXT)) return;
      const name = node.localName || node.tagName.toLowerCase();
      if (name === 'br') {
        text += '\n';
        return;
      }
      if (name === 'discord-custom-emoji') {
        const emoji = node.getAttribute('name') || '';
        text += /^\w+$/.test(emoji) ? ':' + emoji + ':' : emoji;
        return;
      }
      const block = BLOCK.test(name) || (node.style && node.style.display === 'block');
      if (block) breakLine();
      if (name === 'li') {
        const list = node.parentElement;
        const place = Array.from(list.children).indexOf(node);
        text += list.matches('ol') ? Number(list.getAttribute('start') || 1) + place + '. ' : '- ';
      }
      // the mark of a channel is drawn, not written
      if (name === 'discord-mention' && node.querySelector('svg')) text += '#';
      const before = text.length;
      node.childNodes.forEach(walk);
      if (name === 'a') {
        const address = node.getAttribute('href') || '';
        const shown = text.slice(before);
        // a link that says something else would lose where it goes
        if (address && !address.includes(shown.replace(/\/$/, ''))) text += ' (' + address + ')';
      }
      if (block) breakLine();
    };
    root.childNodes.forEach(walk);
    return text.trim();
  };

  const contentOf = (message) => {
    const body = Array.from(message.querySelectorAll('.discord-message-body > .discord-message-markup')).find(
      (node) => node.closest(MESSAGE) === message
    );
    return body ? textOf(body) : '';
  };

  const idOf = (message) => message.id.slice(2);
  const linkOf = (message) => {
    const header = document.querySelector('[data-channel-url]');
    const base = header ? header.getAttribute('data-channel-url') : '';
    // a thread is a channel of its own; the panel that shows it has its id while the messages are in it
    const thread = message.closest('[data-thread-id]');
    return (thread ? base.replace(/[^/]*$/, thread.getAttribute('data-thread-id')) : base) + '/' + idOf(message);
  };
  const VALUES = { text: contentOf, link: linkOf, id: idOf };

  const label = (button, text, icon) => {
    button.setAttribute('aria-label', text);
    button.setAttribute('title', text);
    button.innerHTML = glyph(icon);
  };
  const draw = () => {
    clearTimeout(timer);
    bar.innerHTML = '';
    ['text', 'link', 'id'].forEach((action) => {
      if (action === 'text' && !contentOf(current)) return;
      const button = document.createElement('button');
      button.setAttribute('type', 'button');
      button.setAttribute('data-copy-action', action);
      label(button, LABELS[action], action);
      bar.appendChild(button);
    });
  };

  const hide = () => {
    clearTimeout(timer);
    bar.remove();
    current = null;
  };

  t.onReady(() => {
    document.addEventListener('mouseover', (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const message = target.closest(MESSAGE);
      // a message the page was given without an id has nothing to copy a link to
      if (!message || !/^m-\d+$/.test(message.id)) {
        if (current) hide();
        return;
      }
      if (message === current) return;
      current = message;
      draw();
      message.appendChild(bar);
    });
    document.documentElement.addEventListener('mouseleave', hide);

    bar.addEventListener('click', (event) => {
      event.stopPropagation();
      const button = event.target.closest('[data-copy-action]');
      if (!button || !current) return;
      const action = button.getAttribute('data-copy-action');
      t.copyText(VALUES[action](current));
      clearTimeout(timer);
      bar.querySelectorAll('.is-copied').forEach((other) => {
        other.classList.remove('is-copied');
        const name = other.getAttribute('data-copy-action');
        label(other, LABELS[name], name);
      });
      button.classList.add('is-copied');
      label(button, 'Copied', 'done');
      timer = setTimeout(() => {
        button.classList.remove('is-copied');
        label(button, LABELS[action], action);
      }, COPIED_FOR);
    });
  });
})();
`;
