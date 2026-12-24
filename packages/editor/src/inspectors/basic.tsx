'use client';
import React from 'react';
import {
  BUTTON_STYLES,
  canPlace,
  getPart,
  getText,
  isAllowed,
  newPiece,
  newPieceFor,
  THUMBNAIL_SIZES,
  type Piece,
} from '../core/index.js';
import { freeId } from '../core/operations.js';
import { usePieceActions } from '../actions.js';
import { useEditorState, useEditorView, type InspectorProps } from '../context.js';
import { Choices, ColorField, Field, Switch, SwitchField, TextButton, TextField } from '../controls.js';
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
  const end = { parent: piece.key, slot: 'components', index: piece.slots.components.length };
  const kinds = root.kind === 'layout' ? (['button', 'overflowMenu'] as const) : (['button'] as const);
  return (
    <>
      {kinds
        .filter((kind) => isAllowed(kind, editor.allow))
        .map((kind) => (
          <TextButton
            key={kind}
            icon="plus"
            disabled={canPlace(root, newPiece(kind), end, editor.allow) !== null}
            onClick={() => add(kind, end)}
          >
            {fill(labels.addPiece, { name: labels.kinds[kind] })}
          </TextButton>
        ))}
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

const SIZES = ['small', 'medium', 'large'] as const;
type Size = (typeof SIZES)[number];

/** Discord has one number for the size and for whether it shrinks, which are two choices. */
function readSize(value: unknown): { size: Size; isResponsive: boolean } {
  const size =
    value === THUMBNAIL_SIZES.small
      ? 'small'
      : value === THUMBNAIL_SIZES.medium || value === THUMBNAIL_SIZES.mediumResponsive
        ? 'medium'
        : 'large';
  return {
    size,
    isResponsive: size !== 'small' && value !== THUMBNAIL_SIZES.medium && value !== THUMBNAIL_SIZES.large,
  };
}

function writeSize(size: Size, isResponsive: boolean): number | undefined {
  if (size === 'small') return THUMBNAIL_SIZES.small;
  if (size === 'medium') return isResponsive ? THUMBNAIL_SIZES.mediumResponsive : THUMBNAIL_SIZES.medium;
  // the one Discord takes when the JSON does not say
  return isResponsive ? undefined : THUMBNAIL_SIZES.large;
}

export function ThumbnailInspector({ piece, editor }: InspectorProps) {
  const { labels } = useEditorView();
  const { size, isResponsive } = readSize(getPart(piece, 'size'));
  const change = (next: Size, shrinks: boolean) => editor.update(piece.key, 'size', writeSize(next, shrinks));
  return (
    <>
      <MediaInspector piece={piece} editor={editor} />
      <div data-part="size">
        <Choices
          label={labels.parts.size}
          value={size}
          choices={SIZES.map((name) => ({ value: name, label: labels[name] }))}
          onChange={(next) => change(next, size === 'small' || isResponsive)}
        />
      </div>
      {size !== 'small' && (
        <Switch label={labels.isResponsive} isOn={isResponsive} onChange={(isOn) => change(size, isOn)} />
      )}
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

export function CollapsibleInspector({ piece }: InspectorProps) {
  const { editor, labels } = useEditorView();
  const { root } = useEditorState();
  const { add } = usePieceActions();
  const { items } = piece.slots;
  const end = { parent: piece.key, slot: 'items', index: items.length };
  return (
    <>
      {items.map((item, i) => (
        <TextField key={item.key} piece={item} part="label" label={`${labels.kinds.collapsibleItem} ${i + 1}`} />
      ))}
      <TextButton
        icon="plus"
        disabled={canPlace(root, newPieceFor(root, 'collapsibleItem', editor.allow), end, editor.allow) !== null}
        onClick={() => add('collapsibleItem', end)}
      >
        {labels.addItem}
      </TextButton>
    </>
  );
}

export function CollapsibleItemInspector({ piece }: InspectorProps) {
  return (
    <>
      <TextField piece={piece} part="label" />
      <TextField piece={piece} part="description" isOptional />
      <SwitchField piece={piece} part="expanded" />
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
      if (isClickable && !getText(piece, 'custom_id')) editor.update(piece.key, 'custom_id', freeId(root, 'button'));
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
