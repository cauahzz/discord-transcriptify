import { useCallback, useMemo } from 'react';
import {
  findPiece,
  getPart,
  hasContent,
  locate,
  type Editor,
  type NewKind,
  type Piece,
  type Place,
} from './core/index.js';
import { useEditorView, type EditorView } from './context.js';
import { fill } from './labels.js';

/** Starts writing in a text of the message, which is there from now on if it was not. */
export function startWriting(editor: Editor, piece: Piece, part: string, caret?: number) {
  editor.batch(() => {
    // the text of a message has its place while it is written, and opening it alone changes nothing
    if (piece.kind !== 'message' && typeof getPart(piece, part) !== 'string') editor.update(piece.key, part, '');
    editor.select({ key: piece.key, part, isWriting: true, caret });
  });
}

/** Leaves a text chosen, unless it is the one of a message and was left blank: a message does not need one. */
export function stopWriting(editor: Editor, key: string, part: string) {
  const { root } = editor.getState();
  const isGone = key === root.key && !hasContent(root);
  editor.select(isGone ? null : { key, part });
}

/** What someone does next with a piece that was just added: a text is there to be written. */
export function openNew({ editor, openPart }: Pick<EditorView, 'editor' | 'openPart'>) {
  const { root, selection } = editor.getState();
  const piece = selection && findPiece(root, selection.key);
  if (!piece) return;
  const part = { text: 'content', field: 'name', embed: 'title', button: 'label', collapsibleItem: 'label' }[
    piece.kind as string
  ];
  if (part) startWriting(editor, piece, part);
  else if (piece.kind === 'collapsible') startWriting(editor, piece.slots.items[0], 'label');
  else if (piece.kind === 'overflowMenu') openPart(piece.key, 'groups.0.components.0.label');
  else if (piece.kind === 'media') openPart(piece.key, 'media.url');
}

/** What the buttons and the keys do, each of them said out loud. */
export function usePieceActions() {
  const { editor, labels, refuse, openPart, announce, nameOf } = useEditorView();

  const nameAt = useCallback(
    (key: string) => {
      const piece = findPiece(editor.getState().root, key);
      return piece ? nameOf(piece) : '';
    },
    [editor, nameOf]
  );

  const placeOf = useCallback(
    (key: string) => {
      const place = locate(editor.getState().root, key);
      if (!place) return '';
      const { parent, slot, index } = place;
      return fill(labels.position, { name: nameOf(parent), count: index + 1, limit: parent.slots[slot].length });
    },
    [editor, labels, nameOf]
  );

  return useMemo(
    () => ({
      add(kind: NewKind, place?: Place) {
        const refusal = editor.insert(kind, place);
        if (refusal) refuse(refusal);
        else {
          openNew({ editor, openPart });
          announce(fill(labels.announceAdded, { name: labels.kinds[kind] }));
        }
        return refusal;
      },
      moveBy(key: string, step: -1 | 1) {
        const name = nameAt(key);
        if (editor.moveBy(key, step)) announce(fill(labels.announceMoved, { name, place: placeOf(key) }));
      },
      duplicate(key: string) {
        const name = nameAt(key);
        const refusal = editor.duplicate(key);
        if (refusal) refuse(refusal);
        else announce(fill(labels.announceAdded, { name }));
      },
      /** goes to the text of the message, which there is only one of, and always first */
      writeContent() {
        startWriting(editor, editor.getState().root, 'content');
      },
      /** takes out the text of the message, which is a part of it and not a piece */
      removeContent() {
        editor.batch(() => {
          editor.update(editor.getState().root.key, 'content', undefined);
          editor.select(null);
        });
        announce(fill(labels.announceRemoved, { name: labels.parts.content }));
      },
      remove(key: string) {
        const name = nameAt(key);
        editor.remove(key);
        announce(fill(labels.announceRemoved, { name }));
      },
    }),
    [editor, labels, refuse, openPart, announce, nameAt, placeOf]
  );
}
