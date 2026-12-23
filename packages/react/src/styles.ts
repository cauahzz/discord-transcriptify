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
    --dmsg-link: #4d96ee;
    --dmsg-brand: #5865f2;
    --dmsg-surface: #242429;
    --dmsg-surface-low: #202024;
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

  /* a gallery has no width of its own, so it asks for all there is */
  .dmsg-components--v2:has(.dmsg-gallery) {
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

  .dmsg-section > .dmsg-spoiler,
  .dmsg-thumbnail {
    flex: none;
  }

  .dmsg-thumbnail {
    display: block;
    width: 85px;
    max-width: none;
    height: 85px;
    border-radius: 8px;
    object-fit: cover;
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

  /* Messages */
  .dmsg-message {
    position: relative;
    box-sizing: border-box;
    min-height: 48px;
    padding: 2px 24px 2px 72px;
    color: var(--dmsg-text);
    font-family: var(--dmsg-font);
    font-size: 16px;
    line-height: 22px;
    text-align: start;
  }

  .dmsg-message + .dmsg-message {
    margin-top: 17px;
  }

  .dmsg-message-avatar {
    position: absolute;
    top: 4px;
    left: 16px;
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
  }

  .dmsg-app-tag-icon {
    width: 15px;
    height: 15px;
    margin-inline-start: -4px;
  }

  .dmsg-message-time {
    margin-inline-start: 8px;
    color: var(--dmsg-text-muted);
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
    color: var(--dmsg-text-muted);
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
`;
