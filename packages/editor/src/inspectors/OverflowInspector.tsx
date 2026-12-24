'use client';
import React, { useRef } from 'react';
import {
  ACTION_LIMITS,
  ACTION_STYLES,
  countComponents,
  groupsOf,
  MAX_PIECES,
  newAction,
  type JsonObject,
  type MenuGroup,
  type Piece,
} from '../core/index.js';
import { createKey } from '../core/document.js';
import { freeId } from '../core/operations.js';
import { useEditorState, useEditorView, type InspectorProps } from '../context.js';
import { Choices, IconButton, problemText, Switch, TextButton, useProblems } from '../controls.js';
import { Icon } from '../icons.js';
import { fill } from '../labels.js';
import { readEmoji, writeEmoji } from './basic.js';
import { EntryText, ListEntry, textOf, withPart } from './ListEntry.js';

type Group = { key: string; data: MenuGroup; actions: { key: string; data: JsonObject }[] };

/** The groups of a menu with a key for each thing in them, so that one that is open stays so when it changes places. */
function useGroups({ piece, editor }: InspectorProps) {
  const keys = useRef<{ key: string; actions: string[] }[]>([]);
  const groups = groupsOf(piece).map((data, i): Group => {
    const known = keys.current[i];
    return {
      key: known?.key ?? createKey(),
      data,
      actions: data.components.map((action, j) => ({ key: known?.actions[j] ?? createKey(), data: action })),
    };
  });
  const remember = (next: Group[]) => {
    keys.current = next.map(({ key, actions }) => ({ key, actions: actions.map((action) => action.key) }));
  };
  remember(groups);

  /** @param typing - the path of the text that is being typed */
  const save = (next: Group[], typing?: string) => {
    remember(next);
    const written = next.map(({ data, actions }) => ({ ...data, components: actions.map((action) => action.data) }));
    editor.update(piece.key, 'groups', written, typing);
  };
  return { groups, save };
}

export function OverflowInspector({ piece, editor }: InspectorProps) {
  const { labels } = useEditorView();
  const { root } = useEditorState();
  const { groups, save } = useGroups({ piece, editor });
  const problems = useProblems(piece, 'groups');
  const total = groups.reduce((sum, { actions }) => sum + actions.length, 0);
  const isFull = total >= ACTION_LIMITS.count || countComponents(root) >= MAX_PIECES;

  const change = (index: number, next: Partial<Group>, typing?: string) =>
    save(
      groups.map((group, i) => (i === index ? { ...group, ...next } : group)),
      typing
    );
  const newEntry = () => ({ key: createKey(), data: newAction(freeId(root, 'action')) });
  /** past the end of a group, an action goes on to the next one */
  const move = (from: number, index: number, step: -1 | 1) => {
    const next = groups.map((group) => ({ ...group, actions: [...group.actions] }));
    const [action] = next[from].actions.splice(index, 1);
    const isInside = index + step >= 0 && index + step < groups[from].actions.length;
    const to = next[isInside ? from : from + step].actions;
    to.splice(isInside ? index + step : step > 0 ? 0 : to.length, 0, action);
    save(next);
  };

  return (
    <div className="dmed-options" data-part="groups">
      {groups.flatMap((group, i) => {
        const path = `groups.${i}`;
        const name = fill(labels.group, { count: i + 1 });
        return [
          groups.length > 1 && (
            <div key={`${group.key} head`} className="dmed-group-head">
              <h3>{name}</h3>
              <IconButton
                label={fill(labels.removePart, { name })}
                icon={<Icon name="trash" />}
                onClick={() => save(groups.filter((_, j) => j !== i))}
              />
            </div>
          ),
          <EntryText
            key={group.key}
            piece={piece}
            path={path}
            part="label"
            label={labels.groupLabel}
            value={group.data.label}
            onChange={(part, value) =>
              change(i, { data: withPart(group.data, part, value) as MenuGroup }, `${path}.${part}`)
            }
            isOptional
          />,
          ...group.actions.map((action, j) => (
            <ActionFields
              key={action.key}
              piece={piece}
              action={action.data}
              path={`${path}.components.${j}`}
              name={fill(labels.action, { count: j + 1 })}
              canGoUp={i + j > 0}
              canGoDown={i < groups.length - 1 || j < group.actions.length - 1}
              onChange={(data, typing) =>
                change(i, { actions: group.actions.map((old, k) => (k === j ? { ...old, data } : old)) }, typing)
              }
              onRemove={() => change(i, { actions: group.actions.filter((_, k) => k !== j) })}
              onMove={(step) => move(i, j, step)}
            />
          )),
          <TextButton
            key={`${group.key} add`}
            icon="plus"
            disabled={isFull}
            onClick={() => change(i, { actions: [...group.actions, newEntry()] })}
          >
            {labels.addAction}
          </TextButton>,
        ];
      })}
      {problems.map((problem, i) => (
        <p key={`problem ${i}`} className="dmed-note dmed-note--error">
          {problemText(problem, labels.problems)}
        </p>
      ))}
      <TextButton
        key="add"
        icon="plus"
        disabled={isFull}
        onClick={() => save([...groups, { key: createKey(), data: { components: [] }, actions: [newEntry()] }])}
      >
        {labels.addGroup}
      </TextButton>
    </div>
  );
}

type ActionFieldsProps = {
  piece: Piece;
  action: JsonObject;
  path: string;
  name: string;
  canGoUp: boolean;
  canGoDown: boolean;
  /** @param typing - the path of the text that is being typed */
  onChange: (action: JsonObject, typing?: string) => void;
  onRemove: () => void;
  onMove: (step: -1 | 1) => void;
};

const STYLE_NAMES = Object.keys(ACTION_STYLES) as (keyof typeof ACTION_STYLES)[];

function ActionFields({ piece, action, path, onChange, ...entry }: ActionFieldsProps) {
  const { labels } = useEditorView();
  const { root } = useEditorState();
  const style = Number(action.style ?? ACTION_STYLES.default);
  const isLink = style === ACTION_STYLES.link;
  const type = (part: string, value: unknown) => onChange(withPart(action, part, value), `${path}.${part}`);
  // what the new style asks for, if it was never written; what the old one had stays, in case someone goes back
  const changeStyle = (next: number) => {
    const [part, value] = next === ACTION_STYLES.link ? ['url', ''] : ['custom_id', freeId(root, 'action')];
    onChange({ ...action, style: next, [part]: action[part] ?? value });
  };
  const text = { piece, path, onChange: type };
  return (
    <ListEntry title={textOf(action.label)} {...entry}>
      <EntryText {...text} part="label" value={action.label} />
      <div data-part={`${path}.style`}>
        <Choices
          label={labels.style}
          value={style}
          choices={STYLE_NAMES.map((name) => ({
            value: ACTION_STYLES[name] as number,
            label: labels.actionStyles[name],
          }))}
          onChange={changeStyle}
        />
      </div>
      <EntryText {...text} part={isLink ? 'url' : 'custom_id'} value={isLink ? action.url : action.custom_id} />
      <EntryText {...text} part="description" value={action.description} isOptional />
      <EntryText
        {...text}
        part="emoji"
        value={writeEmoji(action.emoji)}
        onChange={(part, value) => type(part, readEmoji(textOf(value)))}
      />
      <Switch
        label={labels.parts.disabled}
        isOn={action.disabled === true}
        onChange={(isOn) => onChange(withPart(action, 'disabled', isOn || undefined))}
      />
    </ListEntry>
  );
}
