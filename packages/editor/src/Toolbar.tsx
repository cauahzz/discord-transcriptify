'use client';
import React, { useEffect, useState } from 'react';
import { Choices, IconButton, TextButton } from './controls.js';
import { useEditorState, useEditorView } from './context.js';
import { Icon } from './icons.js';
import { JsonDialog } from './JsonDialog.js';

const COPIED_FOR = 1800;

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // a page without https, or one the person did not let write there
    return false;
  }
}

/** The kind of message, the history, and the way in and out for the JSON. */
export function EditorToolbar() {
  const { editor, labels, isPreview, setIsPreview, announce } = useEditorView();
  const { mode, canUndo, canRedo, problems } = useEditorState();
  const [isOpen, setIsOpen] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    if (!copied) return undefined;
    const timer = setTimeout(() => setCopied(null), COPIED_FOR);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    const isCopied = await copyText(JSON.stringify(editor.toJSON(), null, 2));
    const hasProblems = problems.some(({ level }) => level === 'error');
    const text = !isCopied ? labels.copyFailed : hasProblems ? labels.copiedWithProblems : labels.copied;
    setCopied(text);
    announce(text);
    // it can still be copied by hand from there
    if (!isCopied) setIsOpen(true);
  };

  return (
    <div className="dmed-toolbar">
      {editor.modes.length > 1 && (
        <Choices
          label={labels.modeSwitch}
          hasLabel={false}
          value={mode}
          choices={editor.modes.map((value) => ({ value, label: labels.modes[value] }))}
          onChange={(next) => editor.setMode(next)}
        />
      )}
      <div className="dmed-toolbar-group">
        <IconButton label={labels.undo} icon={<Icon name="undo" />} disabled={!canUndo} onClick={() => editor.undo()} />
        <IconButton label={labels.redo} icon={<Icon name="redo" />} disabled={!canRedo} onClick={() => editor.redo()} />
      </div>
      <span className="dmed-toolbar-space" />
      <div className="dmed-toolbar-group">
        <TextButton
          icon={isPreview ? 'pencil' : 'eye'}
          aria-pressed={isPreview}
          onClick={() => {
            editor.select(null);
            setIsPreview(!isPreview);
          }}
        >
          {isPreview ? labels.backToEditing : labels.preview}
        </TextButton>
        <TextButton icon="code" onClick={() => setIsOpen(true)}>
          {labels.json}
        </TextButton>
        <TextButton className="dmed-button--main" icon={copied ? 'check' : 'copy'} onClick={copy}>
          {copied ?? labels.copyJson}
        </TextButton>
      </div>
      {isOpen && <JsonDialog onClose={() => setIsOpen(false)} />}
    </div>
  );
}
