import type { CopyEntries } from "./types";

/** The cards played for a teammate. */
export const alliesCopy = {
  breathShared: {
    title: "FÔLEGO COMPARTILHADO!",
    tone: "text-emerald-300",
    subtitle: ({ count = 0, ally }, name) => {
      const gained = [count > 0 && `${count} de energia`, ally?.freed && "uma vez perdida de volta"].filter(Boolean);
      return `${ally?.from || "O aliado"} deu a ${name}: ${gained.join(" e ") || "nada, já estava no máximo"}`;
    },
  },
  battleCried: {
    title: "GRITO DE GUERRA!",
    tone: "text-amber-300",
    subtitle: ({ count = 0 }) => `O time todo soma +${count} na próxima rolagem`,
  },
} satisfies CopyEntries;
