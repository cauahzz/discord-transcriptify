'use client';
import React, { createContext, useContext, type ReactNode } from 'react';

/** A text of the message, for whoever lets someone write in it. */
export type EditableText = {
  /** where it is in the JSON of the message, such as `embeds.0.title` */
  path: string;
  value: string;
  /** the text as the client shows it */
  drawn: ReactNode;
};

/** Something that is in the JSON and has nothing to show yet, or that is not known how to draw. */
export type Blank = {
  path: string;
  kind: 'image' | 'thumbnail' | 'media' | 'container' | 'collapsibleItem' | 'unknown';
};

/**
 * What an editor adds to the drawing. With it, each part says where it is in the JSON, in `data-dmsg-path`; the texts and
 * the blanks are drawn by the editor; and nothing answers to a click, so that the editor can. Without it, the message is
 * drawn as usual.
 */
export type Editing = {
  renderText: (text: EditableText) => ReactNode;
  renderBlank: (blank: Blank) => ReactNode;
};

const EditingContext = createContext<Editing | null>(null);

export type EditingProviderProps = {
  /** null for a part that is only to be seen */
  value: Editing | null;
  children?: ReactNode;
};

export function EditingProvider({ value, children }: EditingProviderProps) {
  return <EditingContext.Provider value={value}>{children}</EditingContext.Provider>;
}

export function useEditing(): Editing | null {
  return useContext(EditingContext);
}

export type PathProps = { 'data-dmsg-path'?: string };

/** The attribute that says where a part is, only while it is being edited. */
export function pathProps(editing: Editing | null, path: string): PathProps {
  return editing ? { 'data-dmsg-path': path } : {};
}

/** A text of the message, which an editor may draw in its own way. */
export function PartText({ path, value, children }: { path: string; value: string; children: ReactNode }) {
  const editing = useEditing();
  return <>{editing ? editing.renderText({ path, value, drawn: children }) : children}</>;
}

/** Whether a text has a place: while it is edited, one that is there and still empty has it too. */
export function isShown(editing: Editing | null, text: string | null | undefined): text is string {
  return editing ? typeof text === 'string' : Boolean(text);
}
