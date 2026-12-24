'use client';
import React, { useState } from 'react';
import {
  canPlace,
  distanceTo,
  findPiece,
  newPieceFor,
  type Box,
  type DropLine,
  type NewKind,
  type Place,
  type Point,
} from '../core/index.js';
import { usePieceActions } from '../actions.js';
import { useEditorState, useEditorView } from '../context.js';
import { useScreenEffect } from '../hooks.js';
import { Icon, KindIcon } from '../icons.js';
import { PALETTE } from '../parts.js';
import { Popover } from '../Popover.js';
import { boxOf, elementAt, elementOf, measureLines } from './measure.js';
import { SelectionBar } from './SelectionBar.js';
import { useDrag } from './useDrag.js';

const styleOf = ({ left, top, right, bottom }: Box, room = 0) => ({
  transform: `translate(${left - room}px, ${top - room}px)`,
  width: right - left + room * 2,
  height: bottom - top + room * 2,
});

const isSameBox = (a: Box | null, b: Box | null) =>
  a === b ||
  (a !== null && b !== null && a.left === b.left && a.top === b.top && a.right === b.right && a.bottom === b.bottom);

/** The box of something in the message, measured again whenever the message is drawn or changes its size. */
function useBox(find: (stage: Element) => Element | null): Box | null {
  const { stage } = useEditorView();
  const [box, setBox] = useState<Box | null>(null);
  const measure = () => {
    const element = stage.current && find(stage.current);
    const next = element ? boxOf(element, stage.current!) : null;
    setBox((last) => (isSameBox(last, next) ? last : next));
  };
  // on purpose after every render: the message may have moved for any reason
  useScreenEffect(measure);
  useScreenEffect(() => {
    if (!stage.current) return undefined;
    // an image that loads moves everything under it
    const observer = new ResizeObserver(measure);
    observer.observe(stage.current);
    for (const child of stage.current.children) observer.observe(child);
    return () => observer.disconnect();
  });
  return box;
}

// how near a place the pointer has to be for its `+` to show
const NEAR = 7;

type OverlayProps = {
  hovered: string | null;
  /** where the mouse is, or null when it is not over the message */
  pointer: Point | null;
};

/** What the editor shows over the message: nothing in here takes any room in it. */
export function Overlay({ hovered, pointer }: OverlayProps) {
  const { root, selection } = useEditorState();
  const { drag } = useDrag();
  const isRoot = selection?.key === root.key;
  const selectedBox = useBox((stage) => {
    if (!selection) return null;
    return isRoot ? elementAt(stage, selection.part ?? '') : elementOf(stage, root, selection.key);
  });
  const hoveredBox = useBox((stage) => (hovered ? elementOf(stage, root, hovered) : null));

  return (
    <div className="dmed-overlay">
      {hoveredBox && !drag && hovered !== selection?.key && (
        <div className="dmed-outline dmed-outline--hovered" style={styleOf(hoveredBox, 2)} />
      )}
      {selection && selectedBox && (
        <>
          {!drag && (
            <div
              className={selection.isWriting ? 'dmed-outline dmed-outline--writing' : 'dmed-outline'}
              style={styleOf(selectedBox, 3)}
            />
          )}
          <SelectionBar selection={selection} box={selectedBox} isHidden={drag !== null} />
        </>
      )}
      {drag?.line && <DropMark line={drag.line} />}
      {!drag && !selection?.isWriting && <Inserter pointer={pointer} />}
    </div>
  );
}

const isLine = ({ left, top, right, bottom }: Box) => right - left < 1 || bottom - top < 1;

/** Where the piece lands: a line between two others, or the whole of an empty box. */
function DropMark({ line: { box } }: { line: DropLine }) {
  if (!isLine(box)) return <div className="dmed-drop-box" style={styleOf(box)} />;
  const isColumn = box.bottom - box.top < 1;
  return (
    <div
      className={isColumn ? 'dmed-drop-line' : 'dmed-drop-line dmed-drop-line--upright'}
      style={
        isColumn
          ? { transform: `translate(${box.left}px, ${box.top - 1.5}px)`, width: box.right - box.left }
          : { transform: `translate(${box.left - 1.5}px, ${box.top}px)`, height: box.bottom - box.top }
      }
    />
  );
}

/** A `+` between two pieces, with only what fits there. */
function Inserter({ pointer }: { pointer: Point | null }) {
  const { editor, stage, labels } = useEditorView();
  const { root, mode } = useEditorState();
  const { add } = usePieceActions();
  const [open, setOpen] = useState<DropLine | null>(null);

  // it is not in the palette, since anywhere else it needs the rest of its piece
  const insideOf = (place: Place): NewKind[] =>
    findPiece(root, place.parent)?.kind === 'collapsible' ? ['collapsibleItem'] : [];
  const kindsFor = (place: Place): NewKind[] =>
    [...PALETTE[mode], ...insideOf(place)].filter(
      (kind) => canPlace(root, newPieceFor(root, kind, editor.allow), place, editor.allow) === null
    );

  // a menu that is open stays where it is, wherever the mouse goes
  let line = open && findPiece(root, open.place.parent) ? open : null;
  let kinds = line ? kindsFor(line.place) : [];
  if (!line && pointer && stage.current) {
    const near = measureLines(stage.current, root)
      .filter(({ box }) => isLine(box) && distanceTo(pointer, box) <= NEAR)
      .sort((a, b) => distanceTo(pointer, a.box) - distanceTo(pointer, b.box));
    for (const candidate of near) {
      kinds = kindsFor(candidate.place);
      if (kinds.length === 0) continue;
      line = candidate;
      break;
    }
  }
  if (!line || kinds.length === 0) return null;

  const { box, place } = line;
  const isColumn = box.bottom - box.top < 1;
  const center = { x: (box.left + box.right) / 2, y: (box.top + box.bottom) / 2 };
  const close = () => setOpen(null);
  return (
    <>
      <div
        className={isColumn ? 'dmed-insert-line' : 'dmed-insert-line dmed-insert-line--upright'}
        style={
          isColumn
            ? { transform: `translate(${box.left}px, ${box.top - 0.5}px)`, width: box.right - box.left }
            : { transform: `translate(${box.left - 0.5}px, ${box.top}px)`, height: box.bottom - box.top }
        }
      />
      <button
        type="button"
        className="dmed-insert"
        style={{ left: center.x, top: center.y }}
        // the list below, and the palette, are the same for who uses the keyboard
        tabIndex={-1}
        aria-label={labels.addHere}
        title={labels.addHere}
        aria-expanded={open !== null}
        onClick={(event) => {
          event.stopPropagation();
          if (open) close();
          else if (kinds.length === 1) add(kinds[0], place);
          else setOpen(line);
        }}
      >
        <Icon name="plus" />
      </button>
      {open && (
        <Popover label={labels.addHere} style={{ left: center.x, top: center.y + 16 }} onClose={close}>
          {kinds.map((kind) => (
            <button
              key={kind}
              type="button"
              className="dmed-menu-item"
              onClick={() => {
                close();
                add(kind, place);
              }}
            >
              <KindIcon kind={kind} />
              {labels.kinds[kind]}
            </button>
          ))}
        </Popover>
      )}
    </>
  );
}
