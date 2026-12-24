/**
 * The stylesheet of the editor, also in `styles.css`. Everything starts with `dmed`, and the message inside keeps the
 * one of discord-message-react. A page gives the editor its own look through the variables.
 */
export const styles = `
  :where(.dmed) {
    --dmed-background: #131316;
    --dmed-surface: #1b1b1f;
    --dmed-raised: #26262b;
    --dmed-hover: rgba(255, 255, 255, 0.07);
    --dmed-border: rgba(255, 255, 255, 0.1);
    --dmed-border-strong: rgba(255, 255, 255, 0.2);
    --dmed-text: #ececee;
    --dmed-text-muted: #a0a0a8;
    --dmed-accent: #35b8a6;
    --dmed-on-accent: #04201c;
    --dmed-danger: #ff7a7a;
    --dmed-shadow: 0 1px 2px rgba(0, 0, 0, 0.3), 0 8px 24px rgba(0, 0, 0, 0.35);
    --dmed-radius: 8px;
    --dmed-font: inherit;
    --dmed-message-background: #1a1a1e;
    --dmed-ease: cubic-bezier(0.23, 1, 0.32, 1);
    color-scheme: dark;
  }

  :where(.dmed[data-theme='light']) {
    --dmed-background: #f4f4f5;
    --dmed-surface: #ffffff;
    --dmed-raised: #ffffff;
    --dmed-hover: rgba(0, 0, 0, 0.05);
    --dmed-border: rgba(0, 0, 0, 0.12);
    --dmed-border-strong: rgba(0, 0, 0, 0.24);
    --dmed-text: #18181b;
    --dmed-text-muted: #5f5f68;
    --dmed-accent: #0b7d6e;
    --dmed-on-accent: #ffffff;
    --dmed-danger: #c42b2b;
    --dmed-shadow: 0 1px 2px rgba(0, 0, 0, 0.08), 0 8px 24px rgba(0, 0, 0, 0.14);
    color-scheme: light;
  }

  @media (prefers-color-scheme: light) {
    :where(.dmed[data-theme='auto']) {
      --dmed-background: #f4f4f5;
      --dmed-surface: #ffffff;
      --dmed-raised: #ffffff;
      --dmed-hover: rgba(0, 0, 0, 0.05);
      --dmed-border: rgba(0, 0, 0, 0.12);
      --dmed-border-strong: rgba(0, 0, 0, 0.24);
      --dmed-text: #18181b;
      --dmed-text-muted: #5f5f68;
      --dmed-accent: #0b7d6e;
      --dmed-on-accent: #ffffff;
      --dmed-danger: #c42b2b;
      --dmed-shadow: 0 1px 2px rgba(0, 0, 0, 0.08), 0 8px 24px rgba(0, 0, 0, 0.14);
      color-scheme: light;
    }
  }

  .dmed {
    position: relative;
    /* what floats over the message stays under what floats over the page */
    isolation: isolate;
    /* it measures itself, so it has no width of its own to give to a flex or a grid around it */
    width: 100%;
    min-width: 0;
    color: var(--dmed-text);
    font-family: var(--dmed-font);
    font-size: 14px;
    line-height: 20px;
    text-align: start;
  }

  /* only what is of the editor: the message has to look here as it does anywhere else */
  .dmed :where([class*='dmed-'], .dmed-inspector *, .dmed-dialog *),
  .dmed :where([class*='dmed-'])::before,
  .dmed :where([class*='dmed-'])::after {
    box-sizing: border-box;
  }

  .dmed :where(button, input, textarea):where([class*='dmed-']) {
    margin: 0;
    color: inherit;
    font: inherit;
    letter-spacing: inherit;
  }

  .dmed :where(.dmed-inspector, .dmed-dialog, .dmed-popover) :where(h2, h3, p, ul, fieldset, legend),
  .dmed :where(fieldset, legend):where([class*='dmed-']) {
    margin: 0;
    padding: 0;
    border: 0;
    font: inherit;
  }

  .dmed :where(button, .dmed-stage, input, summary):focus-visible {
    outline: 2px solid var(--dmed-accent);
    outline-offset: 1px;
  }

  .dmed-hidden,
  .dmed-announcer {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  .dmed-icon {
    flex: none;
    width: 16px;
    height: 16px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.5;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .dmed-icon--filled {
    fill: currentColor;
    stroke: none;
  }

  /* Layout */
  .dmed-layout {
    display: flex;
    flex-direction: column;
    container: dmed / inline-size;
    border: 1px solid var(--dmed-border);
    border-radius: calc(var(--dmed-radius) + 4px);
    background: var(--dmed-background);
  }

  .dmed-main {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 308px;
    min-height: 460px;
    border-block: 1px solid var(--dmed-border);
  }

  .dmed-toolbar,
  .dmed-status {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 16px;
    padding: 8px 12px;
  }

  .dmed-toolbar-group {
    display: flex;
    align-items: center;
    gap: 4px;
  }

  .dmed-toolbar-space {
    flex: 1;
  }

  /* Buttons */
  .dmed-button,
  .dmed-icon-button,
  .dmed-palette-item {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-height: 32px;
    padding: 5px 10px;
    border: 1px solid transparent;
    border-radius: var(--dmed-radius);
    background: transparent;
    font-weight: 500;
    white-space: nowrap;
    cursor: pointer;
    user-select: none;
    transition: background-color 120ms ease, transform 140ms var(--dmed-ease);
  }

  .dmed-icon-button {
    width: 32px;
    padding: 0;
  }

  .dmed-button--main {
    background: var(--dmed-accent);
    color: var(--dmed-on-accent);
  }

  .dmed :where(button):disabled {
    opacity: 0.4;
    cursor: default;
  }

  @media (hover: hover) and (pointer: fine) {
    .dmed :is(.dmed-button, .dmed-icon-button, .dmed-palette-item):not(:disabled, .dmed-button--main):hover {
      background-color: var(--dmed-hover);
    }

    .dmed-button--main:hover {
      background-color: color-mix(in srgb, var(--dmed-accent) 88%, var(--dmed-text));
    }

    .dmed-icon-button--danger:not(:disabled):hover {
      color: var(--dmed-danger);
    }
  }

  .dmed :is(.dmed-button, .dmed-icon-button, .dmed-palette-item):not(:disabled):active {
    transform: scale(0.97);
  }

  .dmed-button[aria-pressed='true'] {
    background: var(--dmed-hover);
  }

  /* Palette */
  .dmed-palette {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    padding: 0 12px 10px;
  }

  .dmed-palette-item {
    border-color: var(--dmed-border);
    background: var(--dmed-surface);
  }

  .dmed-palette-item:not(:disabled) {
    cursor: grab;
  }

  .dmed-palette-item--still:not(:disabled) {
    cursor: pointer;
  }

  .dmed-palette-item .dmed-icon {
    color: var(--dmed-text-muted);
  }

  /* The message */
  .dmed-stage {
    position: relative;
    min-width: 0;
    padding: 44px 0 72px;
    background: var(--dmed-message-background);
    cursor: default;
  }

  .dmed .dmed-stage:focus-visible {
    outline-offset: -2px;
  }

  .dmed-stage [data-dmsg-path] {
    cursor: pointer;
  }

  .dmed-stage :is(.dmsg-text-display, .dmsg-embed-title, .dmsg-embed-description, .dmsg-embed-author)[data-dmsg-path],
  .dmed-stage :is(.dmsg-embed-field-name, .dmsg-embed-field-value, .dmsg-embed-footer)[data-dmsg-path],
  .dmed-stage [data-dmsg-path='content'] {
    cursor: text;
  }

  .dmed-stage :is(a, .dmsg-spoiler, .dmsg-select-control, .dmsg-button) {
    cursor: inherit;
  }

  .dmed-stage :is(img, video) {
    user-select: none;
  }

  /* one that does not load keeps a place to click on */
  .dmed-stage img[data-dmed-broken]:is(.dmsg-gallery-media, .dmsg-embed-image, .dmsg-thumbnail, .dmsg-embed-thumbnail) {
    min-width: 80px;
    min-height: 80px;
    background: repeating-linear-gradient(-45deg, transparent 0 6px, rgba(255, 122, 122, 0.16) 6px 12px);
    outline: 1px dashed rgba(255, 122, 122, 0.6);
    outline-offset: -1px;
  }

  .dmed-stage [data-dmed-dragged] {
    opacity: 0.35;
  }

  .dmed[data-dragging],
  .dmed[data-dragging] * {
    cursor: grabbing;
    user-select: none;
  }

  .dmed-blank {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    width: 100%;
    height: 100%;
    border: 1px dashed rgba(255, 255, 255, 0.28);
    border-radius: 8px;
    color: #a0a0a8;
    font-size: 13px;
    line-height: 18px;
  }

  .dmed-blank--media {
    min-height: 120px;
  }

  .dmsg-gallery--one .dmed-blank--media {
    min-height: 180px;
  }

  .dmed-blank--image {
    width: 300px;
    max-width: 100%;
    height: 150px;
  }

  .dmsg-embed-thumbnail > .dmed-blank {
    width: 80px;
    height: 80px;
  }

  .dmed-blank--line {
    min-height: 40px;
    padding: 8px 12px;
  }

  /* the source is a block, and the mark under it would push the message down */
  .dmed-write ~ .dmsg-message-edited {
    display: none;
  }

  .dmed-blank-text {
    color: #85858e;
    font-style: normal;
  }

  .dmsg-button .dmed-blank-text {
    color: inherit;
    opacity: 0.65;
  }

  .dmed-empty {
    display: flex;
    align-items: center;
    justify-content: center;
    max-width: 600px;
    min-height: 120px;
    margin: 4px 24px 0 72px;
    padding: 16px;
    border: 1px dashed rgba(255, 255, 255, 0.24);
    border-radius: 8px;
    color: #a0a0a8;
    text-align: center;
  }

  /* Writing in the message */
  .dmed-write {
    position: relative;
    display: block;
    min-width: 1ch;
  }

  .dmed-write--line {
    display: inline-block;
    max-width: 100%;
    vertical-align: top;
  }

  .dmed-write-size {
    display: block;
    visibility: hidden;
    overflow-wrap: anywhere;
    white-space: pre-wrap;
  }

  .dmed .dmed-write-input {
    position: absolute;
    inset: 0;
    display: block;
    width: 100%;
    height: 100%;
    padding: 0;
    overflow: hidden;
    border: 0;
    outline: 0;
    background: transparent;
    color: inherit;
    font: inherit;
    text-align: inherit;
    overflow-wrap: anywhere;
    white-space: pre-wrap;
    resize: none;
    cursor: text;
    user-select: text;
  }

  .dmed .dmed-write-input::placeholder {
    color: #85858e;
    opacity: 1;
  }

  .dmsg-button .dmed-write-size,
  .dmsg-button .dmed-write-input {
    white-space: pre;
  }

  /* Over the message */
  .dmed-overlay {
    position: absolute;
    inset: 0;
    z-index: 1;
    pointer-events: none;
  }

  .dmed-overlay > * {
    position: absolute;
    top: 0;
    left: 0;
  }

  .dmed-outline {
    border: 2px solid var(--dmed-accent);
    border-radius: 6px;
  }

  .dmed-outline--hovered {
    border-width: 1px;
    opacity: 0.7;
  }

  .dmed-outline--writing {
    border-width: 1px;
  }

  .dmed-bar {
    z-index: 2;
    display: flex;
    align-items: center;
    max-width: calc(100% - 8px);
    border: 1px solid var(--dmed-border-strong);
    border-radius: var(--dmed-radius);
    background: var(--dmed-raised);
    box-shadow: var(--dmed-shadow);
    color: var(--dmed-text);
    font-size: 13px;
    pointer-events: auto;
  }

  .dmed-bar-name {
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 5px 10px 5px 6px;
    font-weight: 500;
    white-space: nowrap;
    user-select: none;
  }

  .dmed-bar-name:not(.dmed-bar-name--grip) {
    padding-inline-start: 10px;
  }

  .dmed-bar-name--grip {
    cursor: grab;
    touch-action: none;
  }

  .dmed-bar-name .dmed-icon {
    color: var(--dmed-text-muted);
  }

  .dmed-bar-group {
    display: flex;
    overflow-x: auto;
    border-inline-start: 1px solid var(--dmed-border);
    scrollbar-width: none;
  }

  .dmed-bar .dmed-icon-button {
    flex: none;
    width: 30px;
    min-height: 30px;
  }

  .dmed-drop-line,
  .dmed-insert-line {
    height: 3px;
    border-radius: 2px;
    background: var(--dmed-accent);
  }

  .dmed-drop-line--upright {
    width: 3px;
  }

  .dmed-insert-line {
    height: 1px;
  }

  .dmed-insert-line--upright {
    width: 1px;
  }

  .dmed-drop-box {
    border: 2px solid var(--dmed-accent);
    border-radius: 8px;
    background: color-mix(in srgb, var(--dmed-accent) 18%, transparent);
  }

  .dmed-insert {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 20px;
    height: 20px;
    margin: -10px 0 0 -10px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: var(--dmed-accent);
    color: var(--dmed-on-accent);
    cursor: pointer;
    pointer-events: auto;
  }

  .dmed-insert .dmed-icon {
    width: 14px;
    height: 14px;
    stroke-width: 2;
  }

  .dmed-ghost {
    position: absolute;
    top: 0;
    left: 0;
    z-index: 10;
    display: flex;
    flex-direction: column;
    max-width: 260px;
    padding: 6px 10px;
    border: 1px solid var(--dmed-border-strong);
    border-radius: var(--dmed-radius);
    background: var(--dmed-raised);
    box-shadow: var(--dmed-shadow);
    font-weight: 500;
    pointer-events: none;
  }

  .dmed-ghost-name {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .dmed-ghost--refused {
    border-color: var(--dmed-danger);
  }

  .dmed-ghost-reason {
    color: var(--dmed-danger);
    font-size: 13px;
    font-weight: 400;
    line-height: 18px;
  }

  /* Popovers */
  .dmed-popover {
    position: absolute;
    z-index: 5;
    min-width: 168px;
    padding: 4px;
    border: 1px solid var(--dmed-border-strong);
    border-radius: calc(var(--dmed-radius) + 2px);
    background: var(--dmed-raised);
    box-shadow: var(--dmed-shadow);
    color: var(--dmed-text);
    font-size: 14px;
    pointer-events: auto;
    transform-origin: top;
    transition: opacity 140ms var(--dmed-ease), transform 140ms var(--dmed-ease);
  }

  @starting-style {
    .dmed-popover {
      opacity: 0;
      transform: scale(0.97);
    }
  }

  .dmed-overlay > .dmed-popover {
    translate: -50% 0;
  }

  .dmed-menu-item,
  .dmed-problem,
  .dmed-outline-item {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    min-height: 32px;
    padding: 5px 8px;
    border: 0;
    border-radius: 6px;
    background: transparent;
    text-align: start;
    cursor: pointer;
  }

  .dmed :is(.dmed-menu-item, .dmed-problem, .dmed-outline-item):is(:hover, :focus-visible) {
    background: var(--dmed-hover);
  }

  .dmed-menu-item .dmed-icon,
  .dmed-outline-item .dmed-icon {
    color: var(--dmed-text-muted);
  }

  /* Panel */
  .dmed-inspector {
    min-width: 0;
    border-inline-start: 1px solid var(--dmed-border);
    background: var(--dmed-surface);
  }

  .dmed-inspector[inert] {
    opacity: 0.5;
  }

  .dmed-trail {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 2px;
    min-height: 24px;
    padding: 0 10px;
    color: var(--dmed-text-muted);
    font-size: 13px;
  }

  .dmed-inspector {
    padding-top: 12px;
  }

  .dmed-trail > .dmed-icon {
    width: 12px;
    height: 12px;
  }

  .dmed-trail-step {
    padding: 2px 4px;
    border: 0;
    border-radius: 4px;
    background: transparent;
    cursor: pointer;
  }

  .dmed-trail-step:hover {
    color: var(--dmed-text);
  }

  .dmed .dmed-trail-current {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 2px 14px 0;
    font-weight: 600;
  }

  .dmed-inspector-body {
    display: flex;
    flex-direction: column;
    gap: 16px;
    padding: 14px;
  }

  .dmed-sheet-close {
    display: none;
    margin-inline-start: auto;
  }

  .dmed-help {
    color: var(--dmed-text-muted);
  }

  .dmed-field {
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-width: 0;
  }

  .dmed .dmed-label {
    color: var(--dmed-text-muted);
    font-size: 13px;
    font-weight: 500;
    line-height: 18px;
  }

  .dmed-choices {
    display: block;
  }

  .dmed-choices > .dmed-label {
    padding-bottom: 6px;
  }

  .dmed-label > .dmed-input {
    margin-top: 6px;
    color: var(--dmed-text);
    font-weight: 400;
  }

  .dmed-input {
    display: block;
    width: 100%;
    min-width: 0;
    min-height: 34px;
    padding: 6px 10px;
    border: 1px solid var(--dmed-border-strong);
    border-radius: var(--dmed-radius);
    background: var(--dmed-background);
    transition: border-color 120ms ease;
  }

  .dmed textarea.dmed-input {
    resize: vertical;
    field-sizing: content;
    max-height: 260px;
  }

  .dmed .dmed-input::placeholder {
    color: var(--dmed-text-muted);
    opacity: 1;
  }

  .dmed .dmed-input:focus {
    border-color: var(--dmed-accent);
    outline: 1px solid var(--dmed-accent);
    outline-offset: 0;
  }

  .dmed-input[aria-invalid='true'] {
    border-color: var(--dmed-danger);
  }

  .dmed-input-box {
    position: relative;
  }

  .dmed-count {
    position: absolute;
    right: 8px;
    bottom: 8px;
    padding: 0 4px;
    border-radius: 4px;
    background: var(--dmed-background);
    color: var(--dmed-text-muted);
    font-size: 12px;
    font-variant-numeric: tabular-nums;
    line-height: 18px;
    pointer-events: none;
  }

  .dmed-count--over {
    color: var(--dmed-danger);
  }

  .dmed-note {
    color: var(--dmed-text-muted);
    font-size: 13px;
    line-height: 18px;
  }

  .dmed-note--error {
    color: var(--dmed-danger);
  }

  .dmed-pair {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
  }

  .dmed-color {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .dmed-color-well {
    flex: none;
    width: 34px;
    height: 34px;
    padding: 3px;
    border: 1px solid var(--dmed-border-strong);
    border-radius: var(--dmed-radius);
    background: transparent;
    cursor: pointer;
  }

  .dmed-color-well[data-empty] {
    opacity: 0.45;
  }

  .dmed-color-well::-webkit-color-swatch-wrapper {
    padding: 0;
  }

  .dmed-color-well::-webkit-color-swatch {
    border: 0;
    border-radius: 5px;
  }

  .dmed-switch {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: 28px;
    cursor: pointer;
  }

  /* over the whole line, so that the line is what someone clicks on */
  .dmed-switch-input {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
    cursor: pointer;
  }

  .dmed-switch-track {
    position: relative;
    flex: none;
    width: 36px;
    height: 20px;
    border-radius: 10px;
    background: var(--dmed-border-strong);
    transition: background-color 140ms ease;
  }

  .dmed-switch-track::after {
    content: '';
    position: absolute;
    top: 2px;
    left: 2px;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background: #fff;
    transition: transform 140ms var(--dmed-ease);
  }

  .dmed-switch-input:checked + .dmed-switch-track {
    background: var(--dmed-accent);
  }

  .dmed-switch-input:checked + .dmed-switch-track::after {
    transform: translateX(16px);
  }

  .dmed-switch-input:focus-visible + .dmed-switch-track {
    outline: 2px solid var(--dmed-accent);
    outline-offset: 2px;
  }

  .dmed-choice-list {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
  }

  .dmed-choice {
    position: relative;
    cursor: pointer;
  }

  .dmed-choice-face {
    display: flex;
    align-items: center;
    gap: 6px;
    min-height: 32px;
    padding: 5px 10px;
    border: 1px solid var(--dmed-border);
    border-radius: var(--dmed-radius);
    font-weight: 500;
    transition: background-color 120ms ease, border-color 120ms ease;
  }

  @media (hover: hover) and (pointer: fine) {
    .dmed-choice:hover > :not(:checked) + .dmed-choice-face {
      background: var(--dmed-hover);
    }
  }

  .dmed-choice > :checked + .dmed-choice-face {
    border-color: var(--dmed-accent);
    background: color-mix(in srgb, var(--dmed-accent) 16%, transparent);
  }

  .dmed-choice > :focus-visible + .dmed-choice-face {
    outline: 2px solid var(--dmed-accent);
    outline-offset: 1px;
  }

  /* the styles of a button, by the color they have in Discord */
  .dmed-choice:is(
      .dmed-choice--primary,
      .dmed-choice--secondary,
      .dmed-choice--success,
      .dmed-choice--danger,
      .dmed-choice--link,
      .dmed-choice--premium
    )
    .dmed-choice-face::before {
    content: '';
    width: 10px;
    height: 10px;
    border-radius: 3px;
    background: var(--dmed-swatch, #6d6f78);
  }

  .dmed-choice > :disabled + .dmed-choice-face {
    opacity: 0.45;
    cursor: default;
  }

  .dmed-choice--primary,
  .dmed-choice--premium {
    --dmed-swatch: #5865f2;
  }

  .dmed-choice--success {
    --dmed-swatch: #00863a;
  }

  .dmed-choice--danger {
    --dmed-swatch: #d22d39;
  }

  .dmed-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
  }

  .dmed-chip,
  .dmed-inspector-body > .dmed-button,
  .dmed-options > .dmed-button {
    border-color: var(--dmed-border);
  }

  .dmed-chip {
    min-height: 28px;
    padding: 3px 8px 3px 6px;
    font-size: 13px;
  }

  .dmed-group {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding-top: 12px;
    border-top: 1px solid var(--dmed-border);
  }

  .dmed-group-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 28px;
  }

  .dmed .dmed-group-head h3 {
    font-weight: 600;
  }

  .dmed-options {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .dmed-options > .dmed-group-head:not(:first-child) {
    margin-top: 10px;
  }

  .dmed-option {
    border: 1px solid var(--dmed-border);
    border-radius: var(--dmed-radius);
  }

  .dmed-option > summary {
    display: flex;
    align-items: center;
    gap: 6px;
    min-height: 34px;
    padding: 6px 10px;
    border-radius: inherit;
    list-style: none;
    cursor: pointer;
  }

  .dmed-option > summary::-webkit-details-marker {
    display: none;
  }

  .dmed-option > summary > span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .dmed-option > summary .dmed-icon {
    width: 14px;
    height: 14px;
    transition: transform 140ms var(--dmed-ease);
  }

  .dmed-option[open] > summary .dmed-icon {
    transform: rotate(90deg);
  }

  .dmed-option-fields {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 4px 10px 10px;
  }

  .dmed-json,
  .dmed .dmed-code {
    font-family: ui-monospace, 'Cascadia Code', Consolas, Menlo, monospace;
    font-size: 13px;
    line-height: 19px;
  }

  .dmed-json {
    max-height: 320px;
    margin: 0;
    padding: 10px;
    overflow: auto;
    border-radius: var(--dmed-radius);
    background: var(--dmed-background);
  }

  .dmed .dmed-outline-list {
    margin: 0 -8px;
    list-style: none;
  }

  .dmed .dmed-outline-list .dmed-outline-list {
    margin: 0;
  }

  .dmed-outline-item > span:not(.dmed-outline-summary) {
    flex: none;
  }

  .dmed-outline-summary {
    min-width: 0;
    overflow: hidden;
    color: var(--dmed-text-muted);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* Status */
  .dmed-meter,
  .dmed-ready {
    color: var(--dmed-text-muted);
    font-size: 13px;
    font-variant-numeric: tabular-nums;
  }

  .dmed-meter--over {
    color: var(--dmed-danger);
  }

  .dmed-ready,
  .dmed-problem-count {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }

  .dmed-problems {
    position: relative;
  }

  .dmed-problem-count {
    min-height: 28px;
    padding: 3px 8px;
    border: 0;
    border-radius: var(--dmed-radius);
    background: transparent;
    font-size: 13px;
    cursor: pointer;
  }

  .dmed-problem-count--error {
    color: var(--dmed-danger);
  }

  .dmed-problem-count:hover {
    background: var(--dmed-hover);
  }

  .dmed-problem-list {
    right: 0;
    bottom: calc(100% + 6px);
    width: 320px;
    max-width: calc(100vw - 32px);
    max-height: 320px;
    overflow-y: auto;
    transform-origin: bottom right;
  }

  .dmed-problem {
    flex-direction: column;
    align-items: flex-start;
    gap: 0;
  }

  .dmed-problem > strong {
    font-weight: 600;
  }

  .dmed-problem > span,
  .dmed .dmed-list-title {
    color: var(--dmed-text-muted);
    font-size: 13px;
    line-height: 18px;
  }

  .dmed .dmed-list-title {
    padding: 8px 8px 2px;
  }

  .dmed-notice {
    position: sticky;
    bottom: 16px;
    z-index: 6;
    height: 0;
    pointer-events: none;
  }

  .dmed-notice > span {
    position: absolute;
    bottom: 0;
    left: 50%;
    width: max-content;
    max-width: calc(100% - 32px);
    padding: 8px 12px;
    border: 1px solid var(--dmed-border-strong);
    border-radius: var(--dmed-radius);
    background: var(--dmed-raised);
    box-shadow: var(--dmed-shadow);
    transform: translateX(-50%);
    transition: opacity 180ms ease-out;
  }

  @starting-style {
    .dmed-notice > span {
      opacity: 0;
    }
  }

  /* JSON */
  .dmed-dialog {
    margin: auto;
    width: min(680px, calc(100vw - 32px));
    max-height: calc(100dvh - 32px);
    padding: 0;
    border: 1px solid var(--dmed-border-strong);
    border-radius: calc(var(--dmed-radius) + 4px);
    background: var(--dmed-surface);
    box-shadow: var(--dmed-shadow);
    color: inherit;
  }

  .dmed-dialog::backdrop {
    background: rgba(0, 0, 0, 0.55);
  }

  .dmed-dialog-body {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 16px;
  }

  .dmed-dialog-head,
  .dmed-dialog-actions {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .dmed .dmed-dialog-head h2 {
    font-size: 16px;
    font-weight: 600;
  }

  .dmed-dialog-body > p:not(.dmed-note--error) {
    color: var(--dmed-text-muted);
  }

  .dmed .dmed-dialog textarea.dmed-code {
    height: min(420px, 50dvh);
    max-height: none;
    field-sizing: fixed;
    white-space: pre;
  }

  /* On a narrow page the panel is a sheet under the message */
  @container dmed (max-width: 760px) {
    .dmed-main {
      display: block;
      min-height: 0;
    }

    .dmed-palette {
      flex-wrap: nowrap;
      overflow-x: auto;
      scrollbar-width: none;
    }

    .dmed-palette-item {
      flex: none;
    }

    .dmed-inspector {
      border-top: 1px solid var(--dmed-border);
      border-inline-start: 0;
    }

    .dmed-inspector--piece {
      position: sticky;
      bottom: 0;
      z-index: 4;
      max-height: 45dvh;
      overflow-y: auto;
      border-radius: 14px 14px 0 0;
      box-shadow: var(--dmed-shadow);
      overscroll-behavior: contain;
    }

    /* the keyboard of a phone takes the room of the sheet */
    .dmed-inspector[data-writing] {
      display: none;
    }

    .dmed .dmed-sheet-close {
      display: inline-flex;
    }
  }

  @media (pointer: coarse) {
    .dmed
      :is(
        .dmed-button,
        .dmed-icon-button,
        .dmed-palette-item,
        .dmed-choice-face,
        .dmed-menu-item,
        .dmed-outline-item
      ) {
      min-height: 40px;
    }

    .dmed .dmed-icon-button {
      flex: none;
      width: 40px;
    }

    .dmed .dmed-bar .dmed-icon-button {
      width: 38px;
      min-height: 40px;
    }

    .dmed :is(.dmed-bar-name, .dmed-switch, .dmed-problem-count, .dmed-trail-step) {
      min-height: 40px;
    }

    .dmed-trail-step {
      min-width: 40px;
    }

    .dmed .dmed-color-well {
      width: 40px;
      height: 40px;
    }

    /* smaller than this, a phone zooms into the field */
    .dmed .dmed-input {
      font-size: 16px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .dmed :where([class*='dmed-']),
    .dmed :where([class*='dmed-'])::before,
    .dmed :where([class*='dmed-'])::after {
      transition-property: opacity, background-color, border-color;
    }

    .dmed :is(button):active {
      transform: none;
    }
  }
`;
