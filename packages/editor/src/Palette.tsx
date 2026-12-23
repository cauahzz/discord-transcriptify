'use client';
import React, { useMemo } from 'react';
import { isAllowed, newPieceFor, placesFor } from './core/index.js';
import { usePieceActions } from './actions.js';
import { useDrag } from './canvas/useDrag.js';
import { useEditorState, useEditorView } from './context.js';
import { KindIcon } from './icons.js';
import { fill } from './labels.js';
import { PALETTE } from './parts.js';

/** What can be added: a click puts it near what is selected, and a drag wherever it is dropped. */
export function EditorPalette() {
  const { editor, labels, isPreview } = useEditorView();
  const { mode, root } = useEditorState();
  const { start } = useDrag();
  const { add, writeContent } = usePieceActions();
  const kinds = PALETTE[mode].filter((kind) => isAllowed(kind, editor.allow));
  const hasRoom = useMemo(
    () =>
      new Set(kinds.filter((kind) => placesFor(root, newPieceFor(root, kind, editor.allow), editor.allow).length > 0)),
    [root, mode, editor]
  );

  return (
    <div className="dmed-palette" role="toolbar" aria-label={labels.add}>
      {root.kind === 'message' && isAllowed('content', editor.allow) && (
        <button
          type="button"
          className="dmed-palette-item dmed-palette-item--still"
          disabled={isPreview}
          title={fill(labels.addPiece, { name: labels.parts.content })}
          onClick={writeContent}
        >
          <KindIcon kind="text" />
          {labels.parts.content}
        </button>
      )}
      {kinds.map((kind) => (
        <button
          key={kind}
          type="button"
          className="dmed-palette-item"
          disabled={isPreview || !hasRoom.has(kind)}
          title={fill(labels.addPiece, { name: labels.kinds[kind] })}
          onPointerDown={(event) => {
            // a finger scrolls the list, and adds with a tap
            if (event.pointerType !== 'touch') start(event, { kind });
          }}
          onClick={() => add(kind)}
        >
          <KindIcon kind={kind} />
          {labels.kinds[kind]}
        </button>
      ))}
    </div>
  );
}
