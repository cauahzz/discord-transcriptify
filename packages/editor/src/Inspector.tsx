'use client';
import React, { useEffect, useRef, type ComponentType } from 'react';
import { ancestry, findPiece, getPart, getText, isAllowed, type Kind, type Piece } from './core/index.js';
import { elementOf } from './canvas/measure.js';
import { IconButton, TextButton } from './controls.js';
import { useEditorState, useEditorView, type InspectorProps, type Inspectors } from './context.js';
import { Icon, KindIcon } from './icons.js';
import { fill } from './labels.js';
import {
  ButtonInspector,
  ContainerInspector,
  FieldInspector,
  FileInspector,
  GalleryInspector,
  MediaInspector,
  RowInspector,
  SectionInspector,
  SeparatorInspector,
  TextInspector,
  UnknownInspector,
} from './inspectors/basic.js';
import { EmbedInspector } from './inspectors/EmbedInspector.js';
import { SelectInspector } from './inspectors/SelectInspector.js';

/** The panels of the editor, for a page that only wants to change some of them. */
export const defaultInspectors: Inspectors = {
  text: TextInspector,
  container: ContainerInspector,
  row: RowInspector,
  section: SectionInspector,
  thumbnail: MediaInspector,
  media: MediaInspector,
  gallery: GalleryInspector,
  file: FileInspector,
  separator: SeparatorInspector,
  button: ButtonInspector,
  select: SelectInspector,
  embed: EmbedInspector,
  field: FieldInspector,
  unknown: UnknownInspector,
};

/** What a piece is, in a few words of its own. */
function summaryOf(piece: Piece): string {
  for (const part of ['content', 'title', 'label', 'name', 'placeholder', 'description', 'custom_id', 'media.url']) {
    const text = getText(piece, part).trim();
    if (text) return text.length > 40 ? `${text.slice(0, 40)}…` : text;
  }
  return '';
}

/** The whole message as a list, to find what is small or hidden behind something else. */
function Outline({ piece, depth = 0 }: { piece: Piece; depth?: number }) {
  const { editor, nameOf } = useEditorView();
  return (
    <ul className="dmed-outline-list">
      {Object.values(piece.slots)
        .flat()
        .map((inner) => {
          const hasMore = Object.values(inner.slots).some((pieces) => pieces.length > 0);
          return (
            <li key={inner.key}>
              <button
                type="button"
                className="dmed-outline-item"
                style={{ paddingInlineStart: 8 + depth * 14 }}
                onClick={() => editor.select({ key: inner.key })}
              >
                <KindIcon kind={inner.kind} />
                <span>{nameOf(inner)}</span>
                <span className="dmed-outline-summary">{summaryOf(inner)}</span>
              </button>
              {hasMore && <Outline piece={inner} depth={depth + 1} />}
            </li>
          );
        })}
    </ul>
  );
}

function MessagePanel({ root }: { root: Piece }) {
  const { editor, labels } = useEditorView();
  const hasContent = root.kind === 'message' && getPart(root, 'content') !== undefined;
  const canWrite = root.kind === 'message' && !hasContent && isAllowed('content', editor.allow);
  const isEmpty = Object.values(root.slots).every((pieces) => pieces.length === 0);
  return (
    <>
      <p className="dmed-help">{labels.nothingSelected}</p>
      {canWrite && (
        <TextButton
          icon="plus"
          onClick={() => {
            editor.update(root.key, 'content', '');
            editor.select({ key: root.key, part: 'content', isWriting: true });
          }}
        >
          {fill(labels.addPiece, { name: labels.parts.content })}
        </TextButton>
      )}
      {(!isEmpty || hasContent) && (
        <div className="dmed-field">
          <h3 className="dmed-label">{labels.outline}</h3>
          {hasContent && (
            <ul className="dmed-outline-list">
              <li>
                <button
                  type="button"
                  className="dmed-outline-item"
                  onClick={() => editor.select({ key: root.key, part: 'content', isWriting: true })}
                >
                  <KindIcon kind="text" />
                  <span>{labels.parts.content}</span>
                  <span className="dmed-outline-summary">{getText(root, 'content').slice(0, 60)}</span>
                </button>
              </li>
            </ul>
          )}
          <Outline piece={root} />
        </div>
      )}
    </>
  );
}

/** What is selected, and everything about it that is not written in the message. */
export function EditorInspector() {
  const { editor, stage, labels, inspectors, nameOf, isPreview } = useEditorView();
  const { root, selection } = useEditorState();
  const panel = useRef<HTMLElement>(null);
  const piece = selection ? findPiece(root, selection.key) : undefined;
  const isMessage = !piece || piece === root;
  const part = selection?.part;
  const isWriting = selection?.isWriting;

  // someone who chose a part that is changed here finds the cursor in it
  useEffect(() => {
    if (!part || isWriting || isMessage) return;
    const field = panel.current?.querySelector(`[data-part="${part}"]`);
    field?.closest('details')?.setAttribute('open', '');
    // what was just being written is not on its way here
    if (document.activeElement?.closest('.dmed-stage') && !/url$/.test(part)) return;
    field?.querySelector<HTMLElement>('input, textarea')?.focus();
  }, [selection?.key, part, isWriting, isMessage]);

  // where the panel is a sheet over the page, it does not hide what was just chosen
  useEffect(() => {
    if (isMessage || !panel.current || !stage.current) return;
    if (getComputedStyle(panel.current).position !== 'sticky') return;
    const element = elementOf(stage.current, editor.getState().root, selection!.key);
    if (!element) return;
    const box = element.getBoundingClientRect();
    const sheet = panel.current.getBoundingClientRect().top;
    // what is over the piece needs its room too
    const above = box.top - 64;
    const below = box.bottom - sheet + 16;
    if (below > 0) window.scrollBy({ top: Math.min(below, above) });
    else if (above < 0) window.scrollBy({ top: above });
  }, [selection?.key, isMessage]);

  const Inspector: ComponentType<InspectorProps> | undefined =
    piece &&
    ({ ...defaultInspectors, ...inspectors } as Partial<Record<Kind, ComponentType<InspectorProps>>>)[piece.kind];

  return (
    <aside
      ref={panel}
      className={isMessage ? 'dmed-inspector' : 'dmed-inspector dmed-inspector--piece'}
      aria-label={isMessage ? labels.message : nameOf(piece)}
      inert={isPreview || undefined}
    >
      {!isMessage && (
        <nav className="dmed-trail" aria-label={labels.outline}>
          {ancestry(root, piece.key)
            .slice(0, -1)
            .map((around, i) => (
              <React.Fragment key={around.key}>
                {i > 0 && <Icon name="chevron" />}
                <button
                  type="button"
                  className="dmed-trail-step"
                  onClick={() => editor.select(around === root ? null : { key: around.key })}
                >
                  {nameOf(around)}
                </button>
              </React.Fragment>
            ))}
        </nav>
      )}
      <h2 className="dmed-trail-current">
        <KindIcon kind={isMessage ? root.kind : piece.kind} />
        {isMessage ? labels.message : nameOf(piece)}
        {!isMessage && (
          <IconButton
            className="dmed-sheet-close"
            label={labels.close}
            icon={<Icon name="close" />}
            onClick={() => editor.select(null)}
          />
        )}
      </h2>
      <div className="dmed-inspector-body">
        {isMessage ? (
          <MessagePanel root={root} />
        ) : (
          Inspector && <Inspector key={piece.key} piece={piece} editor={editor} />
        )}
      </div>
    </aside>
  );
}
