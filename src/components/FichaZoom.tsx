"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";

export function FichaZoom({ characterId, characterName }: { characterId: string; characterName: string }) {
  const [open, setOpen] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 rounded-full border border-border bg-surface-2 px-4 py-2 text-[13px] font-medium text-ink transition-colors hover:border-gold/60"
      >
        Ver ficha completa
        <span aria-hidden>⤢</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-black/90 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={`Ficha completa de ${characterName}`}
          onClick={() => setOpen(false)}
        >
          <div className="flex items-center justify-between gap-2 px-3 py-2.5 sm:px-4 sm:py-3">
            <p className="truncate font-display text-xs text-ink/80 sm:text-sm">{characterName}</p>
            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() => setZoomed((v) => !v)}
                className="whitespace-nowrap rounded-full border border-white/20 px-2.5 py-1.5 text-[11px] font-medium text-white hover:border-white/50 sm:px-3 sm:text-xs"
              >
                {zoomed ? "Ajustar" : "Ampliar"}
              </button>
              <button
                ref={closeRef}
                type="button"
                onClick={() => setOpen(false)}
                className="whitespace-nowrap rounded-full border border-white/20 px-2.5 py-1.5 text-[11px] font-medium text-white hover:border-white/50 sm:px-3 sm:text-xs"
                aria-label="Fechar"
              >
                ✕
              </button>
            </div>
          </div>
          <div
            className="relative flex-1 overflow-auto px-2 pb-4"
            style={{ touchAction: "pan-x pan-y pinch-zoom" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={zoomed ? "inline-block min-w-full" : "flex min-h-full items-center justify-center"}>
              <Image
                src={`/characters/full/${characterId}.jpg`}
                alt={`Ficha completa de ${characterName}`}
                width={1800}
                height={1067}
                onClick={() => setZoomed((v) => !v)}
                className={zoomed ? "h-auto w-[1800px] max-w-none cursor-zoom-out" : "h-auto max-h-[85vh] w-auto cursor-zoom-in"}
                priority={false}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
