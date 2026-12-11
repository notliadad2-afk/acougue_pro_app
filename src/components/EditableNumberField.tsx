import React, { useEffect, useRef, useState } from 'react';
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

function getStepPrecision(step: number): number {
  const stepStr = String(step);
  const dotIdx = stepStr.indexOf('.');
  return dotIdx >= 0 ? stepStr.length - dotIdx - 1 : 2;
}

function isIncompleteDecimal(raw: string): boolean {
  const trimmed = raw.trim();
  return (
    trimmed === '' ||
    trimmed === '-' ||
    trimmed === '.' ||
    trimmed === ',' ||
    trimmed === '-.' ||
    trimmed === '-,' ||
    /[.,]$/.test(trimmed)
  );
}

function parseNumericInput(raw: string): number {
  const normalized = raw.trim().replace(',', '.');
  return Number(normalized);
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
  const [isFocused, setIsFocused] = useState(false);
  const [draft, setDraft] = useState(() => String(value));

  const latestRef = useRef({ isFocused, draft, value, min, max, onChange });
  latestRef.current = { isFocused, draft, value, min, max, onChange };
  const committedOnBlurRef = useRef(false);
  const initialValueOnFocusRef = useRef(value);
  const hasUserEditedRef = useRef(false);

  const clampValue = (num: number): number => {
    const lower = Math.max(min, num);
    return max !== undefined ? Math.min(max, lower) : lower;
  };

  // Ensure edits aren't lost if the input unmounts before onBlur fires
  useEffect(() => {
    return () => {
      const {
        isFocused: focused,
        draft: currentDraft,
        value: currentValue,
        min: currentMin,
        max: currentMax,
        onChange: emitChange,
      } = latestRef.current;
      if (!focused || committedOnBlurRef.current || !hasUserEditedRef.current) return;
      const trimmed = currentDraft.trim().replace(',', '.');
      if (trimmed === '' || trimmed === '-' || trimmed === '.' || trimmed === '-.') {
        return;
      }
      const parsed = Number(trimmed);
      if (Number.isFinite(parsed)) {
        const lower = Math.max(currentMin, parsed);
        const clamped = currentMax !== undefined ? Math.min(currentMax, lower) : lower;
        if (clamped !== currentValue) {
          emitChange(clamped);
        }
      }
    };
  }, []);

  const handleFocus = () => {
    committedOnBlurRef.current = false;
    initialValueOnFocusRef.current = value;
    hasUserEditedRef.current = false;
    setIsFocused(true);
    setDraft(String(value));
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    const allowedPattern = min < 0 ? /^-?\d*([.,]\d*)?$/ : /^\d*([.,]\d*)?$/;
    if (!allowedPattern.test(raw)) {
      return;
    }

    hasUserEditedRef.current = true;
    setDraft(raw);

    if (isIncompleteDecimal(raw)) {
      return;
    }

    const parsed = parseNumericInput(raw);
    if (!Number.isFinite(parsed)) {
      return;
    }

    if (parsed >= min && (max === undefined || parsed <= max) && parsed !== value) {
      onChange(parsed);
    }
  };

  const commitAndBlur = () => {
    committedOnBlurRef.current = true;
    if (!hasUserEditedRef.current) {
      setDraft(String(value));
      setIsFocused(false);
      return;
    }

    const raw = draft;
    const parsed = isIncompleteDecimal(raw) && !/[.,]$/.test(raw.trim())
      ? NaN
      : parseNumericInput(raw);

    const nextValue = !Number.isFinite(parsed) ? min : clampValue(parsed);
    if (nextValue !== value) {
      onChange(nextValue);
    }
    setDraft(String(nextValue));
    setIsFocused(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      const initialValue = initialValueOnFocusRef.current;
      hasUserEditedRef.current = false;
      setDraft(String(initialValue));
      if (value !== initialValue) {
        onChange(initialValue);
      }
      return;
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      e.currentTarget.blur();
      return;
    }

    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      hasUserEditedRef.current = true;
      const parsed = parseNumericInput(draft);
      const base = Number.isFinite(parsed) ? parsed : value;
      const delta = e.key === 'ArrowUp' ? step : -step;
      const precision = Math.max(getStepPrecision(step), 2);
      const stepped = Number((base + delta).toFixed(precision));
      const clamped = clampValue(stepped);
      setDraft(String(clamped));
      if (clamped !== value) {
        onChange(clamped);
      }
    }
  };

  const displayValue = isFocused ? draft : String(value);

  const containerTheme =
    status === 'critical'
      ? 'bg-rose-50/75 dark:bg-rose-950/50 border-rose-400/90 dark:border-rose-500/75 hover:border-rose-500 dark:hover:border-rose-400 focus-within:border-rose-600 focus-within:ring-2 focus-within:ring-rose-600/15'
      : status === 'warning'
        ? 'bg-amber-50/75 dark:bg-amber-950/45 border-amber-400/90 dark:border-amber-500/70 hover:border-amber-500 dark:hover:border-amber-400 focus-within:border-amber-600 focus-within:ring-2 focus-within:ring-amber-600/15'
        : highlight
          ? 'bg-amber-50/60 dark:bg-amber-950/35 border-amber-400/80 dark:border-amber-500/60 hover:border-amber-500 focus-within:border-red-700 dark:focus-within:border-red-400 focus-within:ring-2 focus-within:ring-red-700/15'
          : 'bg-white dark:bg-slate-950/90 border-red-300/80 dark:border-red-500/50 hover:border-red-500 dark:hover:border-red-400 focus-within:border-red-700 dark:focus-within:border-red-400 focus-within:ring-2 focus-within:ring-red-700/15';

  const pencilColor =
    status === 'critical'
      ? 'text-rose-600 dark:text-rose-400'
      : status === 'warning'
        ? 'text-amber-600 dark:text-amber-400'
        : 'text-red-600/75 dark:text-red-400/85';

  const inputTextColor =
    status === 'critical'
      ? 'text-rose-800 dark:text-rose-200'
      : status === 'warning'
        ? 'text-amber-800 dark:text-amber-200'
        : 'text-slate-900 dark:text-slate-100';

  return (
    <label
      className={`editable-box inline-flex items-center gap-1.5 rounded-lg border shadow-2xs transition-all duration-150 cursor-text ${
        compact ? 'h-8 px-2' : 'h-9 px-2.5'
      } ${containerTheme} ${className}`}
    >
      <Pencil className={`w-3 h-3 ${pencilColor} shrink-0`} aria-hidden="true" />
      {prefix && (
        <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 select-none shrink-0">
          {prefix}
        </span>
      )}
      <input
        id={id}
        type="text"
        inputMode="decimal"
        role="spinbutton"
        aria-label={ariaLabel}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        value={displayValue}
        onFocus={handleFocus}
        onChange={handleChange}
        onBlur={commitAndBlur}
        onKeyDown={handleKeyDown}
        className={`w-full min-w-0 bg-transparent font-mono font-semibold tabular-nums focus:outline-none ${inputTextColor} ${
          compact ? 'text-xs' : 'text-[13px]'
        } ${align === 'right' ? 'text-right' : 'text-left'}`}
      />
      {suffix && (
        <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 select-none shrink-0">
          {suffix}
        </span>
      )}
    </label>
  );
};
