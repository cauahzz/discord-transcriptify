import { messageCards } from './messageCards';

/** Goes to a message and lights it; also what a reply does on a page without any feature script. */
export const jumpTo = `function jumpTo(node) {
    var distance = Math.abs(node.getBoundingClientRect().top);
    var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // a long way takes longer to scroll than the message stays lit, and the client does not scroll it either
    var near = !still && distance < 3 * window.innerHeight;
    node.scrollIntoView({ behavior: near ? 'smooth' : 'auto', block: 'center' });
    node.classList.remove('is-jumped');
    // read between the two, or the browser would see no change and the animation would not start again
    void node.offsetWidth;
    node.classList.add('is-jumped');
    clearTimeout(node.jumpTimer);
    node.jumpTimer = setTimeout(function () {
      node.classList.remove('is-jumped');
    }, 2000);
  }`;

/**
 * Shared by every client script, which is why it is a separate script and not
 * part of any of them. Emitted once, and only when a feature script follows.
 */
export const prelude = `(function () {
  var queue = [];
  var ready = false;
  var dropdowns = [];
  var revealers = [];
  var dismissal = false;

  function flush() {
    ready = true;
    queue.forEach(run);
    queue = [];
  }

  // one feature's failure must not take the other features down with it
  function run(fn) {
    try {
      fn();
    } catch (error) {
      console.error(error);
    }
  }

  ${jumpTo}
  ${messageCards}

  function copyBySelecting(text) {
    var focused = document.activeElement;
    var field = document.createElement('textarea');
    field.value = text;
    field.style.position = 'fixed';
    field.style.opacity = '0';
    document.body.appendChild(field);
    field.select();
    document.execCommand('copy');
    field.remove();
    if (focused && focused.focus) focused.focus();
  }

  // the panel beside the messages; there is room for one
  var beside = null;

  function hasRoom() {
    return window.matchMedia('(min-width: 901px)').matches;
  }

  function fitHeader() {
    var header = document.querySelector('.discord-transcript-header-bar');
    if (header) document.documentElement.style.setProperty('--dt-header-height', header.offsetHeight + 'px');
  }

  function putBeside(entry) {
    var before = beside;
    beside = entry;
    if (before) {
      before.panel.classList.remove('is-open');
      if (before.changed) before.changed(false);
    }
    document.body.classList.toggle('has-side-panel', Boolean(entry));
    if (!entry) return;
    fitHeader();
    document.documentElement.style.setProperty('--dt-side-width', entry.width);
    entry.panel.classList.add('is-open');
    if (entry.changed) entry.changed(true);
  }

  window.addEventListener('resize', function () {
    if (beside) fitHeader();
  });

  function setOpen(entry, open) {
    entry.panel.classList.toggle('is-open', open);
    entry.button.classList.toggle('is-active', open);
    entry.button.setAttribute('aria-expanded', String(open));
  }

  function closeAll() {
    dropdowns.forEach(function (entry) {
      setOpen(entry, false);
    });
  }

  // one listener pair for every dropdown, added when the first one exists
  function listenForDismissal() {
    if (dismissal) return;
    dismissal = true;
    document.addEventListener('click', function (event) {
      dropdowns.forEach(function (entry) {
        if (!entry.anchor.contains(event.target)) setOpen(entry, false);
      });
    });
    document.addEventListener('keydown', function (event) {
      if (event.key !== 'Escape') return;
      dropdowns.forEach(function (entry) {
        // the focus would otherwise be left on something that is no longer shown
        if (entry.panel.contains(document.activeElement)) entry.button.focus();
      });
      closeAll();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', flush);
  } else {
    ready = true;
  }

  var api = {
    onReady: function (fn) {
      if (ready) run(fn);
      else queue.push(fn);
    },

    // for every value that ends up in an innerHTML string, attribute values included
    escapeHtml: function (value) {
      return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    },

    // a text of the page in its language, and the same for an innerHTML string, where the values are HTML already
    label: function (name, values) {
      return window.$discordLabels.write(name, values);
    },
    html: function (name, values) {
      var marked = {};
      Object.keys(values || {}).forEach(function (key) {
        marked[key] = '{' + key + '}';
      });
      return api.escapeHtml(api.label(name, marked)).replace(/\\{(\\w+)\\}/g, function (whole, key) {
        if (!Object.prototype.hasOwnProperty.call(marked, key)) return whole;
        return typeof values[key] === 'number' ? values[key].toLocaleString(api.locale) : values[key];
      });
    },
    locale: window.$discordLabels.locale,

    // a feature that shows a message some other way than the open details (a thread modal) takes it over by returning true
    onReveal: function (fn) {
      revealers.push(fn);
    },

    // a message inside a collapsed thread cannot be scrolled to until every details around it is open
    reveal: function (node) {
      for (var i = 0; i < revealers.length; i++) {
        if (revealers[i](node)) return;
      }
      for (var thread = node.closest('details'); thread; thread = thread.parentElement && thread.parentElement.closest('details')) {
        thread.open = true;
      }
    },

    goTo: function (node) {
      api.reveal(node);
      jumpTo(node);
    },

    // what a panel shows about the author of a message element; the name and id are attributes the server escaped
    profile: function (node) {
      var id = node.getAttribute('data-author-id') || '';
      var profiles = (window.$discordMessage && window.$discordMessage.profiles) || {};
      var known = profiles[id] || {};
      // the page may show someone it carries no profile of
      var rendered = known.avatar ? null : node.querySelector('.dmsg-message-avatar');
      var color = known.roleColor;
      return {
        author: node.getAttribute('data-author-name') || known.author || api.label('unknownPerson'),
        avatar: known.avatar || (rendered && rendered.getAttribute('src')) || '',
        // #000000 is what a member without a coloured role reports, and it would vanish on the dark panel
        roleColor: /^#[0-9a-f]{3,8}$/i.test(color || '') && color !== '#000000' ? color : '',
      };
    },

    avatar: function (prefix, profile) {
      if (profile.avatar) {
        return '<img class="' + prefix + '" src="' + api.escapeHtml(profile.avatar) + '" alt="" loading="lazy" decoding="async" draggable="false" />';
      }
      var initial = api.escapeHtml((profile.author || '?').trim().charAt(0) || '?');
      return '<span class="' + prefix + ' ' + prefix + '--fallback" aria-hidden="true">' + initial + '</span>';
    },

    copyText: function (text) {
      // a page that is not served over https has no clipboard to write to, and one that is may not be allowed to
      if (!navigator.clipboard) return copyBySelecting(text);
      navigator.clipboard.writeText(text).catch(function () {
        copyBySelecting(text);
      });
    },

    card: card,
    cards: cards,
    place: place,

    // a panel beside the messages, or over them on a narrow page. Opening one closes the other, which comes back
    // after a panel that only goes over it
    side: function (panel, options) {
      var entry = { panel: panel, width: options.width, changed: options.changed };
      var under = null;
      return {
        show: function (open) {
          if (open === (beside === entry)) return;
          if (open) {
            under = options.over && hasRoom() ? beside : null;
            putBeside(entry);
          } else {
            putBeside(hasRoom() ? under : null);
            under = null;
          }
        },
      };
    },

    // the panel under a header tool; at most one is open at a time, and render fills it each time it opens
    dropdown: function (action, render) {
      var button = document.querySelector('[data-transcript-action="' + action + '"]');
      var anchor = button && button.closest('.discord-transcript-' + action + '-anchor');
      if (!button || !anchor) return null;

      var panel = document.createElement('div');
      panel.className = 'discord-transcript-' + action + '-panel';
      panel.setAttribute('role', 'dialog');
      panel.setAttribute('aria-label', button.getAttribute('aria-label') || action);
      anchor.appendChild(panel);

      var entry = { anchor: anchor, button: button, panel: panel };
      dropdowns.push(entry);
      button.addEventListener('click', function () {
        var wasOpen = panel.classList.contains('is-open');
        closeAll();
        if (wasOpen) return;
        // what is picked in it leads to the messages, which a panel covers on a narrow page
        if (!hasRoom()) putBeside(null);
        setOpen(entry, true);
        render(panel);
      });
      listenForDismissal();

      return {
        panel: panel,
        close: function () {
          setOpen(entry, false);
        },
      };
    },
  };

  window.__transcript = api;
})();`;
