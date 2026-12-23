import { useCallback, useMemo } from 'react';
import { findPiece, pathOf, type Editor, type NewKind, type Place } from './core/index.js';
import { useEditorView } from './context.js';
import { fill } from './labels.js';

/** What someone does next with a piece that was just added: a text is there to be written. */
export function openNew(editor: Editor) {
  const { root, selection } = editor.getState();
  const piece = selection && findPiece(root, selection.key);
  if (!piece) return;
  const part = { text: 'content', field: 'name', embed: 'title', button: 'label' }[piece.kind as string];
  if (part) editor.select({ key: piece.key, part, isWriting: true });
  else if (piece.kind === 'media') editor.select({ key: piece.key, part: 'media.url' });
}

/** What the buttons and the keys do, each of them said out loud. */
export function usePieceActions() {
  const { editor, labels, explain, announce, nameOf } = useEditorView();

  const nameAt = useCallback(
    (key: string) => {
      const piece = findPiece(editor.getState().root, key);
      return piece ? nameOf(piece) : '';
    },
    [editor, nameOf]
  );

  /** `1.2` for the second piece inside the first, which is how a list would count them. */
  const placeOf = useCallback(
    (key: string) =>
      (pathOf(editor.getState().root, key) ?? '')
        .split('.')
        .filter((step) => /^\d+$/.test(step))
        .map((step) => Number(step) + 1)
        .join('.'),
    [editor]
  );

  return useMemo(
    () => ({
      add(kind: NewKind, place?: Place) {
        const refusal = editor.insert(kind, place);
        if (!refusal) openNew(editor);
        announce(
          refusal
            ? fill(labels.announceCannot, { name: explain(refusal) })
            : fill(labels.announceAdded, { name: labels.kinds[kind] })
        );
        return refusal;
      },
      moveBy(key: string, step: -1 | 1) {
        const name = nameAt(key);
        if (editor.moveBy(key, step)) announce(fill(labels.announceMoved, { name, place: placeOf(key) }));
      },
      duplicate(key: string) {
        const name = nameAt(key);
        const refusal = editor.duplicate(key);
        announce(
          refusal ? fill(labels.announceCannot, { name: explain(refusal) }) : fill(labels.announceAdded, { name })
        );
      },
      remove(key: string) {
        const name = nameAt(key);
        editor.remove(key);
        announce(fill(labels.announceRemoved, { name }));
      },
    }),
    [editor, labels, explain, announce, nameAt, placeOf]
  );
}
