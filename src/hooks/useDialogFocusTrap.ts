import { RefObject, useEffect, useRef } from 'react';

const activeDialogStack: symbol[] = [];

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

function isElementVisible(el: HTMLElement): boolean {
  if (!el.isConnected) return false;
  if (el.closest('[hidden], [aria-hidden="true"], [inert]')) return false;
  const style = window.getComputedStyle(el);
  if (style.visibility === 'hidden' || style.display === 'none') return false;
  return el.getClientRects().length > 0;
}

function isElementFocusable(el: HTMLElement): boolean {
  if (!isElementVisible(el)) return false;
  if ((el as HTMLButtonElement).disabled) return false;
  if (el.tabIndex < 0) return false;
  return true;
}

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    isElementFocusable
  );
}

export interface UseDialogFocusTrapOptions {
  isOpen: boolean;
  containerRef: RefObject<HTMLElement | null>;
  onClose?: () => void;
  initialFocusRef?: RefObject<HTMLElement | null>;
  fallbackReturnFocusRef?: RefObject<HTMLElement | null>;
  restoreFocus?: boolean;
}

export function useDialogFocusTrap({
  isOpen,
  containerRef,
  onClose,
  initialFocusRef,
  fallbackReturnFocusRef,
  restoreFocus = true,
}: UseDialogFocusTrapOptions): void {
  const dialogIdRef = useRef<symbol>(Symbol('dialog'));
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return;
    const container = containerRef.current;
    if (!container) return;

    const dialogId = dialogIdRef.current;
    if (!activeDialogStack.includes(dialogId)) {
      activeDialogStack.push(dialogId);
    }

    const active = document.activeElement;
    if (active instanceof HTMLElement && !container.contains(active)) {
      previousFocusRef.current = active;
    }

    const rafId = window.requestAnimationFrame(() => {
      if (activeDialogStack[activeDialogStack.length - 1] !== dialogId) return;
      const currentContainer = containerRef.current;
      if (!currentContainer || !currentContainer.isConnected) return;

      const requestedInitial = initialFocusRef?.current;
      const target =
        requestedInitial &&
        currentContainer.contains(requestedInitial) &&
        isElementFocusable(requestedInitial)
          ? requestedInitial
          : getFocusableElements(currentContainer)[0] ?? currentContainer;

      target.focus({ preventScroll: true });
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (activeDialogStack[activeDialogStack.length - 1] !== dialogId) return;
      const currentContainer = containerRef.current;
      if (!currentContainer) return;

      if (event.key === 'Escape') {
        if (event.defaultPrevented) return;
        event.preventDefault();
        event.stopPropagation();
        onCloseRef.current?.();
        return;
      }

      if (event.key === 'Tab') {
        const focusables = getFocusableElements(currentContainer);
        if (focusables.length === 0) {
          event.preventDefault();
          currentContainer.focus({ preventScroll: true });
          return;
        }

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const currentActive = document.activeElement;

        if (!(currentActive instanceof HTMLElement) || !currentContainer.contains(currentActive)) {
          event.preventDefault();
          (event.shiftKey ? last : first).focus({ preventScroll: true });
          return;
        }

        if (event.shiftKey && currentActive === first) {
          event.preventDefault();
          last.focus({ preventScroll: true });
        } else if (!event.shiftKey && currentActive === last) {
          event.preventDefault();
          first.focus({ preventScroll: true });
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('keydown', handleKeyDown);

      const idx = activeDialogStack.lastIndexOf(dialogId);
      const wasTopMost = idx !== -1 && idx === activeDialogStack.length - 1;
      if (idx !== -1) {
        activeDialogStack.splice(idx, 1);
      }

      if (restoreFocus && wasTopMost) {
        const prev = previousFocusRef.current;
        const fallback = fallbackReturnFocusRef?.current;

        if (prev && isElementFocusable(prev)) {
          prev.focus({ preventScroll: true });
        } else if (fallback && isElementVisible(fallback)) {
          fallback.focus({ preventScroll: true });
        }
      }

      previousFocusRef.current = null;
    };
  }, [isOpen, containerRef, initialFocusRef, fallbackReturnFocusRef, restoreFocus]);
}
