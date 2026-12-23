import { useEffect, useLayoutEffect, useState } from 'react';

/** React 18 warns about a layout effect in a page made on a server, where it would do nothing. */
export const useScreenEffect = typeof document === 'undefined' ? useEffect : useLayoutEffect;

/**
 * What someone typed, for as long as it is not a value yet, as half of a number. It goes away when the value changes in
 * another way, as with an undo.
 * @param save - changes the value if the text is one, and says what the value is after that
 */
export function useDraft(value: string, save: (text: string) => string) {
  const [draft, setDraft] = useState<{ text: string; value: string } | null>(null);
  return {
    text: draft?.value === value ? draft.text : value,
    write: (text: string) => setDraft({ text, value: save(text) }),
    end: () => setDraft(null),
  };
}
