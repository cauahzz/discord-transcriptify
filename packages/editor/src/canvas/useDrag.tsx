'use client';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import {
  findPiece,
  nearestLine,
  newPieceFor,
  type DropLine,
  type NewKind,
  type Piece,
  type Refusal,
} from '../core/index.js';
import { openNew } from '../actions.js';
import { useEditorView } from '../context.js';
import { KindIcon } from '../icons.js';
import { elementOf, measurePlaces, scrollerOf, type MeasuredPlaces } from './measure.js';

/** A piece of the message, by its key, or a new one. */
export type DragSource = { key: string } | { kind: NewKind };

export type DragState = { piece: Piece; line: DropLine | null; refusal: Refusal | null };

type DragView = {
  drag: DragState | null;
  /** follows a press, and drags once the pointer moves; a press that does not move is still a click */
  start(event: ReactPointerEvent, source: DragSource): void;
};

// how far the pointer goes before a press is no longer a click
const THRESHOLD = 5;
// how far from a place something can still be dropped in it
const REACH = 96;
// how near the edge of what scrolls the page starts to
const EDGE = 56;
const FASTEST = 18;

const DragContext = createContext<DragView | null>(null);

export function useDrag(): DragView {
  const view = useContext(DragContext);
  if (!view) throw new Error('Nothing to drag in: the message goes inside a <DragLayer>');
  return view;
}

/** How fast to scroll for a pointer this near an edge. Faster the nearer it is. */
function scrollSpeed(y: number, scroller: Element): number {
  const isPage = scroller === document.scrollingElement;
  const box = scroller.getBoundingClientRect();
  const top = isPage ? 0 : Math.max(0, box.top);
  const bottom = isPage ? window.innerHeight : Math.min(window.innerHeight, box.bottom);
  if (y < top + EDGE) return -Math.min(1, (top + EDGE - y) / EDGE) * FASTEST;
  if (y > bottom - EDGE) return Math.min(1, (y - bottom + EDGE) / EDGE) * FASTEST;
  return 0;
}

/** Drags pieces with a mouse, a pen or a finger, and draws what is under the pointer. */
export function DragLayer({ children }: { children?: ReactNode }) {
  const view = useEditorView();
  const { editor, root, stage, labels, explain, refuse, openPart } = view;
  const [drag, setDrag] = useState<DragState | null>(null);
  const ghost = useRef<HTMLDivElement>(null);
  const end = useRef<(() => void) | null>(null);
  const position = useRef({ x: 0, y: 0 });

  const moveGhost = useCallback(() => {
    const around = root.current?.getBoundingClientRect();
    if (!ghost.current || !around) return;
    const { x, y } = position.current;
    // straight on the element: a render for each step of the pointer would fall behind it
    ghost.current.style.transform = `translate3d(${x - around.left + 14}px, ${y - around.top + 10}px, 0)`;
  }, [root]);

  useEffect(() => () => end.current?.(), []);

  const start = useCallback(
    (press: ReactPointerEvent, source: DragSource) => {
      if (press.button !== 0 || !press.isPrimary || end.current) return;
      const { pointerId, clientX, clientY } = press;
      let session: { piece: Piece; places: MeasuredPlaces; scroller: Element; source: Element | null } | null = null;
      let current: DragState | null = null;
      let frame = 0;
      position.current = { x: clientX, y: clientY };

      const begin = () => {
        const { root: message } = editor.getState();
        const piece =
          'key' in source ? findPiece(message, source.key) : newPieceFor(message, source.kind, editor.allow);
        if (!piece || !stage.current) return stop();
        window.getSelection()?.removeAllRanges();
        const element = 'key' in source ? elementOf(stage.current, message, source.key) : null;
        element?.setAttribute('data-dmed-dragged', '');
        root.current?.setAttribute('data-dragging', '');
        session = {
          piece,
          places: measurePlaces(stage.current, message, piece, editor.allow),
          scroller: scrollerOf(stage.current),
          source: element,
        };
        frame = requestAnimationFrame(scroll);
      };

      const follow = () => {
        if (!session || !stage.current) return;
        const origin = stage.current.getBoundingClientRect();
        const { x, y } = position.current;
        const point = { x: x - origin.left, y: y - origin.top };
        const isOver = point.x > -REACH && point.x < origin.width + REACH;
        const line = isOver ? nearestLine(session.places.open, point, REACH) : null;
        const closed = isOver && !line ? (nearestLine(session.places.closed, point, REACH) as typeof line) : null;
        const refusal = closed ? (closed as MeasuredPlaces['closed'][number]).refusal : null;
        if (!current || current.line !== line || current.refusal?.code !== refusal?.code) {
          current = { piece: session.piece, line, refusal };
          setDrag(current);
        }
        moveGhost();
      };

      const scroll = () => {
        if (!session) return;
        const speed = scrollSpeed(position.current.y, session.scroller);
        if (speed !== 0) {
          session.scroller.scrollBy(0, speed);
          follow();
        }
        frame = requestAnimationFrame(scroll);
      };

      const onMove = (event: PointerEvent) => {
        // a second finger is not the one that drags
        if (event.pointerId !== pointerId) return;
        // it was let go somewhere that did not say so, as over another window
        if (event.buttons === 0) return stop();
        position.current = { x: event.clientX, y: event.clientY };
        if (!session) {
          if (Math.hypot(event.clientX - clientX, event.clientY - clientY) < THRESHOLD) return;
          begin();
        }
        follow();
      };

      const onUp = (event: PointerEvent) => {
        if (event.pointerId !== pointerId) return;
        const dropped = session && current?.line;
        if (session) ignoreClick();
        stop();
        if (!dropped) return;
        const refusal =
          'key' in source ? editor.move(source.key, dropped.place) : editor.insert(source.kind, dropped.place);
        const piece = editor.getState().selection;
        if (refusal) refuse(refusal);
        else if (piece) {
          settle(piece.key);
          if ('kind' in source) openNew({ editor, openPart });
        }
      };

      const onCancel = (event: PointerEvent) => {
        if (event.pointerId === pointerId) stop();
      };
      const onKey = (event: KeyboardEvent) => {
        if (event.key !== 'Escape' || !session) return;
        event.preventDefault();
        event.stopPropagation();
        stop();
        // the button is still down, and letting it go is not a click either
        const release = new AbortController();
        const onEnd = (up: PointerEvent) => {
          release.abort();
          if (up.type === 'pointerup') ignoreClick();
        };
        window.addEventListener('pointerup', onEnd, { capture: true, signal: release.signal });
        window.addEventListener('pointercancel', onEnd, { capture: true, signal: release.signal });
      };
      // the end of a drag over the message would also be a click on it
      const ignoreClick = () => {
        const swallow = (event: Event) => {
          event.stopPropagation();
          event.preventDefault();
        };
        window.addEventListener('click', swallow, { capture: true, once: true });
        setTimeout(() => window.removeEventListener('click', swallow, { capture: true }), 0);
      };

      function stop() {
        cancelAnimationFrame(frame);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onCancel);
        window.removeEventListener('keydown', onKey, true);
        session?.source?.removeAttribute('data-dmed-dragged');
        root.current?.removeAttribute('data-dragging');
        session = null;
        end.current = null;
        setDrag(null);
      }

      end.current = stop;
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onCancel);
      window.addEventListener('keydown', onKey, true);
    },
    [editor, root, stage, refuse, openPart, moveGhost]
  );

  /** Shows where the piece ended up. */
  const settle = (key: string) =>
    requestAnimationFrame(() => {
      const element = stage.current && elementOf(stage.current, editor.getState().root, key);
      const isStill = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      element?.animate(
        isStill
          ? [{ opacity: 0.4 }, { opacity: 1 }]
          : [
              { opacity: 0.4, transform: 'scale(0.98)' },
              { opacity: 1, transform: 'none' },
            ],
        { duration: 180, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }
      );
    });

  const value = useMemo(() => ({ drag, start }), [drag, start]);
  return (
    <DragContext.Provider value={value}>
      {children}
      {drag && (
        <div
          ref={(element) => {
            ghost.current = element;
            moveGhost();
          }}
          className={drag.refusal ? 'dmed-ghost dmed-ghost--refused' : 'dmed-ghost'}
          aria-hidden="true"
        >
          <span className="dmed-ghost-name">
            <KindIcon kind={drag.piece.kind} />
            {labels.kinds[drag.piece.kind]}
          </span>
          {drag.refusal && <span className="dmed-ghost-reason">{explain(drag.refusal)}</span>}
        </div>
      )}
    </DragContext.Provider>
  );
}
