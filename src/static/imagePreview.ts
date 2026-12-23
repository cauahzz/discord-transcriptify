/**
 * The media viewer of the client: the image over the page, the others of the
 * same message one key away, a zoom that can be dragged, and who sent it when.
 * What the client also has there and a transcript cannot do, forwarding, is
 * left out, and an image that is embedded in the page is saved, not opened.
 */
export const enableImagePreview = String.raw`
(() => {
  const t = window.__transcript;
  // images smaller than this in an embed are author and footer icons, and opening them would be noise
  const MIN_EMBED_WIDTH = 48;
  const ZOOM = 2.5;
  // how far a pointer goes before a press is a drag, and a finger before it is a swipe
  const DRAG = 4;
  const SWIPE = 50;
  const OPEN = 'is-open';
  const ZOOMED = 'is-zoomed';
  const SELECTOR = [
    'discord-attachment img',
    '.discord-attachment-gallery img',
    '.discord-media-gallery img',
    '.discord-thumbnail',
    '.dmsg-embed img',
    '.dmsg-embed-bare img',
  ].join(',');

  const LENS = 'M15.62 17.03a9 9 0 1 1 1.41-1.41l4.68 4.67a1 1 0 0 1-1.42 1.42l-4.67-4.68ZM17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z';
  const GLYPHS = {
    zoomIn: [LENS, 'M11 7a1 1 0 1 0-2 0v2H7a1 1 0 1 0 0 2h2v2a1 1 0 1 0 2 0v-2h2a1 1 0 1 0 0-2h-2V7Z'],
    zoomOut: [LENS, 'M7 9a1 1 0 0 0 0 2h6a1 1 0 1 0 0-2H7Z'],
    open: ['M15 2a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v6a1 1 0 1 1-2 0V4.41l-4.3 4.3a1 1 0 1 1-1.4-1.42L19.58 3H16a1 1 0 0 1-1-1Z', 'M5 2a3 3 0 0 0-3 3v14a3 3 0 0 0 3 3h14a3 3 0 0 0 3-3v-6a1 1 0 1 0-2 0v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h6a1 1 0 1 0 0-2H5Z'],
    save: ['M12 2a1 1 0 0 1 1 1v10.59l3.3-3.3a1 1 0 1 1 1.4 1.42l-5 5a1 1 0 0 1-1.4 0l-5-5a1 1 0 1 1 1.4-1.42l3.3 3.3V3a1 1 0 0 1 1-1ZM3 20a1 1 0 1 0 0 2h18a1 1 0 1 0 0-2H3Z'],
    more: ['M4 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm10-2a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm8 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z'],
    link: ['M16.32 14.72a1 1 0 0 1 0-1.41l2.51-2.51a3.98 3.98 0 0 0-5.62-5.63l-2.52 2.51a1 1 0 0 1-1.41-1.41l2.52-2.52a5.98 5.98 0 0 1 8.45 8.46l-2.52 2.51a1 1 0 0 1-1.41 0ZM7.68 9.29a1 1 0 0 1 0 1.41l-2.52 2.51a3.98 3.98 0 1 0 5.63 5.63l2.51-2.52a1 1 0 0 1 1.42 1.42l-2.52 2.51a5.98 5.98 0 0 1-8.45-8.45l2.51-2.51a1 1 0 0 1 1.42 0Z', 'M14.7 10.7a1 1 0 0 0-1.4-1.4l-4 4a1 1 0 1 0 1.4 1.4l4-4Z'],
    close: ['M17.3 18.7a1 1 0 0 0 1.4-1.4L13.42 12l5.3-5.3a1 1 0 0 0-1.42-1.4L12 10.58l-5.3-5.3a1 1 0 0 0-1.4 1.42L10.58 12l-5.3 5.3a1 1 0 1 0 1.42 1.4L12 13.42l5.3 5.3Z'],
    previous: ['M3.3 11.3a1 1 0 0 0 0 1.4l8 8a1 1 0 1 0 1.4-1.4L6.42 13H20a1 1 0 1 0 0-2H6.41l6.3-6.3a1 1 0 0 0-1.42-1.4l-8 8Z'],
    next: ['M20.7 12.7a1 1 0 0 0 0-1.4l-8-8a1 1 0 1 0-1.4 1.4l6.29 6.3H4a1 1 0 1 0 0 2h13.59l-6.3 6.3a1 1 0 0 0 1.42 1.4l8-8Z'],
  };
  const glyph = (name, size) =>
    '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" aria-hidden="true">' +
    GLYPHS[name].map((d) => '<path fill="currentColor" fill-rule="evenodd" d="' + d + '"/>').join('') +
    '</svg>';
  const button = (name, label, size, extra = '') =>
    '<button type="button" class="discord-image-preview-' + name + '" aria-label="' + label + '" title="' + label + '"' + extra + '>' + glyph(name, size) + '</button>';

  const overlay = document.createElement('div');
  overlay.className = 'discord-image-preview-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-label', 'Image preview');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('tabindex', '-1');
  overlay.innerHTML =
    '<div class="discord-image-preview-stage"><img class="discord-image-preview-image" alt="" draggable="false" /></div>' +
    '<div class="discord-image-preview-author"></div>' +
    '<div class="discord-image-preview-tools"><button type="button" class="discord-image-preview-zoom"></button>' +
    '<a class="discord-image-preview-source"></a>' +
    button('more', 'More', 16, ' aria-haspopup="true" aria-expanded="false"') +
    '</div>' +
    button('close', 'Close image preview', 20) +
    '<div class="discord-image-preview-menu"></div>' +
    button('previous', 'Previous', 20) +
    button('next', 'Next', 20) +
    '<div class="discord-image-preview-strip"></div>';

  const part = (name) => overlay.querySelector('.discord-image-preview-' + name);
  const stage = part('stage');
  const previewImage = part('image');
  const closeButton = part('close');
  const zoomButton = part('zoom');
  const source = part('source');
  const moreButton = part('more');
  const menu = part('menu');
  const strip = part('strip');

  let previousOverflow = '';
  let opener = null;
  let group = [];
  let at = 0;
  let pan = { x: 0, y: 0 };
  let press = null;
  let dragged = false;

  const isOpen = () => overlay.classList.contains(OPEN);
  const isZoomed = () => overlay.classList.contains(ZOOMED);
  const srcOf = (image) => image.currentSrc || image.src;

  const isPreviewable = (image) => {
    if (!image.matches(SELECTOR)) return false;
    // an image behind a spoiler stays hidden until the spoiler itself is revealed
    if (image.closest('.discord-spoiler, .dmsg-spoiler--hidden')) return false;
    // the picture of a video is the link to it
    if (image.closest('.dmsg-embed-video, a')) return false;
    // a card in a panel goes to its message wherever it is clicked
    if (image.closest('.discord-transcript-result')) return false;
    return !(image.closest('.dmsg-embed') && image.getBoundingClientRect().width < MIN_EMBED_WIDTH);
  };

  // the attachments of a message go together, and so do the images of one gallery or of one embed, without its thumbnail
  const placeOf = (image) =>
    image.closest('.discord-thumbnail, .dmsg-embed-thumbnail, .discord-media-gallery, .dmsg-embed') || image.closest('discord-message');
  const groupOf = (image) => {
    const place = placeOf(image);
    if (!place || place === image) return [image];
    return Array.from(place.querySelectorAll('img')).filter((other) => placeOf(other) === place && isPreviewable(other));
  };

  const nameOf = (image) => {
    const src = srcOf(image);
    let name = '';
    try {
      name = src.startsWith('data:') ? '' : decodeURIComponent(src.split(/[?#]/)[0].split('/').pop());
    } catch {
      // an address that is not encoded properly has no name to show
    }
    return name || image.getAttribute('alt') || 'image';
  };

  /* the zoom */

  const place = () => {
    previewImage.style.transform = isZoomed() ? 'translate(' + pan.x + 'px, ' + pan.y + 'px) scale(' + ZOOM + ')' : '';
  };
  const moveTo = (x, y) => {
    // the image can be dragged until its edge is the edge of the page, and not at all where it is narrower
    const room = (size, page) => Math.max(0, (size * ZOOM - page) / 2);
    const across = room(previewImage.offsetWidth, overlay.clientWidth);
    const down = room(previewImage.offsetHeight, overlay.clientHeight);
    // the image is not centred on the page, as there is more below it than above
    const box = stage.getBoundingClientRect();
    const middle = down > 0 ? overlay.clientHeight / 2 - (box.top + box.height / 2) : 0;
    pan = { x: Math.min(across, Math.max(-across, x)), y: Math.min(middle + down, Math.max(middle - down, y)) };
    place();
  };
  const setZoom = (zoomed) => {
    overlay.classList.toggle(ZOOMED, zoomed);
    const label = zoomed ? 'Zoom Out' : 'Zoom In';
    zoomButton.setAttribute('aria-label', label);
    zoomButton.setAttribute('title', label);
    zoomButton.innerHTML = glyph(zoomed ? 'zoomOut' : 'zoomIn', 16);
    pan = { x: 0, y: 0 };
    if (zoomed) moveTo(0, 0);
    else place();
    // the button that was used goes away with the zoom
    if (zoomed && document.activeElement === zoomButton) closeButton.focus();
  };

  /* what is around the image */

  const showMenu = (open) => {
    menu.classList.toggle(OPEN, open);
    moreButton.setAttribute('aria-expanded', String(open));
    if (!open) return;
    const image = group[at];
    const size = previewImage.naturalWidth ? previewImage.naturalWidth + 'x' + previewImage.naturalHeight : '';
    const detail = (label, value) =>
      value ? '<dt>' + label + '</dt><dd>' + t.escapeHtml(value) + '</dd>' : '';
    menu.innerHTML =
      (srcOf(image).startsWith('data:') ? '' : '<button type="button" data-copy>Copy Media Link' + glyph('link', 18) + '</button>') +
      '<dl>' + detail('Filename', nameOf(image)) + detail('Size', size) + '</dl>';
  };

  const drawAuthor = (message) => {
    const author = part('author');
    author.innerHTML = '';
    if (!message) return;
    const profile = t.profile(message);
    const own = (selector) => Array.from(message.querySelectorAll(selector)).find((node) => node.closest('discord-message') === message);
    const date = new Date(message.getAttribute('data-timestamp'));
    const time = Number.isNaN(date.getTime())
      ? ''
      : date.toLocaleString(undefined, { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
    author.innerHTML =
      t.avatar('discord-image-preview-avatar', profile) +
      '<span class="discord-image-preview-copy"><span class="discord-image-preview-name"' +
      (profile.roleColor ? ' style="color:' + t.escapeHtml(profile.roleColor) + '"' : '') +
      '>' +
      t.escapeHtml(profile.author) +
      '</span>' +
      (own('.discord-author-info > .discord-application-tag:not(.discord-application-tag-op)') ? '<span class="discord-transcript-members-app">APP</span>' : '') +
      '<time>' + t.escapeHtml(time) + '</time></span>';
  };

  const show = (index) => {
    at = (index + group.length) % group.length;
    const image = group[at];
    const src = srcOf(image);
    const embedded = src.startsWith('data:');
    setZoom(false);
    showMenu(false);
    previewImage.src = src;
    previewImage.alt = image.alt || 'Image preview';

    // browsers do not go to an address that holds the image itself
    const label = embedded ? 'Save image' : 'Open in Browser';
    source.setAttribute('href', src);
    source.hidden = !/^(https?|file|blob|data):/i.test(source.href);
    source.setAttribute('aria-label', label);
    source.setAttribute('title', label);
    source.innerHTML = glyph(embedded ? 'save' : 'open', 16);
    if (embedded) {
      source.setAttribute('download', nameOf(image));
      source.removeAttribute('target');
    } else {
      source.removeAttribute('download');
      source.setAttribute('target', '_blank');
      source.setAttribute('rel', 'noopener noreferrer');
    }

    strip.querySelectorAll('button').forEach((item, position) => {
      if (position !== at) {
        item.removeAttribute('aria-current');
        return;
      }
      item.setAttribute('aria-current', 'true');
      if (item.scrollIntoView) item.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
  };

  const closePreview = () => {
    showMenu(false);
    setZoom(false);
    overlay.classList.remove(OPEN);
    previewImage.removeAttribute('src');
    previewImage.alt = '';
    strip.innerHTML = '';
    document.body.style.overflow = previousOverflow;
    // a clicked image is not focusable, so the opener is often the body and focus would stay on a hidden button
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    // the opener may have been removed from the page meanwhile
    if (opener && document.contains(opener)) opener.focus();
    opener = null;
    group = [];
  };

  const openPreview = (image) => {
    opener = document.activeElement;
    previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    group = groupOf(image);
    const alone = group.length < 2;
    overlay.classList.toggle('is-alone', alone);
    strip.innerHTML = alone
      ? ''
      : group
          .map(
            (other, index) =>
              '<button type="button" data-item="' + index + '" aria-label="Item ' + (index + 1) + ' of ' + group.length + '"><img src="' + t.escapeHtml(srcOf(other)) + '" alt="" draggable="false" /></button>'
          )
          .join('');
    drawAuthor(image.closest('discord-message'));
    overlay.classList.add(OPEN);
    show(group.indexOf(image));
    // not a button, which would be outlined for someone who used the mouse
    overlay.focus();
  };

  /* the pointer and the keyboard */

  const clicked = (target) => {
    if (target.closest('.discord-image-preview-source')) return false;
    if (!target.closest('.discord-image-preview-menu, .discord-image-preview-more')) showMenu(false);
    const item = target.closest('[data-item]');
    if (item) show(Number(item.getAttribute('data-item')));
    else if (target.closest('[data-copy]')) {
      t.copyText(srcOf(group[at]));
      showMenu(false);
      moreButton.focus();
    } else if (target.closest('.discord-image-preview-menu')) return false;
    else if (target.closest('.discord-image-preview-previous')) show(at - 1);
    else if (target.closest('.discord-image-preview-next')) show(at + 1);
    else if (target.closest('.discord-image-preview-more')) showMenu(!menu.classList.contains(OPEN));
    else if (target === previewImage || target.closest('.discord-image-preview-zoom')) setZoom(!isZoomed());
    else if (target === overlay || target === stage || target === strip || target.closest('.discord-image-preview-close')) closePreview();
    return true;
  };

  overlay.addEventListener('pointerdown', (event) => {
    dragged = false;
    if (event.target !== previewImage && event.target !== stage) return;
    press = { id: event.pointerId, touch: event.pointerType === 'touch', x: event.clientX, y: event.clientY, from: pan };
  });
  overlay.addEventListener('pointermove', (event) => {
    if (!press || event.pointerId !== press.id) return;
    if (!event.buttons) {
      // let go outside of the window
      press = null;
      return;
    }
    const x = event.clientX - press.x;
    const y = event.clientY - press.y;
    if (Math.hypot(x, y) > DRAG) dragged = true;
    if (dragged && isZoomed()) moveTo(press.from.x + x, press.from.y + y);
  });
  // on the page, since a drag may end outside of the image
  document.addEventListener('pointerup', (event) => {
    if (!press || event.pointerId !== press.id) return;
    const x = event.clientX - press.x;
    const swiped = press.touch && !isZoomed() && Math.abs(x) > SWIPE && Math.abs(x) > Math.abs(event.clientY - press.y);
    press = null;
    if (swiped && group.length > 1) show(at + (x < 0 ? 1 : -1));
  });
  document.addEventListener('pointercancel', () => {
    press = null;
  });
  window.addEventListener('resize', () => {
    if (isOpen() && isZoomed()) moveTo(pan.x, pan.y);
  });

  t.onReady(() => {
    document.body.appendChild(overlay);

    // capture phase: the spoiler's own handler reveals it during bubbling, which would let the revealing click through
    document.addEventListener(
      'click',
      (event) => {
        const target = event.target;
        if (!(target instanceof Element)) return;

        if (overlay.contains(target)) {
          // the click a drag ends with is part of the drag, unlike one of the keyboard, which has no detail
          const drop = dragged && event.detail > 0;
          dragged = false;
          if (drop || clicked(target)) event.preventDefault();
          // the panels of the page stay as they are behind the image
          event.stopPropagation();
          return;
        }

        const image = target.closest('img');
        if (!image || !isPreviewable(image)) return;

        event.preventDefault();
        event.stopPropagation();
        openPreview(image);
      },
      true
    );

    // capture phase, and nothing further: Escape and the arrows would also reach what is open behind the image
    document.addEventListener(
      'keydown',
      (event) => {
        if (!isOpen()) return;
        event.stopPropagation();
        if (event.key === 'Escape') {
          event.preventDefault();
          if (menu.classList.contains(OPEN)) {
            showMenu(false);
            moreButton.focus();
          } else {
            closePreview();
          }
          return;
        }
        if ((event.key === 'ArrowLeft' || event.key === 'ArrowRight') && group.length > 1) {
          event.preventDefault();
          show(at + (event.key === 'ArrowRight' ? 1 : -1));
          return;
        }
        if (event.key !== 'Tab') return;
        // Tab goes around the controls instead of reaching the page behind
        const stops = isZoomed()
          ? [closeButton]
          : Array.from(overlay.querySelectorAll('button, a')).filter((node) => node === closeButton || node.offsetParent !== null);
        const edge = event.shiftKey ? stops[0] : stops[stops.length - 1];
        const outside = event.target === overlay ? event.shiftKey : !overlay.contains(event.target);
        if (event.target !== edge && !outside) return;
        event.preventDefault();
        (event.shiftKey ? stops[stops.length - 1] : stops[0]).focus();
      },
      true
    );
  });
})();
`;
