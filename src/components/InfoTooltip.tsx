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
  const closeTimerRef = useRef<number | null>(null);
  const isPointerDownRef = useRef(false);
  const openOriginRef = useRef<'none' | 'hover' | 'focus' | 'click'>('none');
  const tooltipId = useId();

  const cancelScheduledClose = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const scheduleClose = () => {
    cancelScheduledClose();
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      openOriginRef.current = 'none';
      setOpen(false);
    }, 140);
  };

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

  const handleOpen = (origin: 'hover' | 'focus' | 'click') => {
    cancelScheduledClose();
    if (openOriginRef.current !== 'click' || origin === 'click') {
      openOriginRef.current = origin;
    }
    updatePosition();
    setOpen(true);
  };

  useEffect(() => {
    return () => cancelScheduledClose();
  }, []);

  useEffect(() => {
    if (!open) return;
    const handleScrollOrResize = () => updatePosition();
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        cancelScheduledClose();
        openOriginRef.current = 'none';
        setOpen(false);
      }
    };
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    document.addEventListener('keydown', handleKeyDown, true);
    return () => {
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
      document.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [open]);

  return (
    <span className="inline-flex items-center align-middle">
      <button
        ref={triggerRef}
        type="button"
        aria-label={ariaLabel || `Explicação: ${title}`}
        aria-describedby={open ? tooltipId : undefined}
        onMouseEnter={() => {
          cancelScheduledClose();
          handleOpen(open && openOriginRef.current === 'click' ? 'click' : 'hover');
        }}
        onMouseLeave={() => {
          if (openOriginRef.current !== 'click') {
            scheduleClose();
          }
        }}
        onPointerDown={() => {
          isPointerDownRef.current = true;
        }}
        onFocus={() => {
          if (isPointerDownRef.current) {
            isPointerDownRef.current = false;
            return;
          }
          handleOpen('focus');
        }}
        onBlur={() => {
          cancelScheduledClose();
          openOriginRef.current = 'none';
          setOpen(false);
        }}
        onClick={(e) => {
          e.stopPropagation();
          cancelScheduledClose();
          if (open && openOriginRef.current === 'click') {
            openOriginRef.current = 'none';
            setOpen(false);
          } else {
            handleOpen('click');
          }
        }}
        className="p-0.5 text-zinc-400 dark:text-zinc-500 hover:text-[var(--accent-brand)] hover:bg-zinc-100/80 dark:hover:bg-white/8 focus-visible:text-[var(--accent-brand)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-outline)] rounded-md transition-colors"
      >
        <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
      </button>

      {open && (
        <div
          id={tooltipId}
          role="tooltip"
          onMouseEnter={() => {
            cancelScheduledClose();
          }}
          onMouseLeave={() => {
            if (openOriginRef.current !== 'click') {
              scheduleClose();
            }
          }}
          onClick={(e) => e.stopPropagation()}
          style={{
            top: `${coords.top}px`,
            left: `${coords.left}px`,
            transform: coords.placeAbove ? 'translateY(-100%)' : undefined,
            boxShadow: 'var(--shadow-popover)',
          }}
          className="fixed z-50 w-72 bg-[#14171f] dark:bg-[var(--surface-elevated)] text-zinc-50 rounded-xl border border-white/10 dark:border-[var(--border-default)] p-3.5 text-left"
        >
          <div className="font-display text-xs font-semibold text-white tracking-tight">
            {title}
          </div>
          <p className="mt-1.5 text-[11px] leading-relaxed text-zinc-300">{description}</p>
          {formula && (
            <div className="mt-2.5 px-2.5 py-1.5 rounded-lg bg-white/5 border border-white/10 font-mono text-[10.5px] leading-snug text-amber-300 tabular-nums">
              {formula}
            </div>
          )}
        </div>
      )}
    </span>
  );
};
