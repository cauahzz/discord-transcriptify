'use client';
import React, { useState } from 'react';
import {
  countComponents,
  countEmbedText,
  countLayoutText,
  findPiece,
  getText,
  MAX_EMBED_TEXT,
  MAX_LAYOUT_TEXT,
  MAX_PIECES,
  type Kind,
  type Problem,
} from './core/index.js';
import { startWriting } from './actions.js';
import { problemText } from './controls.js';
import { useEditorState, useEditorView } from './context.js';
import { Icon } from './icons.js';
import { fill, wordOf, type EditorLabels } from './labels.js';
import { isWritten } from './parts.js';
import { Popover } from './Popover.js';

function Meter({ text, count, limit }: { text: string; count: number; limit: number }) {
  const { locale } = useEditorView();
  return (
    <span className={count > limit ? 'dmed-meter dmed-meter--over' : 'dmed-meter'}>
      {fill(text, { count: count.toLocaleString(locale), limit: limit.toLocaleString(locale) })}
    </span>
  );
}

/** What a part is called, also for one inside a list, as in "Option 2, Text". */
function partNameOf(labels: EditorLabels, kind: Kind, part: string): string | undefined {
  const count = (index: string) => ({ count: Number(index) + 1 });
  const [option, i, name] = /^options\.(\d+)\.(\w+)$/.exec(part) ?? [];
  if (option) return `${fill(labels.option, count(i))}, ${wordOf(labels.parts, kind, name)}`;
  const [group, j, action, inner] = /^groups\.(\d+)\.(?:components\.(\d+)\.)?(\w+)$/.exec(part) ?? [];
  if (!group) return wordOf(labels.parts, kind, part);
  const names = [fill(labels.group, count(j)), action && fill(labels.action, count(action))];
  return [...names, wordOf(labels.parts, kind, inner)].filter(Boolean).join(', ');
}

/** How much of what Discord takes is used, and what is in the way of sending. */
export function EditorStatus() {
  const { labels, editor, nameOf, isPreview, setIsPreview, openPart } = useEditorView();
  const { root, problems } = useEditorState();
  const [isOpen, setIsOpen] = useState(false);
  const errors = problems.filter(({ level }) => level === 'error');
  const notes = problems.filter(({ level }) => level === 'note');

  const goTo = ({ key, part }: Problem) => {
    const piece = findPiece(root, key);
    if (!piece) return;
    setIsOpen(false);
    if (isPreview) setIsPreview(false);
    if (key === root.key && !part) editor.select(null);
    else if (isWritten(piece.kind, part)) startWriting(editor, piece, part);
    else if (part) openPart(key, part);
    else editor.select({ key });
  };

  const list = (items: readonly Problem[]) =>
    items.map((problem, i) => {
      const piece = findPiece(root, problem.key);
      const partName = piece && problem.part && partNameOf(labels, piece.kind, problem.part);
      return (
        <button key={i} type="button" className="dmed-problem" onClick={() => goTo(problem)}>
          <strong>{[piece && nameOf(piece), partName].filter(Boolean).join(' · ')}</strong>
          <span>{problemText(problem, labels.problems)}</span>
        </button>
      );
    });

  return (
    <div className="dmed-status">
      {root.kind === 'layout' ? (
        <>
          <Meter text={labels.pieces} count={countComponents(root)} limit={MAX_PIECES} />
          <Meter text={labels.characters} count={countLayoutText(root)} limit={MAX_LAYOUT_TEXT} />
        </>
      ) : (
        <>
          <Meter
            text={`${labels.parts.content}: ${labels.characters}`}
            count={getText(root, 'content').length}
            limit={2000}
          />
          <Meter
            text={`${labels.parts.embeds}: ${labels.characters}`}
            count={countEmbedText(root)}
            limit={MAX_EMBED_TEXT}
          />
        </>
      )}
      <span className="dmed-toolbar-space" />
      {problems.length === 0 ? (
        <span className="dmed-ready">
          <Icon name="check" />
          {labels.noProblems}
        </span>
      ) : (
        <span className="dmed-problems">
          <button
            type="button"
            className={errors.length > 0 ? 'dmed-problem-count dmed-problem-count--error' : 'dmed-problem-count'}
            aria-expanded={isOpen}
            onClick={() => setIsOpen(!isOpen)}
          >
            <Icon name={errors.length > 0 ? 'warning' : 'check'} />
            {errors.length > 0 ? fill(labels.problemCount, { count: errors.length }) : labels.noProblems}
          </button>
          {isOpen && (
            <Popover
              label={fill(labels.problemCount, { count: errors.length })}
              className="dmed-problem-list"
              onClose={() => setIsOpen(false)}
            >
              {list(errors)}
              {notes.length > 0 && <p className="dmed-list-title">{labels.notes}</p>}
              {list(notes)}
            </Popover>
          )}
        </span>
      )}
    </div>
  );
}
