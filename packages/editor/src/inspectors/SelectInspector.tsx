'use client';
import React, { useRef } from 'react';
import { COMPONENT_TYPES, getPart, OPTION_LIMITS, optionsOf, type JsonObject } from '../core/index.js';
import { createKey } from '../core/document.js';
import { useEditorView, type InspectorProps } from '../context.js';
import {
  Choices,
  NumberField,
  problemText,
  Switch,
  SwitchField,
  TextButton,
  TextField,
  useProblems,
} from '../controls.js';
import { fill } from '../labels.js';
import { EntryText, ListEntry, textOf, withPart } from './ListEntry.js';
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

function OptionFields({ piece, option, index, isLast, onChange, onRemove, onMove }: OptionFieldsProps) {
  const { labels } = useEditorView();
  const path = `options.${index}`;
  const type = (part: string, value: unknown) => onChange(withPart(option, part, value), part);
  return (
    <ListEntry
      name={fill(labels.option, { count: index + 1 })}
      title={textOf(option.label)}
      canGoUp={index > 0}
      canGoDown={!isLast}
      onRemove={onRemove}
      onMove={onMove}
    >
      <EntryText piece={piece} path={path} part="label" value={option.label} onChange={type} />
      <EntryText piece={piece} path={path} part="value" value={option.value} onChange={type} />
      <EntryText piece={piece} path={path} part="description" value={option.description} onChange={type} isOptional />
      <EntryText
        piece={piece}
        path={path}
        part="emoji"
        value={writeEmoji(option.emoji)}
        onChange={(part, value) => type(part, readEmoji(textOf(value)))}
      />
      <Switch
        label={labels.isDefault}
        isOn={option.default === true}
        onChange={(isOn) => onChange(withPart(option, 'default', isOn || undefined))}
      />
    </ListEntry>
  );
}
