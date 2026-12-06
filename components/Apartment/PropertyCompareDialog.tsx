"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";

export default function PropertyCompareDialog({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButton.current?.focus();
    const opener = trigger.current;
    return () => {
      document.body.style.overflow = previousOverflow;
      opener?.focus();
    };
  }, [open]);

  return (
    <div className="property-quick-links items-center">
      <button ref={trigger} type="button" aria-haspopup="dialog" aria-expanded={open} className="cursor-pointer" onClick={() => setOpen(true)}>
        비교하기 +
      </button>
      <Link href="/favorites">관심단지 보기 ♡</Link>
      {open && createPortal(
        <div className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-black/20 px-4 pt-12 sm:pt-24"
          onClick={(event) => { if (event.target === event.currentTarget) setOpen(false); }}>
          <div ref={dialog} role="dialog" aria-modal="true" aria-labelledby={titleId}
            className="max-h-[75vh] w-full max-w-xl overflow-y-auto overscroll-contain rounded-2xl border border-zinc-200 bg-white p-4 shadow-xl sm:p-5"
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                event.preventDefault();
                setOpen(false);
              }
              if (event.key !== "Tab") return;
              const controls = dialog.current?.querySelectorAll<HTMLElement>("button:not(:disabled), input:not(:disabled), a[href]");
              const first = controls?.[0];
              const last = controls?.[controls.length - 1];
              if (event.shiftKey && document.activeElement === first && last) {
                event.preventDefault();
                last.focus();
              } else if (!event.shiftKey && document.activeElement === last && first) {
                event.preventDefault();
                first.focus();
              }
            }}>
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 id={titleId} className="text-lg font-extrabold">비교할 단지 선택</h2>
              <button ref={closeButton} type="button" onClick={() => setOpen(false)}
                className="min-h-11 cursor-pointer rounded-lg px-3 py-2 text-sm font-semibold hover:bg-zinc-100">
                닫기
              </button>
            </div>
            {children}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
