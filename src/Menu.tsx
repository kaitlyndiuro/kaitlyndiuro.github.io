import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { copy } from './copy';

/*
 * The main menu. On larger screens the links sit in a row and the button is hidden.
 * On phones the links don't fit, so the button opens and closes them as a list.
 * styles.css decides which one shows.
 */
export function Menu({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      // The focused link is about to be hidden, so put the keyboard back on the button.
      button.current?.focus();
    };
    const closeWhenOutside = (event: Event) => {
      if (!menu.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', closeOnEscape);
    document.addEventListener('pointerdown', closeWhenOutside);
    document.addEventListener('focusin', closeWhenOutside);
    return () => {
      document.removeEventListener('keydown', closeOnEscape);
      document.removeEventListener('pointerdown', closeWhenOutside);
      document.removeEventListener('focusin', closeWhenOutside);
    };
  }, [open]);

  return (
    <div ref={menu}>
      <button
        ref={button}
        type="button"
        className="menu-button"
        aria-label={copy.navigation.menuButton}
        aria-expanded={open}
        aria-controls="main-menu"
        onClick={() => setOpen(!open)}
      >
        <span className="menu-button-lines" aria-hidden="true" />
      </button>
      <nav
        id="main-menu"
        className={open ? 'main-menu main-menu-open' : 'main-menu'}
        aria-label={copy.navigation.ariaLabel}
        // Clicks on the links inside arrive here too, so choosing one closes the menu.
        onClick={() => setOpen(false)}
      >
        {children}
      </nav>
    </div>
  );
}
