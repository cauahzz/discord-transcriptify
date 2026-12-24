'use client';
import React, { useEffect, useLayoutEffect, useRef, type KeyboardEvent } from 'react';
import { resolvePath, TEXT_LIMITS, type Edited, type Piece } from '../core/index.js';
import { stopWriting } from '../actions.js';
import { useEditorState, useEditorView } from '../context.js';
import { wordOf } from '../labels.js';
import { hasMarkdown, isSingleLine } from '../parts.js';

type EditableTextProps = { path: string; value: string; drawn: React.ReactNode };

/** A text of the message: as Discord draws it, or its source while someone is writing in it. */
export function EditableText({ path, value, drawn }: EditableTextProps) {
  const { labels } = useEditorView();
  const { root, selection } = useEditorState();
  const { piece, part } = resolvePath(root, path);
  if (selection?.isWriting && selection.key === piece.key && selection.part === part) {
    return <InlineText key={path} piece={piece} part={part} value={value} caret={selection.caret} />;
  }
  if (value === '')
    return <span className="dmed-blank-text">{wordOf(labels.blanks, piece.kind, part) ?? labels.blanks.content}</span>;
  return <>{drawn}</>;
}

type InlineTextProps = { piece: Piece; part: string; value: string; caret?: number };

/**
 * The source of a text, in the place of the text. The field takes the size of a copy of what is in it, so that the
 * message grows around it as it would around the text.
 */
function InlineText({ piece, part, value, caret }: InlineTextProps) {
  const { editor, field, labels } = useEditorView();
  const input = useRef<HTMLTextAreaElement>(null);
  const isLine = isSingleLine(piece.kind, part);
  const blank = wordOf(labels.blanks, piece.kind, part) ?? labels.blanks.content;
  const limit = TEXT_LIMITS[piece.kind]?.[part];

  useLayoutEffect(() => {
    const element = input.current!;
    const offset = Math.min(caret ?? value.length, value.length);
    element.focus({ preventScroll: true });
    element.setSelectionRange(offset, offset);
    field.current = element;
    return () => {
      if (field.current === element) field.current = null;
    };
    // only when the field appears: after that, the cursor is of whoever writes
  }, []);

  // a field puts the cursor at the end when its text changes from outside, and an undo is about somewhere else
  const shown = useRef(value);
  useLayoutEffect(() => {
    const last = shown.current;
    shown.current = value;
    const element = input.current!;
    if (last === value || document.activeElement !== element) return;
    let same = 0;
    while (
      same < Math.min(last.length, value.length) &&
      last[last.length - 1 - same] === value[value.length - 1 - same]
    )
      same++;
    element.setSelectionRange(value.length - same, value.length - same);
  }, [value]);

  const leave = () => {
    const { selection } = editor.getState();
    // it may have moved on to another text already
    if (selection?.isWriting && selection.key === piece.key && selection.part === part)
      stopWriting(editor, piece.key, part);
  };

  // The source takes more room than the text, and what is under it moves when it goes. So it waits for the end of a
  // press, or the click would be on something else.
  const press = useRef({ isDown: false, hasLeft: false });
  const latest = useRef(leave);
  useEffect(() => {
    latest.current = leave;
  });
  useEffect(() => {
    let timer = 0;
    const onDown = () => {
      clearTimeout(timer);
      press.current.isDown = true;
    };
    const onUp = () => {
      // the click comes right after this
      timer = window.setTimeout(() => {
        const { hasLeft } = press.current;
        press.current = { isDown: false, hasLeft: false };
        if (hasLeft && document.activeElement !== input.current) latest.current();
      });
    };
    // a finger has its press first, and then the one of the mouse it stands for
    const downs = ['pointerdown', 'mousedown'];
    const ups = ['pointerup', 'pointercancel', 'mouseup', 'dragend'];
    downs.forEach((name) => window.addEventListener(name, onDown, true));
    ups.forEach((name) => window.addEventListener(name, onUp, true));
    return () => {
      clearTimeout(timer);
      downs.forEach((name) => window.removeEventListener(name, onDown, true));
      ups.forEach((name) => window.removeEventListener(name, onUp, true));
    };
  }, []);

  const onKeyDown = (event: KeyboardEvent) => {
    // a word that is still being composed, as with an accent, has its own Enter and Escape
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'Escape' || (event.key === 'Enter' && isLine)) {
      event.preventDefault();
      event.stopPropagation();
      leave();
      input.current?.closest<HTMLElement>('.dmed-stage')?.focus({ preventScroll: true });
    } else if (event.key === 'Backspace' && value === '' && (piece.kind === 'text' || piece.kind === 'message')) {
      event.preventDefault();
      if (piece.kind === 'message') leave();
      else editor.remove(piece.key);
      input.current?.closest<HTMLElement>('.dmed-stage')?.focus({ preventScroll: true });
    }
  };

  const classes = ['dmed-write'];
  if (hasMarkdown(piece.kind, part)) classes.push('dmsg-markdown');
  if (isLine) classes.push('dmed-write--line');
  return (
    <span className={classes.join(' ')}>
      <span className="dmed-write-size" aria-hidden="true">
        {value || blank}
        {/* the last line break of a block takes no room without something after it */}
        {'\u200b'}
      </span>
      <textarea
        ref={input}
        className="dmed-write-input"
        rows={1}
        value={value}
        placeholder={blank}
        aria-label={wordOf(labels.parts, piece.kind, part)}
        aria-invalid={(limit !== undefined && value.length > limit) || undefined}
        onChange={(event) => {
          const text = event.target.value;
          const next = isLine ? text.replace(/\s*\n\s*/g, ' ') : text;
          // the cursor is already where it goes
          if (next === text) shown.current = text;
          editor.update(piece.key, part, next, part);
        }}
        onKeyDown={onKeyDown}
        onBlur={(event) => {
          // another window is in front, and the text is still the one of this page
          if (document.activeElement === event.currentTarget) return;
          // the buttons over the text are about what is being written
          if (event.relatedTarget instanceof Element && event.relatedTarget.closest('.dmed-bar')) return;
          if (press.current.isDown) press.current.hasLeft = true;
          else leave();
        }}
      />
    </span>
  );
}

/** Changes what is being written, and selects what the change left to write. */
export function writeInField(field: HTMLTextAreaElement, { value, start, end }: Edited, save: (value: string) => void) {
  save(value);
  // the new text gets to the field in this same step, and only then is there something to select
  requestAnimationFrame(() => {
    field.focus({ preventScroll: true });
    field.setSelectionRange(start, end);
  });
}
