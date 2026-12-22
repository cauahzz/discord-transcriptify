/**
 * The search of the client: a box with filters as chips, suggestions while
 * typing, a results panel beside the messages and a dialog with every filter.
 * It reads the index `buildSearchIndex` leaves in the page for what a message
 * does not show, and the text from the messages themselves.
 */
export const enableMessageSearch = String.raw`
(() => {
  const t = window.__transcript;
  const PAGE_SIZE = 25;
  const HISTORY_SIZE = 5;
  const MAX_OPTIONS = 8;
  const MAX_PEOPLE = 3;
  const MESSAGES = 'discord-message, discord-system-message';
  const OPEN = 'is-open';
  const SPLIT = 'has-search-results';

  const GLYPHS = {
    search: ['M15.62 17.03a9 9 0 1 1 1.41-1.41l4.68 4.67a1 1 0 0 1-1.42 1.42l-4.67-4.68ZM17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z'],
    close: ['M17.3 18.7a1 1 0 0 0 1.4-1.4L13.42 12l5.3-5.3a1 1 0 0 0-1.42-1.4L12 10.58l-5.3-5.3a1 1 0 0 0-1.4 1.42L10.58 12l-5.3 5.3a1 1 0 1 0 1.42 1.4L12 13.42l5.3 5.3Z'],
    from: ['M12 10a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM11.53 11A9.53 9.53 0 0 0 2 20.53c0 .81.66 1.47 1.47 1.47h.22c.24 0 .44-.17.5-.4.29-1.12.84-2.17 1.32-2.91.14-.21.43-.1.4.15l-.26 2.61c-.02.3.2.55.5.55h11.7a.5.5 0 0 0 .5-.55l-.27-2.6c-.02-.26.27-.37.41-.16.48.74 1.03 1.8 1.32 2.9.06.24.26.41.5.41h.22c.81 0 1.47-.66 1.47-1.47A9.53 9.53 0 0 0 12.47 11h-.94Z'],
    in: ['M10.99 3.16A1 1 0 1 0 9 2.84L8.15 8H4a1 1 0 0 0 0 2h3.82l-.67 4H3a1 1 0 1 0 0 2h3.82l-.8 4.84a1 1 0 0 0 1.97.32L8.85 16h4.97l-.8 4.84a1 1 0 0 0 1.97.32l.86-5.16H20a1 1 0 1 0 0-2h-3.82l.67-4H21a1 1 0 1 0 0-2h-3.82l.8-4.84a1 1 0 1 0-1.97-.32L15.15 8h-4.97l.8-4.84ZM14.15 14l.67-4H9.85l-.67 4h4.97Z'],
    has: ['M10.57 4.01a6.97 6.97 0 0 1 9.86 0l.54.55a6.99 6.99 0 0 1 0 9.88l-7.26 7.27a1 1 0 0 1-1.42-1.42l7.27-7.26a4.99 4.99 0 0 0 0-7.06L19 5.43a4.97 4.97 0 0 0-7.02 0l-8.02 8.02a3.24 3.24 0 1 0 4.58 4.58l6.24-6.24a1.12 1.12 0 0 0-1.58-1.58l-3.5 3.5a1 1 0 0 1-1.42-1.42l3.5-3.5a3.12 3.12 0 1 1 4.42 4.42l-6.24 6.24a5.24 5.24 0 0 1-7.42-7.42l8.02-8.02Z'],
    mentions: ['M16.44 6.96c.29 0 .51.25.47.54l-.82 6.34c-.02.08-.03.2-.03.34 0 .71.28 1.07.85 1.07.49 0 .94-.21 1.36-.63.43-.42.77-1 1.02-1.72.26-.75.38-1.57.38-2.48 0-1.35-.29-2.54-.87-3.56a5.92 5.92 0 0 0-2.45-2.35 7.68 7.68 0 0 0-3.61-.83c-1.55 0-2.96.37-4.22 1.1a7.66 7.66 0 0 0-2.96 3.07 9.53 9.53 0 0 0-1.09 4.66c0 1.45.26 2.77.78 3.95a6.3 6.3 0 0 0 2.47 2.81 8.3 8.3 0 0 0 4.36 1.05 12.43 12.43 0 0 0 5.35-1.18.5.5 0 0 1 .7.24l.46 1.07c.1.22.02.47-.19.59-.77.43-1.69.77-2.75 1.02-1.23.3-2.48.44-3.76.44-2.18 0-4-.44-5.48-1.33a8.1 8.1 0 0 1-3.27-3.57 11.93 11.93 0 0 1-1.07-5.12c0-2.24.47-4.19 1.4-5.84a9.7 9.7 0 0 1 3.86-3.8c1.62-.9 3.4-1.34 5.36-1.34 1.8 0 3.4.37 4.8 1.12 1.4.72 2.5 1.76 3.28 3.1a8.86 8.86 0 0 1 1.16 4.56c0 1.36-.23 2.57-.7 3.64a5.81 5.81 0 0 1-1.92 2.47c-.82.58-1.76.87-2.81.87a2.4 2.4 0 0 1-1.6-.5c-.4-.35-.65-.78-.73-1.32-.3.55-.74 1-1.36 1.34a4.3 4.3 0 0 1-2.03.48A3.4 3.4 0 0 1 8 16C7.33 15.16 7 14 7 12.5c0-1.14.2-2.16.6-3.05.43-.89 1-1.57 1.73-2.06a4.3 4.3 0 0 1 4.27-.31c.47.29.82.68 1.07 1.16l.3-.95c.06-.2.25-.33.46-.33h1.02Zm-5.06 8.24c.8 0 1.45-.35 1.97-1.04.51-.7.77-1.6.77-2.7 0-.88-.18-1.56-.53-2.03a1.76 1.76 0 0 0-1.5-.73c-.8 0-1.45.35-1.97 1.04a4.28 4.28 0 0 0-.78 2.67c0 .9.17 1.58.51 2.06.36.49.87.73 1.53.73Z'],
    thread: ['M12 2.81a1 1 0 0 1 0-1.41l.36-.36a1 1 0 0 1 1.41 0l9.2 9.2a1 1 0 0 1 0 1.4l-.7.7a1 1 0 0 1-1.3.13l-9.54-6.72a1 1 0 0 1-.08-1.58l1-1L12 2.8ZM12 21.2a1 1 0 0 1 0 1.41l-.35.35a1 1 0 0 1-1.41 0l-9.2-9.19a1 1 0 0 1 0-1.41l.7-.7a1 1 0 0 1 1.3-.12l9.54 6.72a1 1 0 0 1 .07 1.58l-1 1 .35.36ZM15.66 16.8a1 1 0 0 1-1.38.28l-8.49-5.66A1 1 0 1 1 6.9 9.76l8.49 5.65a1 1 0 0 1 .27 1.39ZM17.1 14.25a1 1 0 1 0 1.11-1.66L9.73 6.93a1 1 0 0 0-1.11 1.66l8.49 5.66Z'],
    filters: ['M22 5a1 1 0 0 1-1 1h-8.2a2.5 2.5 0 1 1 0-2H21a1 1 0 0 1 1 1ZM6 5c0 .34.04.67.11 1H3a1 1 0 0 1 0-2h3.11A4.5 4.5 0 0 0 6 5ZM22 19a1 1 0 0 1-1 1h-8.2a2.5 2.5 0 1 1 0-2H21a1 1 0 0 1 1 1ZM6 19c0 .34.04.67.11 1H3a1 1 0 1 1 0-2h3.11A4.5 4.5 0 0 0 6 19ZM21 13a1 1 0 1 0 0-2h-3.2a2.5 2.5 0 1 0 0 2H21ZM11.11 13a4.5 4.5 0 0 1 0-2H3a1 1 0 1 0 0 2h8.11Z'],
    sort: ['M16.3 21.7a1 1 0 0 0 1.4 0l4-4a1 1 0 0 0-1.4-1.4L18 18.58V3a1 1 0 1 0-2 0v15.59l-2.3-2.3a1 1 0 0 0-1.4 1.42l4 4ZM6.3 2.3a1 1 0 0 1 1.4 0l4 4a1 1 0 0 1-1.4 1.4L8 5.42V21a1 1 0 1 1-2 0V5.41l-2.3 2.3a1 1 0 0 1-1.4-1.42l4-4Z'],
    trash: ['M14.25 1c.41 0 .75.34.75.75V3h5.25c.41 0 .75.34.75.75v.5c0 .41-.34.75-.75.75H3.75A.75.75 0 0 1 3 4.25v-.5c0-.41.34-.75.75-.75H9V1.75c0-.41.34-.75.75-.75h4.5Z', 'M5.06 7a1 1 0 0 0-1 1.06l.76 12.13a3 3 0 0 0 3 2.81h8.36a3 3 0 0 0 3-2.81l.75-12.13a1 1 0 0 0-1-1.06H5.07ZM11 12a1 1 0 1 0-2 0v6a1 1 0 1 0 2 0v-6Zm3-1a1 1 0 0 1 1 1v6a1 1 0 1 1-2 0v-6a1 1 0 0 1 1-1Z'],
    date: ['M7 1a1 1 0 0 1 1 1v1h8V2a1 1 0 1 1 2 0v1h1a3 3 0 0 1 3 3v13a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3h1V2a1 1 0 0 1 1-1Zm13 9H4v9a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-9Z'],
    chevron: ['M5.3 9.3a1 1 0 0 1 1.4 0l5.3 5.29 5.3-5.3a1 1 0 1 1 1.4 1.42l-6 6a1 1 0 0 1-1.4 0l-6-6a1 1 0 0 1 0-1.42Z'],
    plus: ['M13 4a1 1 0 1 0-2 0v7H4a1 1 0 1 0 0 2h7v7a1 1 0 1 0 2 0v-7h7a1 1 0 1 0 0-2h-7V4Z'],
    image: ['M2 5a3 3 0 0 1 3-3h14a3 3 0 0 1 3 3v14a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V5Zm13.35 8.13 3.5 4.67c.37.5.02 1.2-.6 1.2H5.81a.75.75 0 0 1-.59-1.22l1.86-2.32a1.5 1.5 0 0 1 2.34 0l.5.64 2.23-2.97a2 2 0 0 1 3.2 0ZM10.2 5.98c.23-.91-.88-1.55-1.55-.9a.93.93 0 0 1-1.3 0c-.67-.65-1.78-.01-1.55.9a.93.93 0 0 1-.65 1.12c-.9.26-.9 1.54 0 1.8.48.14.77.63.65 1.12-.23.91.88 1.55 1.55.9a.93.93 0 0 1 1.3 0c.67.65 1.78.01 1.55-.9a.93.93 0 0 1 .65-1.12c.9-.26.9-1.54 0-1.8a.93.93 0 0 1-.65-1.12Z'],
    video: ['M4 4a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h11a3 3 0 0 0 3-3v-2.12a1 1 0 0 0 .55.9l3 1.5a1 1 0 0 0 1.45-.9V7.62a1 1 0 0 0-1.45-.9l-3 1.5a1 1 0 0 0-.55.9V7a3 3 0 0 0-3-3H4Z'],
    link: ['M16.32 14.72a1 1 0 0 1 0-1.41l2.51-2.51a3.98 3.98 0 0 0-5.62-5.63l-2.52 2.51a1 1 0 0 1-1.41-1.41l2.52-2.52a5.98 5.98 0 0 1 8.45 8.46l-2.52 2.51a1 1 0 0 1-1.41 0ZM7.68 9.29a1 1 0 0 1 0 1.41l-2.52 2.51a3.98 3.98 0 1 0 5.63 5.63l2.51-2.52a1 1 0 0 1 1.42 1.42l-2.52 2.51a5.98 5.98 0 0 1-8.45-8.45l2.51-2.51a1 1 0 0 1 1.42 0Z', 'M14.7 10.7a1 1 0 0 0-1.4-1.4l-4 4a1 1 0 1 0 1.4 1.4l4-4Z'],
    file: ['M18 22H6a4 4 0 0 1-4-4V6a4 4 0 0 1 4-4h7.5c.28 0 .5.22.5.5V5a5 5 0 0 0 5 5h2.5c.28 0 .5.22.5.5V18a4 4 0 0 1-4 4Z', 'M21.7 7.94c.01.03 0 .06-.04.06H19a3 3 0 0 1-3-3V2.34c0-.03.03-.05.06-.04a3 3 0 0 1 .82.58l4.24 4.24a3 3 0 0 1 .58.82Z'],
    embed: ['M9.5 11.87a1 1 0 0 1 1.55-.83l3.2 2.13a1 1 0 0 1 0 1.66l-3.2 2.13a1 1 0 0 1-1.55-.83v-4.26Z', 'M5 2a3 3 0 0 0-3 3v14a3 3 0 0 0 3 3h14a3 3 0 0 0 3-3V5a3 3 0 0 0-3-3H5Zm2 7a2 2 0 0 0-2 2v6c0 1.1.9 2 2 2h10a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2H7ZM5 6a1 1 0 0 1 1-1h6a1 1 0 1 1 0 2H6a1 1 0 0 1-1-1Z'],
    sound: ['M14.24 1.03a1 1 0 0 1 .73 1.21l-1 4a1 1 0 1 1-1.94-.48l1-4a1 1 0 0 1 1.21-.73ZM20.7 4.7a1 1 0 0 0-1.4-1.4l-4 4a1 1 0 0 0 1.4 1.4l4-4Z', 'M15.14 20.14c1.78-1.78.7-5.75-2.42-8.86-3.11-3.12-7.08-4.2-8.86-2.42A3.13 3.13 0 0 0 3 11V11l-1.16 8.92a2 2 0 0 0 2.24 2.24L13 21c.86-.04 1.6-.32 2.14-.86Zm-1.3-3.4a9.61 9.61 0 0 0-2.53-4.05 9.61 9.61 0 0 0-4.05-2.53c-1.27-.35-1.82-.05-1.99.11-.16.17-.46.72-.11 2a9.61 9.61 0 0 0 2.53 4.04 9.61 9.61 0 0 0 4.05 2.53c1.27.35 1.82.05 1.99-.11.16-.17.46-.72.11-2Z', 'M7.05 3.32a1 1 0 0 1 1.9-.64l1 3a1 1 0 0 1-1.9.64l-1-3ZM22.97 9.76a1 1 0 0 0-1.21-.73l-4 1a1 1 0 1 0 .48 1.94l4-1a1 1 0 0 0 .73-1.21ZM20.68 16.95a1 1 0 0 0 .64-1.9l-3-1a1 1 0 0 0-.64 1.9l3 1Z'],
    poll: ['M2 5c0-1.1.9-2 2-2h16a2 2 0 1 1 0 4H4a2 2 0 0 1-2-2ZM2 12c0-1.1.9-2 2-2h6a2 2 0 1 1 0 4H4a2 2 0 0 1-2-2ZM4 17a2 2 0 1 0 0 4h12a2 2 0 1 0 0-4H4Z'],
    sticker: ['M6 2h12a4 4 0 0 1 4 4v7.5a.5.5 0 0 1-.5.5H19a5 5 0 0 0-5 5v2.5a.5.5 0 0 1-.5.5H6a4 4 0 0 1-4-4V6a4 4 0 0 1 4-4Zm.5 8a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3ZM19 8.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Zm-9.91 2.94a1 1 0 0 0-1.66 1.12 5.5 5.5 0 0 0 9.14 0 1 1 0 0 0-1.66-1.12 3.5 3.5 0 0 1-5.82 0Z', 'M21.66 16c.03 0 .05.03.04.06a3 3 0 0 1-.58.82l-4.24 4.24a3 3 0 0 1-.82.58.04.04 0 0 1-.06-.04V19a3 3 0 0 1 3-3h2.66Z'],
    forward: ['M21.7 7.3a1 1 0 0 1 0 1.4l-5 5a1 1 0 0 1-1.4-1.4L18.58 9H13a7 7 0 0 0-7 7v4a1 1 0 1 1-2 0v-4a9 9 0 0 1 9-9h5.59l-3.3-3.3a1 1 0 0 1 1.42-1.4l5 5Z'],
  };
  const glyph = (name, size = 20) =>
    '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" aria-hidden="true">' +
    GLYPHS[name].map((d) => '<path fill="currentColor" fill-rule="evenodd" d="' + d + '"/>').join('') +
    '</svg>';

  const CONTENTS = ['image', 'video', 'link', 'file', 'embed', 'sound', 'poll', 'sticker', 'forward'];
  // the operators in the order the client lists them; the ones without a title are only in the dialog
  const FILTERS = {
    from: { title: 'From a specific user', hint: 'user', heading: 'From user' },
    in: { title: 'Sent in a specific channel', hint: 'channel', heading: 'In channel' },
    has: { title: 'Includes a specific type of data', hint: 'link, embed or file', heading: 'Message contains' },
    mentions: { title: 'Mentions a specific user', hint: 'user', heading: 'Mentions user' },
    before: { heading: 'Sent before' },
    during: { heading: 'Sent on' },
    after: { heading: 'Sent after' },
    between: { heading: 'Sent between' },
    authorType: { heading: 'Author type' },
    pinned: { heading: 'Pinned' },
  };
  const DATES = ['before', 'during', 'after', 'between'];
  const SORTS = { newest: 'Newest', oldest: 'Oldest', relevant: 'Most relevant' };
  const keyOf = (name) => Object.keys(FILTERS).find((key) => key.toLowerCase() === name.toLowerCase());

  const header = document.querySelector('.discord-transcript-header-bar');
  let index = { users: {}, threads: {}, messages: {} };
  let channelName = 'transcript';
  let chips = [];
  // the operator being typed, whose value is what the box holds, and the words written before it
  let pending = null;
  let rest = '';
  let options = [];
  let active = -1;
  let found = null;
  let sort = 'newest';
  let page = 0;
  let memory = [];

  // one unit in, one unit out, so that a position in the folded text is the same position in the text
  const fold = (value) => {
    let result = '';
    for (const unit of value.split('')) {
      const code = unit.charCodeAt(0);
      const accented = (code > 127 && code < 592) || (code > 7679 && code < 7936);
      result += (accented ? unit.normalize('NFD').charAt(0) : unit).toLowerCase().charAt(0);
    }
    return result;
  };

  const element = (className, tag = 'div') => {
    const node = document.createElement(tag);
    node.className = className;
    return node;
  };

  /* the messages */

  // what is drawn around the text of a message, and the messages of a thread it started
  const AROUND = [
    '.discord-author-avatar', '.discord-author-info', '.discord-message-timestamp', '.discord-message-edited',
    'discord-reply', '[slot="reply"]', '.discord-replied-message', 'discord-command', 'discord-reactions',
    '[slot="reactions"]', '.discord-reactions', 'discord-thread', '[slot="thread"]', '.discord-thread-messages',
    '.discord-thread-preview-container', 'script', 'style', 'audio', 'video',
  ].join(',');

  const textNodes = (node, list = []) => {
    node.childNodes.forEach((child) => {
      if (child.nodeType === 3) list.push(child);
      else if (child.nodeType === 1 && !child.matches(AROUND)) textNodes(child, list);
    });
    return list;
  };
  const textOf = (node) => textNodes(node).map((text) => text.data ?? text.textContent).join('');

  const idOf = (node) => (node.id || '').replace(/^ms?-/, '');

  const read = () =>
    Array.from(document.querySelectorAll(MESSAGES)).map((node, order) => {
      const id = idOf(node);
      const known = index.messages[id] || {};
      return {
        node,
        order,
        id,
        time: Date.parse(node.getAttribute('data-timestamp') || '') || 0,
        author: known.author || node.getAttribute('data-author-id') || '',
        has: known.has || [],
        mentions: known.mentions || [],
        webhook: Boolean(known.webhook),
        thread: known.thread || '',
        pinned: node.hasAttribute('data-pinned'),
      };
    });

  // in the time zone of the reader, as the dates on the messages are
  const dayOf = (time) => {
    const date = new Date(time);
    const two = (value) => String(value).padStart(2, '0');
    return date.getFullYear() + '-' + two(date.getMonth() + 1) + '-' + two(date.getDate());
  };
  const isDay = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));

  const TESTS = {
    from: (message, value) => message.author === value,
    in: (message, value) => message.thread === value,
    has: (message, value) => message.has.includes(value),
    mentions: (message, value) => message.mentions.includes(value),
    pinned: (message, value) => String(message.pinned) === value,
    authorType: (message, value) => {
      const type = message.webhook ? 'webhook' : (index.users[message.author] || {}).bot ? 'bot' : 'user';
      return type === value;
    },
    before: (message, value) => dayOf(message.time) < value,
    after: (message, value) => dayOf(message.time) > value,
    during: (message, value) => dayOf(message.time) === value,
    between: (message, value) => {
      const [first, last] = value.split('..');
      return dayOf(message.time) >= first && dayOf(message.time) <= last;
    },
  };

  // an id or a link names one message, wherever it is
  const messageIdIn = (text) => {
    const id = text.trim().match(/^(?:m-)?(\d{15,21})$/) || text.trim().match(/\/(\d{15,21})\/?(?:\?.*)?$/);
    return id ? id[1] : null;
  };

  const termsOf = (text) =>
    Array.from(text.matchAll(/"([^"]+)"|(\S+)/g), (part) => fold(part[1] || part[2]).trim()).filter(Boolean);

  const scoreOf = (text, terms) =>
    terms.reduce((sum, term) => {
      let hits = 0;
      for (let at = text.indexOf(term); at >= 0; at = text.indexOf(term, at + term.length)) {
        const edges = [text.charAt(at - 1), text.charAt(at + term.length)];
        hits += edges.some((edge) => /[a-z0-9]/.test(edge)) ? 1 : 3;
      }
      return sum + hits;
    }, 0) / Math.sqrt(text.length + 20);

  const find = (query) => {
    const wanted = messageIdIn(query.text);
    const terms = wanted ? [] : termsOf(query.text);
    // two values of the same filter widen it, and two filters narrow the results
    const groups = Object.values(
      query.chips.reduce((all, chip) => {
        const group = chip.key === 'before' || chip.key === 'after' ? chip.key + chip.value : chip.key;
        (all[group] = all[group] || []).push(chip);
        return all;
      }, {})
    );
    const matches = read().filter((message) => {
      if (wanted && message.id !== wanted) return false;
      if (!groups.every((group) => group.some((chip) => TESTS[chip.key](message, chip.value)))) return false;
      if (terms.length === 0) return true;
      const text = fold(textOf(message.node));
      message.score = scoreOf(text, terms);
      return terms.every((term) => text.includes(term));
    });
    return { query, terms, matches };
  };

  const sorted = () => {
    const newest = (a, b) => b.time - a.time || b.order - a.order;
    const by = {
      newest,
      oldest: (a, b) => newest(b, a),
      relevant: (a, b) => (b.score || 0) - (a.score || 0) || newest(a, b),
    };
    return found.matches.slice().sort(by[sort]);
  };

  /* the box */

  const shell = element('discord-transcript-search-shell');
  shell.innerHTML =
    '<button class="discord-transcript-search-toggle" type="button" aria-label="Search" aria-expanded="false">' +
    glyph('search') +
    '</button><div class="discord-transcript-search" role="search">' +
    '<div class="discord-transcript-search-bar"><div class="discord-transcript-search-field">' +
    '<span class="discord-transcript-search-chips"></span>' +
    '<input class="discord-transcript-search-input" type="text" role="combobox" aria-label="Search messages" aria-autocomplete="list" aria-expanded="false" aria-controls="discord-transcript-search-options" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" />' +
    '</div><button class="discord-transcript-search-clear" type="button" aria-label="Search">' +
    glyph('search', 16) +
    '</button></div>' +
    '<div class="discord-transcript-search-popout"><div id="discord-transcript-search-options" role="listbox" aria-label="Search suggestions"></div></div></div>';
  const toggle = shell.querySelector('.discord-transcript-search-toggle');
  const box = shell.querySelector('.discord-transcript-search-bar');
  const field = shell.querySelector('.discord-transcript-search-field');
  const chipList = shell.querySelector('.discord-transcript-search-chips');
  const input = shell.querySelector('.discord-transcript-search-input');
  const clearButton = shell.querySelector('.discord-transcript-search-clear');
  const popout = shell.querySelector('.discord-transcript-search-popout');
  const listbox = shell.querySelector('#discord-transcript-search-options');
  const wide = window.matchMedia('(min-width: 901px)');

  const dayLabel = (day) => {
    const [year, month, date] = day.split('-').map(Number);
    return new Date(year, month - 1, date).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  };
  const labelOf = (chip) => {
    if (chip.key === 'from' || chip.key === 'mentions') return (index.users[chip.value] || {}).name || chip.value;
    if (chip.key === 'in') return chip.value ? index.threads[chip.value] || chip.value : channelName;
    if (chip.key === 'between') return chip.value.split('..').map(dayLabel).join(' \u2013 ');
    if (DATES.includes(chip.key)) return dayLabel(chip.value);
    return chip.value;
  };
  const chipHtml = (chip) =>
    '<span class="discord-transcript-search-chip"><b>' +
    chip.key +
    ':</b> ' +
    t.escapeHtml(labelOf(chip)) +
    '</span>';

  const isEmpty = () => chips.length === 0 && !pending && !rest && !input.value.trim();

  const drawBox = () => {
    chipList.innerHTML =
      chips.map(chipHtml).join('') +
      (pending && rest ? '<span class="discord-transcript-search-words">' + t.escapeHtml(rest) + '</span>' : '') +
      (pending ? '<span class="discord-transcript-search-chip"><b>' + pending + ':</b></span>' : '');
    const empty = isEmpty();
    input.setAttribute('placeholder', empty ? 'Search ' + channelName : '');
    const name = empty ? 'search' : 'close';
    if (clearButton.getAttribute('data-glyph') !== name) {
      clearButton.setAttribute('data-glyph', name);
      clearButton.setAttribute('aria-label', empty ? 'Search' : 'Clear search');
      clearButton.innerHTML = glyph(name, 16);
    }
    // the end of a long query is where the reader is typing
    field.scrollLeft = field.scrollWidth;
  };

  /* the suggestions */

  const people = (text) => {
    const query = fold(text.trim().replace(/^@/, ''));
    return Object.keys(index.users)
      .map((id) => Object.assign({ id }, index.users[id]))
      .filter((user) => fold(user.name).includes(query) || fold(user.username).includes(query))
      .sort((a, b) => fold(b.name).startsWith(query) - fold(a.name).startsWith(query) || a.name.localeCompare(b.name));
  };
  const channels = (text) => {
    const query = fold(text.trim().replace(/^#/, ''));
    return [{ value: '', label: channelName }]
      .concat(Object.keys(index.threads).map((id) => ({ value: id, label: index.threads[id] })))
      .filter((channel) => fold(channel.label).includes(query));
  };
  const hasThreads = () => Object.keys(index.threads).length > 0;
  const starting = (values, text) => values.filter((value) => value.startsWith(fold(text.trim())));

  // the values an operator can take that match what is typed: { value, html }
  const valuesOf = (key, text) => {
    const row = (icon, label) => icon + '<span class="discord-transcript-search-option-title">' + t.escapeHtml(label) + '</span>';
    if (key === 'from' || key === 'mentions') {
      return people(text).map((user) => ({
        value: user.id,
        label: user.name,
        html:
          t.avatar('discord-transcript-search-avatar', { author: user.name, avatar: user.avatar }) +
          '<span class="discord-transcript-search-option-title">' +
          t.escapeHtml(user.name) +
          ' <span class="discord-transcript-search-option-note">' +
          t.escapeHtml(user.username) +
          '</span></span>',
      }));
    }
    if (key === 'in') {
      return channels(text).map((channel) => ({ value: channel.value, label: channel.label, html: row(glyph(channel.value ? 'thread' : 'in'), channel.label) }));
    }
    if (key === 'has') return starting(CONTENTS, text).map((value) => ({ value, label: value, html: row(glyph(value), value) }));
    if (key === 'pinned') return starting(['true', 'false'], text).map((value) => ({ value, label: value, html: row('', value) }));
    if (key === 'authorType') {
      return starting(['user', 'bot', 'webhook'], text).map((value) => ({ value, label: value, html: row(glyph('from'), value) }));
    }
    if (key === 'between') return [];
    // a day without a message would find nothing, or the same as the next one
    const typed = text.trim();
    const days = Array.from(new Set(read().filter((message) => message.time).map((message) => dayOf(message.time)))).sort().reverse();
    if (isDay(typed) && !days.includes(typed)) days.unshift(typed);
    return days
      .filter((day) => day.startsWith(typed) || fold(dayLabel(day)).includes(fold(typed)))
      .map((day) => ({ value: day, label: dayLabel(day), html: row(glyph('date'), dayLabel(day)) }));
  };

  const loadHistory = () => {
    try {
      const saved = JSON.parse(window.localStorage.getItem(historyKey()) || '[]');
      if (Array.isArray(saved)) memory = saved.filter(isQuery).slice(0, HISTORY_SIZE);
    } catch {
      // a page opened from a sandbox has no storage; the history then lasts as long as the page
    }
  };
  const historyKey = () => 'discord-transcriptify:search:' + window.location.pathname;
  const isQuery = (entry) =>
    Boolean(entry) &&
    typeof entry.text === 'string' &&
    Array.isArray(entry.chips) &&
    entry.chips.every((chip) => chip && Object.keys(FILTERS).includes(chip.key) && typeof chip.value === 'string');
  const saveHistory = (entries) => {
    memory = entries.slice(0, HISTORY_SIZE);
    try {
      window.localStorage.setItem(historyKey(), JSON.stringify(memory));
    } catch {
      // as above
    }
  };
  const remember = (query) => {
    const same = JSON.stringify(query);
    saveHistory([query].concat(memory.filter((entry) => JSON.stringify(entry) !== same)));
  };

  const setActive = (next) => {
    const rows = Array.from(listbox.querySelectorAll('[role="option"]'));
    active = rows.length === 0 ? -1 : next;
    rows.forEach((row, at) => {
      row.classList.toggle('is-active', at === active);
      row.setAttribute('aria-selected', String(at === active));
    });
    if (active < 0) {
      input.removeAttribute('aria-activedescendant');
      return;
    }
    input.setAttribute('aria-activedescendant', rows[active].id);
    if (rows[active].scrollIntoView) rows[active].scrollIntoView({ block: 'nearest' });
  };

  const operatorRow = (key) => ({
    html:
      glyph(key) +
      '<span class="discord-transcript-search-option-copy"><span class="discord-transcript-search-option-title">' +
      FILTERS[key].title +
      '</span><span class="discord-transcript-search-option-note"><b>' +
      key +
      ':</b> ' +
      FILTERS[key].hint +
      '</span></span>',
    run: () => startFilter(key),
  });
  const personRow = (key) => (user) => ({
    html:
      glyph(key) +
      '<span class="discord-transcript-search-option-copy"><span class="discord-transcript-search-option-title">' +
      t.avatar('discord-transcript-search-avatar', { author: user.name, avatar: user.avatar }) +
      t.escapeHtml(user.name) +
      '</span><span class="discord-transcript-search-option-note"><b>' +
      key +
      ':</b> ' +
      t.escapeHtml(user.username) +
      '</span></span>',
    run: () => addChip(key, user.id),
  });
  const plainRow = (icon, html, run) => ({
    html: glyph(icon) + '<span class="discord-transcript-search-option-title">' + html + '</span>',
    run,
  });

  const drawPopout = () => {
    const text = input.value;
    const groups = [];
    if (pending) {
      const key = pending;
      const values = valuesOf(key, text).slice(0, key === 'has' ? CONTENTS.length : MAX_OPTIONS);
      groups.push({
        heading: FILTERS[key].heading,
        rows: values.map((entry) => ({ html: entry.html, run: () => addChip(key, entry.value) })),
        empty: DATES.includes(key) ? 'Type a date, such as 2026-01-31' : 'No matches',
      });
    } else {
      const typed = text.trim();
      const operators = Object.keys(FILTERS).filter((key) => FILTERS[key].title && (key !== 'in' || hasThreads()));
      const suggested = [];
      if (typed && !messageIdIn(typed)) {
        const users = people(typed).slice(0, MAX_PEOPLE);
        suggested.push({ heading: FILTERS.from.heading, rows: users.map(personRow('from')) });
        suggested.push({ heading: FILTERS.mentions.heading, rows: users.map(personRow('mentions')) });
        if (hasThreads()) {
          suggested.push({
            heading: FILTERS.in.heading,
            rows: channels(typed)
              .slice(0, MAX_PEOPLE)
              .map((channel) => plainRow(channel.value ? 'thread' : 'in', 'in: <b>' + t.escapeHtml(channel.label) + '</b>', () => addChip('in', channel.value))),
          });
        }
      }
      const named = suggested.filter((group) => group.rows.length > 0);
      if (typed || chips.length > 0) {
        const label = 'Search for ' + chips.map(chipHtml).join(' ') + ' <b>' + t.escapeHtml(typed) + '</b>';
        const first = { rows: [plainRow('search', label, () => submit())] };
        if (named.length > 0) first.rows.push(plainRow('filters', 'Add search filters', () => openFilters()));
        groups.push(first);
      }
      if (named.length > 0) {
        groups.push(...named);
      } else {
        groups.push({
          heading: 'Filters',
          rows: operators.map(operatorRow).concat([
            {
              html:
                glyph('filters') +
                '<span class="discord-transcript-search-option-copy"><span class="discord-transcript-search-option-title">More filters</span><span class="discord-transcript-search-option-note">dates, author type and more</span></span>',
              run: () => openFilters(),
            },
          ]),
        });
      }
      if (isEmpty() && memory.length > 0) {
        groups.push({
          heading: 'History',
          clear: true,
          rows: memory.map((entry) =>
            plainRow('search', entry.chips.map(chipHtml).join(' ') + ' ' + t.escapeHtml(entry.text), () => {
              chips = entry.chips.slice();
              input.value = entry.text;
              submit();
            })
          ),
        });
      }
    }

    options = [];
    listbox.innerHTML = groups
      .map((group) => {
        const rows = group.rows.map((row) => {
          options.push(row.run);
          const at = options.length - 1;
          return '<div class="discord-transcript-search-option" role="option" id="discord-transcript-search-option-' + at + '" data-option="' + at + '">' + row.html + '</div>';
        });
        return (
          '<div class="discord-transcript-search-group" role="group">' +
          (group.heading
            ? '<div class="discord-transcript-search-heading">' +
              group.heading +
              (group.clear
                ? '<button class="discord-transcript-search-forget" type="button" tabindex="-1" aria-label="Clear search history">' + glyph('trash', 16) + '</button>'
                : '') +
              '</div>'
            : '') +
          (rows.length > 0 ? rows.join('') : '<div class="discord-transcript-search-none">' + group.empty + '</div>') +
          '</div>'
        );
      })
      .join('');
    // the client offers the first value of an operator, and nothing in a list it was not asked for
    setActive(pending && options.length > 0 ? 0 : -1);
  };

  const showPopout = (open) => {
    if (open) drawPopout();
    popout.classList.toggle(OPEN, open);
    input.setAttribute('aria-expanded', String(open));
    if (!open) setActive(-1);
  };
  const isPopoutOpen = () => popout.classList.contains(OPEN);

  const refresh = () => {
    drawBox();
    showPopout(true);
  };

  const startFilter = (key) => {
    rest = input.value.trim();
    input.value = '';
    pending = key;
    input.focus();
    refresh();
  };

  const addChip = (key, value) => {
    const chip = { key, value };
    // a suggestion for the word that was typed stands in for it
    const text = pending ? rest : '';
    pending = null;
    rest = '';
    input.value = text;
    if (!chips.some((other) => other.key === key && other.value === value)) chips.push(chip);
    submit();
  };

  // the value a finished word stands for, or null: a name that also starts another one is not finished
  const resolve = (key, text) => {
    const typed = text.trim();
    if (!typed) return null;
    if (key === 'between') {
      const days = typed.split('..');
      return days.length === 2 && days.every(isDay) ? days.slice().sort().join('..') : null;
    }
    if (DATES.includes(key)) return isDay(typed) ? typed : null;
    const plain = fold(typed.replace(/^[@#]/, ''));
    if (key === 'from' || key === 'mentions') {
      if (Object.keys(index.users).includes(typed)) return typed;
      const user = people(plain).find((other) => fold(other.name) === plain || fold(other.username) === plain);
      return user ? user.id : null;
    }
    const exact = valuesOf(key, plain).find((entry) => fold(entry.label) === plain);
    return exact ? exact.value : null;
  };

  // operators that were typed or pasted whole
  const absorb = () => {
    const text = pending ? (rest + ' ' + pending + ':' + (/\s/.test(input.value.trim()) ? '"' + input.value.trim() + '"' : input.value.trim())).trim() : input.value;
    pending = null;
    rest = '';
    input.value = text
      .replace(/(^|\s)([a-z]+):\s*(?:"([^"]+)"|(\S+))/gi, (whole, space, name, quoted, word) => {
        const key = keyOf(name);
        const value = key ? resolve(key, quoted || word) : null;
        if (value === null) return whole;
        if (!chips.some((chip) => chip.key === key && chip.value === value)) chips.push({ key, value });
        return ' ';
      })
      .replace(/\s+/g, ' ')
      .trim();
  };

  const submit = () => {
    absorb();
    drawBox();
    showPopout(false);
    if (isEmpty()) {
      closeResults();
      return;
    }
    const query = { chips: chips.slice(), text: input.value };
    remember(query);
    page = 0;
    found = find(query);
    drawResults();
    showResults(true);
  };

  const clear = () => {
    chips = [];
    pending = null;
    rest = '';
    input.value = '';
    drawBox();
    closeResults();
  };

  /* the results */

  const panel = element('discord-transcript-results', 'section');
  panel.setAttribute('aria-label', 'Search results');
  panel.innerHTML =
    '<header class="discord-transcript-results-header"><span class="discord-transcript-results-count" role="status"></span>' +
    '<button class="discord-transcript-results-tool" type="button" data-results="filters"></button>' +
    '<div class="discord-transcript-results-sort"><button class="discord-transcript-results-tool" type="button" data-results="sort" aria-haspopup="true" aria-expanded="false">' +
    glyph('sort', 16) +
    'Sort</button><div class="discord-transcript-results-menu" role="menu">' +
    Object.keys(SORTS)
      .map((key) => '<button type="button" role="menuitemradio" data-sort="' + key + '">' + SORTS[key] + '<i></i></button>')
      .join('') +
    '</div></div></header><div class="discord-transcript-results-body"></div><nav class="discord-transcript-results-pages" aria-label="Pages of results"></nav>';
  const count = panel.querySelector('.discord-transcript-results-count');
  const body = panel.querySelector('.discord-transcript-results-body');
  const pages = panel.querySelector('.discord-transcript-results-pages');
  const filtersButton = panel.querySelector('[data-results="filters"]');
  const sortButton = panel.querySelector('[data-results="sort"]');
  const sortMenu = panel.querySelector('.discord-transcript-results-menu');

  const fitHeader = () => {
    if (header) document.documentElement.style.setProperty('--dt-header-height', header.offsetHeight + 'px');
  };

  const showResults = (open) => {
    if (open) fitHeader();
    panel.classList.toggle(OPEN, open);
    document.body.classList.toggle(SPLIT, open);
    showSort(false);
  };
  const closeResults = () => {
    found = null;
    showResults(false);
    body.innerHTML = '';
  };

  const showSort = (open) => {
    sortMenu.classList.toggle(OPEN, open);
    sortButton.setAttribute('aria-expanded', String(open));
    sortMenu.querySelectorAll('[data-sort]').forEach((option) => {
      option.setAttribute('aria-checked', String(option.getAttribute('data-sort') === sort));
    });
  };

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

  const LEFT_OUT = 'script, style, discord-thread, .discord-thread-messages, .discord-thread-preview-container';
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
      if (!drawing && /^(id|slot|autoplay|for)$/.test(attribute.name)) return;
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

  const mark = (node, terms) => {
    if (terms.length === 0) return;
    textNodes(node).forEach((text) => {
      const value = text.data ?? text.textContent;
      const folded = fold(value);
      const marked = new Array(value.length).fill(false);
      terms.forEach((term) => {
        for (let at = folded.indexOf(term); at >= 0; at = folded.indexOf(term, at + term.length)) {
          marked.fill(true, at, at + term.length);
        }
      });
      if (!marked.includes(true)) return;
      for (let start = 0, end = 0; start < value.length; start = end) {
        while (end < value.length && marked[end] === marked[start]) end += 1;
        const piece = document.createTextNode(value.slice(start, end));
        if (!marked[start]) {
          text.parentNode.insertBefore(piece, text);
          continue;
        }
        const highlight = element('discord-transcript-results-mark', 'mark');
        highlight.appendChild(piece);
        text.parentNode.insertBefore(highlight, text);
      }
      text.remove();
    });
  };

  const cardOf = (message, at) => {
    const card = element('discord-transcript-result');
    card.setAttribute('data-result', String(at));
    const list = element('discord-messages hydrated', STILL + 'discord-messages');
    const still = copy(message.node);
    ['discord-message-continuation', 'discord-message-has-thread', 'is-jumped'].forEach((name) => still.classList.remove(name));
    mark(still, found.terms);
    list.appendChild(still);
    card.appendChild(list);
    const jump = element('discord-transcript-result-jump', 'button');
    jump.setAttribute('type', 'button');
    const user = index.users[message.author];
    jump.setAttribute('aria-label', 'Jump to message' + (user ? ' from ' + user.name : ''));
    jump.textContent = 'Jump';
    card.appendChild(jump);
    return card;
  };

  let shown = [];
  const drawResults = () => {
    styleCopies();
    const all = sorted();
    const last = Math.max(0, Math.ceil(all.length / PAGE_SIZE) - 1);
    page = Math.min(page, last);
    shown = all.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
    count.textContent = all.length === 0 ? 'No results' : all.length.toLocaleString() + (all.length === 1 ? ' result' : ' results');
    const filters = found.query.chips.length;
    filtersButton.innerHTML = glyph('filters', 16) + 'Filters' + (filters > 0 ? ' (' + filters + ')' : '');

    body.innerHTML = '';
    if (all.length === 0) {
      body.innerHTML =
        '<div class="discord-transcript-results-empty">' + glyph('search', 96) + '<p>We searched far and wide. Unfortunately, no results were found.</p></div>';
    }
    let place = null;
    shown.forEach((message, at) => {
      if (message.thread !== place) {
        place = message.thread;
        const heading = element('discord-transcript-results-place');
        heading.innerHTML = glyph(place ? 'thread' : 'in', 16) + '<span>' + t.escapeHtml(place ? index.threads[place] || 'Thread' : channelName) + '</span>';
        body.appendChild(heading);
      }
      body.appendChild(cardOf(message, at));
    });
    body.scrollTop = 0;

    const numbers = Array.from({ length: last + 1 }, (_, at) => at).filter(
      (at) => at === 0 || at === last || Math.abs(at - page) <= (page === 0 || page === last ? 2 : 1)
    );
    const button = (label, target, extra) =>
      '<button type="button" data-page="' + target + '"' + extra + '>' + label + '</button>';
    pages.innerHTML =
      last === 0
        ? ''
        : button('<span class="is-back">' + glyph('chevron', 16) + '</span>Back', page - 1, page === 0 ? ' disabled' : '') +
          numbers
            .map((at, position) => {
              const gap = position > 0 && at - numbers[position - 1] > 1 ? '<span>\u2026</span>' : '';
              return gap + button(String(at + 1), at, ' class="is-number"' + (at === page ? ' aria-current="page"' : '') + ' aria-label="Page ' + (at + 1) + '"');
            })
            .join('') +
          button('Next<span class="is-next">' + glyph('chevron', 16) + '</span>', page + 1, page === last ? ' disabled' : '');
  };

  const jumpTo = (card) => {
    const message = shown[Number(card.getAttribute('data-result'))];
    if (!message) return;
    // on a narrow page the panel covers the messages
    if (!wide.matches) {
      showResults(false);
      setOpen(false);
    }
    t.goTo(message.node);
  };

  panel.addEventListener('click', (event) => {
    // what a copy of a message would do is left to the message itself; only its links work here
    const card = event.target.closest('.discord-transcript-result');
    if (card) {
      if (event.target.closest('a[href]')) return;
      event.preventDefault();
      const selection = window.getSelection ? String(window.getSelection()) : '';
      if (!selection || event.target.closest('.discord-transcript-result-jump')) jumpTo(card);
      return;
    }
    const target = event.target.closest('button');
    if (!target) {
      showSort(false);
      return;
    }
    if (target === sortButton) {
      showSort(!sortMenu.classList.contains(OPEN));
      return;
    }
    if (target === filtersButton) {
      openFilters();
      return;
    }
    if (target.hasAttribute('data-sort')) {
      sort = target.getAttribute('data-sort');
      page = 0;
      drawResults();
      showSort(false);
      sortButton.focus();
      return;
    }
    if (target.hasAttribute('data-page')) {
      page = Number(target.getAttribute('data-page'));
      drawResults();
      const current = pages.querySelector('[aria-current]');
      if (current) current.focus();
    }
  });

  panel.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      if (sortMenu.classList.contains(OPEN)) {
        showSort(false);
        sortButton.focus();
        return;
      }
      clear();
      input.focus();
      return;
    }
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    const list = Array.from(
      sortMenu.contains(event.target) ? sortMenu.querySelectorAll('button') : body.querySelectorAll('.discord-transcript-result-jump')
    );
    const at = list.indexOf(event.target);
    if (!step || at < 0) return;
    event.preventDefault();
    const next = list[at + step];
    if (!next) return;
    next.focus();
  });

  /* the dialog with every filter */

  const dialog = element('discord-transcript-filters-backdrop');
  dialog.innerHTML =
    '<div class="discord-transcript-filters" role="dialog" aria-modal="true" aria-labelledby="discord-transcript-filters-title">' +
    '<header><h1 id="discord-transcript-filters-title">Filters</h1><button type="button" data-filters="close" aria-label="Close">' +
    glyph('close', 24) +
    '</button></header><div class="discord-transcript-filters-body"></div>' +
    '<footer><button type="button" class="is-link" data-filters="clear"></button><button type="button" class="is-secondary" data-filters="close">Cancel</button><button type="button" class="is-primary" data-filters="apply">Apply Filters</button></footer></div>';
  const form = dialog.querySelector('.discord-transcript-filters-body');
  const clearFilters = dialog.querySelector('[data-filters="clear"]');
  let draft = [];
  let dates = [];
  let opener = null;
  let previousOverflow = '';

  const pickers = () =>
    [
      { key: 'from', label: 'From', note: 'Sent by one of the selected users', placeholder: 'Any user' },
      { key: 'in', label: 'In', note: 'Sent in one of the selected channels', placeholder: 'Any channel' },
      { key: 'has', label: 'Contains', note: 'Includes one of the selected types of data', placeholder: 'Any content' },
      { key: 'mentions', label: 'Mentions', note: 'Mentions one of the selected users', placeholder: 'Any user' },
      { key: 'dates' },
      { key: 'authorType', label: 'Author type', note: 'Sent by one of the selected types of author', placeholder: 'Any type' },
      { key: 'pinned', label: 'Pinned', note: 'Whether the message is pinned or not', placeholder: 'Either', single: true },
    ].filter((entry) => entry.key !== 'in' || hasThreads());

  const isPicked = (key, value) => draft.some((chip) => chip.key === key && chip.value === value);

  const drawPicker = (picker) => {
    const node = form.querySelector('[data-picker="' + picker.key + '"]');
    const search = node.querySelector('input');
    node.querySelector('.discord-transcript-filters-picked').innerHTML = draft
      .filter((chip) => chip.key === picker.key)
      .map(
        (chip) =>
          '<button type="button" data-remove="' + t.escapeHtml(chip.value) + '" aria-label="Remove ' + t.escapeHtml(labelOf(chip)) + '">' +
          t.escapeHtml(labelOf(chip)) + glyph('close', 12) + '</button>'
      )
      .join('');
    search.setAttribute('placeholder', draft.some((chip) => chip.key === picker.key) ? '' : picker.placeholder);
    const values = valuesOf(picker.key, search.value);
    node.querySelector('.discord-transcript-filters-menu').innerHTML =
      values
        .map(
          (entry) =>
            '<button type="button" tabindex="-1" role="option" aria-selected="' + isPicked(picker.key, entry.value) + '" data-value="' + t.escapeHtml(entry.value) + '">' +
            entry.html + '<i></i></button>'
        )
        .join('') || '<div class="discord-transcript-search-none">No matches</div>';
  };

  const drawDates = () => {
    const node = form.querySelector('[data-picker="dates"]');
    node.querySelector('.discord-transcript-filters-dates').innerHTML = dates
      .map((date, at) => {
        const day = (name, value) =>
          '<input type="date" data-day="' + name + '" value="' + value + '" aria-label="' + (name === 'last' ? 'Last day' : 'Date') + '" />';
        return (
          '<div class="discord-transcript-filters-date" data-date="' + at + '"><select aria-label="When">' +
          [['before', 'Before'], ['during', 'On'], ['after', 'After'], ['between', 'Between']]
            .map(([key, label]) => '<option value="' + key + '"' + (key === date.key ? ' selected' : '') + '>' + label + '</option>')
            .join('') +
          '</select><span>' + day('first', date.first) + (date.key === 'between' ? day('last', date.last) : '') +
          '</span><button type="button" data-drop-date aria-label="Remove date">' + glyph('trash') + '</button></div>'
        );
      })
      .join('');
  };

  const datesAsChips = () =>
    dates
      .filter((date) => isDay(date.first) && (date.key !== 'between' || isDay(date.last)))
      .map((date) => ({ key: date.key, value: date.key === 'between' ? [date.first, date.last].sort().join('..') : date.first }));

  const drawFooter = () => {
    const total = draft.length + dates.length;
    clearFilters.textContent = 'Clear filters' + (total > 0 ? ' (' + total + ')' : '');
    clearFilters.disabled = total === 0;
  };

  const drawForm = () => {
    form.innerHTML = pickers()
      .map((picker) =>
        picker.key === 'dates'
          ? '<div class="discord-transcript-filters-field" data-picker="dates"><h2>Date</h2><p>When the message was sent</p><div class="discord-transcript-filters-dates"></div><button type="button" class="is-secondary" data-add-date>' + glyph('plus', 16) + 'Add date</button></div>'
          : '<div class="discord-transcript-filters-field" data-picker="' + picker.key + '"><h2>' + picker.label + '</h2><p>' + picker.note +
            '</p><div class="discord-transcript-filters-box"><span class="discord-transcript-filters-picked"></span><input type="text" role="combobox" aria-expanded="false" aria-label="' +
            picker.label + '" autocomplete="off" spellcheck="false" />' + glyph('chevron') +
            '</div><div class="discord-transcript-filters-menu" role="listbox" aria-multiselectable="' + !picker.single + '" aria-label="' + picker.label + '"></div></div>'
      )
      .join('');
    pickers().forEach((picker) => (picker.key === 'dates' ? drawDates() : drawPicker(picker)));
    drawFooter();
  };

  const pickerOf = (node) => {
    const parent = node.closest('[data-picker]');
    return parent ? pickers().find((picker) => picker.key === parent.getAttribute('data-picker')) : null;
  };
  const showMenu = (key) => {
    form.querySelectorAll('[data-picker]').forEach((node) => {
      const open = node.getAttribute('data-picker') === key;
      node.classList.toggle(OPEN, open);
      const search = node.querySelector('[role="combobox"]');
      if (search) search.setAttribute('aria-expanded', String(open));
      if (open) {
        const menu = node.querySelector('.discord-transcript-filters-menu');
        if (menu.scrollIntoView) menu.scrollIntoView({ block: 'nearest' });
      }
    });
  };

  const pick = (picker, value) => {
    const had = isPicked(picker.key, value);
    draft = draft.filter((chip) => chip.key !== picker.key || (!picker.single && chip.value !== value));
    if (!had) draft.push({ key: picker.key, value });
    const search = form.querySelector('[data-picker="' + picker.key + '"] input');
    search.value = '';
    drawPicker(picker);
    drawFooter();
    search.focus();
    if (picker.single) showMenu(null);
  };

  const openFilters = () => {
    absorb();
    showPopout(false);
    drawBox();
    draft = chips.filter((chip) => !DATES.includes(chip.key));
    dates = chips
      .filter((chip) => DATES.includes(chip.key))
      .map((chip) => {
        const [first, last] = chip.value.split('..');
        return { key: chip.key, first, last: last || first };
      });
    drawForm();
    opener = input;
    previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialog.classList.add(OPEN);
    form.scrollTop = 0;
    dialog.querySelector('[data-filters="close"]').focus();
  };
  const closeFilters = () => {
    dialog.classList.remove(OPEN);
    document.body.style.overflow = previousOverflow;
    if (opener) opener.focus();
    showPopout(false);
    opener = null;
  };

  dialog.addEventListener('click', (event) => {
    const target = event.target;
    if (target === dialog) {
      closeFilters();
      return;
    }
    const button = target.closest('button');
    const action = button && button.getAttribute('data-filters');
    if (action === 'close') closeFilters();
    else if (action === 'clear') {
      draft = [];
      dates = [];
      drawForm();
    } else if (action === 'apply') {
      chips = draft.concat(datesAsChips());
      closeFilters();
      submit();
    } else if (button && button.hasAttribute('data-add-date')) {
      const newest = read().reduce((time, message) => Math.max(time, message.time), 0);
      const day = dayOf(newest || Date.now());
      dates.push({ key: 'before', first: day, last: day });
      drawDates();
      drawFooter();
    } else if (button && button.hasAttribute('data-drop-date')) {
      dates.splice(Number(button.closest('[data-date]').getAttribute('data-date')), 1);
      drawDates();
      drawFooter();
      form.querySelector('[data-add-date]').focus();
    } else if (button && button.hasAttribute('data-value')) {
      pick(pickerOf(button), button.getAttribute('data-value'));
    } else if (button && button.hasAttribute('data-remove')) {
      pick(pickerOf(button), button.getAttribute('data-remove'));
    } else if (target.closest('.discord-transcript-filters-box')) {
      const picker = pickerOf(target);
      const open = target.closest('[data-picker]').classList.contains(OPEN);
      // the box is one control: a click on its text must not close what the click on it opened
      showMenu(open && target.tagName !== 'INPUT' ? null : picker.key);
      target.closest('.discord-transcript-filters-box').querySelector('input').focus();
    } else {
      showMenu(null);
    }
  });
  dialog.addEventListener('input', (event) => {
    const row = event.target.closest('[data-date]');
    if (row) {
      const date = dates[Number(row.getAttribute('data-date'))];
      if (event.target.tagName === 'SELECT') {
        date.key = event.target.value;
        drawDates();
        form.querySelector('[data-date="' + row.getAttribute('data-date') + '"] select').focus();
      } else {
        date[event.target.getAttribute('data-day')] = event.target.value;
      }
      return;
    }
    const picker = pickerOf(event.target);
    if (!picker) return;
    drawPicker(picker);
    showMenu(picker.key);
  });
  dialog.addEventListener('keydown', (event) => {
    event.stopPropagation();
    const menu = form.querySelector('.discord-transcript-filters-field.is-open');
    if (event.key === 'Escape') {
      event.preventDefault();
      if (menu) {
        showMenu(null);
        menu.querySelector('input').focus();
      } else {
        closeFilters();
      }
      return;
    }
    const picker = pickerOf(event.target);
    if (picker && picker.key !== 'dates' && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault();
      showMenu(picker.key);
      const field = event.target.closest('[data-picker]');
      const list = [field.querySelector('input')].concat(Array.from(field.querySelectorAll('[data-value]')));
      const next = list[list.indexOf(event.target) + (event.key === 'ArrowDown' ? 1 : -1)];
      if (next) next.focus();
      return;
    }
    if (picker && event.key === 'Backspace' && event.target.tagName === 'INPUT' && !event.target.value) {
      const last = draft.filter((chip) => chip.key === picker.key).pop();
      if (last) pick(picker, last.value);
      return;
    }
    if (event.key !== 'Tab') return;
    showMenu(null);
    const stops = Array.from(dialog.querySelectorAll('button, input, select')).filter(
      (node) => node.getAttribute('tabindex') !== '-1' && !node.disabled
    );
    const edge = event.shiftKey ? stops[0] : stops[stops.length - 1];
    if (event.target !== edge) return;
    event.preventDefault();
    (event.shiftKey ? stops[stops.length - 1] : stops[0]).focus();
  });

  /* the keyboard and the pointer in the box */

  const setOpen = (open) => {
    shell.classList.toggle(OPEN, open);
    toggle.setAttribute('aria-expanded', String(open));
    if (!open) showPopout(false);
  };

  input.addEventListener('input', () => {
    const operator = !pending && input.value.match(/(^|\s)([a-z]+):$/i);
    const key = operator && keyOf(operator[2]);
    if (key) {
      rest = input.value.slice(0, operator.index).trim();
      input.value = '';
      pending = key;
    } else if (pending && /\s$/.test(input.value)) {
      const value = resolve(pending, input.value);
      const others = value === null ? [] : valuesOf(pending, input.value);
      if (value !== null && others.length <= 1) {
        chips.push({ key: pending, value });
        input.value = rest;
        pending = null;
        rest = '';
      }
    }
    refresh();
  });
  input.addEventListener('focus', () => refresh());
  input.addEventListener('click', () => {
    if (!isPopoutOpen()) refresh();
  });
  input.addEventListener('blur', () => showPopout(false));
  input.addEventListener('keydown', (event) => {
    // Enter also ends a word that is being composed
    if (event.isComposing) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!isPopoutOpen()) {
        showPopout(true);
        return;
      }
      const step = event.key === 'ArrowDown' ? 1 : -1;
      const next = active < 0 && step < 0 ? options.length - 1 : active + step;
      if (options.length > 0) setActive((next + options.length) % options.length);
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      if (isPopoutOpen() && active >= 0) options[active]();
      else submit();
      return;
    }
    if (event.key === 'Escape') {
      event.stopPropagation();
      if (isPopoutOpen() && !isEmpty()) showPopout(false);
      else if (!isEmpty()) clear();
      else {
        input.blur();
        if (!wide.matches) setOpen(false);
      }
      return;
    }
    if (event.key === 'Backspace' && !input.value) {
      if (!pending && chips.length === 0) return;
      event.preventDefault();
      if (pending) {
        input.value = rest;
        pending = null;
        rest = '';
      } else {
        chips.pop();
      }
      refresh();
    }
  });

  // the box keeps the focus, and with it the suggestions, while the pointer is on them
  popout.addEventListener('mousedown', (event) => event.preventDefault());
  popout.addEventListener('click', (event) => {
    if (event.target.closest('.discord-transcript-search-forget')) {
      saveHistory([]);
      showPopout(true);
      return;
    }
    const row = event.target.closest('[data-option]');
    if (row) options[Number(row.getAttribute('data-option'))]();
  });
  box.addEventListener('mousedown', (event) => {
    if (event.target !== input) event.preventDefault();
  });
  box.addEventListener('click', (event) => {
    if (event.target.closest('.discord-transcript-search-clear')) clear();
    if (event.target !== input) input.focus();
  });
  toggle.addEventListener('click', () => {
    const open = !shell.classList.contains(OPEN);
    setOpen(open);
    if (!open) return;
    // back to the results that a jump put away
    if (found) showResults(true);
    else input.focus();
  });

  t.onReady(() => {
    const data = document.querySelector('.discord-transcript-search-index');
    if (data) index = JSON.parse(data.textContent);
    channelName = (header && header.getAttribute('data-channel-name')) || document.title || 'transcript';
    loadHistory();
    (document.querySelector('.discord-transcript-header-search-slot') || document.body).appendChild(shell);
    document.body.appendChild(panel);
    document.body.appendChild(dialog);
    drawBox();
    window.addEventListener('resize', () => {
      if (panel.classList.contains(OPEN)) fitHeader();
    });
    document.addEventListener('click', (event) => {
      if (!panel.contains(event.target)) showSort(false);
      // what was clicked may have been drawn again since, as the X is, and is then in none of them
      if (event.target.isConnected === false) return;
      if (wide.matches || shell.contains(event.target) || panel.contains(event.target) || dialog.contains(event.target)) return;
      setOpen(false);
    });
  });
})();
`;
