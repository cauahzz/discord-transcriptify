'use client';
import React, { useId, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { getPart, getText, TEXT_LIMITS, type Piece, type Problem } from './core/index.js';
import { useEditorState, useEditorView } from './context.js';
import { useDraft } from './hooks.js';
import { Icon, type IconName } from './icons.js';
import { fill, wordOf } from './labels.js';

type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { label: string; icon: ReactNode };

/** A button that is only a picture, with its name for who points at it and who does not see it. */
export function IconButton({ label, icon, className, ...props }: IconButtonProps) {
  return (
    <button
      type="button"
      className={className ? `dmed-icon-button ${className}` : 'dmed-icon-button'}
      title={label}
      aria-label={label}
      {...props}
    >
      {icon}
    </button>
  );
}

export function problemText(problem: Problem, texts: Record<Problem['code'], string>): string {
  return fill(texts[problem.code], { limit: problem.limit, count: problem.count });
}

/** The problems of one part of a piece, for the field that changes it. */
export function useProblems(piece: Piece, part: string): readonly Problem[] {
  const { problems } = useEditorState();
  return problems.filter((problem) => problem.key === piece.key && problem.part === part);
}

type FieldProps = {
  piece: Piece;
  part: string;
  label?: string;
  help?: string;
  children: (ids: { id: string; 'aria-describedby'?: string; 'aria-invalid'?: boolean }) => ReactNode;
};

/** A label, what is wrong under it, and whatever changes the value in between. */
export function Field({ piece, part, label, help, children }: FieldProps) {
  const { labels } = useEditorView();
  const problems = useProblems(piece, part);
  const id = useId();
  const notes = problems.map((problem) => ({ level: problem.level, text: problemText(problem, labels.problems) }));
  const hasNote = notes.length > 0 || help !== undefined;
  return (
    <div className="dmed-field" data-part={part}>
      <label className="dmed-label" htmlFor={id}>
        {label ?? wordOf(labels.parts, piece.kind, part) ?? part}
      </label>
      {children({
        id,
        'aria-describedby': hasNote ? `${id}-note` : undefined,
        'aria-invalid': notes.some(({ level }) => level === 'error') || undefined,
      })}
      {hasNote && (
        <div className="dmed-notes" id={`${id}-note`}>
          {notes.map(({ level, text }, i) => (
            <p key={i} className={level === 'error' ? 'dmed-note dmed-note--error' : 'dmed-note'}>
              {text}
            </p>
          ))}
          {notes.length === 0 && <p className="dmed-note">{help}</p>}
        </div>
      )}
    </div>
  );
}

type PartFieldProps = {
  piece: Piece;
  part: string;
  label?: string;
  help?: string;
  placeholder?: string;
  isLong?: boolean;
  type?: 'text' | 'url';
  /** takes the part out of the JSON when nothing is left in it */
  isOptional?: boolean;
};

export function TextField({
  piece,
  part,
  label,
  help,
  placeholder,
  isLong,
  type = 'text',
  isOptional,
}: PartFieldProps) {
  const { editor } = useEditorView();
  const limit = TEXT_LIMITS[piece.kind]?.[part];
  const value = getText(piece, part);
  const change = (next: string) => editor.update(piece.key, part, next === '' && isOptional ? undefined : next, part);
  return (
    <Field piece={piece} part={part} label={label} help={help}>
      {(ids) => (
        <div className="dmed-input-box">
          {isLong ? (
            <textarea
              className="dmed-input"
              rows={3}
              value={value}
              placeholder={placeholder}
              onChange={(event) => change(event.target.value)}
              {...ids}
            />
          ) : (
            <input
              className="dmed-input"
              type="text"
              inputMode={type === 'url' ? 'url' : undefined}
              autoComplete="off"
              spellCheck={type === 'url' ? false : undefined}
              value={value}
              placeholder={placeholder ?? (type === 'url' ? 'https://' : undefined)}
              onChange={(event) => change(event.target.value)}
              {...ids}
            />
          )}
          {limit !== undefined && value.length > limit * 0.8 && (
            <span className={value.length > limit ? 'dmed-count dmed-count--over' : 'dmed-count'}>
              {limit - value.length}
            </span>
          )}
        </div>
      )}
    </Field>
  );
}

export function NumberField({ piece, part, min, max }: { piece: Piece; part: string; min: number; max: number }) {
  const { editor } = useEditorView();
  const value = String(Number(getPart(piece, part) ?? 1));
  const draft = useDraft(value, (text) => {
    // nothing yet, for someone who is about to write another
    if (text.trim() === '' || Number.isNaN(Number(text))) return value;
    const next = Math.round(Number(text));
    editor.update(piece.key, part, next, part);
    return String(next);
  });
  return (
    <Field piece={piece} part={part}>
      {(ids) => (
        <input
          className="dmed-input"
          type="number"
          min={min}
          max={max}
          value={draft.text}
          onChange={(event) => draft.write(event.target.value)}
          onBlur={draft.end}
          {...ids}
        />
      )}
    </Field>
  );
}

type SwitchProps = { label: string; isOn: boolean; onChange: (isOn: boolean) => void; part?: string };

export function Switch({ label, isOn, onChange, part }: SwitchProps) {
  return (
    <label className="dmed-switch" data-part={part}>
      <span>{label}</span>
      <input
        type="checkbox"
        role="switch"
        checked={isOn}
        onChange={(event) => onChange(event.target.checked)}
        className="dmed-switch-input"
      />
      <span className="dmed-switch-track" aria-hidden="true" />
    </label>
  );
}

/** Something of the piece that is on or off. `isOnByDefault` is what Discord takes when the JSON does not say. */
export function SwitchField({
  piece,
  part,
  isOnByDefault = false,
}: {
  piece: Piece;
  part: string;
  isOnByDefault?: boolean;
}) {
  const { editor, labels } = useEditorView();
  const value = getPart(piece, part);
  return (
    <Switch
      label={labels.parts[part] ?? part}
      part={part}
      isOn={typeof value === 'boolean' ? value : isOnByDefault}
      onChange={(isOn) => editor.update(piece.key, part, isOn === isOnByDefault && !isOnByDefault ? undefined : isOn)}
    />
  );
}

export type Choice<T> = { value: T; label: string; icon?: ReactNode; className?: string; isDisabled?: boolean };

type ChoicesProps<T> = {
  label: string;
  value: T;
  choices: Choice<T>[];
  onChange: (value: T) => void;
  hasLabel?: boolean;
};

/** One of a few, all of them in sight. */
export function Choices<T extends string | number>({
  label,
  value,
  choices,
  onChange,
  hasLabel = true,
}: ChoicesProps<T>) {
  const name = useId();
  return (
    <fieldset className="dmed-field dmed-choices">
      <legend className={hasLabel ? 'dmed-label' : 'dmed-hidden'}>{label}</legend>
      <div className="dmed-choice-list">
        {choices.map((choice) => (
          <label key={choice.value} className={`dmed-choice ${choice.className ?? ''}`}>
            <input
              type="radio"
              name={name}
              className="dmed-hidden"
              checked={choice.value === value}
              disabled={choice.isDisabled}
              onChange={() => onChange(choice.value)}
            />
            <span className="dmed-choice-face">
              {choice.icon}
              {choice.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** The color of a piece, as the number the API has it in. */
export function ColorField({ piece, part }: { piece: Piece; part: string }) {
  const { editor, labels } = useEditorView();
  const value = getPart(piece, part);
  const hasColor = typeof value === 'number' && Number.isFinite(value);
  const hex = hasColor ? toHex(value) : '';
  const change = (text: string) => {
    const color = /^#?([0-9a-f]{6})$/i.exec(text.trim());
    const next = color ? parseInt(color[1], 16) : undefined;
    // what is typed stays while it is not a color yet
    if (next === undefined && text.trim() !== '') return hex;
    editor.update(piece.key, part, next, part);
    return next === undefined ? '' : toHex(next);
  };
  const draft = useDraft(hex, change);
  return (
    <Field piece={piece} part={part}>
      {(ids) => (
        <div className="dmed-color">
          <input
            type="color"
            className="dmed-color-well"
            aria-label={labels.parts[part]}
            value={hex || '#5865f2'}
            data-empty={!hasColor || undefined}
            onChange={(event) => change(event.target.value)}
          />
          <input
            type="text"
            className="dmed-input"
            spellCheck={false}
            autoComplete="off"
            placeholder={labels.noColor}
            value={draft.text}
            onChange={(event) => draft.write(event.target.value)}
            onBlur={draft.end}
            {...ids}
          />
          {hasColor && (
            <IconButton
              label={fill(labels.removePart, { name: labels.parts[part] })}
              icon={<Icon name="close" />}
              onClick={() => editor.update(piece.key, part, undefined)}
            />
          )}
        </div>
      )}
    </Field>
  );
}

const toHex = (color: number) => `#${(color & 0xffffff).toString(16).padStart(6, '0')}`;

export function TextButton({
  icon,
  children,
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { icon?: IconName }) {
  return (
    <button type="button" className={className ? `dmed-button ${className}` : 'dmed-button'} {...props}>
      {icon && <Icon name={icon} />}
      {children}
    </button>
  );
}
