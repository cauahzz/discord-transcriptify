/**
 * The card the client opens from a name, an avatar or a mention. It has what
 * the export knows of the person and, in the place of the box to write to them,
 * how much they wrote here.
 */
export const enableProfileCards = String.raw`
(() => {
  const t = window.__transcript;
  const OPEN = 'is-open';
  const GAP = 8;
  // how far what was clicked goes before the card is no longer beside it
  const MOVED = 48;
  // the avatar is read as an image of this many pixels a side
  const SAMPLE = 16;
  const CHECK = 'M7.4,11.17,4,8.62,5,7.26l2,1.53L10.64,4l1.36,1Z';
  const ID = 'M5 2a3 3 0 0 0-3 3v14a3 3 0 0 0 3 3h14a3 3 0 0 0 3-3V5a3 3 0 0 0-3-3H5Zm1.5 5.5h2v9h-2v-9Zm4 0h3.1c2.6 0 4.4 1.7 4.4 4.5s-1.8 4.5-4.4 4.5h-3.1v-9Zm2 1.7v5.6h1c1.5 0 2.4-1 2.4-2.8s-.9-2.8-2.4-2.8h-1Z';
  const DONE = 'M21.7 5.3a1 1 0 0 1 0 1.4l-12 12a1 1 0 0 1-1.4 0l-6-6a1 1 0 1 1 1.4-1.4L9 16.58l11.3-11.3a1 1 0 0 1 1.4 0Z';
  // the first second of Discord, which every id counts from
  const EPOCH = 1420070400000;

  const card = document.createElement('div');
  card.className = 'discord-profile-card';
  card.setAttribute('role', 'dialog');
  card.setAttribute('tabindex', '-1');

  let data = null;
  let opener = null;
  let shownId = '';
  let anchor = null;
  let anchorTop = 0;

  const read = () => {
    if (data) return data;
    const source = document.querySelector('.discord-transcript-profile-cards');
    data = source ? JSON.parse(source.textContent) : { roles: {}, users: {} };
    return data;
  };
  const own = (object, key) => (Object.prototype.hasOwnProperty.call(object, key) ? object[key] : null);

  /** whose card a click asks for, and the message it was in when it is about the author */
  const personOf = (target) => {
    const mention = target.closest('discord-mention[data-user-id]');
    if (mention) return { anchor: mention, id: mention.getAttribute('data-user-id'), name: mention.textContent.trim().replace(/^@/, '') };
    const row = target.closest('.discord-transcript-members-row[data-user-id]');
    const name = row || target.closest('.discord-author-username, .discord-author-avatar img');
    if (!name) return null;
    const id = row ? row.getAttribute('data-user-id') : '';
    const message = row
      ? Array.from(document.querySelectorAll('discord-message[data-author-id]')).find((node) => node.getAttribute('data-author-id') === id)
      : name.closest('discord-message[data-author-id]');
    // the component may draw the name of someone the message does not say the id of
    if (!message) return null;
    return { anchor: name, id: message.getAttribute('data-author-id'), message };
  };

  const day = (value) => new Date(value).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  const section = (title, body) =>
    body ? '<section><h3>' + title + '</h3>' + body + '</section>' : '';

  const draw = (person) => {
    const { users, roles } = read();
    const known = own(users, person.id) || {};
    const seen = person.message ? t.profile(person.message) : null;
    const profiles = (window.$discordMessage && window.$discordMessage.profiles) || {};
    const profile = own(profiles, person.id) || {};
    // the message has the name of a webhook, which is another one in the next message
    const name = (seen && seen.author) || known.name || person.name || 'Unknown User';
    // the images of the page are small; the card shows one at more than twice their size
    const avatar = String((seen && seen.avatar) || known.avatar || profile.avatar || '').replace(/([?&]size=)64\b/, '$1' + '256');
    const app = known.app || (person.message && person.message.querySelector('.discord-author-info > .discord-application-tag') ? { verified: false } : null);
    const tag = typeof profile.serverTagText === 'string' ? profile.serverTagText.trim() : '';
    const badge = typeof profile.serverTagBadge === 'string' && /^(https|data):/.test(profile.serverTagBadge) ? profile.serverTagBadge : '';

    const server = document.querySelector('.discord-transcript-header-guild');
    const created = known.username && /^\d{17,}$/.test(person.id) ? Number(BigInt(person.id) >> 22n) + EPOCH : 0;
    const since =
      (created ? '<span>Discord: ' + t.escapeHtml(day(created)) + '</span>' : '') +
      (known.joined ? '<span>' + t.escapeHtml(server ? server.textContent.trim() : 'Server') + ': ' + t.escapeHtml(day(known.joined)) + '</span>' : '');
    const listed = (known.roles || [])
      .map((id) => own(roles, id))
      .filter(Boolean)
      .map((role) => '<li><i' + (role.color ? ' style="background:' + t.escapeHtml(role.color) + '"' : '') + '></i>' + t.escapeHtml(role.name) + '</li>')
      .join('');
    const count = Array.from(document.querySelectorAll('discord-message[data-author-id]')).filter((node) => node.getAttribute('data-author-id') === person.id).length;

    shownId = person.id;
    card.setAttribute('aria-label', 'Profile of ' + name);
    card.innerHTML =
      '<div class="discord-profile-card-banner"' + (known.banner ? ' style="background:' + t.escapeHtml(known.banner) + '"' : '') + '></div>' +
      (/^\d+$/.test(person.id)
        ? '<button type="button" class="discord-profile-card-id"></button>'
        : '') +
      t.avatar('discord-profile-card-avatar', { author: name, avatar }) +
      '<div class="discord-profile-card-body"><div><div class="discord-profile-card-title"><span class="discord-profile-card-name">' + t.escapeHtml(name) + '</span>' +
      (app
        ? '<span class="discord-transcript-members-app">' +
          (app.verified ? '<svg width="16" height="16" viewBox="0 0 16 15.2" role="img" aria-label="Verified"><path fill="currentColor" d="' + CHECK + '"/></svg>' : '') +
          'APP</span>'
        : '') +
      '</div>' +
      (known.username || tag
        ? '<div class="discord-profile-card-username">' + t.escapeHtml(known.username || '') +
          (tag
            ? '<span class="discord-server-tag">' +
              (badge ? '<img class="discord-server-tag-badge" src="' + t.escapeHtml(badge) + '" alt="" />' : '') +
              '<span class="discord-server-tag-text">' + t.escapeHtml(tag) + '</span></span>'
            : '') +
          '</div>'
        : '') +
      '</div>' +
      section('Member Since', since && '<div class="discord-profile-card-since">' + since + '</div>') +
      section('Roles', listed && '<ul class="discord-profile-card-roles">' + listed + '</ul>') +
      section('Messages', count ? '<div>' + count.toLocaleString() + ' in this transcript</div>' : '') +
      '</div>';
    markId(false);
    if (!known.banner && avatar) tint(avatar);
  };

  // without a colour of their own the client paints the banner in the one of the avatar
  const tint = (avatar) => {
    const banner = card.querySelector('.discord-profile-card-banner');
    const image = document.createElement('img');
    image.crossOrigin = 'anonymous';
    image.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = SAMPLE;
        const context = canvas.getContext('2d');
        context.drawImage(image, 0, 0, SAMPLE, SAMPLE);
        const pixels = context.getImageData(0, 0, SAMPLE, SAMPLE).data;
        const sum = [0, 0, 0, 0];
        for (let at = 0; at < pixels.length; at += 4) {
          // what is transparent has a colour too, which nobody sees
          const alpha = pixels[at + 3];
          for (let part = 0; part < 3; part++) sum[part] += pixels[at + part] * alpha;
          sum[3] += alpha;
        }
        if (sum[3]) banner.style.background = 'rgb(' + sum.slice(0, 3).map((part) => Math.round(part / sum[3])).join() + ')';
      } catch {
        // a site that does not share its images with a page leaves the banner as it is
      }
    };
    image.src = avatar;
  };

  const markId = (copied) => {
    const button = card.querySelector('.discord-profile-card-id');
    if (!button) return;
    const label = copied ? 'Copied' : 'Copy User ID';
    button.setAttribute('aria-label', label);
    button.setAttribute('title', label);
    button.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="' + (copied ? DONE : ID) + '"/></svg>';
  };

  // beside what was clicked, on the side with room, and never outside of the page
  const place = () => {
    const box = anchor.getBoundingClientRect();
    const width = card.offsetWidth;
    const right = box.right + GAP;
    const left = right + width + GAP <= window.innerWidth ? right : box.left - GAP - width;
    const inside = (value, size, page) => Math.max(GAP, Math.min(value, page - size - GAP));
    card.style.left = inside(left, width, window.innerWidth) + 'px';
    card.style.top = inside(box.top, card.offsetHeight, window.innerHeight) + 'px';
  };

  const close = (refocus) => {
    if (!card.classList.contains(OPEN)) return;
    card.classList.remove(OPEN);
    if (refocus && opener && opener.focus) opener.focus();
    opener = null;
  };
  const open = (person) => {
    draw(person);
    anchor = person.anchor;
    anchorTop = anchor.getBoundingClientRect().top;
    opener = document.activeElement;
    card.scrollTop = 0;
    card.classList.add(OPEN);
    place();
    card.focus({ preventScroll: true });
  };

  t.onReady(() => {
    document.body.appendChild(card);

    card.addEventListener('click', (event) => {
      // a panel that is open behind it stays so
      event.stopPropagation();
      if (!event.target.closest('.discord-profile-card-id')) return;
      t.copyText(shownId);
      markId(true);
    });

    document.addEventListener('click', (event) => {
      const target = event.target;
      if (!(target instanceof Element) || card.contains(target)) return;
      const person = personOf(target);
      const again = person && card.classList.contains(OPEN) && person.anchor === anchor;
      close(false);
      if (!person || again) return;
        open(person);
    });

    // capture phase, and nothing further: the panel behind it also closes with Escape
    document.addEventListener(
      'keydown',
      (event) => {
        if (event.key === 'Escape' && card.classList.contains(OPEN)) {
          event.preventDefault();
          event.stopPropagation();
          close(true);
          return;
        }
        if (event.key !== 'Enter' && event.key !== ' ') return;
        const row = event.target instanceof Element && event.target.matches('.discord-transcript-members-row[data-user-id]') && personOf(event.target);
        if (!row) return;
        event.preventDefault();
        open(row);
      },
      true
    );

    // an image that loads above also moves the page a little, which is no reason to close
    document.addEventListener(
      'scroll',
      () => {
        if (anchor && Math.abs(anchor.getBoundingClientRect().top - anchorTop) > MOVED) close(false);
      },
      { capture: true, passive: true }
    );
    window.addEventListener('resize', () => close(false));
  });
})();
`;
