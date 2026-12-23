'use client';
import { DiscordProvider, EditingProvider, Message, type Blank, type DrawnMessage } from 'discord-message-react';
import React, { useEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import {
  drawnMessage,
  exportMessage,
  findPiece,
  getPart,
  getText,
  locate,
  resolvePath,
  sourceOffset,
  walk,
  type Piece,
  type Point,
} from '../core/index.js';
import { usePieceActions } from '../actions.js';
import { useEditorState, useEditorView } from '../context.js';
import { Icon } from '../icons.js';
import { fill } from '../labels.js';
import { isWritten, mainPart } from '../parts.js';
import { EditableText, nextCaret } from './InlineText.js';
import { elementOf, textBefore } from './measure.js';
import { Overlay } from './Overlay.js';
import { useDrag } from './useDrag.js';

const AUTHOR_ID = '0';

/** What is in the JSON and has nothing to show: a place to fill. */
function BlankPart({ path, kind }: Blank) {
  const { labels } = useEditorView();
  const { root } = useEditorState();
  if (kind === 'container') return <div className="dmed-blank dmed-blank--line">{labels.emptyContainer}</div>;
  if (kind === 'unknown') {
    const { piece } = resolvePath(root, path);
    return (
      <div className="dmed-blank dmed-blank--line dmed-blank--unknown">
        {fill(labels.unknownPiece, { name: String(getPart(piece, 'type') ?? '?') })}
      </div>
    );
  }
  return (
    <div className={`dmed-blank dmed-blank--${kind}`} title={labels.blanks.image}>
      <Icon name="image" />
      {kind !== 'thumbnail' && <span>{labels.blanks.image}</span>}
    </div>
  );
}

// the same for as long as the page is open, so that the message is not drawn again for it
const EDITING = {
  renderText: (text: { path: string; value: string; drawn: React.ReactNode }) => <EditableText {...text} />,
  renderBlank: (blank: Blank) => <BlankPart {...blank} />,
};

const pathAt = (target: EventTarget | null) => (target instanceof Element ? target.closest('[data-dmsg-path]') : null);

/** The message, where it is changed. */
export function EditorCanvas() {
  const { stage, author, data, attachments, messageLabels, locale, isPreview, labels, editor, announce, nameOf } =
    useEditorView();
  const { root, selection } = useEditorState();
  const { drag, start } = useDrag();
  const actions = usePieceActions();
  const [hovered, setHovered] = useState<string | null>(null);
  const [pointer, setPointer] = useState<Point | null>(null);
  const pressedBy = useRef('mouse');

  // the hour is of whoever is here, and a page made on a server does not know it yet
  const [now, setNow] = useState<string | undefined>(undefined);
  useEffect(() => setNow(new Date().toISOString()), []);

  const name = author?.name ?? 'App';
  const names = useMemo(
    () => ({ ...data, users: { ...data?.users, [AUTHOR_ID]: { name, avatarUrl: author?.avatarUrl } } }),
    [data, name, author?.avatarUrl]
  );
  const message = {
    ...(isPreview ? exportMessage(root) : drawnMessage(root)),
    author: { id: AUTHOR_ID, username: name, bot: true },
    timestamp: now,
    attachments,
  } as unknown as DrawnMessage;

  const drawn = (
    <DiscordProvider data={names} labels={messageLabels} locale={locale}>
      {isPreview ? (
        <Message message={message} />
      ) : (
        <EditingProvider value={EDITING}>
          <Message message={message} />
        </EditingProvider>
      )}
    </DiscordProvider>
  );
  if (isPreview) return <div className="dmed-stage dmed-stage--preview">{drawn}</div>;

  const isEmpty = Object.values(root.slots).every((pieces) => pieces.length === 0) && root.kind === 'layout';

  const write = (piece: Piece, part: string, offset?: number) => {
    nextCaret.offset = offset ?? null;
    editor.select({ key: piece.key, part, isWriting: true });
  };

  const onClick = (event: MouseEvent) => {
    if (event.target instanceof HTMLTextAreaElement) return;
    const element = pathAt(event.target);
    if (!element) {
      editor.select(null);
      return;
    }
    const path = element.getAttribute('data-dmsg-path')!;
    const { piece, part: found } = resolvePath(root, path);
    const part = found || (piece.kind === 'text' ? 'content' : '');
    const isSelected = selection?.key === piece.key;
    // a finger would bring up the keyboard each time it only wants to choose; a button is a thing before it is a text
    const waits = pressedBy.current === 'touch' || piece.kind === 'button';
    if (isWritten(piece.kind, part) && (!waits || isSelected)) {
      const before = textBefore(element, event.clientX, event.clientY);
      const value = getText(piece, part);
      return write(piece, part, value ? sourceOffset(value, before) : 0);
    }
    if (piece.kind === 'button' && isSelected && getPart(piece, 'style') !== 6) return write(piece, 'label');
    editor.select({ key: piece.key, ...(found ? { part: found } : blankPartOf(piece)) });
  };

  const onKeyDown = (event: KeyboardEvent) => {
    // the texts and the buttons inside have keys of their own
    if (event.target !== event.currentTarget) return;
    const { key, altKey } = event;
    const hasCommand = event.ctrlKey || event.metaKey;
    const pieces = [...walk(root)].slice(1);
    const current = selection ? findPiece(root, selection.key) : undefined;
    const index = current ? pieces.indexOf(current) : -1;
    const choose = (piece: Piece | undefined) => {
      if (!piece) return;
      editor.select({ key: piece.key });
      announce(fill(labels.announceSelected, { name: nameOf(piece) }));
      elementOf(stage.current!, root, piece.key)?.scrollIntoView({ block: 'nearest' });
    };

    if (key === 'ArrowDown' || key === 'ArrowUp') {
      const step = key === 'ArrowDown' ? 1 : -1;
      if (altKey && current) actions.moveBy(current.key, step);
      else if (!hasCommand && !altKey)
        choose(index < 0 ? pieces[step > 0 ? 0 : pieces.length - 1] : pieces[index + step]);
      else return;
    } else if (!current) return;
    else if (key === 'Enter' && !hasCommand) {
      const part = mainPart(current);
      if (!part) return;
      write(current, part);
    } else if (key === 'Escape') {
      const around = locate(root, current.key)?.parent;
      if (around && around !== root) choose(around);
      else editor.select(null);
    } else if (key === 'Delete' || key === 'Backspace') actions.remove(current.key);
    else if (hasCommand && key.toLowerCase() === 'd') actions.duplicate(current.key);
    else return;
    event.preventDefault();
  };

  return (
    <div
      ref={stage}
      className={drag ? 'dmed-stage dmed-stage--dragging' : 'dmed-stage'}
      tabIndex={0}
      role="group"
      aria-label={labels.message}
      onClick={onClick}
      onKeyDown={onKeyDown}
      onPointerDown={(event) => {
        pressedBy.current = event.pointerType;
        if (event.pointerType === 'touch' || event.target instanceof HTMLTextAreaElement) return;
        const element = pathAt(event.target);
        if (!element) return;
        const { piece } = resolvePath(root, element.getAttribute('data-dmsg-path')!);
        if (piece !== root) start(event, { key: piece.key });
      }}
      onPointerMove={(event) => {
        if (event.pointerType === 'touch' || drag) return;
        const element = pathAt(event.target);
        const piece = element && resolvePath(root, element.getAttribute('data-dmsg-path')!).piece;
        setHovered(piece && piece !== root ? piece.key : null);
        const origin = stage.current!.getBoundingClientRect();
        setPointer({ x: event.clientX - origin.left, y: event.clientY - origin.top });
      }}
      onPointerLeave={() => {
        setHovered(null);
        setPointer(null);
      }}
      // the browser has a way of its own to drag an image or a link
      onDragStart={(event) => event.preventDefault()}
      onErrorCapture={(event) => {
        if (!(event.target instanceof HTMLImageElement)) return;
        event.target.setAttribute('data-dmed-broken', '');
        event.target.title = labels.brokenImage;
      }}
      onLoadCapture={(event) => {
        if (!(event.target instanceof HTMLImageElement)) return;
        if (event.target.hasAttribute('data-dmed-broken')) event.target.removeAttribute('title');
        event.target.removeAttribute('data-dmed-broken');
      }}
    >
      {drawn}
      {isEmpty && (
        <div className="dmed-empty" data-dmed-empty="">
          {labels.emptyMessage}
        </div>
      )}
      <Overlay hovered={hovered} pointer={pointer} />
    </div>
  );
}

/** For an image without an address, the panel opens where the address goes. */
function blankPartOf(piece: Piece): { part?: string } {
  const isImage = piece.kind === 'media' || piece.kind === 'thumbnail';
  return isImage && getText(piece, 'media.url') === '' ? { part: 'media.url' } : {};
}
