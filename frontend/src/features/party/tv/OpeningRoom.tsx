/** Shown while the TV page loads and again while it opens the room, or when it couldn't. */
export function OpeningRoom({ error = null, onRetry }: { error?: string | null; onRetry?: () => void }) {
  return (
    <main className="grid h-dvh place-content-center justify-items-center gap-4 bg-[#05060b] px-6 text-center text-sm tracking-widest text-zinc-500 uppercase">
      {error ? (
        <>
          <p role="alert" className="max-w-md text-base tracking-normal text-red-200 normal-case">
            {error}
          </p>
          <button
            type="button"
            onClick={onRetry}
            className="rounded-xl bg-orange-700 px-6 py-3 font-black text-white hover:bg-orange-600"
          >
            Tentar de novo
          </button>
        </>
      ) : (
        "Abrindo a sala…"
      )}
    </main>
  );
}
