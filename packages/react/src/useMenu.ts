import { useEffect, useRef } from 'react';

/**
 * Keeps a list that opened inside the page: near its end, the list starts from the other side of the button. Also sent
 * to the page as text, so it cannot use anything from outside.
 */
export function alignMenu(menu: Element): void {
  const list = menu.querySelector('.dmsg-overflow-list');
  if (!list) return;
  menu.classList.remove('dmsg-overflow--end');
  if (list.getBoundingClientRect().right > document.documentElement.clientWidth) {
    menu.classList.add('dmsg-overflow--end');
  }
}

/** A menu opens and closes by itself; the client also closes it from anywhere else. */
export function useMenu() {
  const menu = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const closeFrom = (event: Event) => {
      const element = menu.current;
      if (element?.open && !(event.target instanceof Node && element.contains(event.target))) element.open = false;
    };
    const closeWith = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && menu.current) menu.current.open = false;
    };
    document.addEventListener('click', closeFrom);
    document.addEventListener('keydown', closeWith);
    return () => {
      document.removeEventListener('click', closeFrom);
      document.removeEventListener('keydown', closeWith);
    };
  }, []);

  return menu;
}
