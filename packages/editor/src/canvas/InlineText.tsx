'use client';
import React, { useLayoutEffect, useRef, type KeyboardEvent } from 'react';
import { resolvePath, TEXT_LIMITS, type Edited, type Piece } from '../core/index.js';
import { useEditorState, useEditorView } from '../context.js';
import { hasMarkdown, isSingleLine } from '../parts.js';

/** Where the next field puts the cursor. A click knows it before the field is there. */
export const nextCaret: { offset: number | null } = { offset: null };

type EditableTextProps = { path: string; value: string; drawn: React.ReactNode };

/** A text of the message: as Discord draws it, or its source while someone is writing in it. */
export function EditableText({ path, value, drawn }: EditableTextProps) {
  const { labels } = useEditorView();
  const { root, selection } = useEditorState();
  const { piece, part } = resolvePath(root, path);
  if (selection?.isWriting && selection.key === piece.key && selection.part === part) {
    return <InlineText key={path} piece={piece} part={part} value={value} />;
  }
  if (value === '') return <span className="dmed-blank-text">{labels.blanks[part] ?? labels.blanks.content}</span>;
  return <>{drawn}</>;
}

/**
 * The source of a text, in the place of the text. The field takes the size of a copy of what is in it, so that the
 * message grows around it as it would around the text.
 */
function InlineText({ piece, part, value }: { piece: Piece; part: string; value: string }) {
  const { editor, field, labels } = useEditorView();
  const input = useRef<HTMLTextAreaElement>(null);
  const isLine = isSingleLine(part);
  const limit = TEXT_LIMITS[piece.kind]?.[part];

  useLayoutEffect(() => {
    const element = input.current!;
    const offset = Math.min(nextCaret.offset ?? value.length, value.length);
    nextCaret.offset = null;
    element.focus({ preventScroll: true });
    element.setSelectionRange(offset, offset);
    field.current = element;
    return () => {
      if (field.current === element) field.current = null;
    };
    // only when the field appears: after that, the cursor is of whoever writes
  }, []);

  const leave = () => editor.select({ key: piece.key, part });

  const onKeyDown = (event: KeyboardEvent) => {
    // a word that is still being composed, as with an accent, has its own Enter and Escape
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'Escape' || (event.key === 'Enter' && isLine)) {
      event.preventDefault();
      event.stopPropagation();
      leave();
      input.current?.closest<HTMLElement>('.dmed-stage')?.focus({ preventScroll: true });
    } else if (event.key === 'Backspace' && value === '' && piece.kind === 'text') {
      event.preventDefault();
      editor.remove(piece.key);
      input.current?.closest<HTMLElement>('.dmed-stage')?.focus({ preventScroll: true });
    }
  };

  const classes = ['dmed-write'];
  if (hasMarkdown(part)) classes.push('dmsg-markdown');
  if (isLine) classes.push('dmed-write--line');
  return (
    <span className={classes.join(' ')}>
      <span className="dmed-write-size" aria-hidden="true">
        {value || (labels.blanks[part] ?? labels.blanks.content)}
        {/* the last line break of a block takes no room without something after it */}
        {'\u200b'}
      </span>
      <textarea
        ref={input}
        className="dmed-write-input"
        rows={1}
        value={value}
        placeholder={labels.blanks[part] ?? labels.blanks.content}
        aria-label={labels.parts[part]}
        aria-invalid={(limit !== undefined && value.length > limit) || undefined}
        onChange={(event) => {
          const text = event.target.value;
          editor.update(piece.key, part, isLine ? text.replace(/\s*\n\s*/g, ' ') : text);
        }}
        onKeyDown={onKeyDown}
        onBlur={() => {
          const { selection } = editor.getState();
          // it may have moved on to another text already
          if (selection?.isWriting && selection.key === piece.key && selection.part === part) leave();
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
