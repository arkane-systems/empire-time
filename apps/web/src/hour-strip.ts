import type { ClockState } from "./state.ts";

const WIDTH = 640;
const FOOT = 170;
const TOP = 50;

/** The hour drawn as a hill, with a mark where the time is now: the page's key to rising and falling minutes. */
export const hourStrip = (state: ClockState): { x: number; y: number; name: string; peak: string } => ({
  x: Math.round(state.unit * WIDTH * 10) / 10,
  y: Math.round((FOOT - (1 - Math.abs(state.unit * 2 - 1)) * (FOOT - TOP)) * 10) / 10,
  name: state.fields.name,
  peak: state.night ? "72" : "36",
});
