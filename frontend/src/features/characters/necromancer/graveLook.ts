/** What the Necromancer's dead and his magic share: their light, their size and how bones are lit. */
import { Color } from "three";

/** Everything of his is scaled from the models' 1.9 tall skeleton to stand just under a figure. */
export const DEAD_SCALE = 1.45;
/** The model's texture is a dark bone: brought up to the ivory of the card arts. */
export const IVORY = new Color(1.75, 1.62, 1.3);

/** Soul fire, in the three strengths effects add onto what's behind them. */
export const SOUL_LIGHT = new Color("#3dffb0");
export const SOUL_DEEP = new Color("#0b6b4c");
export const DEAD_EYES = new Color("#35ff9e").multiplyScalar(2.4);
/** In the Night of the Dead. */
export const WILD_EYES = new Color("#6dff8a").multiplyScalar(4.2);
/** The Plague's sickly yellow-green. */
export const PLAGUE_LIT = new Color("#9fbf3a");
export const PLAGUE_DARK = new Color("#2c3a10");
/** Turned earth, and the dust it throws up. */
export const SOIL = new Color("#2e241b");
export const DUST_LIT = new Color("#8d8068");
export const DUST_DARK = new Color("#3a3226");
