'use client';
import React from 'react';
import type { Editor, EditorOptions, JsonObject } from './core/index.js';
import { EditorCanvas } from './canvas/Canvas.js';
import { DragLayer } from './canvas/useDrag.js';
import { EditorProvider, useMessageEditor, type EditorChange, type EditorSettings } from './context.js';
import { EditorInspector } from './Inspector.js';
import { EditorPalette } from './Palette.js';
import { EditorStatus } from './StatusBar.js';
import { EditorToolbar } from './Toolbar.js';

export type MessageEditorProps = EditorSettings &
  Omit<EditorOptions, 'value'> & {
    /** the message to start with, as the API writes it; only read the first time */
    defaultValue?: unknown;
    /** an editor made with `useMessageEditor` or `createEditor`, for a page that also changes the message itself */
    editor?: Editor;
    onChange?: (message: JsonObject, change: EditorChange) => void;
  };

/** The whole editor, ready to put in a page. */
export function MessageEditor({ defaultValue, modes, allow, editor: given, ...settings }: MessageEditorProps) {
  const own = useMessageEditor({ value: defaultValue, modes, allow });
  return (
    <EditorProvider editor={given ?? own} {...settings}>
      <DragLayer>
        <div className="dmed-layout">
          <EditorToolbar />
          <EditorPalette />
          <div className="dmed-main">
            <EditorCanvas />
            <EditorInspector />
          </div>
          <EditorStatus />
        </div>
      </DragLayer>
    </EditorProvider>
  );
}
