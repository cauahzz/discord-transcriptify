'use client';
import React from 'react';
import {
  BUTTON_STYLES,
  getPart,
  getText,
  newPiece,
  newPieceFor,
  placesFor,
  swapPiece,
  type Piece,
} from '../core/index.js';
import { usePieceActions } from '../actions.js';
import { useEditorState, useEditorView, type InspectorProps } from '../context.js';
import { Choices, ColorField, Field, SwitchField, TextButton, TextField } from '../controls.js';
import { fill } from '../labels.js';

/** For a piece whose text is all there is to it. */
export function TextInspector({ piece }: InspectorProps) {
  const { labels } = useEditorView();
  return (
    <>
      <p className="dmed-help">{labels.writeInMessage}</p>
      <TextField piece={piece} part="content" isLong />
    </>
  );
}

export function ContainerInspector({ piece }: InspectorProps) {
  return (
    <>
      <ColorField piece={piece} part="accent_color" />
      <SwitchField piece={piece} part="spoiler" />
    </>
  );
}

export function RowInspector({ piece }: InspectorProps) {
  const { editor, labels } = useEditorView();
  const { root } = useEditorState();
  const { add } = usePieceActions();
  const room = placesFor(root, newPiece('button'), editor.allow).find(({ parent }) => parent === piece.key);
  const end = { parent: piece.key, slot: 'components', index: piece.slots.components.length };
  return (
    <TextButton icon="plus" disabled={!room} onClick={() => add('button', end)}>
      {fill(labels.addPiece, { name: labels.kinds.button })}
    </TextButton>
  );
}

export function SectionInspector({ piece }: InspectorProps) {
  const { editor, labels } = useEditorView();
  const { root } = useEditorState();
  const accessory = piece.slots.accessory[0];
  if (!accessory) return null;
  const kind = accessory.kind === 'button' ? 'button' : 'thumbnail';
  const isDisabled = (next: 'button' | 'thumbnail') =>
    next !== kind && !swapPiece(root, accessory.key, newPieceFor(root, next, editor.allow), editor.allow).ok;
  return (
    <>
      <Choices
        label={labels.accessory}
        value={kind}
        choices={[
          { value: 'thumbnail', label: labels.kinds.thumbnail, isDisabled: isDisabled('thumbnail') },
          { value: 'button', label: labels.kinds.button, isDisabled: isDisabled('button') },
        ]}
        onChange={(next) => {
          editor.batch(() => {
            editor.swap(accessory.key, next);
            editor.select({ key: piece.key });
          });
        }}
      />
      {kind === 'button' ? (
        <ButtonInspector piece={accessory} editor={editor} />
      ) : (
        <MediaInspector piece={accessory} editor={editor} />
      )}
    </>
  );
}

export function MediaInspector({ piece }: InspectorProps) {
  const { labels } = useEditorView();
  return (
    <>
      <TextField piece={piece} part="media.url" type="url" />
      <TextField piece={piece} part="description" label={labels.parts.alt} isLong isOptional />
      <SwitchField piece={piece} part="spoiler" />
    </>
  );
}

export function GalleryInspector({ piece }: InspectorProps) {
  const { labels } = useEditorView();
  const { add } = usePieceActions();
  const { items } = piece.slots;
  return (
    <>
      {items.map((item, i) => (
        <TextField key={item.key} piece={item} part="media.url" type="url" label={`${labels.kinds.media} ${i + 1}`} />
      ))}
      <TextButton
        icon="plus"
        disabled={items.length >= 10}
        onClick={() => add('media', { parent: piece.key, slot: 'items', index: items.length })}
      >
        {labels.blanks.image}
      </TextButton>
    </>
  );
}

const FILE_SCHEME = 'attachment://';

export function FileInspector({ piece }: InspectorProps) {
  const { editor, labels } = useEditorView();
  const url = getText(piece, 'file.url');
  return (
    <>
      <Field piece={piece} part="file.url" help={labels.fileHelp}>
        {(ids) => (
          <input
            className="dmed-input"
            type="text"
            autoComplete="off"
            spellCheck={false}
            placeholder="report.pdf"
            value={url.startsWith(FILE_SCHEME) ? url.slice(FILE_SCHEME.length) : url}
            // Discord writes a name without spaces
            onChange={(event) =>
              editor.update(piece.key, 'file.url', FILE_SCHEME + event.target.value.replace(/\s+/g, '_'), 'file.url')
            }
            {...ids}
          />
        )}
      </Field>
      <SwitchField piece={piece} part="spoiler" />
    </>
  );
}

export function SeparatorInspector({ piece, editor }: InspectorProps) {
  const { labels } = useEditorView();
  return (
    <>
      <SwitchField piece={piece} part="divider" isOnByDefault />
      <Choices
        label={labels.parts.spacing}
        value={getPart(piece, 'spacing') === 2 ? 2 : 1}
        choices={[
          { value: 1, label: labels.small },
          { value: 2, label: labels.large },
        ]}
        onChange={(spacing) => editor.update(piece.key, 'spacing', spacing)}
      />
    </>
  );
}

const CUSTOM_EMOJI = /^<(a?):(\w+):(\d+)>$/;

export function writeEmoji(emoji: unknown): string {
  if (typeof emoji !== 'object' || emoji === null) return '';
  const { id, name, animated } = emoji as { id?: string | null; name?: string | null; animated?: boolean };
  if (!id) return name ?? '';
  return `<${animated ? 'a' : ''}:${name ?? '_'}:${id}>`;
}

export function readEmoji(text: string): object | undefined {
  const value = text.trim();
  if (value === '') return undefined;
  const [isCustom, animated, name, id] = CUSTOM_EMOJI.exec(value) ?? [];
  if (!isCustom) return { name: value };
  return { id, name, ...(animated ? { animated: true } : {}) };
}

export function EmojiField({ piece }: { piece: Piece }) {
  const { editor, labels } = useEditorView();
  return (
    <Field piece={piece} part="emoji" help={labels.emojiHelp}>
      {(ids) => (
        <input
          className="dmed-input"
          type="text"
          autoComplete="off"
          spellCheck={false}
          value={writeEmoji(getPart(piece, 'emoji'))}
          onChange={(event) => editor.update(piece.key, 'emoji', readEmoji(event.target.value), 'emoji')}
          {...ids}
        />
      )}
    </Field>
  );
}

const STYLE_NAMES = Object.keys(BUTTON_STYLES) as (keyof typeof BUTTON_STYLES)[];

export function ButtonInspector({ piece, editor }: InspectorProps) {
  const { labels } = useEditorView();
  const { root } = useEditorState();
  const style = Number(getPart(piece, 'style'));
  const change = (next: number) =>
    editor.batch(() => {
      editor.update(piece.key, 'style', next);
      // what the new style asks for, if it was never written; what the old one had stays, in case someone goes back
      const isClickable = next !== BUTTON_STYLES.link && next !== BUTTON_STYLES.premium;
      if (isClickable && !getText(piece, 'custom_id')) editor.update(piece.key, 'custom_id', freeId(root));
    });
  return (
    <>
      <Choices
        label={labels.style}
        value={style}
        choices={STYLE_NAMES.map((name) => ({
          value: BUTTON_STYLES[name],
          label: labels.styles[name],
          className: `dmed-choice--${name}`,
        }))}
        onChange={change}
      />
      {style === BUTTON_STYLES.premium ? (
        <TextField piece={piece} part="sku_id" />
      ) : (
        <>
          <TextField piece={piece} part="label" />
          <EmojiField piece={piece} />
          {style === BUTTON_STYLES.link ? (
            <TextField piece={piece} part="url" type="url" />
          ) : (
            <TextField piece={piece} part="custom_id" />
          )}
        </>
      )}
      <SwitchField piece={piece} part="disabled" />
    </>
  );
}

function freeId(root: Piece): string {
  let number = 1;
  const isTaken = (piece: Piece, id: string): boolean =>
    getText(piece, 'custom_id') === id || Object.values(piece.slots).some((list) => list.some((p) => isTaken(p, id)));
  while (isTaken(root, `button_${number}`)) number++;
  return `button_${number}`;
}

export function UnknownInspector({ piece }: InspectorProps) {
  const { labels } = useEditorView();
  return (
    <>
      <p className="dmed-help">{labels.problems.unknownPiece}</p>
      <pre className="dmed-json">{JSON.stringify(piece.data, null, 2)}</pre>
    </>
  );
}

export function FieldInspector({ piece }: InspectorProps) {
  return (
    <>
      <TextField piece={piece} part="name" />
      <TextField piece={piece} part="value" isLong />
      <SwitchField piece={piece} part="inline" />
    </>
  );
}
