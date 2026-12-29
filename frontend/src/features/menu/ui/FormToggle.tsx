import { cn } from "@/lib/utils";

const FORMS = [
  { fallen: false, label: "Anjo de Luz", on: "bg-amber-300/30 text-white" },
  { fallen: true, label: "Anjo Caído", on: "bg-red-700/60 text-white" },
];

/** Seraphiel's two forms, to see either one on the stage. */
export function FormToggle({
  fallen,
  onChange,
  className,
}: {
  fallen: boolean;
  onChange: (fallen: boolean) => void;
  className?: string;
}) {
  return (
    <div role="group" aria-label="Forma" className={cn("grid grid-cols-2 gap-1 rounded-xl bg-black/30 p-1", className)}>
      {FORMS.map((form) => (
        <button
          key={form.label}
          type="button"
          aria-pressed={fallen === form.fallen}
          onClick={() => onChange(form.fallen)}
          className={cn(
            "rounded-lg px-3 py-1.5 text-[11px] font-black tracking-wider uppercase transition",
            fallen === form.fallen ? form.on : "text-zinc-400 hover:text-zinc-200",
          )}
        >
          {form.label}
        </button>
      ))}
    </div>
  );
}
