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
    --dmsg-link: #4d96ee;
    --dmsg-brand: #5865f2;
    --dmsg-surface: #242429;
    --dmsg-border-subtle: rgba(148, 148, 156, 0.12);
    --dmsg-border: rgba(150, 150, 160, 0.2);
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

  .dmsg-spoiler--hidden * {
    border-color: transparent !important;
    background-color: transparent !important;
    color: transparent !important;
    pointer-events: none;
  }

  .dmsg-spoiler--hidden img,
  .dmsg-spoiler--hidden svg {
    opacity: 0;
  }

  /* a block has lines of its own, which the bar of the text does not reach */
  .dmsg-spoiler--hidden :is(.dmsg-heading, .dmsg-subtext, .dmsg-list-item, .dmsg-quote-text, .dmsg-code-block) {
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
`;
