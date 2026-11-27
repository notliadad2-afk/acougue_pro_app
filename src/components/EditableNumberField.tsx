import React from 'react';
import { Pencil } from 'lucide-react';

interface EditableNumberFieldProps {
  id?: string;
  ariaLabel: string;
  value: number;
  onChange: (nextValue: number) => void;
  min?: number;
  max?: number;
  step?: number;
  prefix?: string;
  suffix?: string;
  align?: 'left' | 'right';
  highlight?: boolean;
  status?: 'default' | 'warning' | 'critical';
  compact?: boolean;
  className?: string;
}

export const EditableNumberField: React.FC<EditableNumberFieldProps> = ({
  id,
  ariaLabel,
  value,
  onChange,
  min = 0,
  max,
  step = 0.1,
  prefix,
  suffix,
  align = 'right',
  highlight = false,
  status = 'default',
  compact = false,
  className = '',
}) => {
  const containerTheme =
    status === 'critical'
      ? 'bg-rose-50/80 dark:bg-rose-950/60 border-rose-500 dark:border-rose-500/80 hover:border-rose-600 dark:hover:border-rose-400 focus-within:border-rose-700 focus-within:ring-2 focus-within:ring-rose-700/15'
      : status === 'warning'
        ? 'bg-amber-50/80 dark:bg-amber-950/50 border-amber-400 dark:border-amber-500/70 hover:border-amber-500 dark:hover:border-amber-400 focus-within:border-amber-600 focus-within:ring-2 focus-within:ring-amber-600/15'
        : highlight
          ? 'bg-amber-50/70 dark:bg-amber-950/40 border-amber-400 dark:border-amber-500/60 hover:border-amber-500 focus-within:border-red-700 dark:focus-within:border-red-400 focus-within:ring-2 focus-within:ring-red-700/15'
          : 'bg-white dark:bg-slate-950/90 border-red-200 dark:border-red-500/60 hover:border-red-500 dark:hover:border-red-400 focus-within:border-red-700 dark:focus-within:border-red-400 focus-within:ring-2 focus-within:ring-red-700/15';

  const pencilColor =
    status === 'critical'
      ? 'text-rose-600 dark:text-rose-400'
      : status === 'warning'
        ? 'text-amber-600 dark:text-amber-400'
        : 'text-red-600/70 dark:text-red-400';

  const inputTextColor =
    status === 'critical'
      ? 'text-rose-800 dark:text-rose-200'
      : status === 'warning'
        ? 'text-amber-800 dark:text-amber-200'
        : 'text-slate-900 dark:text-slate-100';

  return (
    <label
      className={`editable-box inline-flex items-center gap-1.5 rounded-lg border transition-colors cursor-text ${
        compact ? 'h-8 px-2' : 'h-10 px-2.5'
      } ${containerTheme} ${className}`}
    >
      <Pencil className={`w-3 h-3 ${pencilColor} shrink-0`} aria-hidden="true" />
      {prefix && (
        <span className="text-xs font-mono text-slate-500 dark:text-slate-400 select-none shrink-0">
          {prefix}
        </span>
      )}
      <input
        id={id}
        type="number"
        aria-label={ariaLabel}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => {
          const parsed = parseFloat(e.target.value);
          if (Number.isNaN(parsed)) {
            onChange(min);
          } else {
            const clamped =
              max !== undefined ? Math.min(max, Math.max(min, parsed)) : Math.max(min, parsed);
            onChange(clamped);
          }
        }}
        className={`no-spinner w-full min-w-0 bg-transparent font-mono font-semibold focus:outline-none ${inputTextColor} ${
          compact ? 'text-xs' : 'text-sm'
        } ${align === 'right' ? 'text-right' : 'text-left'}`}
      />
      <span className="typing-caret shrink-0" aria-hidden="true" />
      {suffix && (
        <span className="text-xs font-mono text-slate-500 dark:text-slate-400 select-none shrink-0">
          {suffix}
        </span>
      )}
    </label>
  );
};
