'use client';
import React, { useEffect, useId, useRef, useState } from 'react';
import { IconButton, TextButton } from './controls.js';
import { useEditorView } from './context.js';
import { Icon } from './icons.js';

/** The JSON of the message, to read, or to change for another. */
export function JsonDialog({ onClose }: { onClose: () => void }) {
  const { editor, labels, announce, setIsPreview } = useEditorView();
  const dialog = useRef<HTMLDialogElement>(null);
  const [json, setJson] = useState(() => JSON.stringify(editor.toJSON(), null, 2));
  const [note, setNote] = useState<{ text: string; isError: boolean } | null>(null);
  const id = useId();

  useEffect(() => {
    const element = dialog.current!;
    if (!element.open) element.showModal();
    element.querySelector('textarea')?.select();
  }, []);

  const open = () => {
    const result = editor.open(json);
    if (!result.ok) {
      setNote({ text: labels[result.code], isError: true });
      return;
    }
    setIsPreview(false);
    const text = result.isCut ? labels.isCut : result.isMixed ? labels.isMixed : undefined;
    if (text) {
      // it is open already, and this is worth reading before going back to it
      setNote({ text, isError: false });
      announce(text);
      return;
    }
    dialog.current!.close();
  };

  return (
    <dialog
      ref={dialog}
      className="dmed-dialog"
      aria-labelledby={`${id}-title`}
      onClose={onClose}
      onKeyDown={(event) => {
        // the text here is only of this field, and so is its history
        event.stopPropagation();
      }}
      onClick={(event) => {
        if (event.target === dialog.current) dialog.current.close();
      }}
    >
      <div className="dmed-dialog-body">
        <div className="dmed-dialog-head">
          <h2 id={`${id}-title`}>{labels.json}</h2>
          <IconButton label={labels.close} icon={<Icon name="close" />} onClick={() => dialog.current!.close()} />
        </div>
        <p id={`${id}-help`}>{labels.jsonHelp}</p>
        <textarea
          className="dmed-input dmed-code"
          aria-label={labels.json}
          aria-describedby={`${id}-help ${id}-note`}
          aria-invalid={note?.isError || undefined}
          spellCheck={false}
          value={json}
          onChange={(event) => {
            setJson(event.target.value);
            setNote(null);
          }}
        />
        <p id={`${id}-note`} role="alert" className={note?.isError ? 'dmed-note dmed-note--error' : 'dmed-note'}>
          {note?.text}
        </p>
        <div className="dmed-dialog-actions">
          <TextButton
            icon="clear"
            onClick={() => {
              editor.clear();
              dialog.current!.close();
            }}
          >
            {labels.clear}
          </TextButton>
          <span className="dmed-toolbar-space" />
          <TextButton className="dmed-button--main" onClick={open}>
            {labels.openJson}
          </TextButton>
        </div>
      </div>
    </dialog>
  );
}
