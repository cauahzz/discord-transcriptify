'use client';
import React, { type ReactNode } from 'react';
import { getPart, getText, type Piece } from '../core/index.js';
import { usePieceActions } from '../actions.js';
import { useEditorView, type InspectorProps } from '../context.js';
import { ColorField, Field, IconButton, TextButton, TextField } from '../controls.js';
import { Icon } from '../icons.js';
import { fill } from '../labels.js';

/** The parts an embed may go without, and what each starts as when someone adds it. */
const PARTS: Record<string, () => unknown> = {
  title: () => '',
  description: () => '',
  author: () => ({ name: '' }),
  image: () => ({ url: '' }),
  thumbnail: () => ({ url: '' }),
  footer: () => ({ text: '' }),
  timestamp: () => new Date().toISOString(),
};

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
          onClick={() => editor.update(piece.key, part, undefined)}
        />
      </div>
      {children}
    </section>
  );
}

function DateField({ piece }: { piece: Piece }) {
  const { editor } = useEditorView();
  const date = new Date(getText(piece, 'timestamp'));
  // the field works with the hour of whoever is here, and the JSON with the one of Greenwich
  const local = Number.isNaN(date.getTime())
    ? ''
    : new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  return (
    <Field piece={piece} part="timestamp">
      {(ids) => (
        <input
          className="dmed-input"
          type="datetime-local"
          value={local}
          onChange={(event) => {
            const next = new Date(event.target.value);
            if (!Number.isNaN(next.getTime())) editor.update(piece.key, 'timestamp', next.toISOString());
          }}
          {...ids}
        />
      )}
    </Field>
  );
}

export function EmbedInspector({ piece, editor }: InspectorProps) {
  const { labels } = useEditorView();
  const { add } = usePieceActions();
  const has = (part: string) => getPart(piece, part) !== undefined && getPart(piece, part) !== null;
  const missing = Object.keys(PARTS).filter((part) => !has(part));
  const fields = piece.slots.fields.length;

  return (
    <>
      <ColorField piece={piece} part="color" />
      {(missing.length > 0 || fields < 25) && (
        <div className="dmed-field">
          <span className="dmed-label">{labels.addPart}</span>
          <div className="dmed-chips">
            {missing.map((part) => (
              <TextButton
                key={part}
                icon="plus"
                className="dmed-chip"
                onClick={() => {
                  editor.update(piece.key, part, PARTS[part]());
                  const inner = { author: 'author.name', footer: 'footer.text' }[part] ?? part;
                  const isImage = part === 'image' || part === 'thumbnail';
                  editor.select({
                    key: piece.key,
                    part: isImage ? `${part}.url` : inner,
                    isWriting: !isImage && part !== 'timestamp',
                  });
                }}
              >
                {labels.parts[part]}
              </TextButton>
            ))}
            <TextButton
              icon="plus"
              className="dmed-chip"
              disabled={fields >= 25}
              onClick={() => add('field', { parent: piece.key, slot: 'fields', index: fields })}
            >
              {labels.kinds.field}
            </TextButton>
          </div>
        </div>
      )}
      {has('title') && (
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
