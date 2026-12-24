'use client';
import { DiscordProvider, EditingProvider, Message, type Blank, type DrawnMessage } from 'discord-message-react';
import React, { useEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import {
  drawnMessage,
  exportMessage,
  findPiece,
  getPart,
  getText,
  hasContent,
  isEmptyDraft,
  locate,
  resolvePath,
  sourceOffset,
  walk,
  type JsonObject,
  type Piece,
  type Point,
} from '../core/index.js';
import { startWriting, usePieceActions } from '../actions.js';
import { useEditorState, useEditorView } from '../context.js';
import { Icon } from '../icons.js';
import { fill } from '../labels.js';
import { isWritten, mainPart } from '../parts.js';
import { EditableText } from './InlineText.js';
import { DrawingBoundary } from './DrawingBoundary.js';
import { elementAt, elementOf, textBefore } from './measure.js';
import { namedFiles } from './namedFiles.js';
import { Overlay } from './Overlay.js';
import { useDrag } from './useDrag.js';

const AUTHOR_ID = '0';

/** What is in the JSON and has nothing to show: a place to fill. */
function BlankPart({ path, kind }: Blank) {
  const { labels } = useEditorView();
  const { root } = useEditorState();
  if (kind === 'container' || kind === 'collapsibleItem')
    return <div className="dmed-blank dmed-blank--line">{labels.emptyContainer}</div>;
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

// a message that was received has more, such as reactions and the reply it was, which are not of the one to send
const DRAWN = ['content', 'embeds', 'components', 'flags', 'poll', 'sticker_items', 'edited_timestamp'];

const onlyDrawn = (json: JsonObject) =>
  Object.fromEntries(Object.entries(json).filter(([name]) => DRAWN.includes(name)));

// the same for as long as the page is open, so that the message is not drawn again for it
const EDITING = {
  renderText: (text: { path: string; value: string; drawn: React.ReactNode }) => <EditableText {...text} />,
  renderBlank: (blank: Blank) => <BlankPart {...blank} />,
};

const pathAt = (target: EventTarget | null) => (target instanceof Element ? target.closest('[data-dmsg-path]') : null);

/** The message, where it is changed. */
export function EditorCanvas() {
  const {
    stage,
    author,
    data,
    attachments,
    messageLabels,
    locale,
    isPreview,
    labels,
    editor,
    announce,
    nameOf,
    openPart,
  } = useEditorView();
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
  const isContentChosen = selection?.key === root.key && selection.part === 'content';
  const hasBlankContent = root.kind === 'message' && !hasContent(root);
  // apart from the pointer, which moves much more often than the message changes
  const drawn = useMemo(() => {
    const json = isPreview ? exportMessage(root) : drawnMessage(root);
    const message = {
      ...onlyDrawn(json),
      // a text nobody wrote has a place only while someone is there to write it
      ...(hasBlankContent && { content: isContentChosen && !isPreview ? getText(root, 'content') : undefined }),
      author: { id: AUTHOR_ID, username: name, bot: true },
      timestamp: now,
      attachments: root.kind === 'message' ? namedFiles(json, attachments) : attachments,
    } as unknown as DrawnMessage;
    return (
      <DrawingBoundary message={message} fallback={<div className="dmed-empty">{labels.drawingFailed}</div>}>
        <DiscordProvider data={names} labels={messageLabels} locale={locale}>
          {/* with a key, or a spoiler opened in the preview would still be open in the next one */}
          <EditingProvider key={isPreview ? 'preview' : 'editing'} value={isPreview ? null : EDITING}>
            <Message message={message} />
          </EditingProvider>
        </DiscordProvider>
      </DrawingBoundary>
    );
  }, [
    isPreview,
    root,
    isContentChosen && hasBlankContent,
    name,
    now,
    attachments,
    names,
    messageLabels,
    locale,
    labels,
  ]);
  if (isPreview) return <div className="dmed-stage dmed-stage--preview">{drawn}</div>;

  const isEmpty = isEmptyDraft(root) && !isContentChosen;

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
    // where Discord opens and closes it, and here it says how it starts
    if (piece.kind === 'collapsibleItem' && (event.target as Element).closest('.dmsg-collapsible-chevron')) {
      editor.batch(() => {
        editor.update(piece.key, 'expanded', getPart(piece, 'expanded') === true ? undefined : true);
        editor.select({ key: piece.key });
      });
      return;
    }
    // a finger would bring up the keyboard each time it only wants to choose; a button is a thing before it is a text
    const waits = pressedBy.current === 'touch' || piece.kind === 'button';
    if (isWritten(piece.kind, part) && (!waits || isSelected)) {
      const before = textBefore(element, event.clientX, event.clientY);
      const value = getText(piece, part);
      return startWriting(editor, piece, part, value ? sourceOffset(value, before) : 0);
    }
    if (piece.kind === 'button' && isSelected && mainPart(piece)) return startWriting(editor, piece, 'label');
    const isImage = piece.kind === 'media' || piece.kind === 'thumbnail';
    // an image without an address opens where the address goes
    if (!found && isImage && getText(piece, 'media.url') === '') openPart(piece.key, 'media.url');
    else editor.select({ key: piece.key, part: found || undefined });
  };

  const onKeyDown = (event: KeyboardEvent) => {
    // the texts and the buttons inside have keys of their own
    if (event.target !== event.currentTarget) return;
    const { key, altKey } = event;
    const hasCommand = event.ctrlKey || event.metaKey;
    // the text of the message goes before its pieces, and is a part of the message itself
    const pieces = [...walk(root)].slice(hasContent(root) ? 0 : 1);
    const current = selection ? findPiece(root, selection.key) : undefined;
    const index = current ? pieces.indexOf(current) : -1;
    const isContent = current === root;
    const choose = (piece: Piece | undefined) => {
      if (!piece) return;
      const isRoot = piece === root;
      editor.select({ key: piece.key, part: isRoot ? 'content' : undefined });
      announce(fill(labels.announceSelected, { name: isRoot ? labels.parts.content : nameOf(piece) }));
      const element = isRoot ? elementAt(stage.current!, 'content') : elementOf(stage.current!, root, piece.key);
      element?.scrollIntoView({ block: 'nearest' });
    };

    if (key === 'ArrowDown' || key === 'ArrowUp') {
      const step = key === 'ArrowDown' ? 1 : -1;
      if (altKey && current && !isContent) actions.moveBy(current.key, step);
      else if (!hasCommand && !altKey)
        choose(index < 0 ? pieces[step > 0 ? 0 : pieces.length - 1] : pieces[index + step]);
      else return;
    } else if (!current) return;
    else if (key === 'Enter' && !hasCommand) {
      const part = isContent ? 'content' : mainPart(current);
      if (!part) return;
      startWriting(editor, current, part);
    } else if (key === 'Escape') {
      const around = locate(root, current.key)?.parent;
      if (around && around !== root) choose(around);
      else editor.select(null);
    } else if (key === 'Delete' || key === 'Backspace') {
      if (isContent) actions.removeContent();
      else actions.remove(current.key);
    } else if (!isContent && hasCommand && key.toLowerCase() === 'd') actions.duplicate(current.key);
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
