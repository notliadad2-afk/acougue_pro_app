import React, { useEffect, useId, useRef, useState } from 'react';
import { HelpCircle } from 'lucide-react';

interface InfoTooltipProps {
  title: string;
  description: string;
  formula?: string;
  ariaLabel?: string;
}

export const InfoTooltip: React.FC<InfoTooltipProps> = ({
  title,
  description,
  formula,
  ariaLabel,
}) => {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number; placeAbove: boolean }>({
    top: 0,
    left: 0,
    placeAbove: false,
  });
  const triggerRef = useRef<HTMLButtonElement>(null);
  const tooltipId = useId();

  const updatePosition = () => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const tooltipWidth = 288;
    const margin = 12;

    const placeAbove = rect.bottom + 150 > window.innerHeight && rect.top > 160;
    const rawLeft = rect.left + rect.width / 2 - tooltipWidth / 2;
    const left = Math.max(
      margin,
      Math.min(window.innerWidth - tooltipWidth - margin, rawLeft)
    );
    const top = placeAbove ? rect.top - 8 : rect.bottom + 8;

    setCoords({ top, left, placeAbove });
  };

  const handleOpen = () => {
    updatePosition();
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    const handleScrollOrResize = () => updatePosition();
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <span className="inline-flex items-center align-middle">
      <button
        ref={triggerRef}
        type="button"
        aria-label={ariaLabel || `Explicação: ${title}`}
        aria-describedby={open ? tooltipId : undefined}
        onMouseEnter={handleOpen}
        onMouseLeave={() => setOpen(false)}
        onFocus={handleOpen}
        onBlur={() => setOpen(false)}
        onClick={(e) => {
          e.stopPropagation();
          if (open) {
            setOpen(false);
          } else {
            handleOpen();
          }
        }}
        className="p-0.5 text-slate-400 dark:text-slate-500 hover:text-red-700 dark:hover:text-red-400 focus-visible:text-red-700 dark:focus-visible:text-red-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 rounded-md transition-colors"
      >
        <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
      </button>

      {open && (
        <div
          id={tooltipId}
          role="tooltip"
          style={{
            top: `${coords.top}px`,
            left: `${coords.left}px`,
            transform: coords.placeAbove ? 'translateY(-100%)' : undefined,
            boxShadow: 'var(--shadow-popover)',
          }}
          className="fixed z-50 w-72 bg-slate-900 dark:bg-slate-800 text-white rounded-xl border border-slate-700/80 dark:border-slate-600/80 p-3.5 text-left pointer-events-none"
        >
          <div className="text-xs font-semibold text-white tracking-tight">{title}</div>
          <p className="mt-1.5 text-[11px] leading-relaxed text-slate-300">{description}</p>
          {formula && (
            <div className="mt-2.5 pt-2 border-t border-slate-700/80 font-mono text-[10px] leading-snug text-amber-300 tabular-nums">
              {formula}
            </div>
          )}
        </div>
      )}
    </span>
  );
};
