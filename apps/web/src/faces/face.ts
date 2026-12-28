import type { ClockState } from "../state.ts";

/**
 * Moves a drawn face to a time. `ease` is how much of the remaining way each part may go: 1 puts it straight there, and
 * is what a reader who wants less motion always gets. Returns whether any part is still on its way.
 */
export type MoveFace = (state: ClockState, ease: number) => boolean;

/** A clock face. Every face is one of these, so that one can stand in for another. */
export interface Face {
  /** A name for the style sheet, the page and the face's address. */
  readonly id: string;
  /** Draws the face into an empty square element, and returns what moves it. */
  readonly draw: (box: HTMLElement) => MoveFace;
  /** What the face shows, in words, for a reader who cannot see it. It changes no more than once a minute. */
  readonly describe: (state: ClockState) => string;
}

/** A face that is one SVG, with the middle of the dial at 0, 0 and its edges at 500. */
export const svgFace = (id: string, draw: (svg: SVGSVGElement) => MoveFace): Face => ({
  id,
  draw: (box) => {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "-500 -500 1000 1000");
    box.append(svg);
    return draw(svg);
  },
  describe: ({ instant }) =>
    `An ornate clock face showing ${instant.toLongString({ weekday: true, precision: "minute" })}`,
});
