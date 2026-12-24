'use client';
import React, { useState, type ReactNode } from 'react';
import type { JsonObject, Piece } from '../core/index.js';
import { useEditorView } from '../context.js';
import { IconButton, problemText, useProblems } from '../controls.js';
import { Icon } from '../icons.js';
import { fill } from '../labels.js';

export const textOf = (value: unknown) => (typeof value === 'string' ? value : '');

/** The same entry with a part changed; `undefined` takes the part out. */
export function withPart(entry: JsonObject, part: string, value: unknown): JsonObject {
  return Object.fromEntries(Object.entries({ ...entry, [part]: value }).filter(([, inner]) => inner !== undefined));
}

type ListEntryProps = {
  /** what it is called while it has no text */
  name: string;
  title: string;
  canGoUp: boolean;
  canGoDown: boolean;
  onRemove: () => void;
  onMove: (step: -1 | 1) => void;
  children: ReactNode;
};

/** One of a list that is kept inside a piece, such as an option of a menu, which opens to be changed. */
export function ListEntry({ name, title, canGoUp, canGoDown, onRemove, onMove, children }: ListEntryProps) {
  const { labels } = useEditorView();
  // one that still has nothing opens by itself, and closes only when asked to
  const [isOpen, setIsOpen] = useState(title === '');
  return (
    <details className="dmed-option" open={isOpen} onToggle={(event) => setIsOpen(event.currentTarget.open)}>
      <summary>
        <Icon name="chevron" />
        <span>{title || name}</span>
      </summary>
      <div className="dmed-option-fields">
        {children}
        <div className="dmed-toolbar-group">
          <IconButton label={labels.moveUp} icon={<Icon name="up" />} disabled={!canGoUp} onClick={() => onMove(-1)} />
          <IconButton
            label={labels.moveDown}
            icon={<Icon name="down" />}
            disabled={!canGoDown}
            onClick={() => onMove(1)}
          />
          <IconButton
            className="dmed-icon-button--danger"
            label={fill(labels.removePart, { name })}
            icon={<Icon name="trash" />}
            onClick={onRemove}
          />
        </div>
      </div>
    </details>
  );
}

type EntryTextProps = {
  piece: Piece;
  /** of the entry in the piece, such as `options.0` */
  path: string;
  part: string;
  label?: string;
  value: unknown;
  isOptional?: boolean;
  onChange: (part: string, value: unknown) => void;
};

export function EntryText({ piece, path, part, label, value, isOptional, onChange }: EntryTextProps) {
  const { labels } = useEditorView();
  const whole = `${path}.${part}`;
  const problems = useProblems(piece, whole);
  return (
    <div className="dmed-field" data-part={whole}>
      <label className="dmed-label">
        {label ?? labels.parts[part]}
        <input
          className="dmed-input"
          type="text"
          autoComplete="off"
          value={textOf(value)}
          aria-invalid={problems.length > 0 || undefined}
          onChange={(event) => onChange(part, isOptional ? event.target.value || undefined : event.target.value)}
        />
      </label>
      {problems.map((problem, i) => (
        <p key={i} className="dmed-note dmed-note--error">
          {problemText(problem, labels.problems)}
        </p>
      ))}
    </div>
  );
}
