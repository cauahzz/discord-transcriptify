'use client';
import React from 'react';
import { newPieceFor, swapPiece } from '../core/index.js';
import { useEditorState, useEditorView, type InspectorProps } from '../context.js';
import { Choices } from '../controls.js';
import { ButtonInspector, ThumbnailInspector } from './basic.js';
import { OverflowInspector } from './OverflowInspector.js';

const ACCESSORIES = {
  thumbnail: ThumbnailInspector,
  button: ButtonInspector,
  overflowMenu: OverflowInspector,
} as const;
type Accessory = keyof typeof ACCESSORIES;

export function SectionInspector({ piece }: InspectorProps) {
  const { editor, labels } = useEditorView();
  const { root } = useEditorState();
  const accessory = piece.slots.accessory[0];
  if (!accessory) return null;
  const kind = accessory.kind in ACCESSORIES ? (accessory.kind as Accessory) : 'thumbnail';
  const isDisabled = (next: Accessory) =>
    next !== kind && !swapPiece(root, accessory.key, newPieceFor(root, next, editor.allow), editor.allow).ok;
  const Inspector = ACCESSORIES[kind];
  return (
    <>
      <Choices
        label={labels.accessory}
        value={kind}
        choices={(Object.keys(ACCESSORIES) as Accessory[]).map((value) => ({
          value,
          label: labels.kinds[value],
          isDisabled: isDisabled(value),
        }))}
        onChange={(next) => {
          editor.batch(() => {
            editor.swap(accessory.key, next);
            editor.select({ key: piece.key });
          });
        }}
      />
      <Inspector key={accessory.key} piece={accessory} editor={editor} />
    </>
  );
}
