'use client';
import React, { type ReactNode } from 'react';
import { canPlace, getPart, getText, newPiece, type Piece } from '../core/index.js';
import { startWriting, usePieceActions } from '../actions.js';
import { useEditorState, useEditorView, type InspectorProps } from '../context.js';
import { ColorField, Field, IconButton, TextButton, TextField } from '../controls.js';
import { useDraft } from '../hooks.js';
import { Icon } from '../icons.js';
import { fill } from '../labels.js';

/** The parts an embed may go without. */
const PARTS = ['title', 'description', 'author', 'image', 'thumbnail', 'footer', 'timestamp'];

function Group({ piece, part, children }: { piece: Piece; part: string; children?: ReactNode }) {
  const { editor, labels } = useEditorView();
  const name = labels.parts[part];
  return (
    <section className="dmed-group">
      <div className="dmed-group-head">
        <h3>{name}</h3>
        <IconButton
          label={fill(labels.removePart, { name })}
          icon={<Icon name="close" />}
          onClick={() =>
            editor.batch(() => {
              editor.update(piece.key, part, undefined);
              // it is the address of the title, and has no other field
              if (part === 'title') editor.update(piece.key, 'url', undefined);
            })
          }
        />
      </div>
      {children}
    </section>
  );
}

/** The field works with the hour of whoever is here, and the JSON with the one of Greenwich. */
const toLocalTime = (date: Date) =>
  Number.isNaN(date.getTime())
    ? ''
    : new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);

function DateField({ piece }: { piece: Piece }) {
  const { editor } = useEditorView();
  const local = toLocalTime(new Date(getText(piece, 'timestamp')));
  const draft = useDraft(local, (text) => {
    const date = new Date(text);
    // a year that is still being typed is one of long ago
    if (Number.isNaN(date.getTime()) || date.getFullYear() < 1000) return local;
    editor.update(piece.key, 'timestamp', date.toISOString(), 'timestamp');
    return toLocalTime(date);
  });
  return (
    <Field piece={piece} part="timestamp">
      {(ids) => (
        <input
          className="dmed-input"
          type="datetime-local"
          max="9999-12-31T23:59"
          value={draft.text}
          onChange={(event) => draft.write(event.target.value)}
          onBlur={draft.end}
          {...ids}
        />
      )}
    </Field>
  );
}

export function EmbedInspector({ piece, editor }: InspectorProps) {
  const { labels, openPart } = useEditorView();
  const { root } = useEditorState();
  const { add } = usePieceActions();
  const has = (part: string) => getPart(piece, part) !== undefined && getPart(piece, part) !== null;
  const missing = PARTS.filter((part) => !has(part));
  const endOfFields = { parent: piece.key, slot: 'fields', index: piece.slots.fields.length };
  const hasRoom = canPlace(root, newPiece('field'), endOfFields, editor.allow) === null;

  return (
    <>
      <ColorField piece={piece} part="color" />
      {(missing.length > 0 || hasRoom) && (
        <div className="dmed-field">
          <span className="dmed-label">{labels.addPart}</span>
          <div className="dmed-chips">
            {missing.map((part) => (
              <TextButton
                key={part}
                icon="plus"
                className="dmed-chip"
                onClick={() => {
                  const inner = { author: 'author.name', footer: 'footer.text' }[part] ?? part;
                  if (part !== 'image' && part !== 'thumbnail' && part !== 'timestamp') {
                    startWriting(editor, piece, inner);
                    return;
                  }
                  editor.update(piece.key, part, part === 'timestamp' ? new Date().toISOString() : { url: '' });
                  openPart(piece.key, part === 'timestamp' ? part : `${part}.url`);
                }}
              >
                {labels.parts[part]}
              </TextButton>
            ))}
            <TextButton icon="plus" className="dmed-chip" disabled={!hasRoom} onClick={() => add('field', endOfFields)}>
              {labels.kinds.field}
            </TextButton>
          </div>
        </div>
      )}
      {(has('title') || has('url')) && (
        <Group piece={piece} part="title">
          <TextField piece={piece} part="title" />
          <TextField piece={piece} part="url" type="url" isOptional />
        </Group>
      )}
      {has('description') && (
        <Group piece={piece} part="description">
          <TextField piece={piece} part="description" isLong />
        </Group>
      )}
      {has('author') && (
        <Group piece={piece} part="author">
          <TextField piece={piece} part="author.name" label={labels.parts.name} />
          <TextField piece={piece} part="author.url" type="url" isOptional />
          <TextField piece={piece} part="author.icon_url" type="url" isOptional />
        </Group>
      )}
      {has('image') && (
        <Group piece={piece} part="image">
          <TextField piece={piece} part="image.url" type="url" />
        </Group>
      )}
      {has('thumbnail') && (
        <Group piece={piece} part="thumbnail">
          <TextField piece={piece} part="thumbnail.url" type="url" />
        </Group>
      )}
      {has('footer') && (
        <Group piece={piece} part="footer">
          <TextField piece={piece} part="footer.text" label={labels.parts.content} />
          <TextField piece={piece} part="footer.icon_url" type="url" isOptional />
        </Group>
      )}
      {has('timestamp') && (
        <Group piece={piece} part="timestamp">
          <DateField piece={piece} />
        </Group>
      )}
    </>
  );
}
