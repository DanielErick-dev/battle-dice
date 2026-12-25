"use client";

import { useEffect, useRef, type ReactNode } from "react";

interface ConfirmLeaveProps {
  title?: string;
  /** What leaving does to this match. */
  note: string;
  onStay: () => void;
  /** The link or button that really leaves, styled with LEAVE_ACTION. */
  children: ReactNode;
}

export const LEAVE_ACTION =
  "grid min-h-12 flex-1 place-items-center rounded-xl bg-white/5 px-4 text-sm font-bold tracking-wider text-zinc-200 uppercase ring-1 ring-white/20 transition hover:bg-white/10 hover:text-white";

/** "Really leave?" over a running match; staying has the focus, and Esc or a click outside also stays. */
export function ConfirmLeave({ title = "Sair da partida?", note, onStay, children }: ConfirmLeaveProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const stay = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    stay.current?.focus();
    return () => element?.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="leave-title"
      aria-describedby="leave-note"
      onCancel={(event) => {
        event.preventDefault();
        onStay();
      }}
      onClick={(event) => event.target === event.currentTarget && onStay()}
      className="pointer-events-auto m-auto w-[calc(100%-2rem)] max-w-sm bg-transparent p-0 text-white backdrop:bg-black/70 backdrop:backdrop-blur-sm"
    >
      <section className="hud-panel animate-in zoom-in-95 flex flex-col gap-5 p-6 text-center duration-200">
        <div>
          <h2 id="leave-title" className="text-lg font-black tracking-wider uppercase">
            {title}
          </h2>
          <p id="leave-note" className="mt-2 text-sm text-zinc-300">
            {note}
          </p>
        </div>
        <div className="flex gap-3">
          {children}
          <button
            ref={stay}
            type="button"
            onClick={onStay}
            className="min-h-12 flex-1 rounded-xl bg-orange-700 px-4 text-sm font-black tracking-wider text-white uppercase transition hover:bg-orange-600 active:scale-95"
          >
            Continuar
          </button>
        </div>
      </section>
    </dialog>
  );
}
