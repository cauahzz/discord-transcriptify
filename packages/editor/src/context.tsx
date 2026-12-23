'use client';
import type { DiscordData, DiscordLabels, MessageAttachment } from 'discord-message-react';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentType,
  type ReactNode,
  type RefObject,
} from 'react';
import {
  createEditor,
  type Editor,
  type EditorOptions,
  type EditorState,
  type JsonObject,
  type Kind,
  type Mode,
  type Piece,
  type Problem,
  type Refusal,
} from './core/index.js';
import { fill, mergeLabels, type EditorLabels, type PartialLabels } from './labels.js';

export type InspectorProps = { piece: Piece; editor: Editor };

/** The panel of each kind of piece. One given here takes the place of the one of the editor. */
export type Inspectors = Partial<Record<Kind, ComponentType<InspectorProps>>>;

export type EditorChange = { mode: Mode; problems: readonly Problem[] };

export type EditorSettings = {
  /** the words of the editor; those of the message are in `messageLabels` */
  labels?: PartialLabels;
  messageLabels?: Partial<DiscordLabels>;
  locale?: string;
  /** who the message is from, as it will be seen */
  author?: { name: string; avatarUrl?: string };
  /** names for the mentions, as `DiscordProvider` takes them */
  data?: DiscordData;
  /** the files that go with the message, for what points at them with `attachment://` */
  attachments?: MessageAttachment[];
  inspectors?: Inspectors;
  /** of the editor around the message, which always looks like the dark theme of Discord */
  theme?: 'dark' | 'light' | 'auto';
  className?: string;
};

export type EditorView = Omit<EditorSettings, 'labels' | 'className' | 'theme'> & {
  editor: Editor;
  labels: EditorLabels;
  isPreview: boolean;
  setIsPreview(isPreview: boolean): void;
  /** says something to who does not see the screen */
  announce(text: string): void;
  explain(refusal: Refusal): string;
  nameOf(piece: Piece): string;
  /** the element with the whole editor, which what floats over it is placed in */
  root: RefObject<HTMLDivElement | null>;
  /** the element with the message */
  stage: RefObject<HTMLDivElement | null>;
  /** where someone is writing now */
  field: RefObject<HTMLTextAreaElement | null>;
};

const EditorContext = createContext<EditorView | null>(null);

/** An editor that lives as long as the component. The options are only read the first time. */
export function useMessageEditor(options?: EditorOptions): Editor {
  const [editor] = useState(() => createEditor(options));
  return editor;
}

/** What the parts of the editor share. */
export function useEditorView(): EditorView {
  const view = useContext(EditorContext);
  if (!view) throw new Error('The parts of the editor go inside an <EditorProvider>');
  return view;
}

export function useEditorState(): EditorState {
  const { editor } = useEditorView();
  return useSyncExternalStore(editor.subscribe, editor.getState, editor.getState);
}

export type EditorProviderProps = EditorSettings & {
  editor: Editor;
  /** called when the message changes, with the JSON to send */
  onChange?: (message: JsonObject, change: EditorChange) => void;
  children?: ReactNode;
};

/** Holds an editor for the parts inside it, in whatever arrangement a page wants. */
export function EditorProvider({
  editor,
  onChange,
  children,
  labels: givenLabels,
  theme = 'dark',
  className,
  ...settings
}: EditorProviderProps) {
  const labels = useMemo(() => mergeLabels(givenLabels), [givenLabels]);
  const [isPreview, setIsPreview] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);

  const listener = useRef(onChange);
  useEffect(() => {
    listener.current = onChange;
  });
  useEffect(() => {
    let last = editor.getState();
    return editor.subscribe(() => {
      const state = editor.getState();
      // a selection is not a change of the message
      if (state.root !== last.root) listener.current?.(editor.toJSON(), { mode: state.mode, problems: state.problems });
      last = state;
    });
  }, [editor]);

  // the same words twice in a row are only read once, unless something is different
  const announce = useCallback(
    (text: string) => setAnnouncement((last) => (last === text ? `${text}\u00a0` : text)),
    []
  );

  const { messageLabels, locale, author, data, attachments, inspectors } = settings;
  const view = useMemo<EditorView>(
    () => ({
      editor,
      labels,
      messageLabels,
      locale,
      author,
      data,
      attachments,
      inspectors,
      isPreview,
      setIsPreview,
      announce,
      explain: ({ code, limit }) => fill(labels.refusals[code], { limit }),
      nameOf: (piece) => labels.kinds[piece.kind],
      root,
      stage,
      field,
    }),
    [editor, labels, messageLabels, locale, author, data, attachments, inspectors, isPreview, announce]
  );

  return (
    <EditorContext.Provider value={view}>
      <div
        ref={root}
        className={className ? `dmed ${className}` : 'dmed'}
        data-theme={theme}
        role="group"
        aria-label={labels.editor}
        onKeyDown={(event) => {
          if (!(event.ctrlKey || event.metaKey) || event.altKey || event.key.toLowerCase() !== 'z') return;
          // the fields show what the editor has, so its history is theirs too
          event.preventDefault();
          if (event.shiftKey) editor.redo();
          else editor.undo();
        }}
      >
        {children}
        <div className="dmed-announcer" role="status" aria-live="polite">
          {announcement}
        </div>
      </div>
    </EditorContext.Provider>
  );
}
