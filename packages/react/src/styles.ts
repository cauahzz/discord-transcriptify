/**
 * The stylesheet of the components, also in `styles.css`. Measured on the client in its dark theme. Everything starts
 * with `dmsg`, and each part says what it needs, since the page it lands on may have reset it.
 */
export const styles = `
  /* no weight, so that any rule of the page can change a color */
  :where(:root) {
    --dmsg-font: 'gg sans', 'Noto Sans', 'Helvetica Neue', Helvetica, Arial, sans-serif;
    --dmsg-font-mono: 'gg mono', 'Source Code Pro', Consolas, 'Andale Mono WT', 'Andale Mono', 'Lucida Console',
      'Lucida Sans Typewriter', 'DejaVu Sans Mono', 'Bitstream Vera Sans Mono', 'Liberation Mono', 'Nimbus Mono L',
      Monaco, 'Courier New', Courier, monospace;
    --dmsg-text: #efeff1;
    --dmsg-text-strong: #fbfbfb;
    --dmsg-text-subtle: #abacb2;
    --dmsg-text-muted: #96979e;
    --dmsg-text-quiet: #81828a;
    --dmsg-link: #4d96ee;
    --dmsg-brand: #5865f2;
    --dmsg-surface: #242429;
    --dmsg-surface-highest: #2c2d32;
    --dmsg-surface-raised: #28282d;
    --dmsg-surface-lowest: #1a1a1e;
    --dmsg-surface-low: #202024;
    --dmsg-positive: #3d9e60;
    --dmsg-danger: #f87e7a;
    --dmsg-border-subtle: rgba(148, 148, 156, 0.12);
    --dmsg-border: rgba(150, 150, 160, 0.2);
    --dmsg-button: rgba(151, 151, 159, 0.12);
    --dmsg-button-hover: rgba(149, 149, 162, 0.16);
    --dmsg-quote-bar: #474851;
    --dmsg-time: rgba(149, 149, 162, 0.16);
    --dmsg-mention: #a9bbff;
    --dmsg-mention-background: rgba(88, 100, 242, 0.24);
    --dmsg-spoiler: #666770;
    --dmsg-spoiler-hover: #84858d;
    --dmsg-spoiler-revealed: rgba(152, 152, 159, 0.12);
    --dmsg-code: #e4e4e6;
    --dmsg-code-background: rgba(89, 102, 242, 0.08);
  }

  /* Text */
  .dmsg-markdown {
    color: var(--dmsg-text);
    font-family: var(--dmsg-font);
    font-size: var(--dmsg-text-size, 16px);
    line-height: var(--dmsg-text-line, 22px);
    overflow-wrap: break-word;
    white-space: break-spaces;
  }

  /* the line above a reply takes the look of where it is */
  .dmsg-markdown--inline {
    color: inherit;
    font: inherit;
    white-space: inherit;
  }

  .dmsg-strong {
    font-weight: 700;
  }

  .dmsg-em {
    font-style: italic;
  }

  .dmsg-underline {
    text-decoration: underline;
  }

  .dmsg-strikethrough {
    text-decoration: line-through;
  }

  .dmsg-link {
    color: var(--dmsg-link);
    text-decoration: none;
    word-break: break-word;
  }

  .dmsg-link:hover {
    text-decoration: underline;
  }

  .dmsg-heading {
    display: block;
    margin: 16px 0 8px;
    padding: 0;
    color: var(--dmsg-text-strong);
    font-family: var(--dmsg-font);
    font-weight: 600;
    line-height: 1.375em;
  }

  .dmsg-heading--1 {
    font-size: 24px;
  }

  .dmsg-heading--2 {
    font-size: 20px;
  }

  .dmsg-heading--3 {
    font-size: 16px;
  }

  .dmsg-heading--first {
    margin-top: 8px;
  }

  .dmsg-heading--3.dmsg-heading--first {
    margin-top: 4px;
  }

  .dmsg-heading--inline {
    padding-inline-end: 16px;
    font-weight: 600;
  }

  .dmsg-subtext {
    display: block;
    color: var(--dmsg-text-subtle);
    font-size: 14px;
    line-height: 19.25px;
  }

  .dmsg-list {
    margin: 4px 0 0 16px;
    padding: 0;
    list-style: disc outside;
  }

  .dmsg-list--ordered {
    list-style-type: decimal;
  }

  .dmsg-list .dmsg-list:not(.dmsg-list--ordered) {
    list-style-type: circle;
  }

  .dmsg-list-item {
    display: list-item;
    margin: 0 0 4px;
    white-space: break-spaces;
  }

  .dmsg-quote {
    display: flex;
    margin: 4px 0;
  }

  .dmsg-quote-bar {
    flex: 0 0 auto;
    width: 4px;
    border-radius: 4px;
    background-color: var(--dmsg-quote-bar);
  }

  .dmsg-quote-text {
    box-sizing: border-box;
    max-width: 90%;
    margin: 0;
    padding: 0 8px 0 12px;
    border: 0;
    color: var(--dmsg-text-subtle);
    font-style: inherit;
  }

  .dmsg-time {
    padding: 0 2px;
    border-radius: 3px;
    background-color: var(--dmsg-time);
  }

  .dmsg-emoji {
    display: inline-block;
    width: 1.375em;
    max-width: none;
    height: 1.375em;
    vertical-align: bottom;
    object-fit: contain;
  }

  .dmsg-markdown--inline .dmsg-emoji {
    width: 1.25em;
    height: 1.25em;
    vertical-align: text-top;
  }

  .dmsg-markdown--large-emoji .dmsg-emoji {
    width: 48px;
    height: 48px;
    padding: 4px 0;
    box-sizing: content-box;
  }

  /* Mentions */
  .dmsg-mention {
    padding: 0 2px;
    border-radius: 3px;
    background-color: var(--dmsg-mention-background);
    color: var(--dmsg-mention);
    font-weight: 500;
    unicode-bidi: plaintext;
    transition:
      background-color 50ms ease-out,
      color 50ms ease-out;
  }

  .dmsg-mention:not(.dmsg-mention--colored):hover {
    background-color: var(--dmsg-brand);
    color: #fff;
  }

  .dmsg-mention-icon {
    display: inline-block;
    width: 1em;
    height: 1em;
    margin: 0 4px 3.2px 0;
    vertical-align: middle;
  }

  /* Spoilers */
  .dmsg-spoiler {
    border-radius: 4px;
    background-color: var(--dmsg-spoiler-revealed);
    -webkit-box-decoration-break: clone;
    box-decoration-break: clone;
    transition: background-color 0.2s;
  }

  .dmsg-spoiler--hidden {
    background-color: var(--dmsg-spoiler);
    color: transparent;
    cursor: pointer;
  }

  .dmsg-spoiler--hidden:hover {
    background-color: var(--dmsg-spoiler-hover);
  }

  .dmsg-spoiler--hidden:not(.dmsg-spoiler--block) * {
    border-color: transparent !important;
    background-color: transparent !important;
    color: transparent !important;
    pointer-events: none;
  }

  .dmsg-spoiler--hidden:not(.dmsg-spoiler--block) :is(img, svg) {
    opacity: 0;
  }

  /* a block has lines of its own, which the bar of the text does not reach */
  .dmsg-spoiler--hidden:not(.dmsg-spoiler--block) :is(.dmsg-heading, .dmsg-subtext, .dmsg-list-item, .dmsg-quote-text, .dmsg-code-block) {
    border-radius: 4px;
    background-color: var(--dmsg-spoiler) !important;
  }

  /* Code */
  .dmsg-inline-code {
    margin: -0.2em 0;
    padding: 0 0.2em;
    border: 1px solid var(--dmsg-border);
    border-radius: 4px;
    background-color: var(--dmsg-code-background);
    color: inherit;
    font-family: var(--dmsg-font-mono);
    font-size: 85%;
    line-height: 18px;
    text-indent: 0;
    white-space: pre-wrap;
  }

  .dmsg-code-block {
    box-sizing: border-box;
    max-width: 90%;
    margin: 6px 0 0;
    padding: 0;
    border: 0;
    border-radius: 4px;
    background: none;
    color: var(--dmsg-code);
    font-family: var(--dmsg-font-mono);
    font-size: 14px;
    line-height: 18px;
    white-space: pre-wrap;
  }

  .dmsg-code-block > code {
    display: block;
    padding: 0.5em;
    border: 1px solid var(--dmsg-border);
    border-radius: 4px;
    background-color: var(--dmsg-code-background);
    color: inherit;
    font: inherit;
    overflow-x: auto;
    text-indent: 0;
    white-space: inherit;
  }

  .dmsg-code-block :is(.hljs-doctag, .hljs-keyword, .hljs-template-tag, .hljs-template-variable, .hljs-section) {
    color: #ff9691;
  }

  .dmsg-code-block .hljs-variable.language_ {
    color: #ff9691;
  }

  .dmsg-code-block :is(.hljs-type, .hljs-built_in, .hljs-name, .hljs-quote, .hljs-selector-pseudo, .hljs-selector-tag) {
    color: #ff8be2;
  }

  .dmsg-code-block .hljs-title {
    color: #9db0ff;
  }

  .dmsg-code-block :is(.hljs-attr, .hljs-attribute, .hljs-bullet, .hljs-link) {
    color: #82b7f8;
  }

  .dmsg-code-block :is(.hljs-meta, .hljs-symbol) {
    color: #f49f00;
  }

  .dmsg-code-block .hljs-property {
    color: #63c1ca;
  }

  .dmsg-code-block .hljs-number {
    color: #efa275;
  }

  .dmsg-code-block .hljs-operator {
    color: #ffaba6;
  }

  .dmsg-code-block :is(.hljs-string, .hljs-regexp) {
    color: #73c48b;
  }

  .dmsg-code-block :is(.hljs-code, .hljs-comment, .hljs-formula) {
    color: #999aa1;
  }

  .dmsg-code-block .hljs-meta .hljs-keyword {
    color: #ff9691;
  }

  .dmsg-code-block :is(.hljs-section, .hljs-strong) {
    font-weight: 700;
  }

  .dmsg-code-block .hljs-emphasis {
    font-style: italic;
  }

  .dmsg-code-block .hljs-link {
    text-decoration: underline;
  }

  .dmsg-code-block .hljs-addition {
    background-color: rgba(0, 132, 66, 0.12);
    color: #7ac991;
  }

  .dmsg-code-block .hljs-deletion {
    background-color: rgba(214, 41, 58, 0.12);
    color: #ff9691;
  }

  .dmsg-ansi-30 { color: #4f545c; }
  .dmsg-ansi-31 { color: #dc322f; }
  .dmsg-ansi-32 { color: #859900; }
  .dmsg-ansi-33 { color: #b58900; }
  .dmsg-ansi-34 { color: #268bd2; }
  .dmsg-ansi-35 { color: #d33682; }
  .dmsg-ansi-36 { color: #2aa198; }
  .dmsg-ansi-37 { color: #ffffff; }
  .dmsg-ansi-40 { background-color: #002b36; }
  .dmsg-ansi-41 { background-color: #cb4b16; }
  .dmsg-ansi-42 { background-color: #586e75; }
  .dmsg-ansi-43 { background-color: #657b83; }
  .dmsg-ansi-44 { background-color: #839496; }
  .dmsg-ansi-45 { background-color: #6c71c4; }
  .dmsg-ansi-46 { background-color: #93a1a1; }
  .dmsg-ansi-47 { background-color: #fdf6e3; }
  .dmsg-ansi-bold { font-weight: 700; }
  .dmsg-ansi-underline { text-decoration: underline; }

  /* Embeds */
  .dmsg-embed {
    --dmsg-text-size: 14px;
    --dmsg-text-line: 18px;
    box-sizing: border-box;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    width: var(--dmsg-embed-width, fit-content);
    /* the text of the client goes up to 516 pixels, and the borders are around it */
    max-width: min(100%, 521px);
    border: 1px solid var(--dmsg-border-subtle);
    border-inline-start: 4px solid var(--dmsg-border);
    border-radius: 4px;
    background-color: var(--dmsg-surface);
    color: var(--dmsg-text);
    font-family: var(--dmsg-font);
    font-size: 16px;
    font-weight: 400;
    line-height: 22px;
    text-align: start;
  }

  .dmsg-embed-grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    padding: 2px 16px 16px 12px;
    overflow: hidden;
    /* a long word next to a thumbnail breaks instead of pushing it off a narrow screen */
    overflow-wrap: anywhere;
  }

  .dmsg-embed-grid--thumbnail {
    grid-template-columns: minmax(0, 1fr) min-content;
  }

  .dmsg-embed-grid > * {
    grid-column: 1 / 1;
    min-width: 0;
    margin-top: 8px;
    unicode-bidi: plaintext;
  }

  .dmsg-embed-provider {
    font-size: 12px;
    line-height: 16px;
  }

  .dmsg-embed-provider-link {
    color: var(--dmsg-text-subtle);
    text-decoration: none;
  }

  .dmsg-embed-provider-link:hover {
    color: var(--dmsg-text-strong);
    text-decoration: underline;
  }

  .dmsg-embed-author {
    display: flex;
    align-items: center;
  }

  .dmsg-embed-author-icon {
    flex: 0 0 auto;
    width: 24px;
    max-width: none;
    height: 24px;
    margin-inline-end: 8px;
    border-radius: 50%;
    object-fit: contain;
  }

  .dmsg-embed-author-name {
    flex: 1 1 0%;
    min-width: 0;
    color: var(--dmsg-text-strong);
    font-size: 14px;
    font-weight: 600;
  }

  .dmsg-embed-author-link {
    color: inherit;
    text-decoration: none;
  }

  .dmsg-embed-title {
    --dmsg-text-size: 16px;
    --dmsg-text-line: 22px;
    display: inline-block;
    color: var(--dmsg-text-strong);
    font-weight: 600;
  }

  .dmsg-embed-title-link {
    color: var(--dmsg-link);
    text-decoration: none;
  }

  .dmsg-embed-author-link:hover,
  .dmsg-embed-title-link:hover {
    text-decoration: underline;
  }

  .dmsg-embed-title .dmsg-markdown,
  .dmsg-embed-field-name .dmsg-markdown {
    color: inherit;
  }

  .dmsg-embed-description,
  .dmsg-embed-field-value {
    font-size: 14px;
    line-height: 18px;
  }

  .dmsg-embed-fields {
    display: grid;
    grid-template-columns: repeat(12, minmax(0, 1fr));
    gap: 8px;
  }

  .dmsg-embed-field {
    min-width: 0;
  }

  .dmsg-embed-field-name {
    margin-bottom: 2px;
    color: var(--dmsg-text-strong);
    font-size: 14px;
    font-weight: 600;
    line-height: 18px;
  }

  .dmsg-embed .dmsg-emoji {
    width: 18px;
    height: 18px;
    padding: 0;
  }

  .dmsg-embed .dmsg-heading .dmsg-emoji {
    width: 1.375em;
    height: 1.375em;
  }

  .dmsg-embed .dmsg-quote-text,
  .dmsg-embed .dmsg-code-block {
    max-width: 100%;
  }

  .dmsg-embed-thumbnail {
    display: block;
    width: auto;
    max-width: 80px;
    height: auto;
    max-height: 80px;
    margin-inline-start: 16px;
    border-radius: 4px;
  }

  .dmsg-embed-grid > .dmsg-embed-thumbnail {
    grid-area: 1 / 2 / 8 / 2;
    justify-self: end;
    align-self: start;
  }

  /* the media goes under the thumbnail, across the whole embed */
  .dmsg-embed-grid--thumbnail > .dmsg-embed-media,
  .dmsg-embed-grid--thumbnail > .dmsg-embed-footer {
    grid-column: 1 / 3;
  }

  .dmsg-embed-grid > .dmsg-embed-media {
    margin-top: 16px;
    border-radius: 4px;
  }

  /* the width of the player of the client, which the embed around it follows */
  .dmsg-embed-audio {
    box-sizing: border-box;
    display: flex;
    width: 432px;
    max-width: 100%;
    padding: 20px 16px 16px;
    border: 1px solid var(--dmsg-border-subtle);
    border-radius: 8px;
    background-color: var(--dmsg-surface-lowest);
  }

  .dmsg-embed-audio > .dmsg-file-player {
    margin-top: 0;
  }

  .dmsg-embed-grid > .dmsg-embed-audio:first-child {
    margin-top: 0;
  }

  .dmsg-embed-image {
    display: block;
    width: var(--dmsg-media-fill, auto);
    max-width: min(100%, var(--dmsg-media-width, 400px));
    height: auto;
    max-height: 300px;
    border-radius: 4px;
    aspect-ratio: var(--dmsg-media-ratio, auto);
  }

  .dmsg-embed-video {
    display: block;
    position: relative;
  }

  .dmsg-embed-play {
    position: absolute;
    top: 50%;
    left: 50%;
    display: inline-flex;
    padding: 8px 20px;
    border-radius: 20px;
    background: rgba(0, 0, 0, 0.6);
    color: #fff;
    transform: translate(-50%, -50%);
  }

  .dmsg-embed-video:hover .dmsg-embed-play {
    background: rgba(0, 0, 0, 0.8);
  }

  .dmsg-embed-play-icon {
    display: block;
    width: 24px;
    height: 24px;
  }

  .dmsg-embed-footer {
    display: flex;
    align-items: center;
    font-size: 12px;
    font-weight: 500;
    line-height: 16px;
  }

  .dmsg-embed-footer-icon {
    flex: 0 0 auto;
    width: 20px;
    max-width: none;
    height: 20px;
    margin-inline-end: 8px;
    border-radius: 50%;
    object-fit: contain;
  }

  .dmsg-embed-footer-text {
    min-width: 0;
  }

  .dmsg-embed-footer-separator {
    display: inline-block;
    margin: 0 4px;
  }

  .dmsg-embed-bare {
    max-width: 100%;
  }

  /* Spoilers of anything that is not text */
  .dmsg-spoiler--block {
    position: relative;
    width: fit-content;
    max-width: 100%;
    overflow: hidden;
    border-radius: 8px;
    background-color: transparent;
  }

  /* the list of a menu goes past the end of its container */
  .dmsg-spoiler--block:not(.dmsg-spoiler--hidden):has(> .dmsg-container) {
    overflow: visible;
  }

  .dmsg-spoiler--block:has(> .dmsg-embed) {
    border-radius: 4px;
  }

  .dmsg-spoiler--block.dmsg-spoiler--hidden {
    background-color: var(--dmsg-spoiler);
    box-shadow: 0.5px 0.5px 1px 1px rgba(0, 0, 0, 0.08);
    user-select: none;
  }

  .dmsg-spoiler--block.dmsg-spoiler--hidden:hover {
    background-color: var(--dmsg-spoiler-hover);
  }

  .dmsg-spoiler--block.dmsg-spoiler--hidden > * {
    filter: blur(44px);
    pointer-events: none;
  }

  .dmsg-spoiler--block.dmsg-spoiler--hidden::after {
    content: attr(data-label);
    position: absolute;
    top: 50%;
    left: 50%;
    padding: 8px 12px;
    border-radius: 20px;
    background-color: rgba(0, 0, 0, 0.6);
    color: var(--dmsg-code);
    font-family: var(--dmsg-font);
    font-size: 15px;
    font-weight: 600;
    letter-spacing: 0.5px;
    line-height: 15px;
    text-transform: uppercase;
    transform: translate(-50%, -50%);
    transition: background-color 0.1s ease;
  }

  .dmsg-spoiler--block.dmsg-spoiler--hidden:hover::after {
    background-color: rgba(0, 0, 0, 0.88);
  }

  /* Components */
  .dmsg-components {
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-width: 0;
    max-width: 100%;
    font-family: var(--dmsg-font);
  }

  .dmsg-components--v2 {
    gap: 8px;
    width: fit-content;
    max-width: min(600px, 100%);
  }

  /* a gallery has no width of its own, and neither has a text around a float, so they ask for all there is */
  .dmsg-components--v2:has(.dmsg-gallery, .dmsg-section--wrapped) {
    width: 100%;
  }

  .dmsg-components--v2 > .dmsg-spoiler:has(> .dmsg-container) {
    width: auto;
  }

  .dmsg-action-row {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .dmsg-text-display {
    min-width: 0;
    font-size: var(--dmsg-text-size, 16px);
    line-height: var(--dmsg-text-line, 22px);
    overflow-wrap: anywhere;
  }

  /* what is around it already keeps its distance */
  .dmsg-text-display .dmsg-heading--first {
    margin-top: 0;
  }

  .dmsg-text-display .dmsg-heading--last {
    margin-bottom: 0;
  }

  .dmsg-text-display .dmsg-quote-text,
  .dmsg-text-display .dmsg-code-block {
    max-width: none;
  }

  .dmsg-separator {
    align-self: stretch;
  }

  .dmsg-separator--large {
    margin: 8px 0;
  }

  .dmsg-separator--divider {
    border-bottom: 1px solid var(--dmsg-border);
  }

  .dmsg-container {
    --dmsg-text-size: 14px;
    --dmsg-text-line: 1.375;
    position: relative;
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-width: 0;
    padding: 16px;
    border: 1px solid var(--dmsg-border-subtle);
    border-radius: 8px;
    background-color: var(--dmsg-surface);
  }

  .dmsg-container .dmsg-subtext {
    font-size: 12px;
    line-height: 16.5px;
  }

  /* as large as the container, to have its corners: clipping them would clip an open menu too */
  .dmsg-container--accent::before {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: 7px;
    background: linear-gradient(var(--dmsg-accent) 0 0) left / 4px 100% no-repeat;
    pointer-events: none;
  }

  .dmsg-section {
    display: flex;
    align-items: flex-start;
    gap: 12px;
  }

  .dmsg-section-text {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
  }

  /* it can come before the text in the page, but never on the screen */
  .dmsg-accessory {
    flex: none;
    order: 1;
  }

  /* an image that was left out */
  .dmsg-accessory:empty {
    display: none;
  }

  /* a line as tall as the button, with the text in the middle of it; a picture has the text at its top */
  .dmsg-section:has(> .dmsg-accessory--control) > .dmsg-section-text {
    justify-content: center;
    min-height: 32px;
  }

  /* a large heading is just taller than the button, which the client then keeps apart from what follows */
  .dmsg-section:has(> .dmsg-section-text > :only-child .dmsg-heading--1) > .dmsg-accessory--control {
    margin-block-end: 4px;
  }

  .dmsg-section--wrapped {
    display: flow-root;
  }

  .dmsg-section--wrapped > .dmsg-accessory {
    float: inline-end;
    margin-block-end: 4px;
    margin-inline-start: 12px;
  }

  .dmsg-section--wrapped > .dmsg-accessory--control {
    max-width: calc(50% - 12px);
  }

  .dmsg-section--wrapped > .dmsg-section-text {
    display: block;
  }

  .dmsg-section--wrapped > .dmsg-section-text > * + * {
    margin-top: 4px;
  }

  .dmsg-thumbnail {
    display: block;
    width: 85px;
    max-width: none;
    height: 85px;
    border-radius: 8px;
    object-fit: cover;
  }

  .dmsg-thumbnail--medium,
  .dmsg-thumbnail--medium-responsive {
    width: 60px;
    height: 60px;
  }

  .dmsg-thumbnail--small {
    width: 40px;
    height: 40px;
  }

  /* the client goes by the room of the message, whose sides take up 96 pixels of the page */
  @media (max-width: 576px) {
    .dmsg-thumbnail {
      width: 60px;
      height: 60px;
    }

    .dmsg-thumbnail--large {
      width: 85px;
      height: 85px;
    }

    .dmsg-thumbnail--medium-responsive,
    .dmsg-thumbnail--small {
      width: 40px;
      height: 40px;
    }
  }

  /* Collapsibles */
  .dmsg-collapsible {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    min-width: 0;
    padding: 16px;
    border: 1px solid var(--dmsg-border-subtle);
    border-radius: 8px;
    background-color: var(--dmsg-surface);
  }

  .dmsg-container > .dmsg-collapsible {
    padding: 0;
    border: 0;
    border-radius: 0;
    background: none;
  }

  .dmsg-container > .dmsg-collapsible:not(:last-child) {
    padding-bottom: 8px;
    border-bottom: 1px solid var(--dmsg-border-subtle);
  }

  .dmsg-collapsible-item {
    padding: 8px 0;
    border-bottom: 1px solid var(--dmsg-border-subtle);
  }

  .dmsg-collapsible-item:first-child {
    padding-top: 0;
  }

  .dmsg-collapsible-item:last-child {
    padding-bottom: 0;
    border-bottom: 0;
  }

  .dmsg-collapsible-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    list-style: none;
  }

  .dmsg-collapsible-header:is(summary) {
    cursor: pointer;
    user-select: none;
  }

  .dmsg-collapsible-header::-webkit-details-marker {
    display: none;
  }

  .dmsg-collapsible-header:focus-visible {
    border-radius: 4px;
    outline: 2px solid var(--dmsg-brand);
    outline-offset: 2px;
  }

  .dmsg-collapsible-text {
    display: flex;
    flex-direction: column;
    min-width: 0;
    overflow-wrap: anywhere;
  }

  .dmsg-collapsible-label {
    overflow: hidden;
    color: var(--dmsg-text);
    font-size: 14px;
    font-weight: 500;
    line-height: 18px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .dmsg-collapsible-description {
    display: -webkit-box;
    overflow: hidden;
    color: var(--dmsg-text-muted);
    font-size: 12px;
    font-weight: 400;
    line-height: 16px;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
  }

  .dmsg-collapsible-chevron {
    flex-shrink: 0;
    width: 18px;
    height: 18px;
    color: var(--dmsg-text);
    transform: rotate(-90deg);
    transition: transform 0.2s ease-out;
  }

  .dmsg-collapsible-item:is([open], .dmsg-collapsible-item--expanded) > .dmsg-collapsible-header > .dmsg-collapsible-chevron {
    transform: none;
  }

  .dmsg-collapsible-panel {
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-width: 0;
    padding-top: 8px;
  }

  /* a closed item counts for the width of the message, so what is in it is laid out, without any height */
  .dmsg-collapsible-item::details-content {
    height: 0;
    overflow: hidden;
    content-visibility: visible;
    visibility: hidden;
    interpolate-size: allow-keywords;
    transition:
      height 0.2s ease-in-out,
      visibility 0.2s;
  }

  .dmsg-collapsible-item[open]::details-content {
    height: auto;
    /* the list of a menu goes past the end of the item */
    overflow: visible;
    visibility: visible;
    transition:
      height 0.2s ease-in-out,
      visibility 0.2s,
      overflow 0s 0.2s allow-discrete;
  }

  @media (prefers-reduced-motion: reduce) {
    .dmsg-collapsible-chevron,
    .dmsg-collapsible-item::details-content,
    .dmsg-collapsible-item[open]::details-content {
      transition: none;
    }
  }

  /* Galleries */
  .dmsg-gallery {
    display: grid;
    gap: 4px;
    width: 100%;
    overflow: hidden;
    border-radius: 8px;
  }

  .dmsg-gallery--one {
    display: block;
    width: fit-content;
    max-width: 100%;
  }

  .dmsg-gallery--three {
    grid-template-columns: 2fr 1fr;
    grid-template-rows: 1fr 1fr;
    aspect-ratio: 600 / 350;
  }

  .dmsg-gallery--four {
    grid-template-columns: 1fr 1fr;
    grid-template-rows: 1fr 1fr;
    aspect-ratio: 600 / 350;
  }

  /* six columns, so that a row holds one, two or three */
  .dmsg-gallery--rows {
    grid-template-columns: repeat(6, minmax(0, 1fr));
  }

  .dmsg-gallery-item {
    position: relative;
    min-width: 0;
    min-height: 0;
    overflow: hidden;
    background: var(--dmsg-surface);
  }

  .dmsg-gallery:not(.dmsg-gallery--one) > .dmsg-gallery-item {
    border-radius: 2px;
  }

  .dmsg-gallery--three > .dmsg-gallery-item:first-child {
    grid-row: 1 / span 2;
  }

  .dmsg-gallery--rows > .dmsg-gallery-item {
    grid-column: span 2;
    aspect-ratio: 1;
  }

  /* the set width keeps it from shrinking into a square when the height has reached its limit */
  .dmsg-gallery--rows > .dmsg-gallery-item--full,
  .dmsg-gallery--rows > .dmsg-gallery-item--half {
    grid-column: span 3;
    width: 100%;
    max-height: 280px;
  }

  .dmsg-gallery--rows > .dmsg-gallery-item--full {
    grid-column: span 6;
  }

  .dmsg-gallery-media {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .dmsg-gallery-video {
    object-fit: contain;
  }

  .dmsg-gallery--one .dmsg-gallery-media {
    width: auto;
    max-width: 100%;
    height: auto;
    max-height: 350px;
  }

  .dmsg-gallery-item > .dmsg-spoiler {
    width: 100%;
    height: 100%;
    border-radius: 0;
  }

  .dmsg-gallery--one > .dmsg-gallery-item > .dmsg-spoiler {
    width: fit-content;
    height: auto;
  }

  /* Files */
  .dmsg-file {
    position: relative;
    box-sizing: border-box;
    display: flex;
    align-items: center;
    gap: 8px;
    width: 432px;
    min-width: 0;
    max-width: 100%;
    padding: 16px;
    border: 1px solid var(--dmsg-border-subtle);
    border-radius: 8px;
    background-color: var(--dmsg-surface);
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.14);
    font-family: var(--dmsg-font);
  }

  .dmsg-file > svg {
    display: block;
    flex-shrink: 0;
  }

  .dmsg-file-text {
    flex: 1 1 auto;
    min-width: 0;
  }

  .dmsg-file-name {
    display: block;
    overflow: hidden;
    color: var(--dmsg-text);
    font-size: 16px;
    font-weight: 400;
    line-height: 20px;
    text-decoration: none;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .dmsg-file-link {
    color: var(--dmsg-link);
  }

  .dmsg-file-link:hover {
    text-decoration: underline;
  }

  .dmsg-file-size {
    color: var(--dmsg-text-muted);
    font-size: 12px;
    line-height: 16px;
  }

  /* it waits for the pointer */
  .dmsg-file-download {
    position: absolute;
    top: -8px;
    right: 8px;
    box-sizing: border-box;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    padding: 5px;
    border: 1px solid var(--dmsg-border-subtle);
    border-radius: 5px;
    background-color: var(--dmsg-surface-low);
    color: var(--dmsg-text-subtle);
    opacity: 0;
    transition: opacity 0.1s ease;
  }

  .dmsg-file:hover > .dmsg-file-download,
  .dmsg-file-download:focus-visible {
    opacity: 1;
  }

  .dmsg-file-download:hover {
    color: var(--dmsg-text);
  }

  .dmsg-file-download-icon {
    display: block;
    width: 20px;
    height: 20px;
  }

  /* Buttons */
  .dmsg-button {
    box-sizing: border-box;
    display: inline-flex;
    flex: 0 0 auto;
    align-items: center;
    justify-content: center;
    min-width: 60px;
    max-width: 100%;
    height: 32px;
    padding: 3px 11px;
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 8px;
    color: #fff;
    font-family: var(--dmsg-font);
    font-size: 14px;
    font-weight: 500;
    line-height: 18px;
    text-decoration: none;
    white-space: nowrap;
    cursor: pointer;
    transition: background-color 0.17s ease;
  }

  .dmsg-button-icon {
    flex-shrink: 0;
    width: 19px;
    height: 19px;
    margin-inline-end: 4px;
  }

  .dmsg-button-label {
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .dmsg-button-launch {
    flex-shrink: 0;
    width: 16px;
    height: 16px;
    margin-inline-start: 8px;
  }

  .dmsg-button--primary {
    background-color: var(--dmsg-brand);
  }

  .dmsg-button--primary:hover {
    background-color: #4452bb;
  }

  .dmsg-button--secondary {
    border-color: rgba(153, 153, 153, 0.04);
    background-color: var(--dmsg-button);
  }

  /* one that is a link still looks like a button in a page that styles its links */
  .dmsg-button.dmsg-button--secondary,
  .dmsg-button.dmsg-button--secondary:hover {
    color: var(--dmsg-text-strong);
    font-weight: 500;
    text-decoration: none;
  }

  .dmsg-button--secondary:hover {
    background-color: var(--dmsg-button-hover);
  }

  .dmsg-button--success {
    background-color: #008545;
  }

  .dmsg-button--success:hover {
    background-color: #006b37;
  }

  .dmsg-button--danger {
    background-color: #d22d39;
  }

  .dmsg-button--danger:hover {
    background-color: #a9232e;
  }

  .dmsg-button--disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  /* Menus */
  .dmsg-select {
    position: relative;
    box-sizing: border-box;
    flex: 0 1 auto;
    width: 400px;
    min-width: 0;
    max-width: 100%;
    color: var(--dmsg-text);
    font-family: var(--dmsg-font);
  }

  .dmsg-select-control {
    box-sizing: border-box;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    height: 40px;
    padding: 8px 8px 8px 12px;
    border: 1px solid var(--dmsg-border);
    border-radius: 8px;
    background-color: rgba(0, 0, 0, 0.12);
    font-size: 16px;
    font-weight: 500;
    line-height: 20px;
    cursor: default;
    /* the marker of a summary, which the chevron replaces */
    list-style: none;
  }

  .dmsg-select-control::-webkit-details-marker {
    display: none;
  }

  .dmsg-select[open] > .dmsg-select-control {
    border-bottom-right-radius: 0;
    border-bottom-left-radius: 0;
  }

  .dmsg-select[open] .dmsg-select-chevron {
    transform: rotate(180deg);
  }

  .dmsg-select > .dmsg-select-control {
    cursor: pointer;
    user-select: none;
  }

  .dmsg-select-control:focus-visible {
    outline: 2px solid var(--dmsg-brand);
    outline-offset: 2px;
  }

  .dmsg-select--disabled {
    opacity: 0.5;
  }

  .dmsg-select--disabled > .dmsg-select-control {
    cursor: not-allowed;
  }

  .dmsg-select-value {
    flex: 1 1 auto;
    min-width: 0;
    overflow: hidden;
    color: var(--dmsg-text-strong);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .dmsg-select-value--empty {
    color: var(--dmsg-text-subtle);
  }

  /* a user, a role or a channel reads like something that was typed, after its picture */
  .dmsg-select-value--pictured {
    display: flex;
    align-items: center;
    gap: 8px;
    color: var(--dmsg-text);
    font-weight: 400;
  }

  /* the picture is taller than a line of text, and the client lets it grow */
  .dmsg-select-control:has(> .dmsg-select-value--pictured) {
    height: 42px;
  }

  .dmsg-select-emoji {
    display: inline-block;
    width: 22px;
    height: 22px;
    margin-inline-end: 8px;
    vertical-align: -5px;
  }

  .dmsg-select-picture,
  .dmsg-select-avatar {
    flex-shrink: 0;
    width: 24px;
    max-width: none;
    height: 24px;
  }

  .dmsg-select-avatar {
    border-radius: 50%;
  }

  .dmsg-select-icons {
    display: inline-flex;
    flex-shrink: 0;
    align-items: center;
    gap: 4px;
  }

  .dmsg-select-chevron {
    width: 18px;
    height: 18px;
  }

  .dmsg-select-clear,
  .dmsg-select-remove {
    width: 16px;
    height: 16px;
  }

  .dmsg-select-control--pills {
    height: auto;
    min-height: 40px;
    /* with the chevron it leaves the 42 pixels of the client, so the pills wrap at the same width */
    padding: 0 24px 6px 6px;
  }

  .dmsg-select-control--multiple {
    height: 44px;
  }

  .dmsg-select-control--tags {
    height: auto;
  }

  .dmsg-select-pills {
    display: flex;
    flex: 1 1 auto;
    flex-wrap: wrap;
    min-width: 0;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  /* the room the client keeps for its search box, which goes to a line of its own as here */
  .dmsg-select-pills::after {
    content: '';
    width: 93px;
    height: 36px;
  }

  .dmsg-select-pill {
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    height: 30px;
    margin: 4px 6px 0 0;
    padding: 4px 8px;
    border: 1px solid rgba(153, 153, 153, 0.04);
    border-radius: 4px;
    background: var(--dmsg-surface-low);
    color: var(--dmsg-text-strong);
    font-size: 14px;
    line-height: 20px;
  }

  /* the options of the message itself have a chip of their own, and no search box after them */
  .dmsg-select-control--tags .dmsg-select-pills {
    gap: 4px;
  }

  .dmsg-select-control--tags .dmsg-select-pills::after {
    content: none;
  }

  .dmsg-select-control--tags .dmsg-select-pill {
    height: 32px;
    margin: 0;
    padding: 6px 8px;
    border: 0;
    border-radius: 3px;
    font-size: 16px;
  }

  .dmsg-select-pill .dmsg-select-picture,
  .dmsg-select-pill .dmsg-select-avatar {
    width: 16px;
    height: 16px;
  }

  .dmsg-select-remove {
    color: var(--dmsg-text-subtle);
  }

  /* over what follows, so that opening a menu does not move the page */
  .dmsg-select-options {
    position: absolute;
    top: 100%;
    right: 0;
    left: 0;
    z-index: 20;
    box-sizing: border-box;
    max-height: 322px;
    overflow-y: auto;
    border: 1px solid var(--dmsg-border);
    border-top: 0;
    border-radius: 0 0 8px 8px;
    background: var(--dmsg-surface);
    box-shadow: 0 8px 16px rgba(0, 0, 0, 0.24);
    color-scheme: dark;
  }

  .dmsg-select-option {
    box-sizing: border-box;
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 44px;
    padding: 8px 12px;
  }

  .dmsg-select-option:hover,
  .dmsg-select-option--selected {
    background: rgba(255, 255, 255, 0.06);
  }

  .dmsg-select-option-emoji {
    flex-shrink: 0;
    width: 22px;
    height: 22px;
  }

  .dmsg-select-option-text {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  .dmsg-select-option-label,
  .dmsg-select-option-description {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .dmsg-select-option-label {
    font-size: 14px;
    font-weight: 500;
    line-height: 18px;
  }

  .dmsg-select-option-description {
    color: var(--dmsg-text-muted);
    font-size: 12px;
    line-height: 16px;
  }

  /* Overflow menus */
  .dmsg-overflow {
    position: relative;
    flex: none;
    width: fit-content;
    color: var(--dmsg-text);
    font-family: var(--dmsg-font);
  }

  .dmsg-overflow-button {
    min-width: 0;
    width: 32px;
    padding: 0;
    list-style: none;
  }

  .dmsg-overflow-button::-webkit-details-marker {
    display: none;
  }

  .dmsg-overflow-button:focus-visible {
    outline: 2px solid var(--dmsg-brand);
    outline-offset: 2px;
  }

  .dmsg-overflow-dots {
    width: 16px;
    height: 16px;
  }

  .dmsg-overflow-list {
    position: absolute;
    top: calc(100% + 8px);
    left: 0;
    z-index: 20;
    box-sizing: border-box;
    width: max-content;
    min-width: 144px;
    max-width: 320px;
    padding: 8px;
    border: 1px solid var(--dmsg-border-subtle);
    border-radius: 8px;
    background: var(--dmsg-surface-raised);
    box-shadow: 0 12px 24px rgba(0, 0, 0, 0.24);
  }

  .dmsg-overflow--end > .dmsg-overflow-list {
    right: 0;
    left: auto;
  }

  .dmsg-overflow-group + .dmsg-overflow-group {
    margin-top: 8px;
    padding-top: 8px;
    border-top: 1px solid var(--dmsg-border-subtle);
  }

  .dmsg-overflow-heading {
    padding: 8px;
    color: var(--dmsg-text-muted);
    font-size: 14px;
    font-weight: 500;
    line-height: 20px;
    overflow-wrap: anywhere;
  }

  .dmsg-overflow-item,
  .dmsg-overflow-item:hover {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px;
    border-radius: 4px;
    color: var(--dmsg-text-strong);
    font-size: 14px;
    font-weight: 500;
    line-height: 18px;
    text-decoration: none;
  }

  .dmsg-overflow-item:not(.dmsg-overflow-item--disabled):is(:hover, :focus-visible) {
    background: var(--dmsg-border-subtle);
  }

  .dmsg-overflow-item--danger,
  .dmsg-overflow-item--danger:hover {
    color: var(--dmsg-danger);
  }

  .dmsg-overflow-item--disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .dmsg-overflow-emoji,
  .dmsg-overflow-leave {
    flex-shrink: 0;
    width: 20px;
    height: 20px;
  }

  .dmsg-overflow-leave {
    color: var(--dmsg-text-subtle);
  }

  .dmsg-overflow-text {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
    overflow-wrap: anywhere;
  }

  .dmsg-overflow-description {
    color: var(--dmsg-text-muted);
    font-size: 12px;
    font-weight: 400;
    line-height: 16px;
  }

  /* Files with more to show than a name */
  .dmsg-file--audio {
    flex-wrap: wrap;
    background-color: var(--dmsg-surface-lowest);
  }

  .dmsg-file--audio > svg {
    margin: 4px 0;
  }

  .dmsg-file-player {
    flex: 1 1 100%;
    min-width: 0;
    height: 32px;
    margin-top: -4px;
    color-scheme: dark;
  }

  .dmsg-text-file {
    box-sizing: border-box;
    width: fit-content;
    min-width: min(100%, 302px);
    max-width: min(100%, 956px);
    font-family: var(--dmsg-font);
  }

  .dmsg-text-file-content {
    box-sizing: border-box;
    height: 126px;
    padding: 16px 16px 0;
    overflow: hidden;
    border: 1px solid var(--dmsg-border-subtle);
    border-radius: 8px 8px 0 0;
    background: var(--dmsg-surface-lowest);
    color: var(--dmsg-code);
    font: 14px / 16px var(--dmsg-font-mono);
    overflow-wrap: anywhere;
    white-space: pre-wrap;
  }

  .dmsg-text-file .dmsg-code-block {
    max-width: none;
    margin: 0;
    line-height: 16px;
  }

  .dmsg-text-file .dmsg-code-block > code {
    padding: 0;
    border: 0;
    background: none;
  }

  /* six lines, which end above the edge of the card instead of under it */
  .dmsg-text-file-content > .dmsg-code-block {
    max-height: 96px;
    overflow: hidden;
  }

  .dmsg-text-file-rest {
    display: none;
  }

  .dmsg-text-file:has(.dmsg-text-file-toggle:checked) > .dmsg-text-file-content {
    height: auto;
    max-height: 500px;
    padding-bottom: 8px;
    overflow-y: auto;
  }

  .dmsg-text-file:has(.dmsg-text-file-toggle:checked) .dmsg-code-block {
    max-height: none;
  }

  .dmsg-text-file:has(.dmsg-text-file-toggle:checked) .dmsg-text-file-rest {
    display: block;
  }

  /* the client colours a .json file by an older set of rules than a block of JSON in a message */
  .dmsg-text-file [data-language='json'] .hljs-attr {
    color: #73c48b;
  }

  .dmsg-text-file [data-language='json'] .hljs-keyword,
  .dmsg-text-file [data-language='json'] .hljs-literal {
    color: inherit;
  }

  .dmsg-text-file-footer {
    position: relative;
    display: flex;
    align-items: center;
    padding: 12px;
    border: 1px solid var(--dmsg-border-subtle);
    border-top: 0;
    border-radius: 0 0 8px 8px;
    background: var(--dmsg-surface);
  }

  .dmsg-text-file:hover .dmsg-file-download {
    opacity: 1;
  }

  .dmsg-text-file-expand {
    position: relative;
    display: flex;
    flex: none;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    width: 40px;
    height: 40px;
    margin-right: 8px;
    border: 1px solid var(--dmsg-border-subtle);
    border-radius: 8px;
    background: var(--dmsg-button);
    color: var(--dmsg-text-strong);
    cursor: pointer;
  }

  .dmsg-text-file-toggle {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    margin: 0;
    opacity: 0;
    cursor: inherit;
  }

  .dmsg-text-file-expand:has(.dmsg-text-file-toggle:focus-visible) {
    outline: 2px solid var(--dmsg-link);
  }

  .dmsg-text-file-expand-icon {
    display: block;
    width: 20px;
    height: 20px;
  }

  .dmsg-text-file-toggle:checked + .dmsg-text-file-expand-icon {
    transform: rotate(180deg);
  }

  .dmsg-text-file-info {
    flex: 1;
    min-width: 0;
    margin-right: 16px;
  }

  .dmsg-text-file .dmsg-file-name {
    color: var(--dmsg-text-strong);
    font-size: 14px;
    line-height: 18px;
  }

  /* Voice messages */
  .dmsg-voice {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px;
    box-sizing: border-box;
    width: fit-content;
    min-width: 0;
    max-width: min(434px, 100%);
    padding: 7px 11px;
    overflow: hidden;
    border: 1px solid var(--dmsg-border-subtle);
    border-radius: 24px;
    background-color: var(--dmsg-button);
    color: var(--dmsg-text-subtle);
    font-family: var(--dmsg-font);
  }

  .dmsg-voice-waveform {
    display: flex;
    flex: 0 1 auto;
    align-items: center;
    gap: 4px;
    min-width: 0;
    height: 32px;
    overflow: hidden;
  }

  .dmsg-voice-waveform-bar {
    flex: 0 0 2px;
    width: 2px;
    min-height: 4px;
    border-radius: 1px;
    background-color: currentColor;
  }

  .dmsg-voice-duration {
    min-width: 30px;
    font-size: 14px;
    font-weight: 400;
    line-height: 18px;
    white-space: nowrap;
  }

  /* the controls of the browser go to a row of their own */
  .dmsg-voice-player {
    flex: 1 1 100%;
    width: 100%;
    min-width: 0;
    height: 32px;
    color-scheme: dark;
  }

  /* Invites */
  .dmsg-invite,
  .dmsg-invite-invalid {
    box-sizing: border-box;
    max-width: 100%;
    overflow: hidden;
    border: 1px solid var(--dmsg-border-subtle);
    background: var(--dmsg-surface);
    color: var(--dmsg-text-subtle);
    font-family: var(--dmsg-font);
    font-size: 14px;
    line-height: 18px;
    white-space: normal;
  }

  .dmsg-invite {
    width: 302px;
    border-radius: 16px;
  }

  .dmsg-invite-banner {
    position: relative;
    isolation: isolate;
    height: 72px;
    overflow: hidden;
    background: var(--dmsg-surface-highest);
  }

  .dmsg-invite-banner img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  /* only the edge of the icon, where its background is */
  .dmsg-invite-banner .dmsg-invite-banner-icon {
    transform: scale(24);
    transform-origin: 4% 50%;
    object-fit: fill;
    filter: blur(1px);
  }

  /* lit from below: the dodge keeps the hue while it brightens, the white lifts what the dodge leaves black */
  .dmsg-invite-banner:has(.dmsg-invite-banner-icon)::before,
  .dmsg-invite-banner:has(.dmsg-invite-banner-icon)::after {
    --light-shape: 105.43% 127.05% at 50.1% 127.05%;
    content: '';
    position: absolute;
    inset: 0;
    z-index: 1;
    background: radial-gradient(var(--light-shape), rgba(255, 255, 255, 0.35) 20.65%, transparent 85.16%);
  }

  .dmsg-invite-banner:has(.dmsg-invite-banner-icon)::before {
    background: radial-gradient(var(--light-shape), #4d4d4d 20.65%, #000 85.16%);
    mix-blend-mode: color-dodge;
  }

  .dmsg-invite-icon {
    position: relative;
    box-sizing: border-box;
    width: 70px;
    height: 70px;
    margin: -34px 16px 0;
    padding: 3px;
    border-radius: 21px;
    background: var(--dmsg-surface);
  }

  .dmsg-invite-icon > * {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 64px;
    height: 64px;
    overflow: hidden;
    border-radius: 19.2px;
    object-fit: cover;
    background: var(--dmsg-button-hover);
    color: var(--dmsg-text);
    font-size: 20px;
  }

  .dmsg-invite-icon > img {
    background: none;
  }

  .dmsg-invite-info {
    margin: 8px 16px;
  }

  .dmsg-invite-title {
    display: flex;
    align-items: center;
    gap: 5px;
    height: 20px;
  }

  /* the globe is a pixel taller than the row in the client, which can decide whether the card is cut */
  .dmsg-invite-title:has(.dmsg-invite-badge--discoverable) {
    height: 21px;
  }

  .dmsg-invite-name {
    overflow: hidden;
    color: var(--dmsg-text-strong);
    font-size: 16px;
    font-weight: 600;
    line-height: 20px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .dmsg-invite-badge {
    position: relative;
    flex: none;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 18px;
    height: 18px;
    color: #fff;
  }

  .dmsg-invite-badge--verified {
    color: #3d9e60;
  }

  .dmsg-invite-badge--partnered {
    color: #5865f2;
  }

  .dmsg-invite-badge svg + svg {
    position: absolute;
  }

  .dmsg-invite-tag {
    flex: none;
    display: flex;
    align-items: center;
    gap: 2px;
    height: 16px;
    margin-top: -2px;
    padding: 0 4px;
    border-radius: 4px;
    background: rgba(151, 151, 159, 0.2);
    color: var(--dmsg-text);
    font-size: 12px;
    font-weight: 600;
    line-height: 16px;
  }

  .dmsg-invite-tag img {
    width: 14px;
    height: 14px;
  }

  .dmsg-invite-counts {
    display: flex;
    flex-wrap: wrap;
    gap: 0 8px;
  }

  .dmsg-invite-count::before {
    content: '';
    display: inline-block;
    width: 8px;
    height: 8px;
    margin-right: 4px;
    border-radius: 50%;
    background: #9d9ea5;
  }

  .dmsg-invite-count--online::before {
    background: #3d9e60;
  }

  .dmsg-invite-body {
    display: grid;
    gap: 16px;
    margin: 0 16px 16px;
  }

  /* a card that would grow too tall under a description past two lines shows none of the rest, and fades it out on the third */
  .dmsg-invite-body--collapsed {
    position: relative;
    height: 64px;
    margin-bottom: 0;
    overflow: hidden;
  }

  .dmsg-invite-info:has(.dmsg-invite-badge--discoverable) + .dmsg-invite-body--collapsed {
    height: 63px;
  }

  .dmsg-invite-body--collapsed::after {
    content: '';
    position: absolute;
    inset: 8px 0 0;
    background: linear-gradient(transparent, var(--dmsg-surface) 48px);
  }

  .dmsg-invite-games {
    display: flex;
    align-items: center;
    gap: 4px;
    color: var(--dmsg-text);
    font-weight: 500;
  }

  .dmsg-invite-games img,
  .dmsg-invite-games span {
    box-sizing: border-box;
    width: 26px;
    height: 26px;
    border: 1px solid var(--dmsg-border-subtle);
    border-radius: 4px;
  }

  .dmsg-invite-game {
    position: relative;
    height: 26px;
  }

  .dmsg-invite-game:only-child {
    margin-right: 4px;
  }

  .dmsg-invite-game svg {
    position: absolute;
    top: -4px;
    left: 16px;
    box-sizing: border-box;
    width: 14px;
    height: 14px;
    padding: 2px;
    border-radius: 50%;
    background: var(--dmsg-surface);
  }

  .dmsg-invite-games span {
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgba(0, 0, 0, 0.72);
    color: #fff;
    font-size: 12px;
    font-weight: 400;
  }

  .dmsg-invite-description {
    overflow-wrap: anywhere;
  }

  .dmsg-invite-traits {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
  }

  .dmsg-invite-trait {
    box-sizing: border-box;
    display: flex;
    align-items: center;
    gap: 4px;
    max-width: 100%;
    height: 28px;
    padding: 4px 8px;
    border: 1px solid var(--dmsg-border-subtle);
    border-radius: 16px;
    color: var(--dmsg-text);
    white-space: nowrap;
  }

  .dmsg-invite-trait img {
    width: 16px;
    height: 16px;
    object-fit: contain;
  }

  /* a server with nothing to say about itself leaves the room the client leaves */
  .dmsg-invite-info + .dmsg-invite-join {
    margin-top: 16px;
  }

  .dmsg-invite-join {
    box-sizing: border-box;
    display: flex;
    align-items: center;
    justify-content: center;
    height: 32px;
    margin: 0 16px 16px;
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 8px;
    background: #008545;
    color: #fff;
    font-weight: 500;
    text-decoration: none;
  }

  .dmsg-invite-join:hover {
    background: #00703a;
    text-decoration: none;
  }

  .dmsg-invite-invalid {
    width: 432px;
    padding: 16px;
    border-radius: 8px;
  }

  .dmsg-invite-invalid-header {
    margin-bottom: 12px;
    color: var(--dmsg-text-muted);
    font-weight: 500;
  }

  .dmsg-invite-invalid-body {
    display: flex;
    align-items: center;
    gap: 16px;
  }

  .dmsg-invite-invalid-icon {
    box-sizing: border-box;
    flex: none;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 48px;
    height: 48px;
    border: 1px solid rgba(210, 45, 57, 0.12);
    border-radius: 12px;
    background: rgba(210, 45, 57, 0.12);
    color: #f87e7a;
  }

  .dmsg-invite-invalid-title {
    margin-bottom: 4px;
    color: #f87e7a;
    font-size: 16px;
    font-weight: 500;
    line-height: 20px;
  }

  .dmsg-invite-invalid-hint {
    line-height: 16px;
  }

  /* Stickers */
  .dmsg-sticker {
    display: block;
    box-sizing: border-box;
    width: 160px;
    max-width: 100%;
    height: 160px;
    object-fit: contain;
  }

  .dmsg-sticker--unshown {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 8px;
    border-radius: 8px;
    background-color: var(--dmsg-surface);
    text-align: center;
  }

  .dmsg-sticker-name {
    max-width: 100%;
    font-weight: 600;
    overflow-wrap: anywhere;
  }

  .dmsg-sticker-hint {
    color: var(--dmsg-text-muted);
    font-size: 12px;
    line-height: 16px;
  }

  /* Polls */
  .dmsg-poll {
    box-sizing: border-box;
    width: min(100%, 440px);
    margin: 4px 0;
    padding: 16px;
    border: 1px solid var(--dmsg-border-subtle);
    border-radius: 8px;
    background: var(--dmsg-surface);
    color: var(--dmsg-text);
    font-family: var(--dmsg-font);
    font-size: 14px;
    line-height: 18px;
  }

  .dmsg-poll-question {
    color: var(--dmsg-text-strong);
    font-size: 16px;
    font-weight: 500;
    line-height: 20px;
    overflow-wrap: anywhere;
  }

  .dmsg-poll-hint {
    margin-top: 4px;
    color: var(--dmsg-text-subtle);
  }

  .dmsg-poll-answers {
    display: grid;
    grid-auto-rows: 1fr;
    gap: 8px;
    margin: 8px 0 16px;
  }

  .dmsg-poll-answer {
    position: relative;
    isolation: isolate;
    display: flex;
    align-items: center;
    gap: 8px;
    box-sizing: border-box;
    min-height: 50px;
    padding: 8px 16px;
    overflow: hidden;
    border: 1px solid transparent;
    border-radius: 8px;
    background: rgba(151, 151, 159, 0.08);
  }

  .dmsg-poll-answer--winner {
    border-color: var(--dmsg-positive);
  }

  .dmsg-poll-bar {
    position: absolute;
    z-index: -1;
    inset: 0 auto 0 0;
    background: rgba(151, 151, 159, 0.16);
  }

  .dmsg-poll-answer--winner > .dmsg-poll-bar {
    background: rgba(60, 160, 95, 0.2);
  }

  .dmsg-poll-emoji {
    flex: none;
    width: 24px;
    height: 24px;
    object-fit: contain;
  }

  .dmsg-poll-text {
    flex: 1;
    min-width: 0;
    font-weight: 600;
    overflow-wrap: anywhere;
  }

  .dmsg-poll-votes {
    flex: none;
    margin-inline-start: auto;
    font-weight: 600;
  }

  .dmsg-poll-check {
    flex: none;
    width: 20px;
    height: 20px;
    color: var(--dmsg-positive);
  }

  .dmsg-poll-footer {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 12px;
    color: var(--dmsg-text-subtle);
  }

  .dmsg-poll-total {
    font-weight: 600;
  }

  /* Forwarded messages */
  .dmsg-forwarded {
    position: relative;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    justify-items: start;
    gap: 4px;
    box-sizing: border-box;
    max-width: 100%;
    padding-inline-start: 16px;
  }

  .dmsg-forwarded::before {
    content: '';
    position: absolute;
    inset: 0 auto 0 0;
    width: 4px;
    border-radius: 2px;
    background: var(--dmsg-button);
  }

  .dmsg-forwarded-label,
  .dmsg-forwarded-footer {
    display: flex;
    align-items: center;
    gap: 4px;
    color: var(--dmsg-text-muted);
    font-size: 14px;
    font-weight: 500;
    line-height: 18px;
  }

  .dmsg-forwarded-label {
    font-style: italic;
  }

  .dmsg-forwarded-footer {
    padding: 1px 0;
  }

  .dmsg-forwarded-icon {
    flex: none;
    width: 16px;
    height: 16px;
  }

  /* Reactions */
  .dmsg-reactions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    margin-bottom: -8px;
    padding: 2px 0 6px;
  }

  .dmsg-reaction {
    display: flex;
    align-items: center;
    box-sizing: border-box;
    margin: 0 4px 4px 0;
    padding: 2px 6px;
    border: 1px solid transparent;
    border-radius: 8px;
    background: var(--dmsg-button);
    color: var(--dmsg-text-subtle);
    font-family: var(--dmsg-font);
    font-size: 16px;
    line-height: 20px;
  }

  .dmsg-reaction:hover {
    background: var(--dmsg-button-hover);
  }

  .dmsg-reaction-emoji {
    width: 20px;
    height: 20px;
    margin: 2px 0;
    object-fit: contain;
  }

  .dmsg-reaction-count {
    min-width: 9px;
    margin-inline-start: 6px;
    font-weight: 600;
    text-align: center;
  }

  /* Threads */
  .dmsg-thread {
    box-sizing: border-box;
    min-width: 0;
    max-width: min(100%, 480px);
    padding: 7px;
    border: 1px solid var(--dmsg-border-subtle);
    border-radius: 4px;
    background: var(--dmsg-surface);
    color: var(--dmsg-text);
    font-family: var(--dmsg-font);
    font-size: 14px;
    line-height: 18px;
  }

  .dmsg-thread-header {
    display: flex;
    align-items: baseline;
    gap: 8px;
    font-weight: 600;
  }

  .dmsg-thread-name {
    min-width: 0;
    color: var(--dmsg-text-strong);
    overflow-wrap: anywhere;
  }

  .dmsg-thread-count {
    flex: none;
    color: var(--dmsg-link);
  }

  .dmsg-thread-last {
    display: flex;
    align-items: center;
    min-width: 0;
    margin-top: 2px;
  }

  .dmsg-thread-avatar {
    flex: none;
    width: 16px;
    height: 16px;
    margin-inline-end: 8px;
    border-radius: 50%;
    object-fit: cover;
  }

  .dmsg-thread-text {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .dmsg-thread-time {
    flex: none;
    margin-inline-start: 8px;
    color: var(--dmsg-text-muted);
    white-space: nowrap;
  }

  /* the line from the picture, or from the icon, to the middle of the card */
  .dmsg-message:has(> .dmsg-message-accessories > .dmsg-thread)::after,
  .dmsg-system-message:has(> .dmsg-message-accessories > .dmsg-thread)::after {
    content: '';
    position: absolute;
    top: 48px;
    bottom: 31px;
    left: 35px;
    box-sizing: border-box;
    width: 33px;
    border: solid var(--dmsg-quote-bar);
    border-width: 0 0 2px 2px;
    border-end-start-radius: 8px;
    pointer-events: none;
  }

  .dmsg-message:has(> .dmsg-reply):has(> .dmsg-message-accessories > .dmsg-thread)::after {
    top: 70px;
  }

  .dmsg-message--continuation:has(> .dmsg-message-accessories > .dmsg-thread)::after {
    top: 4px;
  }

  .dmsg-system-message:has(> .dmsg-message-accessories > .dmsg-thread)::after {
    top: 28px;
  }

  /* Messages */
  .dmsg-message,
  .dmsg-system-message {
    position: relative;
    box-sizing: border-box;
    padding: 2px 24px 2px 72px;
    color: var(--dmsg-text);
    font-family: var(--dmsg-font);
    font-size: 16px;
    line-height: 22px;
    text-align: start;
  }

  .dmsg-message {
    min-height: 48px;
  }

  .dmsg-message + .dmsg-message,
  .dmsg-message + .dmsg-system-message,
  .dmsg-system-message + .dmsg-message,
  .dmsg-system-message + .dmsg-system-message {
    margin-top: 17px;
  }

  .dmsg-message.dmsg-message--continuation {
    min-height: 0;
    margin-top: 0;
  }

  /* still in the page, for a script that looks for who wrote it */
  .dmsg-message--continuation > .dmsg-message-body > .dmsg-message-avatar,
  .dmsg-message--continuation > .dmsg-message-body > .dmsg-message-header {
    display: none;
  }

  .dmsg-message--highlighted {
    border-radius: 0 4px 4px 0;
    background: rgba(242, 166, 0, 0.08);
  }

  .dmsg-message--highlighted::before {
    content: '';
    position: absolute;
    inset: 0 auto 0 0;
    width: 2px;
    background: #ea9800;
    pointer-events: none;
  }

  .dmsg-message-body {
    position: relative;
    min-width: 0;
  }

  .dmsg-message-avatar {
    position: absolute;
    top: 2px;
    left: -56px;
    width: 40px;
    max-width: none;
    height: 40px;
    border-radius: 50%;
    object-fit: cover;
  }

  .dmsg-message-header {
    min-height: 22px;
    overflow-wrap: anywhere;
  }

  .dmsg-message-author {
    color: var(--dmsg-text-strong);
    font-weight: 500;
  }

  .dmsg-app-tag {
    display: inline-flex;
    flex: none;
    align-items: center;
    height: 15px;
    margin: 4px 0 0 4px;
    padding: 0 4.4px;
    border-radius: 4px;
    background-color: var(--dmsg-brand);
    color: #fff;
    font-size: 12.8px;
    font-weight: 600;
    line-height: 15px;
    vertical-align: top;
    white-space: nowrap;
  }

  .dmsg-app-tag-icon {
    width: 15px;
    height: 15px;
    margin-inline-start: -4px;
  }

  .dmsg-server-tag {
    display: inline-flex;
    flex: none;
    align-items: center;
    gap: 2px;
    box-sizing: border-box;
    height: 16px;
    margin: 3px 0 0 4px;
    padding: 0 4px;
    border-radius: 4px;
    background: rgba(151, 151, 159, 0.2);
    color: var(--dmsg-text);
    font-size: 12px;
    font-weight: 600;
    line-height: 16px;
    vertical-align: top;
    white-space: nowrap;
  }

  .dmsg-server-tag-badge {
    width: 12px;
    height: 12px;
  }

  .dmsg-message-role-icon {
    width: 20px;
    height: 20px;
    margin: 1px 0 0 4px;
    object-fit: contain;
    vertical-align: top;
  }

  .dmsg-message-time {
    margin-inline-start: 8px;
    color: var(--dmsg-text-quiet);
    font-size: 12px;
    font-weight: 500;
    line-height: 1;
  }

  .dmsg-message-content {
    min-width: 0;
    overflow-wrap: anywhere;
  }

  .dmsg-message-edited {
    margin-inline-start: 4px;
    color: var(--dmsg-text-quiet);
    font-size: 10px;
    line-height: 1;
  }

  .dmsg-message-accessories {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    justify-items: start;
    gap: 4px;
    padding: 2px 0;
  }

  .dmsg-message-accessories:empty {
    display: none;
  }

  .dmsg-attachment-media {
    max-width: 550px;
  }

  .dmsg-attachment-files {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    justify-items: start;
    gap: 8px;
    width: 100%;
    margin-top: 8px;
  }

  .dmsg-attachment-file {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    justify-items: start;
    width: 100%;
  }

  /* The line over a message */
  .dmsg-reply {
    position: relative;
    display: flex;
    align-items: center;
    min-width: 0;
    height: 18px;
    margin-bottom: 4px;
    color: var(--dmsg-text);
    font-size: 14px;
    line-height: 18px;
    white-space: pre;
  }

  .dmsg-reply::before {
    content: '';
    position: absolute;
    top: 8px;
    left: -37px;
    box-sizing: border-box;
    width: 33px;
    height: 12px;
    border: solid var(--dmsg-quote-bar);
    border-width: 2px 0 0 2px;
    border-start-start-radius: 6px;
  }

  .dmsg-reply-avatar {
    flex: none;
    width: 16px;
    height: 16px;
    margin-inline-end: 4px;
    border-radius: 50%;
    object-fit: cover;
  }

  .dmsg-reply > .dmsg-app-tag,
  .dmsg-thread-last > .dmsg-app-tag {
    margin: 0 4px 0 0;
  }

  .dmsg-reply > .dmsg-server-tag,
  .dmsg-thread-last > .dmsg-server-tag {
    margin: 0 4px 0 -2px;
    opacity: 0.64;
  }

  .dmsg-reply-author {
    flex: none;
    margin-inline-end: 4px;
    color: var(--dmsg-text-strong);
    font-weight: 500;
    opacity: 0.64;
  }

  .dmsg-reply--command > .dmsg-reply-author,
  .dmsg-reply--command > .dmsg-server-tag {
    margin-inline-end: 0;
  }

  .dmsg-reply--command > .dmsg-server-tag {
    margin-inline-start: 2px;
  }

  .dmsg-reply-text {
    min-width: 0;
    max-height: 18px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .dmsg-reply-icon {
    flex: none;
    width: 16px;
    height: 16px;
    margin-inline-start: 4px;
    color: var(--dmsg-text-subtle);
  }

  .dmsg-command {
    display: inline-flex;
    align-items: center;
    min-width: 0;
    padding: 0 2px;
    border-radius: 3px;
    background: var(--dmsg-mention-background);
    color: var(--dmsg-link);
    font-weight: 500;
  }

  .dmsg-command-icon {
    flex: none;
    width: 10px;
    height: 10px;
    margin-inline-end: 3px;
  }

  /* Lines about the channel */
  .dmsg-system-message-icon {
    position: absolute;
    top: 6px;
    left: 27px;
    width: 18px;
    height: 18px;
    color: var(--dmsg-text-muted);
  }

  .dmsg-system-message-text {
    min-width: 0;
    padding: 2px 0;
    color: var(--dmsg-text-quiet);
    overflow-wrap: anywhere;
  }

  .dmsg-system-message-text strong,
  .dmsg-system-message-text a {
    color: var(--dmsg-text-strong);
    font-weight: 500;
    text-decoration: none;
  }

  .dmsg-system-message-text a:hover {
    text-decoration: underline;
  }

  /* a date in it is as grey as the text */
  .dmsg-system-message-text .dmsg-markdown {
    color: inherit;
  }
`;
