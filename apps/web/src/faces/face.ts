import type { ClockState } from "../state.ts";

/**
 * Moves a drawn face to a time. `ease` is how much of the remaining way each part may go: 1 puts it straight there.
 * Returns whether any part is still on its way.
 */
export type MoveFace = (state: ClockState, ease: number) => boolean;

/** A clock face. Every face is one of these, so that one can stand in for another. */
export interface Face {
  /** A class for the style sheet. */
  readonly id: string;
  /** Draws the face into an empty square SVG, and returns what moves it. */
  readonly draw: (svg: SVGSVGElement) => MoveFace;
}
