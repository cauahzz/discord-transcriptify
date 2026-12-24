'use client';
import React, { createElement, Fragment, type ReactNode } from 'react';
import { entryOf, useDiscord, type DiscordSettings } from './context.js';

/** What goes in the braces of a label. A number is written as the language writes it, and a string as it is. */
export type LabelValues = Record<string, ReactNode>;

// in braces, the place of a value
const PLACE = /\{(\w+)\}/g;

const wordsOf = ({ labels }: DiscordSettings, name: string) => (labels as Record<string, string>)[name] ?? name;

const shownAs = (value: string | number, { locale }: DiscordSettings) => {
  if (typeof value !== 'number') return value;
  try {
    return value.toLocaleString(locale ?? 'en-US');
  } catch {
    // a tag that is not one, such as pt_BR, throws
    return value.toLocaleString('en-US');
  }
};

export type LabelProps = {
  /** one of the `labels` of the provider, which may have more than the ones of this package */
  name: string;
  values?: LabelValues;
};

/** A text of the client, in the language of the provider and, where labels are marked, ready for `labelScript`. */
export function Label({ name, values = {} }: LabelProps) {
  const settings = useDiscord();
  const { markLabels } = settings;
  const parts = wordsOf(settings, name).split(PLACE);

  const drawn = parts.map((part, i) => {
    if (i % 2 === 0) return part;
    const value = entryOf(values, part);
    if (value === undefined) return `{${part}}`;
    const isNumber = typeof value === 'number';
    const shown = isNumber ? shownAs(value, settings) : value;
    if (!markLabels) return shown;
    return (
      <span data-dmsg-slot={part} data-dmsg-number={isNumber ? value : undefined}>
        {shown}
      </span>
    );
  });
  const content = drawn.every((part) => typeof part === 'string')
    ? drawn.join('')
    : createElement(Fragment, null, ...drawn);
  return markLabels ? <span data-dmsg-label={name}>{content}</span> : <>{content}</>;
}

/** An attribute with the name of a label in it, alone or with what goes in its braces. */
type LabelAttribute = string | [name: string, values: Record<string, string | number>];

/** The labels of an element that are not in its text, such as its `title`. */
export function useLabelAttributes(attributes: Record<string, LabelAttribute | undefined>): Record<string, string> {
  const settings = useDiscord();
  const used = Object.entries(attributes).flatMap(([attribute, label]) => {
    if (!label) return [];
    const [name, values] = typeof label === 'string' ? [label, undefined] : label;
    return [{ attribute, name, values }];
  });
  const written = Object.fromEntries(
    used.map(({ attribute, name, values }) => [
      attribute,
      wordsOf(settings, name).replace(PLACE, (whole, key: string) => {
        const value = entryOf(values, key);
        return value === undefined ? whole : shownAs(value, settings);
      }),
    ])
  );
  if (!settings.markLabels || used.length === 0) return written;
  const marks = Object.fromEntries(
    used.map(({ attribute, name, values }) => [attribute, values ? [name, values] : [name]])
  );
  return { ...written, 'data-dmsg-attributes': JSON.stringify(marks) };
}
