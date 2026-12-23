import type { CSSProperties } from 'react';
import { ButtonStyle } from 'discord.js';

export const containerStyle = {
  display: 'grid',
  gap: '4px',
  width: '100%',
} satisfies CSSProperties;

export const baseImageStyle = {
  overflow: 'hidden',
  position: 'relative',
  background: 'var(--dt-surface)',
} satisfies CSSProperties;

export const ButtonStyleMapping = {
  [ButtonStyle.Primary]: 'primary',
  [ButtonStyle.Secondary]: 'secondary',
  [ButtonStyle.Success]: 'success',
  [ButtonStyle.Danger]: 'destructive',
  [ButtonStyle.Link]: 'link',
  [ButtonStyle.Premium]: 'premium',
} as const;

export const globalStyles = `
  /* Voice message */
  .discord-voice-message {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    background-color: var(--dt-mod-subtle);
    border: 1px solid var(--dt-border-subtle);
    border-radius: 24px;
    padding: 7px 11px 7px 7px;
    margin-top: 8px;
    width: fit-content;
    max-width: min(434px, 100%);
    min-width: 0;
    box-sizing: border-box;
    overflow: hidden;
    gap: 12px;
    font-family: var(--dt-font);
  }

  /* without the player script the native controls sit on their own row */
  .discord-voice-message audio {
    flex: 1 1 100%;
    width: 100%;
    min-width: 0;
  }

  .discord-voice-play-button {
    display: none;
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

  .discord-voice-message.is-playing {
    background-color: #505ddb;
    color: #fff;
  }

  .discord-voice-message .discord-voice-play-button.is-playing {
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

  .discord-voice-message.is-enhanced {
    flex-wrap: nowrap;
  }

  .discord-voice-message.is-enhanced audio {
    display: none;
  }

  .discord-voice-message.is-enhanced .discord-voice-play-button {
    display: inline-flex;
  }

  .discord-voice-waveform {
    display: flex;
    align-items: center;
    gap: 4px;
    height: 32px;
    flex: 0 1 auto;
    min-width: 0;
    overflow: hidden;
  }

  .discord-voice-waveform-bar {
    width: 2px;
    flex: 0 0 2px;
    min-height: 4px;
    border-radius: 1px;
    background-color: var(--dt-text-interactive);
    transition: background-color 0.15s;
  }

  .is-playing .discord-voice-waveform-bar {
    background-color: rgba(255, 255, 255, 0.4);
  }

  .is-playing .discord-voice-waveform-bar.is-played {
    background-color: #fff;
  }

  .discord-voice-message.is-enhanced .discord-voice-waveform {
    cursor: pointer;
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

  .is-playing .discord-voice-duration,
  .is-playing .discord-voice-speed,
  .discord-voice-message.is-playing .discord-audio-volume {
    color: #fff;
  }

  .discord-voice-duration {
    font-size: 14px;
    font-weight: 400;
    color: var(--dt-text-interactive);
    white-space: nowrap;
    min-width: 30px;
  }

  /* Components V2 */
  .discord-v2-container {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 8px;
    box-sizing: border-box;
    width: fit-content;
    min-width: 0;
    max-width: 100%;
    padding: 16px;
    background-color: var(--dt-surface);
    border: 1px solid var(--dt-border-subtle);
    border-radius: 8px;
    overflow: hidden;
  }

  /* a gallery has no width of its own, so it asks for the whole row */
  .discord-v2-container:has(.discord-media-gallery) {
    width: 100%;
  }

  .discord-v2-container.has-accent::before {
    content: '';
    position: absolute;
    top: 0;
    bottom: 0;
    left: 0;
    width: 4px;
    background-color: var(--dt-accent);
  }

  .discord-text-display {
    font-family: var(--dt-font);
    font-size: 14px;
    line-height: 1.375;
    color: var(--dt-text);
    word-wrap: break-word;
    overflow-wrap: break-word;
    white-space: pre-wrap;
  }

  /* outside a container the client sets components V2 in a column as wide as its content, with full-size text */
  discord-messages discord-attachments.discord-attachments:has(> .discord-text-display, > .discord-separator) {
    grid-row-gap: 8px;
  }

  discord-messages
    discord-attachments.discord-attachments:has(> .discord-text-display, > .discord-separator):not(
      :has(> .discord-media-gallery)
    ) {
    width: fit-content;
  }

  /* the client caps the whole message, whatever its components are */
  discord-messages .discord-components-v2 {
    max-width: min(100%, 600px);
  }

  .discord-attachments > .discord-text-display {
    font-size: 16px;
  }

  .discord-attachments > .discord-separator {
    justify-self: stretch;
  }

  .discord-separator.is-large {
    margin: 8px 0;
  }

  .discord-separator.has-divider {
    border-bottom: 1px solid var(--dt-border);
  }

  .discord-section {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    width: 100%;
  }

  .discord-section-content {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
  }

  .discord-section-accessory {
    flex: none;
  }

  .discord-thumbnail {
    display: block;
    width: 85px;
    height: 85px;
    object-fit: cover;
    border-radius: 8px;
  }

  .discord-media-gallery,
  .discord-attachment-gallery {
    max-width: 550px;
    border-radius: 8px;
    overflow: hidden;
  }

  /* the client draws a Components V2 gallery up to 600px wide */
  .discord-media-gallery {
    max-width: 600px;
  }

  .discord-v2-container .discord-media-gallery {
    max-width: none;
  }

  /* the rows of components sit 6px apart, 4px from the grid and 2px from here */
  .discord-attachments > .discord-component-row + .discord-component-row {
    margin-top: 2px;
  }

  /* fixed-width children (select menus, file cards) would otherwise stretch the column past a narrow screen */
  discord-messages .discord-message-content {
    min-width: 0;
  }

  discord-messages discord-attachments.discord-attachments {
    grid-template-columns: minmax(0, 100%);
  }

  discord-messages discord-attachments.discord-attachments > * {
    min-width: 0;
    max-width: 100%;
  }

  /* the rule above is more specific than the galleries' own caps, so they are restated at its weight */
  discord-messages discord-attachments.discord-attachments > .discord-media-gallery {
    max-width: min(100%, 600px);
  }

  discord-messages discord-attachments.discord-attachments > .discord-attachment-gallery {
    max-width: min(100%, 550px);
  }

  discord-messages discord-attachments.discord-attachments > .discord-text-file {
    min-width: min(100%, 302px);
    max-width: min(100%, 956px);
  }

  discord-action-row.discord-action-row {
    flex-wrap: wrap;
    gap: 8px;
  }

  /* Buttons */
  .discord-button {
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: 0 0 auto;
    height: 32px;
    min-width: 0;
    margin: 0;
    padding: 3px 11px;
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 8px;
    color: #fff !important;
    font-family: var(--dt-font);
    font-size: 14px;
    font-weight: 500;
    line-height: 18px;
    text-align: center;
    text-decoration: none !important;
    white-space: nowrap;
    cursor: pointer;
    transition: background-color 0.17s ease;
  }

  .discord-button-content,
  .discord-button-launch {
    display: inline-flex;
    align-items: center;
  }

  .discord-button-emoji,
  .discord-button-premium-icon {
    width: 19px;
    height: 19px;
    margin-right: 4px;
    flex-shrink: 0;
  }

  .discord-button-label {
    line-height: 18px;
  }

  .discord-button-launch {
    margin-left: 8px;
  }

  .discord-button-primary,
  .discord-button-premium {
    background-color: var(--dt-brand);
  }
  .discord-button-primary:hover,
  .discord-button-premium:hover {
    background-color: #4452bb;
  }

  .discord-button-secondary,
  .discord-button-link {
    background-color: var(--dt-mod-subtle);
    border-color: rgba(153, 153, 153, 0.04);
    color: var(--dt-text-strong) !important;
  }
  .discord-button-secondary:hover,
  .discord-button-link:hover {
    background-color: var(--dt-mod-normal);
  }

  .discord-button-success {
    background-color: #008545;
  }
  .discord-button-success:hover {
    background-color: #006b37;
  }

  .discord-button-destructive {
    background-color: #d22d39;
  }
  .discord-button-destructive:hover {
    background-color: #a9232e;
  }

  .discord-button-disabled,
  .discord-button-disabled:hover {
    opacity: 0.5;
    cursor: not-allowed;
  }

  /* Select Menu */
  .discord-select-menu {
    position: relative;
    box-sizing: border-box;
    flex: 1 1 auto;
    /* a fixed width, as the row shrinks to its content and would otherwise leave the menu as wide as its label */
    width: 400px;
    max-width: 100%;
    min-width: 0;
    color: var(--dt-text);
    font-family: var(--dt-font);
  }

  .discord-select-menu-control {
    box-sizing: border-box;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    height: 40px;
    padding: 8px 8px 8px 12px;
    background-color: rgba(0, 0, 0, 0.12);
    border: 1px solid var(--dt-border);
    border-radius: 8px;
    font-size: 16px;
    font-weight: 500;
    cursor: default;
    /* the summary's own marker, which the chevron replaces */
    list-style: none;
  }

  .discord-select-menu-control::-webkit-details-marker {
    display: none;
  }

  details.discord-select-menu > .discord-select-menu-control {
    cursor: pointer;
    user-select: none;
  }

  details.discord-select-menu[open] > .discord-select-menu-control {
    border-bottom-right-radius: 0;
    border-bottom-left-radius: 0;
  }

  details.discord-select-menu[open] .discord-select-menu-chevron {
    transform: rotate(180deg);
  }

  .discord-select-menu-control:focus-visible {
    outline: 2px solid #5865f2;
    outline-offset: 2px;
  }

  .discord-select-menu-disabled {
    opacity: 0.5;
  }

  .discord-select-menu-disabled .discord-select-menu-control {
    cursor: not-allowed;
  }

  .discord-select-menu-label {
    flex: 1 1 auto;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: var(--dt-text-interactive);
  }

  .discord-select-menu-label.has-value {
    color: var(--dt-text-strong);
  }

  .discord-select-menu-value-emoji {
    width: 22px;
    height: 22px;
    margin-right: 8px;
    vertical-align: -5px;
  }

  /* a user, role or channel value reads like a typed one, after its 24px icon */
  .discord-select-menu-label.has-value:has(.discord-select-menu-value-picture) {
    display: flex;
    align-items: center;
    gap: 8px;
    color: var(--dt-text);
    font-weight: 400;
  }

  .discord-select-menu-value-picture {
    display: inline-flex;
    flex-shrink: 0;
  }

  .discord-select-menu-avatar {
    flex-shrink: 0;
    border-radius: 50%;
  }

  .discord-select-menu-icons {
    display: inline-flex;
    flex-shrink: 0;
    align-items: center;
    gap: 4px;
    color: var(--dt-text);
  }

  .discord-select-menu-control.has-pills {
    height: auto;
    min-height: 40px;
    /* with the 18px chevron this leaves the client's 42px on the right, so the chips wrap at the same width */
    padding: 0 24px 6px 6px;
  }

  .discord-select-menu-pills {
    display: flex;
    flex: 1 1 auto;
    flex-wrap: wrap;
    min-width: 0;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  /* the room the client keeps for its search box, which pushes it onto a line of its own as here */
  .discord-select-menu-pills::after {
    content: '';
    width: 93px;
    height: 36px;
  }

  .discord-select-menu-pill {
    display: inline-flex;
    align-items: center;
    box-sizing: border-box;
    height: 30px;
    margin: 4px 6px 0 0;
    padding: 4px 8px;
    border: 1px solid rgba(153, 153, 153, 0.04);
    border-radius: 4px;
    background: var(--dt-bg-low);
    color: var(--dt-text-strong);
    font-size: 14px;
    line-height: 20px;
  }

  .discord-select-menu-pill > :first-child:not(.discord-select-menu-pill-label) {
    margin-right: 8px;
  }

  .discord-select-menu-pill-remove {
    margin-left: 8px;
    color: var(--dt-text-interactive);
  }

  /* laid over what follows, as the client's list is, so opening a menu does not move the page */
  .discord-select-menu-options {
    position: absolute;
    top: 100%;
    right: 0;
    left: 0;
    z-index: 20;
    box-sizing: border-box;
    max-height: 322px;
    overflow-y: auto;
    border: 1px solid var(--dt-border);
    border-top: 0;
    border-radius: 0 0 8px 8px;
    background: var(--dt-surface);
    box-shadow: 0 8px 16px rgba(0, 0, 0, 0.24);
    color-scheme: dark;
  }

  .discord-select-menu-option {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 44px;
    padding: 8px 12px;
    box-sizing: border-box;
  }

  .discord-select-menu-option:hover,
  .discord-select-menu-option.is-selected {
    background: rgba(255, 255, 255, 0.06);
  }

  .discord-select-menu-option-copy {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  .discord-select-menu-option-label {
    overflow: hidden;
    font-size: 14px;
    font-weight: 500;
    line-height: 18px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .discord-select-menu-option-description {
    overflow: hidden;
    color: var(--dt-text-muted);
    font-size: 12px;
    line-height: 16px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .discord-select-menu-option-emoji {
    width: 22px;
    height: 22px;
    flex-shrink: 0;
  }

  /* File attachment card */
  .discord-custom-file-base {
    position: relative;
    display: flex;
    align-items: center;
    gap: 8px;
    box-sizing: border-box;
    width: 432px;
    max-width: 100%;
    min-width: 0;
    padding: 16px;
    background-color: var(--dt-surface);
    border: 1px solid var(--dt-border-subtle);
    border-radius: 8px;
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.14);
  }

  .discord-text-file {
    /* said outright, because the component marks what is in its slot as hidden */
    display: block;
    box-sizing: border-box;
    width: fit-content;
    font-family: var(--dt-font);
  }

  .discord-text-file-content {
    box-sizing: border-box;
    height: 126px;
    padding: 16px 16px 0;
    overflow: hidden;
    border: 1px solid var(--dt-border-subtle);
    border-radius: 8px 8px 0 0;
    background: var(--dt-bg);
    color: var(--dt-code-text);
    font: 14px / 16px var(--dt-font-mono);
    overflow-wrap: anywhere;
    white-space: pre-wrap;
  }

  /* six lines, which end above the edge of the card instead of under it */
  .discord-text-file-content > discord-code-block {
    max-height: 96px;
    overflow: hidden;
  }

  .discord-text-file-rest {
    display: none;
  }

  .discord-text-file:has(input:checked) .discord-text-file-content {
    height: auto;
    max-height: 500px;
    padding-bottom: 8px;
    overflow-y: auto;
  }

  .discord-text-file:has(input:checked) .discord-text-file-content > discord-code-block {
    max-height: none;
  }

  .discord-text-file:has(input:checked) .discord-text-file-rest {
    display: block;
  }

  discord-messages .discord-text-file .discord-code-block-pre.discord-code-block-pre {
    display: block;
    max-width: none;
    margin: 0;
    padding: 0;
    border: 0;
    background: none;
    line-height: 16px;
  }

  .discord-text-file .discord-code-block-pre code.hljs {
    display: block;
    padding: 0;
    font-size: 14px;
    line-height: 16px;
    white-space: pre-wrap;
  }

  /* the client colours a .json file by an older set of rules than a block of JSON in a message */
  .discord-text-file .language-json .hljs-attr {
    color: #73c48b;
  }

  .discord-text-file .language-json .hljs-keyword,
  .discord-text-file .language-json .hljs-literal {
    color: inherit;
  }

  .discord-text-file-footer {
    display: flex;
    align-items: center;
    padding: 12px;
    border: 1px solid var(--dt-border-subtle);
    border-top: 0;
    border-radius: 0 0 8px 8px;
    background: var(--dt-surface);
    color: var(--dt-text-interactive);
  }

  .discord-text-file-expand {
    position: relative;
    display: flex;
    flex: none;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    width: 40px;
    height: 40px;
    margin-right: 8px;
    border: 1px solid var(--dt-border-subtle);
    border-radius: 8px;
    background: var(--dt-mod-subtle);
    color: var(--dt-text-strong);
    cursor: pointer;
  }

  .discord-text-file-expand input {
    position: absolute;
    inset: 0;
    margin: 0;
    opacity: 0;
    cursor: inherit;
  }

  .discord-text-file-expand:has(input:focus-visible) {
    outline: 2px solid var(--dt-link);
  }

  .discord-text-file-expand input:checked + svg {
    transform: rotate(180deg);
  }

  .discord-text-file-info {
    flex: 1;
    min-width: 0;
    margin-right: 16px;
  }

  .discord-text-file .discord-custom-file-name {
    display: block;
    color: var(--dt-text-strong);
    font-size: 14px;
    line-height: 18px;
  }

  .discord-text-file-size {
    color: var(--dt-text-muted);
    font-size: 12px;
    line-height: 16px;
  }

  .discord-custom-file-base + .discord-custom-file-base {
    margin-top: 4px;
  }

  .discord-audio-card {
    flex-wrap: wrap;
    background-color: var(--dt-bg);
  }

  .discord-audio-card .discord-custom-file-icon {
    margin: 4px 0;
  }

  .discord-audio-card.is-enhanced audio {
    display: none;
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

  .discord-custom-file-base audio {
    flex: 1 1 100%;
    min-width: 0;
    height: 32px;
    margin-top: -4px;
    color-scheme: dark;
  }

  .discord-custom-file-icon {
    display: flex;
    flex-shrink: 0;
  }

  .discord-custom-file-inner {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    justify-content: center;
    min-width: 0;
  }

  .discord-custom-file-name {
    display: block;
    overflow: hidden;
    color: var(--dt-link);
    font-size: 16px;
    line-height: 20px;
    text-decoration: none;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .discord-custom-file-name:hover {
    text-decoration: underline;
  }

  .discord-custom-file-size {
    color: var(--dt-text-muted);
    font-size: 12px;
    line-height: 16px;
  }

  /* like the client, the download button waits for the pointer */
  .discord-custom-file-download {
    position: absolute;
    top: -8px;
    right: 8px;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    box-sizing: border-box;
    padding: 6px;
    background-color: var(--dt-bg-low);
    border: 1px solid var(--dt-border-subtle);
    border-radius: 5px;
    color: var(--dt-text-interactive);
    opacity: 0;
    transition: opacity 0.1s ease;
  }

  .discord-custom-file-base:hover .discord-custom-file-download,
  .discord-custom-file-download:focus-visible {
    opacity: 1;
  }

  .discord-custom-file-download:hover {
    color: var(--dt-text);
  }

  .discord-custom-file-download svg {
    width: 20px;
    height: 20px;
  }

  /* Thread messages */
  .discord-thread-messages {
    margin: 4px 0;
    padding-left: 12px;
    border-left: 4px solid var(--dt-border);
    color: var(--dt-text);
  }

  .discord-thread-messages > summary {
    cursor: pointer;
    font-size: 14px;
  }

  discord-messages.discord-thread-message-list {
    display: block;
    min-height: auto;
    border: 0;
    background: none;
  }

  /* the thread modal shows these messages instead */
  .discord-thread-messages.is-modal-backed {
    display: none;
  }

  .discord-thread-preview-container {
    position: relative;
    margin-top: 4px;
    margin-bottom: 2px;
  }

  /* the connector runs from the system icon, which sits in the avatar column */
  .discord-thread-preview-container::before {
    content: '';
    position: absolute;
    top: -8px;
    bottom: 50%;
    left: -36px;
    width: 36px;
    box-sizing: border-box;
    border-left: 2px solid var(--dt-border-strong);
    border-bottom: 2px solid var(--dt-border-strong);
    border-bottom-left-radius: 8px;
  }

  .discord-thread-preview-box {
    display: inline-flex;
    flex-direction: column;
    box-sizing: border-box;
    max-width: min(100%, 480px);
    min-width: 0;
    padding: 8px;
    background-color: var(--dt-surface);
    border: 1px solid var(--dt-border-subtle);
    border-radius: 4px;
    font-size: 14px;
    line-height: 18px;
    transition: background-color 0.16s ease, border-color 0.16s ease;
  }

  .discord-thread-preview-box.is-openable {
    cursor: pointer;
  }

  .discord-thread-preview-box.is-openable:hover {
    background-color: var(--dt-surface-higher);
  }

  .discord-thread-preview-box:focus-visible {
    outline: 2px solid var(--dt-link);
    outline-offset: 2px;
  }

  .discord-thread-preview-header {
    display: flex;
    align-items: baseline;
    gap: 8px;
    font-weight: 600;
    color: var(--dt-text-strong);
    overflow-wrap: anywhere;
  }

  .discord-thread-preview-header span {
    flex-shrink: 0;
    color: var(--dt-link);
    white-space: nowrap;
  }

  .discord-thread-preview-box.is-openable:hover .discord-thread-preview-header span {
    text-decoration: underline;
  }

  .discord-thread-preview-message {
    display: flex;
    align-items: center;
    min-width: 0;
    margin-top: 2px;
    color: var(--dt-text);
  }

  .discord-thread-preview-message img {
    flex: none;
    width: 16px;
    height: 16px;
    margin-right: 8px;
    border-radius: 50%;
  }

  .discord-thread-preview-app {
    flex: none;
    margin-right: 4px;
    padding: 0 4px;
    border-radius: 4px;
    background: var(--dt-brand);
    color: #fff;
    font-size: 10px;
    font-weight: 400;
    line-height: 15px;
  }

  .discord-thread-preview-message time {
    flex: none;
    margin-left: 8px;
    color: var(--dt-text-muted);
    white-space: nowrap;
  }

  .discord-message .discord-thread-message .discord-thread-message-timestamp {
    color: var(--dt-text-muted);
  }

  /* the client draws the card of a message and the one under "started a thread" alike */
  .discord-message .discord-thread {
    box-sizing: border-box;
    max-width: min(100%, 480px);
    background-color: var(--dt-surface);
    border: 1px solid var(--dt-border-subtle);
    border-radius: 4px;
  }

  .discord-message .discord-thread .discord-thread-cta {
    color: var(--dt-link);
  }

  .discord-message .discord-thread .discord-thread-bottom {
    color: var(--dt-text);
  }

  /* a long message gives way to the time after it */
  .discord-thread .discord-thread-message,
  .discord-thread .discord-thread-message-content {
    min-width: 0;
    max-width: 100%;
  }

  .discord-thread .discord-thread-message-content {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .discord-thread-preview-message strong {
    flex: none;
    opacity: 0.64;
    margin-right: 4px;
    font-weight: 500;
    color: var(--dt-text-strong);
  }

  .discord-thread-preview-message span {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  discord-thread.is-openable {
    cursor: pointer;
    border-radius: 8px;
    transition: background-color 0.16s ease;
  }

  discord-thread.is-openable:hover {
    background: rgba(79, 84, 92, 0.16);
  }

  /* below the image preview, which images inside a thread open */
  /* the thread opens beside the channel, as the client's split view does; only the panel takes clicks */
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

  body.has-thread-panel > discord-messages {
    margin-right: min(100vw, max(420px, 42vw));
  }

  @media (max-width: 900px) {
    .discord-thread-modal {
      --dt-thread-panel: 100vw;
    }

    body.has-thread-panel > discord-messages {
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

  .discord-thread-modal-body discord-messages {
    display: block;
    min-height: auto;
    border: 0;
    background: var(--dt-bg);
    padding: 8px 0 16px;
  }

  /* Server tags */
  .discord-server-tag {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    margin-left: 6px;
    padding: 2px 6px 2px 4px;
    border-radius: 999px;
    border: 1px solid rgba(255, 255, 255, 0.08);
    background: rgba(18, 18, 20, 0.55);
    color: var(--dt-text);
    font-size: 10px;
    font-weight: 700;
    line-height: 1;
    vertical-align: middle;
    white-space: nowrap;
  }

  .discord-server-tag-badge {
    width: 14px;
    height: 14px;
    border-radius: 50%;
    object-fit: cover;
    flex-shrink: 0;
  }

  .discord-server-tag-text {
    letter-spacing: 0.02em;
  }

  .discord-light-theme .discord-server-tag {
    border-color: rgba(116, 127, 141, 0.18);
    background: rgba(116, 127, 141, 0.12);
    color: #4f5660;
  }

  /* Forwarded message */
  .discord-forwarded {
    border-left: 4px solid var(--dt-border);
    border-radius: 4px;
    padding-left: 12px;
    margin: 2px 0;
  }

  .discord-forwarded-label,
  .discord-forwarded-meta {
    color: var(--dt-text-muted);
    font-size: 13px;
    font-weight: 500;
  }

  .discord-forwarded-label {
    font-style: italic;
    margin-bottom: 4px;
  }

  .discord-forwarded-meta {
    font-size: 12px;
    margin-top: 4px;
  }

  /* Sticker */
  .discord-sticker {
    display: block;
    width: 160px;
    height: 160px;
    margin: 4px 0;
    object-fit: contain;
  }

  .discord-sticker--lottie {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    padding: 8px;
    text-align: center;
    background-color: var(--dt-surface);
    border-radius: 8px;
  }

  .discord-sticker-name {
    font-weight: 600;
  }

  .discord-sticker-hint {
    color: var(--dt-text-muted);
    font-size: 13px;
  }

  /* Poll */
  .discord-poll {
    border: 1px solid var(--dt-border-subtle);
    border-radius: 8px;
    padding: 16px;
    margin-top: 8px;
    max-width: 500px;
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .discord-poll-header {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .discord-poll-question {
    font-size: 16px;
    font-weight: 700;
    color: var(--dt-text-strong);
    overflow-wrap: anywhere;
  }

  .discord-poll-subtitle {
    font-size: 12px;
    color: var(--dt-text-muted);
    font-weight: 400;
  }

  .discord-poll-answers {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .discord-poll-answer {
    position: relative;
    background-color: var(--dt-surface);
    border: 1px solid var(--dt-border-subtle);
    border-radius: 8px;
    overflow: hidden;
    min-height: 44px;
  }

  .discord-poll-bar {
    position: absolute;
    left: 0;
    top: 0;
    height: 100%;
    background-color: #5865f2;
    opacity: 0.2;
    border-radius: 7px;
  }

  .discord-poll-content {
    display: flex;
    align-items: center;
    padding: 0 16px;
    width: 100%;
    min-height: 44px;
    z-index: 1;
    position: relative;
    gap: 8px;
    box-sizing: border-box;
  }

  .discord-poll-emoji {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 22px;
    height: 22px;
    flex-shrink: 0;
  }

  .discord-poll-emoji img {
    max-width: 100%;
    max-height: 100%;
  }

  .discord-poll-text {
    flex-grow: 1;
    min-width: 0;
    overflow-wrap: anywhere;
    font-size: 16px;
    color: var(--dt-text);
    font-weight: 500;
  }

  .discord-poll-votes {
    font-size: 13px;
    color: var(--dt-text-muted);
    font-weight: 600;
    flex-shrink: 0;
    white-space: nowrap;
  }

  .discord-poll-footer {
    font-size: 14px;
    color: var(--dt-text-muted);
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 4px 12px;
  }

  .discord-poll-footer-left {
    font-weight: 700;
    color: var(--dt-text-interactive);
  }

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

  /* Messages and their components */
  discord-messages.discord-messages {
    background-color: var(--dt-bg);
    color: var(--dt-text);
    font-family: var(--dt-font);
    font-size: 16px;
    line-height: 22px;
    border: 0;
  }

  discord-message.discord-message {
    color: var(--dt-text);
    font-family: var(--dt-font);
    font-size: 16px;
  }

  discord-message.discord-message:hover {
    background-color: var(--dt-mod-subtle);
  }

  discord-message.discord-message {
    padding-right: 24px !important;
  }

  .discord-message .discord-message-content {
    line-height: 22px;
  }

  /* the avatar column stays so the text keeps its indent; the page scripts still find every element they read */
  discord-message.discord-message-continuation {
    margin-top: 0;
  }

  /* child combinators: the messages of a thread sit inside their parent message and keep their own headers */
  discord-message.discord-message-continuation > .discord-message-inner > .discord-author-avatar img,
  discord-message.discord-message-continuation > .discord-message-inner > .discord-message-content > .discord-author-info,
  discord-message.discord-message-continuation > .discord-message-inner > .discord-message-content > .discord-message-timestamp {
    display: none;
  }

  .discord-message .discord-author-avatar {
    margin-top: 4px;
  }

  .discord-message a {
    color: var(--dt-link);
  }

  .discord-message .discord-author-info .discord-author-username {
    color: var(--dt-text-strong);
  }

  .discord-message .discord-message-timestamp {
    color: var(--dt-text-subtle);
    font-weight: 500;
  }

  .discord-message .discord-message-edited {
    color: var(--dt-text-subtle);
    font-size: 10px;
  }

  /* the library spells it "Bot"; the client calls these accounts apps */
  .discord-author-info > .discord-application-tag:not(.discord-application-tag-op),
  .discord-replied-message > .discord-application-tag:not(.discord-application-tag-op),
  .discord-thread-message > .discord-application-tag:not(.discord-application-tag-op) {
    font-size: 0;
  }

  .discord-author-info > .discord-application-tag:not(.discord-application-tag-op)::after,
  .discord-replied-message > .discord-application-tag:not(.discord-application-tag-op)::after,
  .discord-thread-message > .discord-application-tag:not(.discord-application-tag-op)::after {
    content: 'APP';
    font-size: 10px;
    font-weight: 400;
    line-height: 15px;
  }

  discord-messages discord-inline-code > code,
  .discord-message .discord-message-body discord-inline-code > code {
    margin: -0.2em 0;
    padding: 0 0.2em;
    background: var(--dt-code-bg);
    color: var(--dt-text);
    border: 1px solid var(--dt-border);
    border-radius: 4px;
    font-family: var(--dt-font-mono);
    font-size: 0.85em;
    line-height: 18px;
    white-space: break-spaces;
  }

  /* the code element is the box, so it draws the same chip whatever it sits in */
  discord-messages .discord-code-block-pre,
  discord-messages .discord-embed .discord-code-block-pre,
  discord-messages .discord-code-block-pre.hljs {
    margin: 6px 0 0;
    padding: 7px;
    background: var(--dt-code-bg);
    color: var(--dt-code-text);
    border: 1px solid var(--dt-border);
    border-radius: 4px;
    font-family: var(--dt-font-mono);
    font-size: 14px;
    line-height: 18px;
  }

  discord-messages .discord-code-block-pre code.hljs,
  discord-messages .discord-embed .discord-code-block-pre code.hljs {
    background: transparent;
    color: inherit;
    font-family: inherit;
  }

  /* outranks the generic message pre rule, so the block matches the highlighted ones */
  discord-messages pre.discord-ansi.discord-code-block-pre {
    border-color: var(--dt-border);
  }
  /* Discord's own ANSI palette */
  .discord-ansi .ansi-30 { color: #4f545c; }
  .discord-ansi .ansi-31 { color: #dc322f; }
  .discord-ansi .ansi-32 { color: #859900; }
  .discord-ansi .ansi-33 { color: #b58900; }
  .discord-ansi .ansi-34 { color: #268bd2; }
  .discord-ansi .ansi-35 { color: #d33682; }
  .discord-ansi .ansi-36 { color: #2aa198; }
  .discord-ansi .ansi-37 { color: #ffffff; }
  .discord-ansi .ansi-40 { background-color: #002b36; }
  .discord-ansi .ansi-41 { background-color: #cb4b16; }
  .discord-ansi .ansi-42 { background-color: #586e75; }
  .discord-ansi .ansi-43 { background-color: #657b83; }
  .discord-ansi .ansi-44 { background-color: #839496; }
  .discord-ansi .ansi-45 { background-color: #6c71c4; }
  .discord-ansi .ansi-46 { background-color: #93a1a1; }
  .discord-ansi .ansi-47 { background-color: #fdf6e3; }
  .discord-ansi .ansi-bold { font-weight: 700; }
  .discord-ansi .ansi-underline { text-decoration: underline; }

  .discord-code-block-pre .hljs-comment {
    color: #999aa1;
  }

  .discord-code-block-pre .hljs-keyword,
  .discord-code-block-pre .hljs-selector-tag,
  .discord-code-block-pre .hljs-doctag,
  .discord-code-block-pre .hljs-section,
  .discord-code-block-pre .hljs-deletion {
    color: #ff9691;
  }

  .discord-code-block-pre .hljs-string,
  .discord-code-block-pre .hljs-regexp,
  .discord-code-block-pre .hljs-addition,
  .discord-code-block-pre .hljs-code {
    color: #73c48b;
  }

  .discord-code-block-pre .hljs-number,
  .discord-code-block-pre .hljs-literal,
  .discord-code-block-pre .hljs-symbol,
  .discord-code-block-pre .hljs-bullet {
    color: #efa275;
  }

  .discord-code-block-pre .hljs-title,
  .discord-code-block-pre .hljs-title.class_,
  .discord-code-block-pre .hljs-title.function_ {
    color: #9db0ff;
  }

  .discord-code-block-pre .hljs-built_in,
  .discord-code-block-pre .hljs-meta {
    color: #f49f00;
  }

  .discord-code-block-pre .hljs-attr,
  .discord-code-block-pre .hljs-attribute,
  .discord-code-block-pre .hljs-name,
  .discord-code-block-pre .hljs-link,
  .discord-code-block-pre .hljs-template-variable,
  .discord-code-block-pre .hljs-variable {
    color: #82b7f8;
  }

  .discord-code-block-pre .hljs-type,
  .discord-code-block-pre .hljs-tag {
    color: #ff8be2;
  }

  /* Mentions */
  .discord-message .discord-mention {
    color: var(--dt-mention-text);
    background-color: var(--dt-mention-bg);
    border-radius: 3px;
  }

  .discord-message .discord-mention:hover {
    color: #fff;
    background-color: var(--dt-brand);
  }

  discord-message.discord-message.discord-highlight-mention {
    background-color: rgba(242, 166, 0, 0.08);
    border-radius: 0 4px 4px 0;
  }

  discord-message.discord-message.discord-highlight-mention:hover {
    background-color: rgba(255, 153, 0, 0.04);
  }

  .discord-message.discord-highlight-mention::before {
    background-color: #ea9800;
  }

  /* System messages */
  discord-system-message.discord-system-message {
    color: var(--dt-text-subtle);
    font-family: var(--dt-font);
    padding-right: 24px;
  }

  .discord-system-message:hover {
    background-color: var(--dt-mod-subtle);
  }

  .discord-system-message .discord-message-content {
    line-height: 22px;
  }

  .discord-system-message .discord-message-content i,
  .discord-system-message .discord-message-content strong {
    color: var(--dt-text-strong);
  }

  .discord-system-message .discord-message-icon svg {
    width: 18px;
    height: 18px;
  }

  .discord-system-message .discord-message-timestamp {
    color: var(--dt-text-subtle);
    font-weight: 500;
  }

  /* Replies */
  .discord-replied-message {
    color: var(--dt-text-muted);
    font-family: var(--dt-font);
  }

  .discord-replied-message:before {
    border-color: var(--dt-border-strong);
  }

  /* Spoilers: text hides behind a bar, anything else behind a card with a label */
  discord-messages discord-spoiler.discord-spoiler {
    position: relative;
    display: block;
    overflow: hidden;
    background-color: #666770;
    border-radius: 8px;
    box-shadow: rgba(0, 0, 0, 0.08) 0.5px 0.5px 1px 1px;
    cursor: pointer;
  }

  discord-messages discord-spoiler.discord-spoiler > * {
    visibility: hidden;
  }

  discord-messages discord-spoiler.discord-spoiler::after {
    content: 'Spoiler';
    position: absolute;
    top: 50%;
    left: 50%;
    padding: 8px 12px;
    background-color: rgba(0, 0, 0, 0.6);
    border-radius: 20px;
    color: #e4e4e6;
    font-size: 15px;
    font-weight: 600;
    line-height: 15px;
    text-transform: uppercase;
    transform: translate(-50%, -50%);
    transition: background-color 0.1s ease;
  }

  discord-messages discord-spoiler.discord-spoiler:hover {
    background-color: #84858d;
  }

  discord-messages discord-spoiler.discord-spoiler:hover::after {
    background-color: rgba(0, 0, 0, 0.88);
  }

  discord-messages discord-spoiler.discord-spoiler--revealed {
    display: block;
    background-color: transparent;
    box-shadow: none;
    cursor: auto;
  }

  discord-messages discord-spoiler.discord-spoiler--revealed > * {
    visibility: visible;
  }

  discord-messages discord-spoiler.discord-spoiler--revealed::after {
    content: none;
  }

  .discord-message .discord-message-body discord-spoiler.discord-spoiler {
    display: inline;
    overflow: visible;
    background-color: #666770;
    border-radius: 3px;
    box-shadow: none;
  }

  .discord-message .discord-message-body discord-spoiler.discord-spoiler:hover {
    background-color: #84858d;
  }

  .discord-message .discord-message-body discord-spoiler.discord-spoiler::after {
    content: none;
  }

  .discord-message .discord-message-body discord-spoiler.discord-spoiler > * {
    visibility: visible;
  }

  .discord-message .discord-message-body discord-spoiler.discord-spoiler--revealed {
    display: inline;
    background-color: var(--dt-mod-subtle);
  }

  /* Reactions */
  .discord-reaction {
    background-color: var(--dt-mod-subtle);
  }

  .discord-reaction:hover {
    background-color: var(--dt-mod-normal);
  }

  /* Embeds */
  .discord-embed {
    color: var(--dt-text);
  }

  .discord-embed .discord-left-border {
    background-color: var(--dt-border);
  }

  /* the eleven gaps of its columns alone are wider than what a thumbnail leaves on such a screen */
  @media (max-width: 360px) {
    .discord-embed .discord-embed-fields.discord-embed-fields {
      column-gap: 4px;
    }
  }

  .discord-embed .discord-embed-root,
  .discord-embed .discord-embed-wrapper {
    grid-template-columns: minmax(0, max-content);
    min-width: 0;
    /* a long word next to a thumbnail breaks instead of pushing it off a narrow screen */
    overflow-wrap: anywhere;
  }

  .discord-embed .discord-embed-wrapper {
    grid-template-columns: minmax(0, 1fr);
    width: var(--dt-embed-width, auto);
    max-width: min(100%, 517px);
    background-color: var(--dt-surface);
    border: 1px solid var(--dt-border-subtle);
    border-left: 0;
  }

  .discord-embed .discord-embed-author,
  .discord-embed .discord-embed-author a,
  .discord-embed .discord-embed-title,
  .discord-embed .discord-embed-field .discord-field-title {
    color: var(--dt-text-strong);
  }

  .discord-embed .discord-embed-title > .discord-embed-description {
    margin: 0;
    font: inherit;
    line-height: inherit;
  }

  /* both are bold already, and a bold part of them is not bolder */
  .discord-embed :is(.discord-embed-title, .discord-field-title) strong {
    font-weight: inherit;
  }

  .discord-embed .discord-embed-provider {
    color: var(--dt-text);
  }

  /* the media goes under the thumbnail, across the whole embed, and only then has the footer a second column to span */
  .discord-embed .discord-embed-grid:has(> .discord-embed-thumbnail) {
    grid-template-columns: minmax(0, 1fr) min-content;
  }

  .discord-embed .discord-embed-grid:has(> .discord-embed-thumbnail) > .discord-embed-media {
    grid-column: 1 / 3;
  }

  .discord-embed .discord-embed-grid:not(:has(> .discord-embed-thumbnail)) > .discord-embed-footer {
    grid-column: 1 / 1;
  }

  .discord-embed-media .discord-embed-image.discord-embed-image,
  .discord-embed-bare .discord-embed-image {
    display: block;
    width: var(--dt-embed-media-fill, auto);
    height: auto;
    max-width: min(100%, var(--dt-embed-media-width, 400px));
    max-height: 300px;
    aspect-ratio: var(--dt-embed-media-ratio, auto);
    border-radius: 4px;
  }

  .discord-embed-video,
  .discord-embed-video a {
    display: block;
    position: relative;
  }

  .discord-embed-play {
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

  .discord-embed-video a:hover .discord-embed-play {
    background: rgba(0, 0, 0, 0.8);
  }

  .discord-embed-bare {
    margin-top: 2px;
  }

  .discord-message:has(.discord-embed-bare) .discord-embed-source {
    display: none;
  }

  .discord-embed .discord-embed-title a {
    color: var(--dt-link);
  }

  .discord-embed-footer,
  .discord-embed-footer .discord-footer-separator {
    color: var(--dt-text);
  }

  .discord-embed .discord-embed-description blockquote::before {
    background-color: var(--dt-border-strong);
  }

  /* Attachments: a lone image or video is fitted into 550 by 350 */
  .discord-attachment {
    margin: 0;
    color: var(--dt-text);
  }

  /* The limit is on the frame: a percentage on the image does not count when the frame takes its width from it, and
     the frame would stay wider than the image, with the round corners outside of it */
  .discord-attachment .discord-image-wrapper {
    max-width: 550px;
    border-radius: 8px;
  }

  .discord-attachment .discord-image-wrapper img,
  .discord-attachment .discord-image-wrapper video {
    display: block;
    width: auto;
    height: auto;
    max-width: 100%;
    max-height: 350px;
  }

  .discord-attachment-generic {
    background-color: var(--dt-surface);
    border-color: var(--dt-border-subtle);
  }

  /* Invite cards, as the client lays them out */
  .discord-invite-cards {
    display: grid;
    /* the column may be narrower than the cards, which then shrink with it */
    grid-template-columns: minmax(0, 1fr);
    justify-items: start;
    gap: 4px;
    padding: 2px 0;
  }

  .discord-invite-card,
  .discord-invite-invalid {
    box-sizing: border-box;
    max-width: 100%;
    overflow: hidden;
    border: 1px solid var(--dt-border-subtle);
    background: var(--dt-surface);
    color: var(--dt-text-interactive);
    font-family: var(--dt-font);
    font-size: 14px;
    line-height: 18px;
    white-space: normal;
  }

  .discord-invite-card {
    width: 302px;
    border-radius: 16px;
  }

  .discord-invite-card-banner {
    position: relative;
    isolation: isolate;
    height: 72px;
    overflow: hidden;
    background: var(--dt-surface-highest);
  }

  .discord-invite-card-banner img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  /* only the edge of the icon, where its background is */
  .discord-invite-card-banner .discord-invite-card-banner-icon {
    transform: scale(24);
    transform-origin: 4% 50%;
    object-fit: fill;
    filter: blur(1px);
  }

  /* lit from below: the dodge keeps the hue while it brightens, the white lifts what the dodge leaves black */
  .discord-invite-card-banner:has(.discord-invite-card-banner-icon)::before,
  .discord-invite-card-banner:has(.discord-invite-card-banner-icon)::after {
    --light-shape: 105.43% 127.05% at 50.1% 127.05%;
    content: '';
    position: absolute;
    inset: 0;
    z-index: 1;
    background: radial-gradient(var(--light-shape), rgba(255, 255, 255, 0.35) 20.65%, transparent 85.16%);
  }

  .discord-invite-card-banner:has(.discord-invite-card-banner-icon)::before {
    background: radial-gradient(var(--light-shape), #4d4d4d 20.65%, #000 85.16%);
    mix-blend-mode: color-dodge;
  }

  .discord-invite-card-icon {
    position: relative;
    box-sizing: border-box;
    width: 70px;
    height: 70px;
    margin: -34px 16px 0;
    padding: 3px;
    border-radius: 21px;
    background: var(--dt-surface);
  }

  .discord-invite-card-icon > * {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 64px;
    height: 64px;
    overflow: hidden;
    border-radius: 19.2px;
    object-fit: cover;
    background: var(--dt-mod-normal);
    color: var(--dt-text);
    font-size: 20px;
  }

  .discord-invite-card-icon > img {
    background: none;
  }

  .discord-invite-card-info {
    margin: 8px 16px;
  }

  .discord-invite-card-title {
    display: flex;
    align-items: center;
    gap: 5px;
    height: 20px;
  }

  /* the globe is a pixel taller than the row in the client, which can decide whether the card is cut */
  .discord-invite-card-title:has(.discord-invite-card-badge--discoverable) {
    height: 21px;
  }

  .discord-invite-card-name {
    overflow: hidden;
    color: var(--dt-text-strong);
    font-size: 16px;
    font-weight: 600;
    line-height: 20px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .discord-invite-card-badge {
    position: relative;
    flex: none;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 18px;
    height: 18px;
    color: #fff;
  }

  .discord-invite-card-badge--verified {
    color: #3d9e60;
  }

  .discord-invite-card-badge--partnered {
    color: #5865f2;
  }

  .discord-invite-card-badge svg + svg {
    position: absolute;
  }

  .discord-invite-card-tag {
    flex: none;
    display: flex;
    align-items: center;
    gap: 2px;
    height: 16px;
    margin-top: -2px;
    padding: 0 4px;
    border-radius: 4px;
    background: rgba(151, 151, 159, 0.2);
    color: var(--dt-text);
    font-size: 12px;
    font-weight: 600;
    line-height: 16px;
  }

  .discord-invite-card-tag img {
    width: 14px;
    height: 14px;
  }

  .discord-invite-card-counts {
    display: flex;
    flex-wrap: wrap;
    gap: 0 8px;
  }

  .discord-invite-card-count::before {
    content: '';
    display: inline-block;
    width: 8px;
    height: 8px;
    margin-right: 4px;
    border-radius: 50%;
    background: #9d9ea5;
  }

  .discord-invite-card-count--online::before {
    background: #3d9e60;
  }

  .discord-invite-card-body {
    display: grid;
    gap: 16px;
    margin: 0 16px 16px;
  }

  /* a card that would grow too tall under a description past two lines shows none of the rest, and fades it out on the third */
  .discord-invite-card-body.is-collapsed {
    position: relative;
    height: 64px;
    margin-bottom: 0;
    overflow: hidden;
  }

  .discord-invite-card-info:has(.discord-invite-card-badge--discoverable) + .is-collapsed {
    height: 63px;
  }

  .discord-invite-card-body.is-collapsed::after {
    content: '';
    position: absolute;
    inset: 8px 0 0;
    background: linear-gradient(transparent, var(--dt-surface) 48px);
  }

  .discord-invite-card-games {
    display: flex;
    align-items: center;
    gap: 4px;
    color: var(--dt-text);
    font-weight: 500;
  }

  .discord-invite-card-games img,
  .discord-invite-card-games span {
    box-sizing: border-box;
    width: 26px;
    height: 26px;
    border: 1px solid var(--dt-border-subtle);
    border-radius: 4px;
  }

  .discord-invite-card-game {
    position: relative;
    height: 26px;
  }

  .discord-invite-card-game:only-child {
    margin-right: 4px;
  }

  .discord-invite-card-game svg {
    position: absolute;
    top: -4px;
    left: 16px;
    box-sizing: border-box;
    width: 14px;
    height: 14px;
    padding: 2px;
    border-radius: 50%;
    background: var(--dt-surface);
  }

  .discord-invite-card-games span {
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgba(0, 0, 0, 0.72);
    color: #fff;
    font-size: 12px;
    font-weight: 400;
  }

  .discord-invite-card-description {
    overflow-wrap: anywhere;
  }

  .discord-invite-card-traits {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
  }

  .discord-invite-card-trait {
    box-sizing: border-box;
    display: flex;
    align-items: center;
    gap: 4px;
    max-width: 100%;
    height: 28px;
    padding: 4px 8px;
    border: 1px solid var(--dt-border-subtle);
    border-radius: 16px;
    color: var(--dt-text);
    white-space: nowrap;
  }

  .discord-invite-card-trait img {
    width: 16px;
    height: 16px;
    object-fit: contain;
  }

  /* a server with nothing to say about itself leaves the room the client leaves */
  .discord-invite-card .discord-invite-card-info + .discord-invite-card-join {
    margin-top: 16px;
  }

  .discord-invite-card .discord-invite-card-join {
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

  .discord-invite-card .discord-invite-card-join:hover {
    background: #00703a;
    text-decoration: none;
  }

  .discord-invite-invalid {
    width: 432px;
    padding: 16px;
    border-radius: 8px;
  }

  .discord-invite-invalid-header {
    margin-bottom: 12px;
    color: var(--dt-text-muted);
    font-weight: 500;
  }

  .discord-invite-invalid-body {
    display: flex;
    align-items: center;
    gap: 16px;
  }

  .discord-invite-invalid-icon {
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

  .discord-invite-invalid-title {
    margin-bottom: 4px;
    color: #f87e7a;
    font-size: 16px;
    font-weight: 500;
    line-height: 20px;
  }

  .discord-invite-invalid-hint {
    line-height: 16px;
  }

  /* Lists */
  .discord-list {
    margin: 4px 0 0 16px;
    padding: 0;
    list-style: disc outside;
    white-space: normal;
  }

  ol.discord-list {
    list-style-type: decimal;
  }

  .discord-list ul.discord-list {
    list-style-type: circle;
  }

  .discord-list > li {
    margin-bottom: 4px;
    white-space: pre-line;
  }

  .discord-guild-navigation svg {
    margin-right: 4px;
    vertical-align: -0.2em;
  }

  .discord-time-halves .discord-time {
    background: none;
    padding: 0;
  }

  /* Quotes */
  .discord-message .discord-message-body .discord-quote-container > .discord-quote-divider {
    background-color: var(--dt-border-strong);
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
  .discord-transcript-profile-cards ~ discord-message :is(.discord-author-username, .discord-author-avatar img),
  .discord-thread-modal :is(.discord-author-username, .discord-author-avatar img),
  .discord-transcript-members-row[role='button'],
  discord-mention[data-user-id] {
    cursor: pointer;
  }

  .discord-transcript-profile-cards ~ discord-message .discord-author-username:hover {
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

  .discord-system-message {
    position: relative;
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

  .discord-transcript-result .discord-messages.discord-messages {
    display: block;
    min-height: 0;
    background: transparent;
  }

  .discord-transcript-result .discord-messages > * {
    display: flex;
    margin: 0 !important;
    padding: 2px 16px !important;
    background: transparent !important;
  }

  .discord-transcript-result .discord-message-content {
    min-width: 0;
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
    body.has-side-panel > discord-messages {
      --dt-beside: var(--dt-side-width);
      padding-right: var(--dt-beside);
    }

    body.has-side-panel > discord-messages > .discord-transcript-header-bar {
      margin-right: calc(-1 * var(--dt-beside));
    }

    /* an open thread goes between the messages and the panel */
    body.has-side-panel.has-thread-panel > discord-messages {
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
    body.has-side-panel.has-thread-panel > discord-messages {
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

  .discord-message.is-jumped,
  .discord-system-message.is-jumped {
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
    .discord-server-tag {
      margin-left: 4px;
      padding: 1px 5px 1px 3px;
      font-size: 9px;
    }

    .discord-server-tag-badge {
      width: 12px;
      height: 12px;
    }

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

  @media (max-width: 480px) {
    .discord-select-menu {
      max-width: 100%;
      flex-basis: 100%;
    }

    .discord-button {
      max-width: 100%;
    }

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
