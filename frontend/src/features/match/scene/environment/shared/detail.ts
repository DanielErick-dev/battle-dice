import { createContext } from "react";

/** Low quality, picked or stepped down to: dense scenery (grass blades, particles) draws less of itself. */
export const LowDetailContext = createContext(false);

/** The island is the board on show: effects that only belong outdoors among trees (blown leaves) read it. */
export const AmongTreesContext = createContext(false);
