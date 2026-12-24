/** The page around the messages, whose own styles come with their components. */
export const globalStyles = `
  /* Discord's current dark palette, read from the live client */
  :root {
    --dt-font: 'gg sans', 'Noto Sans', 'Helvetica Neue', Helvetica, Arial, sans-serif;
    --dt-font-mono: 'gg mono', 'Source Code Pro', Consolas, 'Andale Mono WT', 'Andale Mono', 'Lucida Console',
      'Lucida Sans Typewriter', 'DejaVu Sans Mono', 'Bitstream Vera Sans Mono', 'Liberation Mono', 'Nimbus Mono L',
      Monaco, 'Courier New', Courier, monospace;
    --dt-bg: #1a1a1e;
    --dt-bg-low: #202024;
    --dt-bg-lowest: #121214;
    --dt-surface: #242429;
    --dt-surface-higher: #28282d;
    --dt-surface-highest: #2c2d32;
    --dt-text: #efeff1;
    --dt-text-strong: #fbfbfb;
    --dt-text-muted: #96979e;
    --dt-text-subtle: #81828a;
    --dt-text-interactive: #abacb2;
    --dt-link: #4d96ee;
    --dt-brand: #5865f2;
    --dt-border-subtle: rgba(148, 148, 156, 0.12);
    --dt-border: rgba(150, 150, 160, 0.2);
    --dt-border-strong: rgba(150, 150, 159, 0.44);
    --dt-mod-subtle: rgba(148, 148, 156, 0.12);
    --dt-mod-normal: rgba(149, 149, 162, 0.16);
    --dt-mod-strong: rgba(150, 150, 160, 0.2);
    --dt-code-bg: rgba(89, 102, 242, 0.08);
    --dt-code-text: #e4e4e6;
    --dt-mention-bg: rgba(88, 100, 242, 0.24);
    --dt-mention-text: #a9bbff;
  }

  /* The page */
  .discord-transcript {
    display: block;
    min-height: 100vh;
    background-color: var(--dt-bg);
    color: var(--dt-text);
    font-family: var(--dt-font);
    font-size: 16px;
    line-height: 22px;
  }

  /* the first of the page and of a thread as well, which leaves it apart from what is above */
  .discord-transcript > :is(.dmsg-message, .dmsg-system-message):not(.dmsg-message--continuation),
  .discord-thread-message-list > :is(.dmsg-message, .dmsg-system-message):not(.dmsg-message--continuation) {
    margin-top: 17px;
  }

  .dmsg-message:hover,
  .dmsg-system-message:hover {
    background-color: var(--dt-mod-subtle);
  }

  .dmsg-message--highlighted:hover {
    background-color: rgba(255, 153, 0, 0.04);
  }

  /* an image that was left out keeps its link */
  .dmsg-message:has(.dmsg-embed-bare) .discord-embed-source {
    display: none;
  }

  /* Threads */
  .discord-thread-messages {
    box-sizing: border-box;
    width: 100%;
    margin: 4px 0;
    padding-left: 12px;
    border-left: 4px solid var(--dt-border);
    color: var(--dt-text);
  }

  .discord-thread-messages > summary {
    cursor: pointer;
    font-size: 14px;
  }

  /* the thread modal shows these messages instead */
  .discord-thread-messages.is-modal-backed {
    display: none;
  }

  /* with the messages of the thread under the card, the line would go past it */
  .dmsg-message:has(> .dmsg-message-accessories > .discord-thread-messages:not(.is-modal-backed))::after,
  .dmsg-system-message:has(> .dmsg-message-accessories > .discord-thread-messages:not(.is-modal-backed))::after {
    display: none;
  }

  .dmsg-thread.is-openable {
    cursor: pointer;
    transition: background-color 0.16s ease;
  }

  .dmsg-thread.is-openable:hover {
    background-color: var(--dt-surface-higher);
  }

  .dmsg-thread.is-openable:hover .dmsg-thread-count {
    text-decoration: underline;
  }

  .dmsg-thread.is-openable:focus-visible {
    outline: 2px solid var(--dt-link);
    outline-offset: 2px;
  }

  /* the thread opens beside the channel, as the client's split view does; only the panel takes clicks. Below the
     image preview, which images inside a thread open */
  .discord-thread-modal-overlay {
    position: fixed;
    inset: 0;
    display: flex;
    justify-content: flex-end;
    visibility: hidden;
    pointer-events: none;
    z-index: 9300;
  }

  .discord-thread-modal-overlay.is-open {
    visibility: visible;
  }

  .discord-thread-modal {
    --dt-thread-panel: min(100vw, max(420px, 42vw));
    display: flex;
    flex-direction: column;
    width: var(--dt-thread-panel);
    height: 100%;
    background: var(--dt-bg);
    border-left: 1px solid rgba(255, 255, 255, 0.08);
    box-sizing: border-box;
    font-family: var(--dt-font);
    pointer-events: auto;
  }

  body.has-thread-panel > .discord-transcript {
    margin-right: min(100vw, max(420px, 42vw));
  }

  @media (max-width: 900px) {
    .discord-thread-modal {
      --dt-thread-panel: 100vw;
    }

    body.has-thread-panel > .discord-transcript {
      margin-right: 0;
    }
  }

  .discord-thread-intro {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    padding: 24px 16px 16px;
    margin-bottom: 8px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    color: var(--dt-text);
  }

  .discord-thread-intro-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 64px;
    height: 64px;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.1);
  }

  .discord-thread-intro-name {
    margin: 16px 0 8px;
    font-size: 32px;
    font-weight: 700;
    line-height: 40px;
    overflow-wrap: anywhere;
  }

  .discord-thread-intro-starter {
    margin: 0;
    font-size: 16px;
    line-height: 20px;
  }

  .discord-thread-intro-starter:empty {
    display: none;
  }

  .discord-thread-intro-starter strong {
    font-weight: 500;
  }

  .discord-thread-modal-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: 48px;
    padding: 0 8px 0 16px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    background: rgba(36, 36, 41, 0.96);
    box-sizing: border-box;
    flex-shrink: 0;
  }

  .discord-thread-modal-title {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
    flex: 1;
    color: var(--dt-text-strong);
    font-size: 16px;
    font-weight: 600;
  }

  .discord-thread-modal-title svg {
    flex-shrink: 0;
    color: var(--dt-text-muted);
  }

  .discord-thread-modal-name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .discord-thread-modal-count {
    margin-top: 8px;
    color: var(--dt-text-muted);
    font-size: 12px;
    line-height: 16px;
  }

  .discord-thread-modal-close {
    flex-shrink: 0;
    width: 32px;
    height: 32px;
    border: 0;
    border-radius: 4px;
    background: transparent;
    color: var(--dt-text-interactive);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: background-color 0.16s ease, color 0.16s ease;
  }

  .discord-thread-modal-close:hover {
    background: rgba(79, 84, 92, 0.32);
    color: var(--dt-text-strong);
  }

  .discord-thread-modal-body {
    overflow-y: auto;
    flex: 1;
    min-height: 0;
    background: var(--dt-bg);
  }

  .discord-thread-modal-body > .discord-thread-message-list {
    padding: 8px 0 16px;
  }

  /* The players, which their script builds in the place of the controls of the browser */
  .is-enhanced > audio {
    display: none;
  }

  .dmsg-voice.is-enhanced {
    flex-wrap: nowrap;
    padding-left: 7px;
  }

  .dmsg-voice.is-enhanced > .dmsg-voice-waveform {
    cursor: pointer;
  }

  .discord-voice-play-button {
    display: inline-flex;
    width: 32px;
    height: 32px;
    min-width: 32px;
    border-radius: 50%;
    border: 0;
    background-color: #505ddb;
    color: white;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    flex-shrink: 0;
    padding: 0;
  }

  .dmsg-voice.is-playing {
    background-color: #505ddb;
    color: #fff;
  }

  .dmsg-voice .discord-voice-play-button.is-playing {
    background-color: #fff;
    color: #505ddb;
  }

  .discord-voice-icon-pause,
  .is-playing .discord-voice-icon-play {
    display: none;
  }

  .is-playing .discord-voice-icon-pause {
    display: inline;
  }

  .dmsg-voice-waveform-bar {
    transition: background-color 0.15s;
  }

  .is-playing .dmsg-voice-waveform-bar {
    background-color: rgba(255, 255, 255, 0.4);
  }

  .is-playing .dmsg-voice-waveform-bar.is-played {
    background-color: #fff;
  }

  .discord-voice-speed,
  .discord-audio-volume {
    flex: none;
    padding: 0;
    border: 0;
    background: none;
    color: var(--dt-text-interactive);
    font-family: inherit;
    cursor: pointer;
  }

  .discord-voice-speed {
    width: 32px;
    height: 16px;
    border-radius: 4px;
    background: var(--dt-mod-subtle);
    font-size: 12px;
    font-weight: 600;
    line-height: 16px;
  }

  .discord-audio-volume {
    width: 24px;
    height: 24px;
  }

  .discord-audio-volume svg {
    display: block;
    width: 100%;
    height: 100%;
  }

  .discord-audio-icon-off,
  .is-muted .discord-audio-icon-on {
    display: none;
  }

  .is-muted .discord-audio-icon-off {
    display: inline;
  }

  .is-playing .discord-voice-speed,
  .dmsg-voice.is-playing .discord-audio-volume {
    color: #fff;
  }

  .discord-audio-player {
    display: flex;
    flex: 1 1 100%;
    align-items: center;
    box-sizing: border-box;
    min-width: 0;
    height: 32px;
    margin-top: -4px;
    border-radius: 8px;
    background: rgba(0, 0, 0, 0.4);
    color: #fff;
  }

  .dmsg-embed-audio > .discord-audio-player {
    margin-top: 0;
  }

  .discord-audio-player .discord-voice-play-button {
    display: flex;
    border-radius: 8px;
    background: none;
    color: #dcdce0;
  }

  .discord-audio-player .discord-voice-play-button svg {
    width: 20px;
    height: 20px;
  }

  .discord-audio-player .discord-audio-volume {
    box-sizing: border-box;
    width: 32px;
    height: 32px;
    padding: 4px;
    color: #dcdce0;
  }

  .discord-audio-time {
    flex: none;
    margin: 0 4px 0 12px;
    font-size: 12px;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
    line-height: 12px;
  }

  .discord-audio-track {
    --progress: 0%;
    flex: 1 1 0;
    min-width: 0;
    height: 6px;
    margin: 0 7px;
    border-radius: 3px;
    background: linear-gradient(to right, var(--dt-brand) var(--progress), rgba(201, 202, 206, 0.3) var(--progress));
    appearance: none;
    -webkit-appearance: none;
    cursor: pointer;
  }

  .discord-audio-track::-webkit-slider-thumb {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--dt-brand);
    -webkit-appearance: none;
  }

  .discord-audio-track::-moz-range-thumb {
    width: 6px;
    height: 6px;
    border: 0;
    border-radius: 50%;
    background: var(--dt-brand);
  }

  /* The card of a person, measured on the client's own. */
  .discord-profile-card {
    display: none;
    position: fixed;
    width: 300px;
    max-width: calc(100vw - 16px);
    max-height: calc(100vh - 16px);
    border: 1px solid var(--dt-border-subtle);
    border-radius: 8px;
    background: var(--dt-surface);
    box-shadow: 0 12px 24px rgba(0, 0, 0, 0.24);
    box-sizing: border-box;
    color: var(--dt-text);
    font: 400 14px/18px var(--dt-font);
    overflow: hidden auto;
    outline: none;
    z-index: 9500;
  }

  .discord-profile-card.is-open {
    display: block;
  }

  .discord-profile-card-banner {
    height: 105px;
    background: var(--dt-bg-lowest);
  }

  .discord-profile-card-id {
    position: absolute;
    top: 8px;
    right: 8px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: rgba(0, 0, 0, 0.56);
    color: #fff;
    cursor: pointer;
  }

  .discord-profile-card-id:hover {
    background: rgba(0, 0, 0, 0.72);
  }

  .discord-profile-card-avatar {
    position: absolute;
    top: 55px;
    left: 10px;
    width: 80px;
    height: 80px;
    border: 6px solid var(--dt-surface);
    border-radius: 50%;
    background: var(--dt-surface);
    object-fit: cover;
  }

  .discord-profile-card-avatar--fallback {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: var(--dt-brand);
    color: #fff;
    font-size: 32px;
  }

  .discord-profile-card-body {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 47px 16px 16px;
    overflow-wrap: anywhere;
  }

  .discord-profile-card-title {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px;
  }

  .discord-profile-card-name {
    color: var(--dt-text-strong);
    font-size: 20px;
    font-weight: 600;
    line-height: 24px;
  }

  .discord-profile-card-username {
    margin-top: 4px;
    line-height: 20px;
  }

  .discord-profile-card h3 {
    margin: 0 0 8px;
    font-size: 12px;
    font-weight: 600;
    line-height: 16px;
  }

  .discord-profile-card section > div {
    color: var(--dt-text-interactive);
  }

  .discord-profile-card-since {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .discord-profile-card-roles {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .discord-profile-card-roles li {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    min-height: 24px;
    padding: 2px 8px 2px 6px;
    border: 1px solid var(--dt-border-subtle);
    border-radius: 8px;
    box-sizing: border-box;
    font-size: 12px;
    line-height: 16px;
  }

  .discord-profile-card-roles i {
    flex: 0 0 auto;
    width: 12px;
    height: 12px;
    border-radius: 50%;
    background: #c4c9ce;
  }

  /* what opens it, on a page that has cards */
  .discord-transcript-profile-cards ~ .dmsg-message :is(.dmsg-message-author, .dmsg-message-avatar),
  .discord-thread-modal :is(.dmsg-message-author, .dmsg-message-avatar),
  .discord-transcript-members-row[role='button'],
  body:has(.discord-transcript-profile-cards) .dmsg-mention[data-user-id] {
    cursor: pointer;
  }

  .discord-transcript-profile-cards ~ .dmsg-message .dmsg-message-author:hover {
    text-decoration: underline;
  }

  .discord-profile-card-id:focus-visible,
  .discord-transcript-members-row:focus-visible {
    outline: 2px solid var(--dt-link);
    outline-offset: 1px;
  }

  /* What can be copied of the message under the pointer. */
  .discord-message-actions {
    position: absolute;
    top: -16px;
    right: 14px;
    display: flex;
    padding: 2px;
    border: 1px solid var(--dt-border-subtle);
    border-radius: 8px;
    background: var(--dt-surface);
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.16);
    line-height: 0;
    z-index: 2;
  }

  .discord-message-actions button {
    width: 28px;
    height: 28px;
    padding: 4px;
    border: 0;
    border-radius: 6px;
    background: transparent;
    color: var(--dt-text-interactive);
    cursor: pointer;
  }

  .discord-message-actions button:hover {
    background: var(--dt-mod-normal);
    color: var(--dt-text-strong);
  }

  .discord-message-actions button.is-copied {
    color: #45a366;
  }

  /* The way back to the end, over the messages and under whatever opens over them. */
  .discord-transcript-present {
    position: fixed;
    right: var(--dt-beside, 0px);
    bottom: 16px;
    left: 0;
    display: flex;
    align-items: center;
    gap: 12px;
    width: fit-content;
    max-width: calc(100% - 32px);
    margin: 0 auto;
    padding: 8px 12px 8px 16px;
    border: 1px solid var(--dt-border-subtle);
    border-radius: 16px;
    background: var(--dt-surface-highest);
    box-shadow: 0 4px 8px rgba(0, 0, 0, 0.16);
    box-sizing: border-box;
    color: var(--dt-text);
    font: 500 14px/18px var(--dt-font);
    opacity: 0;
    visibility: hidden;
    transform: translateY(8px);
    transition: opacity 0.16s ease, transform 0.16s ease, visibility 0.16s;
    z-index: 15;
  }

  @media (min-width: 901px) {
    body.has-thread-panel:not(.has-side-panel) .discord-transcript-present {
      right: max(420px, 42vw);
    }
  }

  .discord-transcript-present.is-open {
    opacity: 1;
    visibility: visible;
    transform: none;
  }

  .discord-transcript-present button {
    flex: 0 0 auto;
    padding: 6px 11px;
    border: 1px solid transparent;
    border-radius: 8px;
    background: var(--dt-brand);
    color: #fff;
    font: inherit;
    cursor: pointer;
  }

  /* where the button would leave the text a narrow column, both go on two lines */
  @media (max-width: 480px) {
    .discord-transcript-present {
      gap: 8px;
      max-width: calc(100% - 16px);
      padding: 8px 8px 8px 12px;
    }

    .discord-transcript-present > span,
    .discord-transcript-present button {
      flex: 0 1 auto;
      text-wrap: balance;
    }

    /* a short label stays on one, and a long one gives way less than the text, whose lines are shorter */
    .discord-transcript-present button {
      flex-shrink: 0.85;
      min-width: 130px;
    }
  }

  .discord-transcript-present button:hover {
    background: #4752c4;
  }

  .discord-message-actions button:focus-visible,
  .discord-transcript-present button:focus-visible {
    outline: 2px solid var(--dt-link);
    outline-offset: 1px;
  }

  @media print {
    .discord-message-actions,
    .discord-transcript-present {
      display: none;
    }
  }

  /* The media viewer, measured on the client's own. */
  .discord-image-preview-overlay {
    position: fixed;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 76px 76px 24px;
    background: rgba(0, 0, 0, 0.92);
    color: var(--dt-text-strong);
    font-family: var(--dt-font);
    opacity: 0;
    visibility: hidden;
    transition: opacity 0.16s ease, visibility 0.16s;
    box-sizing: border-box;
    overflow: hidden;
    color-scheme: dark;
    z-index: 9999;
  }

  .discord-image-preview-overlay.is-open {
    opacity: 1;
    visibility: visible;
    /* visible at once, or it could not take the focus yet */
    transition: opacity 0.16s ease;
  }

  .discord-image-preview-overlay:focus {
    outline: none;
  }

  .discord-image-preview-stage {
    display: flex;
    flex: 1 1 auto;
    align-items: center;
    justify-content: center;
    width: 100%;
    min-height: 0;
    /* a finger moves the image or goes to the next one; two still zoom the page */
    touch-action: pinch-zoom;
  }

  .discord-image-preview-image {
    display: block;
    max-width: 100%;
    max-height: 100%;
    object-fit: contain;
    cursor: zoom-in;
    touch-action: inherit;
    user-select: none;
  }

  .is-zoomed .discord-image-preview-image {
    cursor: zoom-out;
    touch-action: none;
  }

  .is-zoomed > :not(.discord-image-preview-stage, .discord-image-preview-close) {
    visibility: hidden;
  }

  .discord-image-preview-author {
    position: absolute;
    top: 24px;
    left: 24px;
    display: flex;
    align-items: center;
    gap: 12px;
    max-width: calc(100% - 260px);
  }

  .discord-image-preview-avatar {
    flex: 0 0 auto;
    width: 40px;
    height: 40px;
    border-radius: 50%;
  }

  .discord-image-preview-avatar--fallback {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: var(--dt-brand);
    font-weight: 600;
  }

  .discord-image-preview-copy {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0 4px;
    min-width: 0;
  }

  .discord-image-preview-name {
    overflow: hidden;
    font-size: 16px;
    font-weight: 500;
    line-height: 22px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .discord-image-preview-copy time {
    flex: 0 0 100%;
    color: var(--dt-text-subtle);
    font-size: 12px;
    font-weight: 500;
    line-height: 16px;
  }

  .discord-image-preview-tools,
  .discord-image-preview-close,
  .discord-image-preview-previous,
  .discord-image-preview-next {
    position: absolute;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    height: 40px;
    border: 1px solid var(--dt-border);
    border-radius: 12px;
    background: #18181c;
    color: var(--dt-text-interactive);
    box-sizing: border-box;
  }

  .discord-image-preview-tools {
    top: 24px;
    right: 76px;
    gap: 4px;
    padding: 3px;
  }

  .discord-image-preview-tools > * {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    padding: 0;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: inherit;
    cursor: pointer;
  }

  .discord-image-preview-close,
  .discord-image-preview-previous,
  .discord-image-preview-next {
    width: 40px;
    padding: 0;
    cursor: pointer;
  }

  .discord-image-preview-close {
    top: 24px;
    right: 24px;
  }

  .discord-image-preview-previous,
  .discord-image-preview-next {
    top: calc(50% - 20px);
  }

  .discord-image-preview-previous {
    left: 24px;
  }

  .discord-image-preview-next {
    right: 24px;
  }

  .is-alone .discord-image-preview-previous,
  .is-alone .discord-image-preview-next,
  .is-alone .discord-image-preview-strip {
    display: none;
  }

  .discord-image-preview-tools > [hidden] {
    display: none;
  }

  .discord-image-preview-tools > :hover,
  .discord-image-preview-tools > [aria-expanded='true'],
  .discord-image-preview-close:hover,
  .discord-image-preview-previous:hover,
  .discord-image-preview-next:hover {
    background: #2c2d32;
    color: var(--dt-text-strong);
  }

  .discord-image-preview-overlay :is(button, a):focus-visible {
    outline: 2px solid var(--dt-link);
    outline-offset: 1px;
  }

  .discord-image-preview-menu {
    display: none;
    position: absolute;
    top: 72px;
    right: 76px;
    min-width: 180px;
    max-width: min(320px, calc(100% - 32px));
    padding: 8px;
    border: 1px solid var(--dt-border-subtle);
    border-radius: 8px;
    background: var(--dt-surface-higher);
    box-shadow: 0 12px 24px rgba(0, 0, 0, 0.24);
    box-sizing: border-box;
    z-index: 1;
  }

  .discord-image-preview-menu.is-open {
    display: block;
  }

  .discord-image-preview-menu button {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    width: 100%;
    padding: 8px;
    border: 0;
    border-radius: 4px;
    background: transparent;
    color: var(--dt-text);
    font: 500 14px/18px var(--dt-font);
    cursor: pointer;
  }

  .discord-image-preview-menu button:hover {
    background: var(--dt-mod-subtle);
  }

  .discord-image-preview-menu dl {
    margin: 0;
    padding: 0 8px 8px;
  }

  .discord-image-preview-menu dt {
    margin-top: 8px;
    color: var(--dt-text);
    font-size: 14px;
    font-weight: 500;
    line-height: 18px;
  }

  .discord-image-preview-menu dd {
    margin: 2px 0 0;
    color: var(--dt-text-muted);
    font-size: 12px;
    line-height: 16px;
    overflow-wrap: anywhere;
  }

  .discord-image-preview-strip {
    display: flex;
    flex: 0 0 auto;
    gap: 2px;
    max-width: 100%;
    margin-top: 12px;
    padding: 8px;
    overflow-x: auto;
    scrollbar-width: none;
    box-sizing: border-box;
  }

  .discord-image-preview-strip button {
    position: relative;
    flex: 0 0 auto;
    width: 40px;
    height: 40px;
    padding: 0;
    border: 0;
    border-radius: 2px;
    background: #000;
    overflow: hidden;
    cursor: pointer;
  }

  .discord-image-preview-strip button:first-child {
    border-radius: 8px 2px 2px 8px;
  }

  .discord-image-preview-strip button:last-child {
    border-radius: 2px 8px 8px 2px;
  }

  .discord-image-preview-strip img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
    opacity: 0.5;
  }

  .discord-image-preview-strip button:hover img,
  .discord-image-preview-strip [aria-current] img {
    opacity: 1;
  }

  .discord-transcript-header-bar {
    position: sticky;
    top: 0;
    z-index: 9200;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    min-height: 48px;
    padding: 8px 16px;
    background: rgba(36, 36, 41, 0.96);
    border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    backdrop-filter: blur(16px);
    box-sizing: border-box;
  }

  .discord-transcript-header-main {
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
    flex: 1 1 auto;
  }

  .discord-transcript-header-server-icon {
    width: 24px;
    height: 24px;
    border-radius: 50%;
    object-fit: cover;
    flex: 0 0 auto;
    box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.08);
  }

  .discord-transcript-header-glyph,
  .discord-transcript-header-avatar {
    width: 24px;
    height: 24px;
    flex: 0 0 auto;
  }

  .discord-transcript-header-glyph {
    color: var(--dt-text-interactive);
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }

  .discord-transcript-header-glyph--hash {
    font-size: 24px;
    font-weight: 500;
    line-height: 1;
    transform: translateY(-1px);
  }

  .discord-transcript-header-avatar {
    border-radius: 50%;
    object-fit: cover;
    box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.08);
  }

  .discord-transcript-header-copy {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
    flex: 1 1 auto;
    overflow: hidden;
    white-space: nowrap;
  }

  .discord-transcript-header-title {
    color: var(--dt-text-strong);
    font-size: 16px;
    font-weight: 700;
    line-height: 1.2;
    flex: 0 1 auto;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .discord-transcript-header-separator {
    color: var(--dt-border);
    /* goes away before the name is cut, as there is no topic left to separate by then */
    flex: 0 1000 auto;
    min-width: 0;
    overflow: hidden;
  }

  .discord-transcript-header-topic {
    color: var(--dt-text-muted);
    font-size: 14px;
    font-weight: 500;
    line-height: 1.2;
    /* takes what is left over: the search gives way only after it, and the name of the server last */
    flex: 1 1 auto;
    width: 0;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .discord-transcript-header-topic > * {
    display: inline;
  }

  .discord-transcript-header-tools {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 12px;
    flex: 0 1000 auto;
  }

  .discord-transcript-header-tool {
    width: 32px;
    height: 32px;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: var(--dt-text-interactive);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: default;
    transition: background-color 0.16s ease, color 0.16s ease;
  }

  .discord-transcript-header-tool:hover {
    color: var(--dt-text-strong);
  }

  .discord-transcript-header-tool[data-transcript-action] {
    cursor: pointer;
  }

  .discord-transcript-header-tool.is-active {
    color: var(--dt-text-strong);
  }

  .discord-transcript-threads-anchor,
  .discord-transcript-pins-anchor {
    position: relative;
    flex: 0 0 auto;
  }

  .discord-transcript-threads-panel,
  .discord-transcript-pins-panel {
    display: none;
    position: absolute;
    top: calc(100% + 8px);
    right: 0;
    width: min(520px, calc(100vw - 32px));
    max-height: min(640px, 80vh);
    overflow-x: hidden;
    overflow-y: auto;
    color-scheme: dark;
    padding: 0;
    font-family: var(--dt-font);
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 12px;
    background: rgba(18, 18, 20, 0.98);
    box-shadow: 0 18px 36px rgba(0, 0, 0, 0.28);
    backdrop-filter: blur(16px);
    box-sizing: border-box;
    z-index: 9600;
  }

  .discord-transcript-threads-head {
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 12px 16px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  }

  .discord-transcript-threads-title {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    color: var(--dt-text);
    font-size: 16px;
    font-weight: 600;
    line-height: 20px;
  }

  .discord-transcript-threads-title svg {
    color: var(--dt-text-muted);
  }

  .discord-transcript-threads-filter {
    flex: 1 1 auto;
    min-width: 0;
    height: 32px;
    padding: 0 10px;
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: 8px;
    background: rgba(0, 0, 0, 0.2);
    color: var(--dt-text);
    font: inherit;
    font-size: 14px;
  }

  .discord-transcript-threads-filter:focus {
    border-color: #5865f2;
    outline: none;
  }

  .discord-transcript-threads-label {
    margin: 8px 0;
    padding: 0 16px;
    color: var(--dt-text);
    font-size: 12px;
    font-weight: 700;
    line-height: 16px;
    text-transform: uppercase;
  }

  .discord-transcript-threads-list {
    padding: 0 16px 8px;
  }

  .discord-transcript-threads-card {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 8px;
    padding: 15px;
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: 8px;
    background: var(--dt-surface);
    color: var(--dt-text);
    text-decoration: none;
  }

  .discord-transcript-threads-card[hidden] {
    display: none;
  }

  .discord-transcript-threads-card:hover,
  .discord-transcript-threads-card:focus-visible {
    background: rgba(255, 255, 255, 0.08);
  }

  .discord-transcript-threads-copy {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  .discord-transcript-threads-name {
    overflow: hidden;
    font-size: 16px;
    font-weight: 600;
    line-height: 20px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .discord-transcript-threads-last {
    display: flex;
    align-items: center;
    min-width: 0;
    font-size: 14px;
    line-height: 18px;
    white-space: nowrap;
  }

  .discord-transcript-threads-last-avatar {
    flex: 0 0 auto;
    width: 16px;
    height: 16px;
    margin-right: 8px;
    border-radius: 50%;
  }

  .discord-transcript-threads-last-author {
    flex: 0 0 auto;
    font-weight: 500;
  }

  .discord-transcript-threads-last-text {
    overflow: hidden;
    margin-right: 6px;
    text-overflow: ellipsis;
  }

  .discord-transcript-threads-date {
    flex: 0 0 auto;
    color: var(--dt-text-muted);
  }

  .discord-transcript-threads-starter {
    flex: 0 0 auto;
    width: 24px;
    height: 24px;
    border-radius: 50%;
  }

  .discord-transcript-threads-panel.is-open,
  .discord-transcript-pins-panel.is-open {
    display: block;
  }

  /* the pinned messages, measured on the client's own; their head stays while they go by */
  .discord-transcript-pins-panel {
    width: min(420px, calc(100vw - 32px));
    min-height: 200px;
    max-height: 80vh;
    border-color: var(--dt-border-subtle);
    border-radius: 8px;
    background: var(--dt-surface);
    box-shadow: 0 12px 24px rgba(0, 0, 0, 0.24);
  }

  .discord-transcript-pins-panel.is-open {
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  .discord-transcript-pins-head {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 16px;
    border-bottom: 1px solid var(--dt-border-subtle);
    color: var(--dt-text-strong);
    font-size: 20px;
    font-weight: 600;
    line-height: 24px;
  }

  .discord-transcript-pins-head svg {
    width: 24px;
    height: 24px;
    color: var(--dt-text-interactive);
  }

  .discord-transcript-pins-list {
    flex: 1 1 auto;
    min-height: 0;
    padding: 8px 8px 0;
    overflow: hidden auto;
    overscroll-behavior: contain;
  }

  .discord-transcript-pins-list .discord-transcript-result {
    padding: 14px 0;
    background: var(--dt-surface-higher);
  }

  .discord-transcript-pins-list .discord-transcript-result:hover,
  .discord-transcript-pins-list .discord-transcript-result:focus-within {
    background: var(--dt-surface-highest);
  }

  .discord-transcript-pins-list .discord-transcript-result-jump {
    padding: 6px 11px;
    border: 1px solid rgba(148, 148, 156, 0.04);
    border-radius: 8px;
    background: #323237;
    font-size: 14px;
    line-height: 18px;
  }

  /* The members share the page with the messages, as the results of a search do. */
  .discord-transcript-members-panel {
    display: none;
    position: fixed;
    top: var(--dt-header-height, 49px);
    right: 0;
    bottom: 0;
    width: 264px;
    padding-bottom: 10px;
    overflow: hidden auto;
    overscroll-behavior: contain;
    border-left: 1px solid var(--dt-border-subtle);
    background: var(--dt-bg);
    color: var(--dt-text-subtle);
    font-family: var(--dt-font);
    box-sizing: border-box;
    color-scheme: dark;
    z-index: 9100;
  }

  .discord-transcript-members-panel.is-open {
    display: block;
  }

  .discord-transcript-members-heading {
    display: flex;
    gap: 0.35em;
    margin: 0;
    padding: 20px 4px 4px 16px;
    color: inherit;
    font-size: 14px;
    font-weight: 500;
    line-height: 18px;
    white-space: nowrap;
  }

  .discord-transcript-members-heading span {
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .discord-transcript-members-list {
    margin: 0 8px;
    padding: 0;
    list-style: none;
  }

  .discord-transcript-members-row {
    display: flex;
    align-items: center;
    gap: 12px;
    height: 42px;
    margin-bottom: 2px;
    padding: 0 8px;
    border-radius: 8px;
    box-sizing: border-box;
  }

  .discord-transcript-members-row:hover {
    background: var(--dt-mod-subtle);
    color: var(--dt-text-strong);
  }

  .discord-transcript-members-avatar {
    flex: 0 0 auto;
    width: 32px;
    height: 32px;
    border-radius: 50%;
    object-fit: cover;
  }

  .discord-transcript-members-avatar--fallback {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: var(--dt-brand);
    color: #fff;
    font-size: 13px;
    font-weight: 700;
  }

  .discord-transcript-members-copy {
    display: block;
    min-width: 0;
  }

  .discord-transcript-members-title {
    display: flex;
    align-items: center;
    gap: 4px;
  }

  .discord-transcript-members-name {
    overflow: hidden;
    font-size: 16px;
    font-weight: 500;
    line-height: 20px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .discord-transcript-members-app {
    display: inline-flex;
    flex: 0 0 auto;
    align-items: center;
    height: 16px;
    padding: 0 4px;
    border-radius: 4px;
    background: var(--dt-brand);
    color: #fff;
    font-size: 12px;
    font-weight: 600;
    line-height: 16px;
  }

  .discord-transcript-members-app svg {
    margin-left: -2px;
  }

  .discord-transcript-members-crown {
    flex: 0 0 auto;
    color: #f0b232;
  }

  .discord-transcript-members-count {
    display: block;
    margin-top: -2px;
    font-size: 12px;
    font-weight: 500;
    line-height: 16px;
  }

  .discord-transcript-members-empty {
    padding: 24px 16px;
    font-size: 14px;
    text-align: center;
  }

  .discord-transcript-header-search-slot {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    min-width: 0;
    flex: 0 1 auto;
  }

  /* the search, measured on the client's own */
  .discord-transcript-search-shell {
    display: flex;
    align-items: center;
    min-width: 0;
    font-family: var(--dt-font);
  }

  .discord-transcript-search-toggle {
    width: 32px;
    height: 32px;
    padding: 0;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: var(--dt-text-interactive);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: 0 0 auto;
    cursor: pointer;
  }

  .discord-transcript-search-toggle:hover {
    background: rgba(255, 255, 255, 0.05);
    color: var(--dt-text-strong);
  }

  .discord-transcript-search {
    position: relative;
    min-width: 0;
  }

  .discord-transcript-search-bar {
    display: flex;
    align-items: center;
    height: 32px;
    border: 1px solid var(--dt-border);
    border-radius: 8px;
    background: rgba(0, 0, 0, 0.12);
    box-sizing: border-box;
    cursor: text;
  }

  .discord-transcript-search-bar:focus-within {
    border-color: var(--dt-border-strong);
  }

  .discord-transcript-search-field {
    display: flex;
    align-items: center;
    flex: 1 1 auto;
    min-width: 0;
    padding: 0 6px;
    overflow-x: auto;
    scrollbar-width: none;
  }

  .discord-transcript-search-chips {
    display: flex;
    flex: 0 0 auto;
    align-items: center;
    gap: 4px;
  }

  .discord-transcript-search-chips:not(:empty) {
    margin-right: 6px;
  }

  .discord-transcript-search-chip {
    display: inline-block;
    padding: 1px 4px;
    border: 1px solid rgba(148, 148, 156, 0.04);
    border-radius: 4px;
    background: #2f3035;
    color: var(--dt-text-strong);
    font-size: 14px;
    font-weight: 500;
    line-height: 18px;
    white-space: nowrap;
  }

  .discord-transcript-search-chip b,
  .discord-transcript-search-option b {
    font-weight: 600;
  }

  .discord-transcript-search-words {
    color: var(--dt-text);
    font-size: 14px;
    font-weight: 500;
    white-space: nowrap;
  }

  .discord-transcript-search-input {
    flex: 1 0 24px;
    width: 24px;
    height: 30px;
    padding: 0;
    border: 0;
    outline: none;
    background: transparent;
    color: var(--dt-text);
    font: inherit;
    font-size: 14px;
    font-weight: 500;
    text-overflow: ellipsis;
  }

  .discord-transcript-search-input::placeholder {
    color: var(--dt-text-muted);
    opacity: 1;
  }

  .discord-transcript-search-clear {
    display: inline-flex;
    flex: 0 0 auto;
    width: 24px;
    height: 24px;
    margin-right: 2px;
    padding: 4px;
    border: 0;
    border-radius: 4px;
    background: transparent;
    color: var(--dt-text-interactive);
    cursor: pointer;
  }

  .discord-transcript-search-clear:hover {
    color: var(--dt-text-strong);
  }

  .discord-transcript-search-popout {
    display: none;
    position: absolute;
    top: calc(100% + 8px);
    right: 0;
    width: 356px;
    max-width: calc(100vw - 16px);
    max-height: calc(100vh - var(--dt-header-height, 49px) - 16px);
    padding: 12px 8px;
    overflow-y: auto;
    border: 1px solid var(--dt-border-subtle);
    border-radius: 8px;
    background: var(--dt-surface);
    box-shadow: 0 12px 24px rgba(0, 0, 0, 0.24);
    box-sizing: border-box;
    color-scheme: dark;
  }

  .discord-transcript-search-popout.is-open {
    display: block;
  }

  .discord-transcript-search-group + .discord-transcript-search-group {
    margin-top: 8px;
    padding-top: 8px;
    border-top: 1px solid var(--dt-border-subtle);
  }

  .discord-transcript-search-heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 29px;
    padding: 4px 8px;
    color: var(--dt-text-interactive);
    font-size: 12px;
    font-weight: 600;
    line-height: 16px;
    box-sizing: border-box;
  }

  .discord-transcript-search-forget {
    display: inline-flex;
    padding: 2px;
    border: 0;
    border-radius: 4px;
    background: transparent;
    color: var(--dt-text-interactive);
    cursor: pointer;
  }

  .discord-transcript-search-forget:hover {
    color: var(--dt-text-strong);
  }

  .discord-transcript-search-option {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 28px;
    margin-bottom: 4px;
    padding: 4px 8px;
    border-radius: 8px;
    color: var(--dt-text-strong);
    font-size: 14px;
    font-weight: 500;
    line-height: 18px;
    box-sizing: border-box;
    cursor: pointer;
  }

  .discord-transcript-search-option:last-child {
    margin-bottom: 0;
  }

  .discord-transcript-search-option:hover,
  .discord-transcript-search-option.is-active {
    background: var(--dt-mod-subtle);
  }

  .discord-transcript-search-option > svg {
    flex: 0 0 auto;
    color: var(--dt-text-muted);
  }

  .discord-transcript-search-option-copy {
    min-width: 0;
  }

  .discord-transcript-search-option-title {
    display: block;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .discord-transcript-search-option-title .discord-transcript-search-avatar {
    width: 16px;
    height: 16px;
    margin-right: 4px;
    font-size: 9px;
    vertical-align: -3px;
  }

  .discord-transcript-search-option-note {
    color: var(--dt-text-muted);
  }

  .discord-transcript-search-option-note b {
    color: var(--dt-text-interactive);
  }

  .discord-transcript-search-avatar {
    flex: 0 0 auto;
    width: 20px;
    height: 20px;
    border-radius: 50%;
    object-fit: cover;
  }

  .discord-transcript-search-avatar--fallback {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: var(--dt-brand);
    color: #fff;
    font-size: 11px;
    font-weight: 600;
  }

  .discord-transcript-search-none {
    padding: 4px 8px;
    color: var(--dt-text-muted);
    font-size: 14px;
    line-height: 18px;
  }

  /* The results share the page with the messages, under a header that stays as wide as both. */
  .discord-transcript-results {
    display: none;
    position: fixed;
    top: var(--dt-header-height, 49px);
    right: 0;
    bottom: 0;
    width: 419px;
    flex-direction: column;
    border-left: 1px solid var(--dt-border-subtle);
    background: var(--dt-bg-lowest);
    color: var(--dt-text);
    font-family: var(--dt-font);
    box-sizing: border-box;
    color-scheme: dark;
    z-index: 9100;
  }

  .discord-transcript-results.is-open {
    display: flex;
  }

  .discord-transcript-results-header {
    display: flex;
    align-items: center;
    gap: 8px;
    height: 49px;
    padding: 8px 16px;
    border-bottom: 1px solid var(--dt-border-subtle);
    box-sizing: border-box;
    flex: 0 0 auto;
  }

  .discord-transcript-results-count {
    flex: 1 1 auto;
    min-width: 0;
    overflow: hidden;
    font-size: 16px;
    font-weight: 500;
    line-height: 20px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .discord-transcript-results-tool {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    height: 32px;
    padding: 3px 11px;
    border: 1px solid rgba(148, 148, 156, 0.04);
    border-radius: 8px;
    background: var(--dt-mod-subtle);
    color: var(--dt-text-strong);
    font: 500 14px/18px var(--dt-font);
    white-space: nowrap;
    cursor: pointer;
  }

  .discord-transcript-results-tool:hover {
    background: var(--dt-mod-strong);
  }

  .discord-transcript-results-sort {
    position: relative;
  }

  .discord-transcript-results-menu {
    display: none;
    position: absolute;
    top: calc(100% + 4px);
    right: 0;
    min-width: 154px;
    padding: 8px;
    border: 1px solid var(--dt-border-subtle);
    border-radius: 8px;
    background: var(--dt-surface-higher);
    box-shadow: 0 12px 24px rgba(0, 0, 0, 0.24);
    z-index: 1;
  }

  .discord-transcript-results-menu.is-open {
    display: block;
  }

  .discord-transcript-results-menu button {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    width: 100%;
    padding: 8px;
    border: 0;
    border-radius: 4px;
    background: transparent;
    color: var(--dt-text);
    font: 500 14px/18px var(--dt-font);
    white-space: nowrap;
    cursor: pointer;
  }

  .discord-transcript-results-menu button:hover {
    background: var(--dt-mod-subtle);
  }

  .discord-transcript-results-menu i {
    width: 18px;
    height: 18px;
    border: 1px solid var(--dt-border-strong);
    border-radius: 50%;
    box-sizing: border-box;
  }

  .discord-transcript-results-menu [aria-checked='true'] i {
    border: 6px solid var(--dt-brand);
    background: #fff;
  }

  .discord-transcript-results-body {
    flex: 1 1 auto;
    min-height: 0;
    padding: 16px;
    overflow: hidden auto;
    overscroll-behavior: contain;
  }

  .discord-transcript-results-place {
    display: flex;
    align-items: center;
    gap: 4px;
    margin-bottom: 8px;
    color: var(--dt-text-strong);
    font-size: 16px;
    font-weight: 500;
    line-height: 20px;
  }

  .discord-transcript-results-place span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .discord-transcript-results-place svg {
    flex: 0 0 auto;
  }

  .discord-transcript-result + .discord-transcript-results-place {
    margin-top: 16px;
  }

  .discord-transcript-result {
    position: relative;
    margin-bottom: 8px;
    padding: 6px 0;
    border: 1px solid var(--dt-border-subtle);
    border-radius: 8px;
    background: var(--dt-bg);
    overflow: hidden;
    cursor: pointer;
  }

  .discord-transcript-result:hover,
  .discord-transcript-result:focus-within {
    background: var(--dt-bg-low);
  }

  .discord-transcript-result > .dmsg-message,
  .discord-transcript-result > .dmsg-system-message {
    margin: 0;
    padding-right: 16px;
    background: transparent;
  }

  .discord-transcript-result-jump {
    position: absolute;
    top: 6px;
    right: 6px;
    padding: 4px 8px;
    border: 0;
    border-radius: 4px;
    background: var(--dt-bg-lowest);
    color: var(--dt-text-strong);
    font: 500 12px/16px var(--dt-font);
    opacity: 0;
    cursor: pointer;
  }

  .discord-transcript-result:hover .discord-transcript-result-jump,
  .discord-transcript-result-jump:focus-visible {
    opacity: 1;
  }

  .discord-transcript-results-mark {
    background: rgba(253, 184, 51, 0.3);
    color: inherit;
  }

  .discord-transcript-results-empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 24px;
    min-height: 100%;
    padding: 0 48px;
    box-sizing: border-box;
    text-align: center;
  }

  .discord-transcript-results-empty svg {
    color: var(--dt-surface-highest);
  }

  .discord-transcript-results-empty p {
    margin: 0;
    font-size: 16px;
    font-weight: 500;
    line-height: 24px;
  }

  .discord-transcript-results-pages {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
    padding: 8px;
    border-top: 1px solid var(--dt-border-subtle);
    flex: 0 0 auto;
  }

  .discord-transcript-results-pages:empty {
    display: none;
  }

  .discord-transcript-results-pages button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
    height: 40px;
    padding: 0 8px;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: var(--dt-text-strong);
    font: 600 16px/18px var(--dt-font);
    cursor: pointer;
  }

  .discord-transcript-results-pages button:disabled {
    opacity: 0.5;
    cursor: default;
  }

  .discord-transcript-results-pages .is-number {
    min-width: 28px;
    height: 28px;
    padding: 6px;
    border-radius: 14px;
    box-sizing: border-box;
  }

  .discord-transcript-results-pages button:hover:not(:disabled) {
    background: var(--dt-mod-subtle);
  }

  .discord-transcript-results-pages [aria-current].is-number {
    background: var(--dt-brand);
    color: #fff;
  }

  .discord-transcript-results-pages span {
    display: inline-flex;
  }

  .discord-transcript-results-pages .is-back {
    transform: rotate(90deg);
  }

  .discord-transcript-results-pages .is-next {
    transform: rotate(-90deg);
  }

  @media (min-width: 901px) {
    body.has-side-panel > .discord-transcript {
      --dt-beside: var(--dt-side-width);
      padding-right: var(--dt-beside);
    }

    body.has-side-panel > .discord-transcript > .discord-transcript-header-bar {
      margin-right: calc(-1 * var(--dt-beside));
    }

    /* an open thread goes between the messages and the panel */
    body.has-side-panel.has-thread-panel > .discord-transcript {
      --dt-beside: calc(var(--dt-side-width) + max(420px, 42vw));
      margin-right: 0;
    }

    body.has-side-panel .discord-thread-modal-overlay {
      top: var(--dt-header-height, 49px);
      right: var(--dt-side-width);
    }
  }

  /* no room for three columns: the thread covers the messages */
  @media (min-width: 901px) and (max-width: 1400px) {
    body.has-side-panel.has-thread-panel > .discord-transcript {
      --dt-beside: var(--dt-side-width);
    }

    body.has-side-panel .discord-thread-modal {
      width: 100%;
    }
  }

  /* the dialog with every filter */
  .discord-transcript-filters-backdrop {
    display: none;
    position: fixed;
    inset: 0;
    align-items: center;
    justify-content: center;
    padding: 16px;
    background: rgba(0, 0, 0, 0.7);
    box-sizing: border-box;
    z-index: 9700;
  }

  .discord-transcript-filters-backdrop.is-open {
    display: flex;
  }

  .discord-transcript-filters {
    display: flex;
    flex-direction: column;
    width: 480px;
    max-width: 100%;
    max-height: min(790px, 100%);
    border: 1px solid var(--dt-border-subtle);
    border-radius: 12px;
    background: var(--dt-surface);
    color: var(--dt-text);
    font-family: var(--dt-font);
    box-sizing: border-box;
    color-scheme: dark;
  }

  .discord-transcript-filters button {
    font-family: inherit;
    cursor: pointer;
  }

  .discord-transcript-filters header,
  .discord-transcript-filters footer {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 16px 24px;
    flex: 0 0 auto;
  }

  .discord-transcript-filters header {
    justify-content: space-between;
    border-bottom: 1px solid var(--dt-border-subtle);
  }

  .discord-transcript-filters footer {
    border-top: 1px solid var(--dt-border-subtle);
  }

  .discord-transcript-filters h1 {
    margin: 0;
    color: var(--dt-text-strong);
    font-size: 20px;
    font-weight: 600;
    line-height: 24px;
  }

  .discord-transcript-filters header button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    margin-right: -8px;
    padding: 0;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: var(--dt-text-interactive);
  }

  .discord-transcript-filters header button:hover {
    background: var(--dt-mod-subtle);
    color: var(--dt-text-strong);
  }

  .discord-transcript-filters .is-primary,
  .discord-transcript-filters .is-secondary,
  .discord-transcript-filters .is-link {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-height: 38px;
    padding: 0 16px;
    border: 1px solid rgba(148, 148, 156, 0.04);
    border-radius: 8px;
    color: #fff;
    font-size: 16px;
    font-weight: 500;
    white-space: nowrap;
  }

  .discord-transcript-filters .is-primary {
    background: var(--dt-brand);
  }

  .discord-transcript-filters .is-primary:hover {
    background: #4654c0;
  }

  .discord-transcript-filters .is-secondary {
    background: var(--dt-mod-subtle);
    color: var(--dt-text-strong);
  }

  .discord-transcript-filters .is-secondary:hover {
    background: var(--dt-mod-strong);
  }

  .discord-transcript-filters .is-link {
    margin-right: auto;
    padding: 0;
    border: 0;
    background: transparent;
    color: #7a87f5;
  }

  .discord-transcript-filters .is-link:hover:not(:disabled) {
    text-decoration: underline;
  }

  .discord-transcript-filters .is-link:disabled {
    opacity: 0.5;
    cursor: default;
  }

  .discord-transcript-filters-body {
    min-height: 0;
    padding: 24px;
    overflow-y: auto;
    overscroll-behavior: contain;
  }

  .discord-transcript-filters-field {
    position: relative;
  }

  .discord-transcript-filters-field + .discord-transcript-filters-field {
    margin-top: 24px;
  }

  .discord-transcript-filters-field h2 {
    margin: 0;
    color: var(--dt-text-strong);
    font-size: 16px;
    font-weight: 500;
    line-height: 20px;
  }

  .discord-transcript-filters-field p {
    margin: 4px 0 8px;
    color: var(--dt-text-interactive);
    font-size: 14px;
    line-height: 18px;
  }

  .discord-transcript-filters-box {
    display: flex;
    flex-wrap: nowrap;
    align-items: center;
    gap: 8px;
    min-height: 40px;
    padding: 4px 11px;
    border: 1px solid var(--dt-border);
    border-radius: 8px;
    background: rgba(0, 0, 0, 0.12);
    box-sizing: border-box;
    cursor: pointer;
  }

  .discord-transcript-filters-field.is-open .discord-transcript-filters-box,
  .discord-transcript-filters-box:focus-within {
    border-color: var(--dt-brand);
  }

  .discord-transcript-filters-box > svg {
    flex: 0 0 auto;
    color: var(--dt-text);
  }

  .discord-transcript-filters-field.is-open .discord-transcript-filters-box > svg {
    transform: rotate(180deg);
  }

  .discord-transcript-filters-box input {
    flex: 1 1 60px;
    min-width: 0;
    width: 60px;
    padding: 0;
    border: 0;
    outline: none;
    background: transparent;
    color: var(--dt-text);
    font: 400 16px/20px var(--dt-font);
  }

  .discord-transcript-filters-box input::placeholder {
    color: var(--dt-text-muted);
    opacity: 1;
  }

  .discord-transcript-filters-picked {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    max-width: 75%;
  }

  .discord-transcript-filters-picked:empty {
    display: none;
  }

  .discord-transcript-filters-picked button {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    max-width: 100%;
    padding: 3px 6px;
    border: 0;
    border-radius: 4px;
    background: #2f3035;
    color: var(--dt-text-strong);
    font-size: 14px;
    font-weight: 500;
    line-height: 18px;
    overflow-wrap: anywhere;
    text-align: left;
  }

  .discord-transcript-filters-menu {
    display: none;
    margin-top: 4px;
    max-height: 200px;
    padding: 4px;
    overflow-y: auto;
    border: 1px solid var(--dt-border-subtle);
    border-radius: 8px;
    background: var(--dt-surface-higher);
  }

  .discord-transcript-filters-field.is-open .discord-transcript-filters-menu {
    display: block;
  }

  .discord-transcript-filters-menu button {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    min-height: 40px;
    padding: 8px;
    border: 0;
    border-radius: 4px;
    background: transparent;
    color: var(--dt-text);
    font-size: 16px;
    font-weight: 500;
    line-height: 20px;
    text-align: left;
  }

  .discord-transcript-filters-menu button:hover,
  .discord-transcript-filters-menu button:focus-visible {
    background: var(--dt-mod-subtle);
  }

  .discord-transcript-filters-menu button > .discord-transcript-search-option-title {
    flex: 1 1 auto;
  }

  .discord-transcript-filters-menu button > svg {
    flex: 0 0 auto;
    color: var(--dt-text-muted);
  }

  .discord-transcript-filters-menu i {
    display: inline-flex;
    flex: 0 0 auto;
    align-items: center;
    justify-content: center;
    width: 20px;
    height: 20px;
    border: 1px solid var(--dt-border-strong);
    border-radius: 6px;
    box-sizing: border-box;
  }

  .discord-transcript-filters-menu [aria-selected='true'] i {
    border-color: var(--dt-brand);
    background: var(--dt-brand);
  }

  .discord-transcript-filters-menu [aria-selected='true'] i::after {
    content: '';
    width: 5px;
    height: 10px;
    margin-top: -2px;
    border: solid #fff;
    border-width: 0 2px 2px 0;
    transform: rotate(45deg);
  }

  .discord-transcript-filters-date {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 12px;
  }

  .discord-transcript-filters-date span {
    display: flex;
    flex: 1 1 auto;
    flex-wrap: wrap;
    gap: 8px;
    min-width: 0;
  }

  .discord-transcript-filters-date select,
  .discord-transcript-filters-date input {
    height: 40px;
    padding: 0 11px;
    border: 1px solid var(--dt-border);
    border-radius: 8px;
    background: #212126;
    color: var(--dt-text);
    font: 500 16px/20px var(--dt-font);
    box-sizing: border-box;
  }

  .discord-transcript-filters-date input {
    flex: 1 1 130px;
    min-width: 0;
  }

  .discord-transcript-filters-date button {
    display: inline-flex;
    padding: 8px;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: var(--dt-text-interactive);
  }

  .discord-transcript-filters-date button:hover {
    color: var(--dt-text-strong);
  }

  .discord-transcript-filters-field > .is-secondary {
    width: 100%;
  }

  .discord-transcript-search-toggle:focus-visible,
  .discord-transcript-search-clear:focus-visible,
  .discord-transcript-results button:focus-visible,
  .discord-transcript-result-jump:focus-visible,
  .discord-transcript-filters button:focus-visible,
  .discord-transcript-filters-date select:focus-visible,
  .discord-transcript-filters-date input:focus-visible {
    outline: 2px solid var(--dt-link);
    outline-offset: 1px;
  }

  /* where a search result, a pin or a reply leads: lit as in the client, then fading */
  @keyframes discord-message-jump {
    0%,
    50% {
      background-color: rgba(88, 101, 242, 0.32);
      box-shadow: inset 2px 0 0 var(--dt-brand);
    }
  }

  .dmsg-message.is-jumped,
  .dmsg-system-message.is-jumped {
    animation: discord-message-jump 2s ease-out;
  }

  .discord-transcript-header-guild {
    color: var(--dt-text-muted);
    font-size: 14px;
    font-weight: 500;
    line-height: 1.2;
    min-width: 0;
    max-width: 45%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    flex: 0 1 auto;
  }

  .discord-transcript-footer {
    display: flex;
    justify-content: center;
    padding: 28px 16px 36px;
    margin-top: 8px;
  }

  .discord-transcript-footer-pill {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-wrap: wrap;
    gap: 0;
    padding: 7px 16px;
    border-radius: 999px;
    background-color: var(--dt-surface);
    border: 1px solid rgba(255, 255, 255, 0.08);
    color: var(--dt-text-muted);
    font-size: 12px;
    font-weight: 500;
    line-height: 1;
    letter-spacing: 0.01em;
    user-select: none;
  }

  .discord-transcript-footer-pill-separator {
    /* the pill is a flex row, which drops the spaces written around the bar */
    margin: 0 6px;
    color: var(--dt-text-subtle);
    font-weight: 400;
  }

  .discord-transcript-footer-powered {
    color: var(--dt-text-subtle);
    font-weight: 400;
  }

  .discord-transcript-footer-powered a {
    color: var(--dt-link);
    text-decoration: none;
  }

  @media (min-width: 901px) {
    .discord-transcript-search-toggle {
      display: none;
    }

    /* beside an open thread panel there is not always room for all of it: three tools and half the box */
    .discord-transcript-header-tools {
      min-width: 264px;
    }

    .discord-transcript-header-search-slot {
      flex: 0 1 auto;
      width: 244px;
      min-width: 120px;
    }

    .discord-transcript-search-shell,
    .discord-transcript-search {
      flex: 1 1 auto;
      width: 100%;
    }
  }

  @media (max-width: 900px) {
    .discord-transcript-search {
      display: none;
      position: static;
      flex: 1 1 auto;
    }

    .discord-transcript-search-shell.is-open {
      flex: 1 1 auto;
      gap: 8px;
    }

    .discord-transcript-search-shell.is-open .discord-transcript-search {
      display: block;
    }

    /* an open search takes the whole header, as there is no room beside the channel name */
    .discord-transcript-header-bar:has(.discord-transcript-search-shell.is-open) .discord-transcript-header-main,
    .discord-transcript-header-bar:has(.discord-transcript-search-shell.is-open)
      .discord-transcript-header-tools
      > :not(.discord-transcript-header-search-slot) {
      display: none;
    }

    .discord-transcript-header-bar:has(.discord-transcript-search-shell.is-open) .discord-transcript-header-tools,
    .discord-transcript-header-search-slot:has(.is-open) {
      flex: 1 1 auto;
    }

    /* a smaller font makes the phone zoom into the box */
    .discord-transcript-search-bar {
      height: 36px;
    }

    .discord-transcript-search-input {
      font-size: 16px;
    }

    .discord-transcript-search-popout {
      top: 100%;
      left: 0;
      right: 0;
      width: 100%;
      max-width: none;
      border-width: 0 0 1px;
      border-radius: 0 0 8px 8px;
    }

    .discord-transcript-search-option {
      min-height: 40px;
    }

    .discord-transcript-results,
    .discord-transcript-members-panel {
      width: 100%;
      border-left: 0;
    }

    /* measured from its tool, a panel would leave the page on the left: it hangs from the header instead */
    .discord-transcript-threads-anchor,
    .discord-transcript-pins-anchor {
      position: static;
    }

    .discord-transcript-threads-panel,
    .discord-transcript-pins-panel {
      top: 100%;
      left: 0;
      width: 100%;
      max-height: calc(100vh - 64px);
      border-width: 0 0 1px;
      border-radius: 0 0 12px 12px;
    }
  }

  @media (max-width: 768px) {
    /* the image takes the width of the page, with the arrows over it */
    .discord-image-preview-overlay {
      padding: 64px 0 12px;
    }

    .discord-image-preview-author {
      top: 12px;
      left: 12px;
      gap: 8px;
      height: 40px;
      max-width: calc(100% - 192px);
    }

    .discord-image-preview-avatar {
      width: 32px;
      height: 32px;
    }

    .discord-image-preview-tools {
      top: 12px;
      right: 60px;
    }

    .discord-image-preview-close {
      top: 12px;
      right: 12px;
    }

    .discord-image-preview-menu {
      top: 58px;
      right: 12px;
    }

    .discord-image-preview-previous {
      left: 12px;
    }

    .discord-image-preview-next {
      right: 12px;
    }

    .discord-transcript-header-bar {
      gap: 10px;
      padding: 8px 12px;
    }

    .discord-transcript-header-server-icon {
      width: 23px;
      height: 23px;
    }

    .discord-transcript-header-copy {
      gap: 6px;
    }

    .discord-transcript-header-title {
      font-size: 15px;
    }

    .discord-transcript-header-topic {
      font-size: 13px;
    }

    .discord-transcript-header-tool {
      width: 30px;
      height: 30px;
    }

    .discord-transcript-header-tool--hide-mobile {
      display: none;
    }
  }

  /* what goes to another message */
  [data-goto] {
    cursor: pointer;
  }

  @media (max-width: 480px) {
    .discord-transcript-header-bar {
      padding: 8px 10px;
    }

    .discord-transcript-header-server-icon,
    .discord-transcript-header-glyph,
    .discord-transcript-header-avatar {
      width: 22px;
      height: 22px;
    }

    .discord-transcript-header-topic,
    .discord-transcript-header-separator {
      display: none;
    }

    .discord-transcript-header-tools {
      gap: 8px;
    }

    .discord-transcript-filters header,
    .discord-transcript-filters footer {
      padding: 12px 16px;
    }

    .discord-transcript-filters-body {
      padding: 16px;
    }

    .discord-transcript-filters.discord-transcript-filters footer button {
      padding-inline: 10px;
      font-size: 14px;
    }

    .discord-transcript-filters.discord-transcript-filters footer .is-link {
      padding-inline: 0;
    }
  }
`;
