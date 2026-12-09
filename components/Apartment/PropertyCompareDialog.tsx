"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { getCompareCandidates } from "./getCompareCandidates";
import ComparePicker from "./ComparePicker";
import type { Apartment } from "../../types/apartment";

export default function PropertyCompareDialog({ base, className = "cursor-pointer", label = "비교하기 +" }: {
  base: Pick<Apartment, "slug" | "name" | "cityName" | "districtName">;
  className?: string;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const [candidates, setCandidates] = useState<Awaited<ReturnType<typeof getCompareCandidates>>>();
  const [failed, setFailed] = useState(false);
  const loading = useRef(false);

  async function loadCandidates() {
    if (loading.current || candidates) return;
    loading.current = true;
    setFailed(false);
    try {
      setCandidates(await getCompareCandidates(base));
    } catch {
      setFailed(true);
    } finally {
      loading.current = false;
    }
  }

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
    <>
      <button ref={trigger} type="button" aria-haspopup="dialog" aria-expanded={open} className={className} onClick={() => { setOpen(true); void loadCandidates(); }}>
        {label}
      </button>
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
            {candidates ? (
              <ComparePicker base={base} candidates={candidates} />
            ) : failed ? (
              <div className="px-2 py-3 text-sm" role="status">
                비교할 단지를 불러오지 못했어요.
                <button type="button" className="ml-2 underline" onClick={() => { void loadCandidates(); }}>다시 시도</button>
              </div>
            ) : (
              <p className="px-2 py-3 text-sm" role="status">비교할 단지를 불러오는 중이에요.</p>
            )}
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
