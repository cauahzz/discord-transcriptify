'use client';
import React, { useRef, useState } from 'react';
import { COMPONENT_TYPES, getPart, OPTION_LIMITS, optionsOf, type JsonObject } from '../core/index.js';
import { createKey } from '../core/document.js';
import { useEditorView, type InspectorProps } from '../context.js';
import {
  Choices,
  IconButton,
  NumberField,
  Switch,
  SwitchField,
  TextButton,
  TextField,
  useProblems,
} from '../controls.js';
import { Icon } from '../icons.js';
import { fill } from '../labels.js';
import { problemText } from '../controls.js';
import { readEmoji, writeEmoji } from './basic.js';

const TYPES = {
  string: COMPONENT_TYPES.stringSelect,
  user: COMPONENT_TYPES.userSelect,
  role: COMPONENT_TYPES.roleSelect,
  mentionable: COMPONENT_TYPES.mentionableSelect,
  channel: COMPONENT_TYPES.channelSelect,
} as const;

export function SelectInspector({ piece, editor }: InspectorProps) {
  const { labels } = useEditorView();
  const type = Number(getPart(piece, 'type'));
  const options = optionsOf(piece);
  const isOwnList = type === TYPES.string;
  const save = (next: JsonObject[], group?: string) => editor.update(piece.key, 'options', next, group);
  // an option has no name of its own, and one that is open stays so when it changes places
  const keys = useRef<string[]>([]);
  while (keys.current.length < options.length) keys.current.push(createKey());
  keys.current.length = options.length;
  const problems = useProblems(piece, 'options');

  const changeType = (next: number) =>
    editor.batch(() => {
      editor.update(piece.key, 'type', next);
      // each kind of menu has parts of its own, and Discord refuses those of another
      editor.update(piece.key, 'default_values', undefined);
      if (next !== TYPES.channel) editor.update(piece.key, 'channel_types', undefined);
      if (next === TYPES.string && options.length === 0) save([newOption([])]);
      if (next !== TYPES.string) editor.update(piece.key, 'options', undefined);
    });

  return (
    <>
      <Choices
        label={labels.menuType}
        value={type}
        choices={(Object.keys(TYPES) as (keyof typeof TYPES)[]).map((name) => ({
          value: TYPES[name] as number,
          label: labels.menuTypes[name],
        }))}
        onChange={changeType}
      />
      <TextField piece={piece} part="placeholder" isOptional />
      <TextField piece={piece} part="custom_id" />
      {isOwnList && (
        <div className="dmed-options" data-part="options">
          <h3 className="dmed-label">{labels.options}</h3>
          {options.map((option, i) => (
            <OptionFields
              key={keys.current[i]}
              piece={piece}
              option={option}
              index={i}
              onChange={(next, group) =>
                save(
                  options.map((old, j) => (j === i ? next : old)),
                  group && `options.${i}.${group}`
                )
              }
              onRemove={() => {
                keys.current.splice(i, 1);
                save(options.filter((_, j) => j !== i));
              }}
              onMove={(step) => {
                const next = [...options];
                for (const list of [next, keys.current] as unknown[][])
                  [list[i], list[i + step]] = [list[i + step], list[i]];
                save(next);
              }}
              isLast={i === options.length - 1}
            />
          ))}
          {problems.map((problem, i) => (
            <p key={i} className="dmed-note dmed-note--error">
              {problemText(problem, labels.problems)}
            </p>
          ))}
          <TextButton
            icon="plus"
            disabled={options.length >= OPTION_LIMITS.count}
            onClick={() => save([...options, newOption(options)])}
          >
            {labels.addOption}
          </TextButton>
        </div>
      )}
      <div className="dmed-pair">
        <NumberField piece={piece} part="min_values" min={0} max={OPTION_LIMITS.count} />
        <NumberField piece={piece} part="max_values" min={1} max={OPTION_LIMITS.count} />
      </div>
      <SwitchField piece={piece} part="disabled" />
    </>
  );
}

function newOption(options: JsonObject[]): JsonObject {
  const values = new Set(options.map(({ value }) => value));
  let number = options.length + 1;
  while (values.has(`option_${number}`)) number++;
  return { label: '', value: `option_${number}` };
}

type OptionFieldsProps = {
  piece: InspectorProps['piece'];
  option: JsonObject;
  index: number;
  isLast: boolean;
  /** @param group - of the text that is being typed */
  onChange: (option: JsonObject, group?: string) => void;
  onRemove: () => void;
  onMove: (step: -1 | 1) => void;
};

const textOf = (value: unknown) => (typeof value === 'string' ? value : '');

function OptionFields({ piece, option, index, isLast, onChange, onRemove, onMove }: OptionFieldsProps) {
  const { labels } = useEditorView();
  const name = fill(labels.option, { count: index + 1 });
  // one that still has nothing opens by itself, and closes only when asked to
  const [isOpen, setIsOpen] = useState(textOf(option.label) === '');
  const change = (part: string, value: unknown, group?: string) =>
    onChange(
      Object.fromEntries(Object.entries({ ...option, [part]: value }).filter(([, inner]) => inner !== undefined)),
      group
    );
  const type = (part: string, value: unknown) => change(part, value, part);
  return (
    <details className="dmed-option" open={isOpen} onToggle={(event) => setIsOpen(event.currentTarget.open)}>
      <summary>
        <Icon name="chevron" />
        <span>{textOf(option.label) || name}</span>
      </summary>
      <div className="dmed-option-fields">
        <OptionText piece={piece} index={index} part="label" value={option.label} onChange={type} />
        <OptionText piece={piece} index={index} part="value" value={option.value} onChange={type} />
        <OptionText
          piece={piece}
          index={index}
          part="description"
          value={option.description}
          onChange={type}
          isOptional
        />
        <OptionText
          piece={piece}
          index={index}
          part="emoji"
          value={writeEmoji(option.emoji)}
          onChange={(part, value) => type(part, readEmoji(textOf(value)))}
        />
        <Switch
          label={labels.isDefault}
          isOn={option.default === true}
          onChange={(isOn) => change('default', isOn || undefined)}
        />
        <div className="dmed-toolbar-group">
          <IconButton
            label={labels.moveUp}
            icon={<Icon name="up" />}
            disabled={index === 0}
            onClick={() => onMove(-1)}
          />
          <IconButton label={labels.moveDown} icon={<Icon name="down" />} disabled={isLast} onClick={() => onMove(1)} />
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

type OptionTextProps = {
  piece: InspectorProps['piece'];
  index: number;
  part: string;
  value: unknown;
  isOptional?: boolean;
  onChange: (part: string, value: unknown) => void;
};

function OptionText({ piece, index, part, value, isOptional, onChange }: OptionTextProps) {
  const { labels } = useEditorView();
  const path = `options.${index}.${part}`;
  const problems = useProblems(piece, path);
  return (
    <div className="dmed-field" data-part={path}>
      <label className="dmed-label">
        {labels.parts[part]}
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
