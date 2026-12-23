import {
  defaultInspectors,
  DragLayer,
  EditorCanvas,
  EditorInspector,
  EditorPalette,
  EditorProvider,
  EditorStatus,
  Field,
  MessageEditor,
  useMessageEditor,
  type InspectorProps,
} from 'discord-message-editor';
import React from 'react';
import { examples } from './examples.js';

/** What the README says a page can change, all of it at once. */
function ButtonPanel({ piece, editor }: InspectorProps) {
  const Default = defaultInspectors.button!;
  return (
    <>
      <Field piece={piece} part="custom_id" label="What it does">
        {(ids) => (
          <select {...ids} onChange={(event) => editor.update(piece.key, 'custom_id', event.target.value)}>
            <option value="ticket">Opens a ticket</option>
            <option value="roles">Gives a role</option>
          </select>
        )}
      </Field>
      <Default piece={piece} editor={editor} />
    </>
  );
}

export function Arrangement() {
  const editor = useMessageEditor({
    value: examples.embeds,
    modes: ['embeds'],
    allow: { content: true, embed: 1, field: true, button: 1 },
  });
  return (
    <>
      <EditorProvider editor={editor} className="own" inspectors={{ button: ButtonPanel }} labels={{ remove: 'Trash' }}>
        <DragLayer>
          <EditorInspector />
          <EditorCanvas />
          <EditorPalette />
          <EditorStatus />
        </DragLayer>
      </EditorProvider>
      <div className="other">
        <MessageEditor defaultValue={examples.components} theme="light" />
      </div>
    </>
  );
}
