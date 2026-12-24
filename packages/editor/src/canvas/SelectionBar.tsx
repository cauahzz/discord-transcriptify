'use client';
import React, { useLayoutEffect, useRef, useState } from 'react';
import {
  applyFormat,
  findPiece,
  FORMATS,
  locate,
  placeBeside,
  type Box,
  type Format,
  type Selection,
} from '../core/index.js';
import { stopWriting, usePieceActions } from '../actions.js';
import { useEditorState, useEditorView } from '../context.js';
import { IconButton } from '../controls.js';
import { FormatIcon, Grip, Icon } from '../icons.js';
import { fill } from '../labels.js';
import { hasMarkdown } from '../parts.js';
import { writeInField } from './InlineText.js';
import { useDrag } from './useDrag.js';

const GAP = 8;

type SelectionBarProps = {
  selection: Selection;
  box: Box;
  /** out of sight and still there, since a finger that drags by it has to go on touching something */
  isHidden: boolean;
};

/** Over what is selected: what it is, and what can be done with it, or with the text someone is writing. */
export function SelectionBar({ selection, box, isHidden }: SelectionBarProps) {
  const { editor, field, stage, labels, nameOf } = useEditorView();
  const { root } = useEditorState();
  const { start } = useDrag();
  const actions = usePieceActions();
  const bar = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState({ x: 0, y: 0 });
  const piece = findPiece(root, selection.key);

  useLayoutEffect(() => {
    if (!bar.current || !stage.current) return;
    const { offsetWidth: width, offsetHeight: height } = bar.current;
    // under the piece when there is no room over it
    const y = box.top - height - GAP < 0 ? box.bottom + GAP : box.top - height - GAP;
    const x = Math.max(4, Math.min(box.left - 3, stage.current.clientWidth - width - 4));
    setPlace((last) => (last.x === x && last.y === y ? last : { x, y }));
  });

  if (!piece) return null;
  const { key } = piece;
  const { part, isWriting } = selection;
  const isRoot = key === root.key;
  const isSideBySide = locate(root, key)?.parent.kind === 'row';
  const isWritingMarkdown = isWriting && part !== undefined && hasMarkdown(piece.kind, part);

  const format = (name: Format) => {
    const input = field.current;
    if (!input || part === undefined) return;
    const edited = applyFormat({ value: input.value, start: input.selectionStart, end: input.selectionEnd }, name);
    writeInField(input, edited, (value) => editor.update(key, part, value));
  };

  return (
    <div
      ref={bar}
      className="dmed-bar"
      role="toolbar"
      aria-label={isRoot ? labels.parts.content : nameOf(piece)}
      style={{ transform: `translate(${place.x}px, ${place.y}px)`, opacity: isHidden ? 0 : undefined }}
      onClick={(event) => event.stopPropagation()}
      onBlur={({ relatedTarget, target }) => {
        // from here back to the text, or to another button for it, someone is still writing
        if (!isWriting || part === undefined || document.activeElement === target || relatedTarget === field.current)
          return;
        if (!bar.current?.contains(relatedTarget)) stopWriting(editor, key, part);
      }}
    >
      {isRoot ? (
        <span className="dmed-bar-name">{labels.parts.content}</span>
      ) : (
        <span
          className="dmed-bar-name dmed-bar-name--grip"
          title={fill(labels.drag, { name: nameOf(piece) })}
          onPointerDown={(event) => start(event, { key })}
        >
          <Grip />
          {nameOf(piece)}
        </span>
      )}
      {isWritingMarkdown && (
        <span
          className="dmed-bar-group"
          // the text keeps the cursor, which is what the format is for
          onPointerDown={(event) => event.preventDefault()}
        >
          {FORMATS.map((name) => (
            <IconButton
              key={name}
              label={labels.formats[name]}
              icon={<FormatIcon format={name} />}
              onClick={() => format(name)}
            />
          ))}
        </span>
      )}
      {!isWriting && !isRoot && (
        <span className="dmed-bar-group">
          <IconButton
            label={isSideBySide ? labels.moveLeft : labels.moveUp}
            icon={<Icon name={isSideBySide ? 'left' : 'up'} />}
            disabled={!placeBeside(root, key, -1, editor.allow)}
            onClick={() => actions.moveBy(key, -1)}
          />
          <IconButton
            label={isSideBySide ? labels.moveRight : labels.moveDown}
            icon={<Icon name={isSideBySide ? 'right' : 'down'} />}
            disabled={!placeBeside(root, key, 1, editor.allow)}
            onClick={() => actions.moveBy(key, 1)}
          />
          <IconButton
            label={labels.duplicate}
            icon={<Icon name="duplicate" />}
            onClick={() => actions.duplicate(key)}
          />
          <IconButton
            className="dmed-icon-button--danger"
            label={labels.remove}
            icon={<Icon name="trash" />}
            onClick={() => actions.remove(key)}
          />
        </span>
      )}
      {isRoot && (
        <span className="dmed-bar-group">
          <IconButton
            className="dmed-icon-button--danger"
            label={labels.remove}
            icon={<Icon name="trash" />}
            onClick={actions.removeContent}
          />
        </span>
      )}
    </div>
  );
}
