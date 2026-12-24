import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { cn } from "../../utils/cn";

const FOCUSABLE =
  'a[href],button:not([disabled]),textarea:not([disabled]),input:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])';

/**
 * Accessible modal dialog, adapted from the fullapp (sellsure-ai) Dialog so
 * ported pages share one overlay, focus trap and Escape behaviour. The app
 * scrolls inside <main>, so every scroll container is locked while open and
 * the scrollbar gap is compensated to avoid a sideways jump.
 */
export function Dialog({ open, onClose, children, title, description, initialFocusRef, className }) {
  const panelRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const handleEscape = (event) => event.key === "Escape" && onClose?.();
    document.addEventListener("keydown", handleEscape);

    const scrollers = [document.body, ...document.querySelectorAll("main, [data-dialog-scroll]")].filter(
      (el, index, arr) => arr.indexOf(el) === index
    );
    const saved = scrollers.map((el) => ({ el, overflow: el.style.overflow, paddingRight: el.style.paddingRight }));
    const gap = window.innerWidth - document.documentElement.clientWidth;
    for (const { el } of saved) {
      el.style.overflow = "hidden";
      if (gap > 0) el.style.paddingRight = `${gap}px`;
    }

    return () => {
      document.removeEventListener("keydown", handleEscape);
      for (const { el, overflow, paddingRight } of saved) {
        el.style.overflow = overflow;
        el.style.paddingRight = paddingRight;
      }
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return undefined;
    const panel = panelRef.current;
    if (!panel) return undefined;
    (initialFocusRef?.current ?? panel.querySelector(FOCUSABLE))?.focus();

    const handleTab = (event) => {
      if (event.key !== "Tab") return;
      const items = [...panel.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    panel.addEventListener("keydown", handleTab);
    return () => panel.removeEventListener("keydown", handleTab);
  }, [open, initialFocusRef]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4" onClick={onClose}>
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" aria-hidden="true" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={typeof title === "string" ? title : undefined}
        className={cn(
          "animate-fadeIn relative z-10 max-h-[calc(100dvh-1.5rem)] w-full max-w-lg overflow-y-auto overscroll-contain rounded-xl border border-border bg-card p-5 text-foreground shadow-lg sm:max-h-[calc(100dvh-2rem)] sm:p-6",
          className
        )}
        onClick={(event) => event.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          aria-label="Close"
          type="button"
        >
          <X className="h-4 w-4" />
        </button>
        {(title || description) && (
          <div className="mb-4">
            {title && <h2 className="text-lg font-semibold">{title}</h2>}
            {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
          </div>
        )}
        {children}
      </div>
    </div>
  );
}

export default Dialog;
