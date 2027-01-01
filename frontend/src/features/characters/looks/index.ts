import type { CrownId } from "../accessories/HeadCrown";
import type { CharacterId } from "..";
import type { Stain } from "./dye";

/** How an outfit changes a body. */
export interface LookStyle {
  stains?: readonly Stain[];
  /** Specks of light drifting up round them, in this colour. */
  sparks?: string;
  crown?: CrownId;
}

export interface Look extends LookStyle {
  /** Unique among its character's; also what travels to the other screens (see Player.look). */
  id: string;
  name: string;
  description: string;
  /** Its main colours, for the button that picks it. */
  swatch: readonly [string, string];
  /** The same outfit on their second form (Seraphiel once fallen). */
  fallen?: LookStyle;
}

// Hues in degrees: 0 red, 30 orange, 50 gold, 120 green, 180 cyan, 220 blue, 275 violet, 320 pink.
/** Two outfits each, in the order they open (see features/wardrobe). */
export const LOOKS: Readonly<Record<CharacterId, readonly [Look, Look]>> = {
  zarek: [
    {
      id: "blood",
      name: "Cavaleiro Sangrento",
      description: "O vazio dele bebeu sangue: cristais rubros no aço negro.",
      swatch: ["#1b0a10", "#e11d48"],
      stains: [
        {
          from: { hue: [265, 60], vivid: [0.08, 2] },
          to: { hue: 352, vivid: 1.5, tint: 0.2, bright: 1.15, lift: 0.95 },
        },
      ],
      sparks: "#ff2b4d",
    },
    {
      id: "aurora",
      name: "Vazio Boreal",
      description: "A armadura refletindo a aurora do fim do mundo.",
      swatch: ["#071a1c", "#2dd4bf"],
      stains: [
        {
          from: { hue: [265, 60], vivid: [0.08, 2] },
          to: { hue: 168, vivid: 1.3, tint: 0.15, bright: 1.15, lift: 0.95 },
        },
      ],
      sparks: "#5eead4",
    },
  ],
  enchantress: [
    {
      id: "midnight",
      name: "Rosa da Meia-Noite",
      description: "Veludo negro e violeta para o último baile.",
      swatch: ["#1e1033", "#7c3aed"],
      stains: [
        { from: { hue: [352, 14], vivid: [0.55, 2], height: [-1, 0.84] }, to: { hue: 268, vivid: 0.8, bright: 0.8 } },
      ],
    },
    {
      id: "emerald",
      name: "Dama Esmeralda",
      description: "Verde de ciúme, com a rosa de sempre no cabelo.",
      swatch: ["#043d2c", "#10b981"],
      stains: [
        { from: { hue: [352, 14], vivid: [0.55, 2], height: [-1, 0.84] }, to: { hue: 156, vivid: 0.95, bright: 0.8 } },
      ],
      crown: "rose",
    },
  ],
  morwen: [
    {
      id: "jade",
      name: "Lua de Jade",
      description: "A bruxa do pântano: o sangue do vestido virou veneno.",
      swatch: ["#0c1f14", "#22c55e"],
      stains: [{ from: { hue: [355, 16], vivid: [0.5, 2] }, to: { hue: 135, vivid: 0.85, bright: 0.9 } }],
      sparks: "#4ade80",
    },
    {
      id: "widow",
      name: "Viúva Azul",
      description: "Luto de seda azul, na noite em que a lua não voltou.",
      swatch: ["#0b1230", "#3b82f6"],
      stains: [{ from: { hue: [355, 16], vivid: [0.5, 2] }, to: { hue: 222, vivid: 0.85, bright: 0.95 } }],
    },
  ],
  alchemist: [
    {
      id: "sulphur",
      name: "Enxofre",
      description: "A capa manchada de âmbar de quem errou a dose, e gostou.",
      swatch: ["#3a2205", "#f59e0b"],
      stains: [
        { from: { hue: [120, 75], vivid: [0.15, 2] }, to: { hue: 38, vivid: 1.1, bright: 1.05 } },
        {
          from: { bright: [-1, 0.45], height: [-1, 0.88] },
          to: { hue: 34, vivid: 0.5, tint: 0.45, bright: 1.25, lift: 0.8 },
        },
      ],
    },
    {
      id: "cobalt",
      name: "Cobalto",
      description: "Tintura azul-rei, cara e proibida em três reinos.",
      swatch: ["#0a1c3f", "#38bdf8"],
      stains: [
        { from: { hue: [120, 75], vivid: [0.15, 2] }, to: { hue: 205, vivid: 1.15, bright: 1.05 } },
        {
          from: { bright: [-1, 0.45], height: [-1, 0.88] },
          to: { hue: 220, vivid: 0.5, tint: 0.5, bright: 1.25, lift: 0.8 },
        },
      ],
      sparks: "#7dd3fc",
    },
  ],
  monk: [
    {
      id: "saffron",
      name: "Manto Açafrão",
      description: "O hábito do templo, guardado desde os tempos de noviço.",
      swatch: ["#7c2d12", "#f59e0b"],
      stains: [
        { from: { hue: [225, 50], bright: [-1, 0.5] }, to: { hue: 24, vivid: 1, tint: 0.3, bright: 1.5, lift: 0.75 } },
      ],
    },
    {
      id: "pearl",
      name: "Trovão Branco",
      description: "Branco de mestre, com faíscas que não pedem licença.",
      swatch: ["#e5e7eb", "#facc15"],
      stains: [
        { from: { hue: [225, 50], bright: [-1, 0.5] }, to: { hue: 215, vivid: 0.15, bright: 1.35, lift: 0.4 } },
        { from: { bright: [-1, 0.22], height: [-1, 0.84] }, to: { hue: 215, vivid: 0.1, bright: 1.35, lift: 0.4 } },
      ],
      sparks: "#fde047",
    },
  ],
  archer: [
    {
      id: "autumn",
      name: "Folha de Outono",
      description: "As cores da mata quando ela se despede do verão.",
      swatch: ["#7c2d12", "#ea580c"],
      stains: [{ from: { hue: [100, 42], vivid: [0.15, 2] }, to: { hue: 20, vivid: 1.25, bright: 1.1 } }],
    },
    {
      id: "frost",
      name: "Sentinela do Inverno",
      description: "Camuflada de neve, só o arco a denuncia.",
      swatch: ["#cbd5e1", "#60a5fa"],
      stains: [{ from: { hue: [100, 42], vivid: [0.15, 2] }, to: { hue: 208, vivid: 0.45, bright: 1.3, lift: 0.7 } }],
      sparks: "#dbeafe",
    },
  ],
  jester: [
    {
      id: "venom",
      name: "Coringa Venenoso",
      description: "Verde e preto: a mesa inteira desconfia, e com razão.",
      swatch: ["#0f1f10", "#22c55e"],
      stains: [{ from: { hue: [355, 18], vivid: [0.45, 2] }, to: { hue: 130, vivid: 0.95, bright: 0.9 } }],
    },
    {
      id: "royal",
      name: "Bobo do Rei",
      description: "Púrpura da corte, pago com fichas que ele mesmo marcou.",
      swatch: ["#3b0764", "#eab308"],
      stains: [{ from: { hue: [355, 18], vivid: [0.45, 2] }, to: { hue: 276, vivid: 0.9, bright: 0.95 } }],
      sparks: "#fde047",
    },
  ],
  necromancer: [
    {
      id: "plague",
      name: "Senhor da Peste",
      description: "As almas dele apodreceram num laranja doentio.",
      swatch: ["#1c1005", "#f97316"],
      stains: [
        { from: { hue: [172, 60], vivid: [0.08, 2] }, to: { hue: 22, vivid: 1.5, tint: 0.3, bright: 1.5, lift: 0.8 } },
      ],
      sparks: "#fb923c",
    },
    {
      id: "amethyst",
      name: "Tumba Ametista",
      description: "A mortalha de um rei que preferia o roxo.",
      swatch: ["#150a26", "#a855f7"],
      stains: [
        {
          from: { hue: [172, 60], vivid: [0.08, 2] },
          to: { hue: 276, vivid: 1.4, tint: 0.25, bright: 1.6, lift: 0.8 },
        },
      ],
    },
  ],
  scribe: [
    {
      id: "inkwell",
      name: "Tinta Azul",
      description: "Trocou o sangue por tinta de escriba, e os contratos continuam ruins.",
      swatch: ["#0c1c3c", "#3b82f6"],
      stains: [
        { from: { hue: [350, 45], vivid: [0.2, 2] }, to: { hue: 214, vivid: 1.1, tint: 0.1, bright: 1.15 } },
        { from: { vivid: [-1, 0.35], bright: [0.3, 2] }, to: { hue: 212, vivid: 0.5, tint: 0.1, bright: 0.95 } },
      ],
    },
    {
      id: "pharaoh",
      name: "Faraó Esquecido",
      description: "As faixas douradas do dia em que foi enterrado rico.",
      swatch: ["#4a3208", "#eab308"],
      stains: [{ from: { vivid: [-1, 0.35], bright: [0.3, 2] }, to: { hue: 39, vivid: 0.7, tint: 0.45, bright: 1 } }],
      sparks: "#fde68a",
    },
  ],
  warden: [
    {
      id: "shroud",
      name: "Mortalha Branca",
      description: "O fantasma que nem tenta se esconder.",
      swatch: ["#e5e7eb", "#94a3b8"],
      stains: [{ from: { bright: [0.04, 0.75] }, to: { hue: 215, vivid: 0.25, bright: 1.15, lift: 0.5 } }],
      sparks: "#e0f2fe",
    },
    {
      id: "crimson",
      name: "Eclipse Carmim",
      description: "O capuz de quem roubou o rosto errado.",
      swatch: ["#1a0508", "#dc2626"],
      stains: [{ from: { bright: [0.03, 2] }, to: { hue: 354, vivid: 0.6, tint: 0.45, bright: 1.1, lift: 0.9 } }],
    },
  ],
  kage: [
    {
      id: "moonlit",
      name: "Lua Azul",
      description: "O clã inimigo usava azul. Ela guardou um de lembrança.",
      swatch: ["#0b1020", "#2563eb"],
      stains: [{ from: { hue: [355, 16], vivid: [0.5, 2] }, to: { hue: 222, vivid: 0.9, bright: 1.05 } }],
    },
    {
      id: "blossom",
      name: "Flor de Cerejeira",
      description: "Rosa claro no escuro: a última coisa que se vê na primavera.",
      swatch: ["#1f1120", "#f472b6"],
      stains: [{ from: { hue: [355, 16], vivid: [0.5, 2] }, to: { hue: 332, vivid: 0.6, bright: 1.35, lift: 0.85 } }],
      sparks: "#fbcfe8",
    },
  ],
  fairy: [
    {
      id: "spring",
      name: "Primavera",
      description: "O que floresce quando até o gelo se apaixona.",
      swatch: ["#fbcfe8", "#ec4899"],
      stains: [
        { from: { hue: [208, 40], vivid: [0.1, 2], height: [-1, 0.82] }, to: { hue: 330, vivid: 0.95, bright: 1.05 } },
      ],
      sparks: "#f9a8d4",
    },
    {
      id: "violet",
      name: "Crepúsculo de Gelo",
      description: "Lilás do fim da tarde, quando a neve muda de cor.",
      swatch: ["#c4b5fd", "#7c3aed"],
      stains: [
        { from: { hue: [208, 40], vivid: [0.1, 2], height: [-1, 0.82] }, to: { hue: 265, vivid: 0.95, bright: 1 } },
      ],
    },
  ],
  zephyr: [
    {
      id: "volcano",
      name: "Filho do Vulcão",
      description: "O manto do mestre do fogo, com a barra ainda quente.",
      swatch: ["#450a0a", "#ef4444"],
      stains: [
        {
          from: { hue: [130, 65], vivid: [0.08, 2], bright: [-1, 0.6], height: [-1, 0.59] },
          to: { hue: 6, vivid: 1.3, tint: 0.35, bright: 1.6, lift: 0.9 },
        },
        {
          from: { hue: [130, 65], vivid: [0.08, 2], bright: [-1, 0.6], height: [0.7, 0.9] },
          to: { hue: 6, vivid: 1.3, tint: 0.35, bright: 1.6, lift: 0.9 },
        },
        {
          from: { bright: [-1, 0.2], height: [-1, 0.6] },
          to: { hue: 8, vivid: 0.4, tint: 0.45, bright: 1.3, lift: 0.8 },
        },
      ],
      sparks: "#fb923c",
    },
    {
      id: "tide",
      name: "Maré Alta",
      description: "O azul fundo de quem aprendeu com o mar.",
      swatch: ["#0c2340", "#0ea5e9"],
      stains: [
        {
          from: { hue: [130, 65], vivid: [0.08, 2], bright: [-1, 0.6], height: [-1, 0.59] },
          to: { hue: 210, vivid: 1.1, tint: 0.3, bright: 1.45, lift: 0.9 },
        },
        {
          from: { hue: [130, 65], vivid: [0.08, 2], bright: [-1, 0.6], height: [0.7, 0.9] },
          to: { hue: 210, vivid: 1.1, tint: 0.3, bright: 1.45, lift: 0.9 },
        },
        {
          from: { bright: [-1, 0.2], height: [-1, 0.6] },
          to: { hue: 216, vivid: 0.4, tint: 0.45, bright: 1.3, lift: 0.8 },
        },
      ],
    },
  ],
  themis: [
    {
      id: "scarlet",
      name: "Juíza Escarlate",
      description: "A toga dos processos que não têm recurso.",
      swatch: ["#4c0519", "#e11d48"],
      stains: [
        {
          from: { vivid: [-1, 0.62], bright: [-1, 0.32], height: [-1, 0.765] },
          to: { hue: 350, vivid: 0.3, tint: 0.65, bright: 1.4, lift: 0.8 },
        },
      ],
    },
    {
      id: "olive",
      name: "Oráculo de Oliva",
      description: "O verde dos ramos que coroavam os justos.",
      swatch: ["#14321f", "#84cc16"],
      stains: [
        {
          from: { vivid: [-1, 0.62], bright: [-1, 0.32], height: [-1, 0.765] },
          to: { hue: 138, vivid: 0.3, tint: 0.45, bright: 1.25, lift: 0.8 },
        },
      ],
      sparks: "#fde68a",
    },
  ],
  akane: [
    {
      id: "blueflame",
      name: "Brasa Fria",
      description: "O uniforme azul da escola de onde ele também foi expulso.",
      swatch: ["#0b1a33", "#3b82f6"],
      stains: [
        { from: { hue: [12, 24], vivid: [0.6, 2], height: [-1, 0.84] }, to: { hue: 216, vivid: 0.95, bright: 1 } },
      ],
    },
    {
      id: "ash",
      name: "Cinza e Ouro",
      description: "Depois do incêndio, só sobrou o que brilhava.",
      swatch: ["#d6d3d1", "#f59e0b"],
      stains: [
        {
          from: { vivid: [-1, 0.3], bright: [-1, 0.4], height: [-1, 0.84] },
          to: { hue: 30, vivid: 0.3, tint: 0.04, bright: 1.1, lift: 0.5 },
        },
        {
          from: { bright: [-1, 0.2], height: [-1, 0.84] },
          to: { hue: 30, vivid: 0.1, tint: 0.05, bright: 1.1, lift: 0.5 },
        },
        { from: { hue: [12, 24], vivid: [0.6, 2], height: [-1, 0.84] }, to: { hue: 42, vivid: 0.9, bright: 1.15 } },
      ],
      sparks: "#fdba74",
    },
  ],
  bjorn: [
    {
      id: "shadow",
      name: "Lobo Negro",
      description: "A alcateia conta que ele só aparece em noite sem lua.",
      swatch: ["#0f172a", "#475569"],
      stains: [
        {
          from: { vivid: [-1, 0.3], bright: [0.3, 2] },
          to: { hue: 222, vivid: 0.5, tint: 0.1, bright: 0.42, lift: 1.3 },
        },
      ],
    },
    {
      id: "ember",
      name: "Lobo do Crepúsculo",
      description: "Pelo cor de brasa, herança de uma avó raposa que ele nega.",
      swatch: ["#7c2d12", "#fb923c"],
      stains: [{ from: { vivid: [-1, 0.3], bright: [0.2, 2] }, to: { hue: 24, vivid: 0.6, tint: 0.42, bright: 0.95 } }],
    },
  ],
  auric: [
    {
      id: "coral",
      name: "Rei de Coral",
      description: "As escamas vermelhas do recife que ele jurou proteger.",
      swatch: ["#7f1d1d", "#fb7185"],
      stains: [{ from: { hue: [190, 45], vivid: [0.2, 2] }, to: { hue: 355, vivid: 0.95, bright: 1.1 } }],
    },
    {
      id: "moonsilver",
      name: "Prata das Marés",
      description: "O ouro lavado pela lua até virar prata.",
      swatch: ["#cbd5e1", "#1e3a8a"],
      stains: [
        {
          from: { hue: [42, 18], vivid: [0.35, 2], height: [-1, 0.87] },
          to: { hue: 212, vivid: 0.12, bright: 1.1, lift: 0.85 },
        },
      ],
      sparks: "#bae6fd",
    },
  ],
  seraphiel: [
    {
      id: "dawn",
      name: "Primeira Alvorada",
      description: "A armadura de ouro das paradas do céu.",
      swatch: ["#fde68a", "#f59e0b"],
      stains: [
        {
          from: { vivid: [-1, 0.28], bright: [0.2, 2], height: [-1, 0.86] },
          to: { hue: 42, vivid: 0.6, tint: 0.42, bright: 1.05 },
        },
      ],
      sparks: "#fde68a",
      fallen: {
        stains: [
          {
            from: { vivid: [-1, 0.45], bright: [-1, 0.3], height: [-1, 0.86] },
            to: { hue: 40, vivid: 0.4, tint: 0.5, bright: 1.5, lift: 0.75 },
          },
        ],
        sparks: "#fbbf24",
      },
    },
    {
      id: "twilight",
      name: "Guarda da Noite",
      description: "Azul-noite, para quem vigia enquanto os outros rezam.",
      swatch: ["#0f1c4d", "#93c5fd"],
      stains: [
        {
          from: { vivid: [-1, 0.28], bright: [0.2, 2], height: [-1, 0.86] },
          to: { hue: 224, vivid: 0.6, tint: 0.45, bright: 0.7, lift: 1.2 },
        },
      ],
      fallen: {
        stains: [
          {
            from: { vivid: [-1, 0.45], bright: [-1, 0.3], height: [-1, 0.86] },
            to: { hue: 258, vivid: 0.4, tint: 0.5, bright: 1.4, lift: 0.75 },
          },
        ],
      },
    },
  ],
  cronos: [
    {
      id: "silver",
      name: "Relógio Lunar",
      description: "As engrenagens de prata que só giram à noite.",
      swatch: ["#cbd5e1", "#475569"],
      stains: [
        {
          from: { hue: [32, 24], vivid: [0.3, 2] },
          to: { hue: 215, vivid: 0.2, bright: 1.15, lift: 0.85 },
        },
      ],
    },
    {
      id: "verdigris",
      name: "Cobre Esquecido",
      description: "Séculos de chuva deram a ele a cor das estátuas.",
      swatch: ["#134e4a", "#5eead4"],
      stains: [{ from: { hue: [32, 24], vivid: [0.3, 2] }, to: { hue: 168, vivid: 0.75, bright: 1.05 } }],
      sparks: "#99f6e4",
    },
  ],
  alva: [
    {
      id: "onyx",
      name: "Ônix",
      description: "A versão que a fabricante jura nunca ter feito.",
      swatch: ["#111827", "#22d3ee"],
      stains: [
        {
          from: { vivid: [-1, 0.22], bright: [0.35, 2] },
          to: { hue: 220, vivid: 0.6, tint: 0.14, bright: 0.42, lift: 1.3 },
        },
      ],
      sparks: "#22d3ee",
    },
    {
      id: "hazard",
      name: "Protótipo 07",
      description: "Amarelo de teste: mantenha distância do reator.",
      swatch: ["#eab308", "#1f2937"],
      stains: [
        { from: { vivid: [-1, 0.22], bright: [0.45, 2] }, to: { hue: 44, vivid: 0.5, tint: 0.72, bright: 0.98 } },
      ],
    },
  ],
  vinicius: [
    {
      id: "sunday",
      name: "Roupa de Domingo",
      description: "A que a mãe manda guardar para a missa.",
      swatch: ["#1d4ed8", "#93c5fd"],
      stains: [
        {
          from: { bright: [-1, 0.3], height: [0.25, 0.62] },
          to: { hue: 218, vivid: 0.3, tint: 0.5, bright: 1.7, lift: 0.7 },
        },
        {
          from: { vivid: [-1, 0.24], bright: [0.5, 2], height: [0.935, 2] },
          to: { hue: 218, vivid: 0.4, tint: 0.5, bright: 0.85 },
        },
      ],
    },
    {
      id: "harvest",
      name: "Rei da Roça",
      description: "Verde-milharal, aprovado pelas galinhas.",
      swatch: ["#166534", "#facc15"],
      stains: [
        {
          from: { bright: [-1, 0.3], height: [0.25, 0.62] },
          to: { hue: 125, vivid: 0.3, tint: 0.5, bright: 1.5, lift: 0.7 },
        },
        {
          from: { vivid: [-1, 0.24], bright: [0.5, 2], height: [0.935, 2] },
          to: { hue: 46, vivid: 0.5, tint: 0.65, bright: 1 },
        },
      ],
      sparks: "#fde047",
    },
  ],
};

/** The outfit a character wears as their figure needs it, always the same object; null for the original or an unknown one. */
export function lookOf(character: CharacterId, id: string | null | undefined, fallen = false): LookStyle | null {
  const look = id ? LOOKS[character].find((other) => other.id === id) : undefined;
  return (fallen ? look?.fallen : look) ?? null;
}
