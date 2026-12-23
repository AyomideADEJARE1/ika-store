import { useEffect, useRef, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

let open = 0;

/**
 * A modal dialog rendered over the page. While it is open it:
 * - makes the rest of the page (#root) inert, so focus and screen readers stay inside;
 * - moves focus in (to `initialFocus`, or the dialog itself) and keeps Tab cycling inside;
 * - closes on Escape or a click on the backdrop (only if the press started on the backdrop);
 * - returns focus to whatever opened it when it closes.
 */
export function Modal({ onClose, overlayClassName, className, labelledBy, label, initialFocus, children }: {
  onClose: () => void;
  overlayClassName: string;
  className: string;
  labelledBy?: string;
  label?: string;
  initialFocus?: RefObject<HTMLElement>;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  const pressedBackdrop = useRef(false);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const root = document.getElementById("root");
    const overflow = document.body.style.overflow;
    open += 1;
    root?.setAttribute("inert", "");
    document.body.style.overflow = "hidden";
    (initialFocus?.current ?? dialog.current)?.focus();

    const onKey = (e: KeyboardEvent) => {
      const el = dialog.current;
      if (!el || e.defaultPrevented) return;
      if (e.key === "Escape") { e.preventDefault(); close.current(); return; }
      if (e.key !== "Tab") return;
      const items = Array.from(el.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((n) => n.offsetParent !== null || n === document.activeElement);
      if (!items.length) { e.preventDefault(); el.focus(); return; }
      const first = items[0], last = items[items.length - 1];
      const active = document.activeElement as HTMLElement | null;
      if (!active || !el.contains(active)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
      else if (e.shiftKey && (active === first || active === el)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && active === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);

    return () => {
      document.removeEventListener("keydown", onKey);
      open -= 1;
      if (open === 0) { root?.removeAttribute("inert"); document.body.style.overflow = overflow; }
      if (opener && document.contains(opener)) opener.focus();
    };
    // Runs once per opening, so focus is captured and restored around the dialog's whole life.
  }, []);

  return createPortal(
    <div
      className={overlayClassName}
      onMouseDown={(e) => { pressedBackdrop.current = e.target === e.currentTarget; }}
      onClick={(e) => { if (e.target === e.currentTarget && pressedBackdrop.current) close.current(); }}
    >
      <div ref={dialog} className={className} role="dialog" aria-modal="true" aria-labelledby={labelledBy} aria-label={label} tabIndex={-1}>
        {children}
      </div>
    </div>,
    document.body,
  );
}

/** Moves focus to an element by id after React has updated the page, e.g. when the focused control disappears. */
export function focusById(id: string) {
  requestAnimationFrame(() => document.getElementById(id)?.focus());
}
