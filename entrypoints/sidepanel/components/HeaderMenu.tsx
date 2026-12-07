import { useEffect, useRef, useState, type ReactNode } from 'react';
import { MoreIcon } from './icons';

/**
 * The header's "…" menu. Its content stays mounted while closed, because the chat portals its own
 * actions into it. Choosing something closes it, except the theme, which is worth cycling in place.
 */
export function HeaderMenu({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);

  return (
    <div className="header-menu" ref={ref}>
      <button type="button" className="icon-btn" data-action="more" aria-label="More" title="More" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <MoreIcon />
      </button>
      <div
        className="header-pop"
        data-open={open || undefined}
        onClick={(e) => {
          const hit = (e.target as HTMLElement).closest('button');
          if (hit && !hit.classList.contains('theme-toggle')) setOpen(false);
        }}
      >
        {children}
      </div>
    </div>
  );
}
