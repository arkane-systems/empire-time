const GAP = 14;
const EDGE = 8;

/** The words of the nearest part under the pointer that has any. */
const wordsAt = (target: EventTarget | null): string | null =>
  target instanceof Element ? (target.closest("[data-tip]")?.getAttribute("data-tip") ?? null) : null;

/**
 * Shows the `data-tip` of whatever the pointer is over, or whatever is tapped. The page must give the same words
 * elsewhere, since a drawing cannot be explored with a keyboard or a screen reader.
 */
export const showTips = (drawing: Element, tip: HTMLElement): void => {
  const hide = (): void => {
    tip.hidden = true;
  };
  const show = (event: MouseEvent): void => {
    const words = wordsAt(event.target);
    if (words === null) {
      hide();
      return;
    }
    tip.textContent = words;
    tip.hidden = false;
    const { width, height } = tip.getBoundingClientRect();
    const left = Math.min(event.clientX - width / 2, document.documentElement.clientWidth - width - EDGE);
    const above = event.clientY - height - GAP;
    tip.style.left = `${Math.max(EDGE, left)}px`;
    tip.style.top = `${above < EDGE ? event.clientY + GAP * 1.5 : above}px`;
  };

  drawing.addEventListener("pointermove", (event) => {
    if (event instanceof PointerEvent && event.pointerType !== "touch") {
      show(event);
    }
  });
  drawing.addEventListener("pointerleave", (event) => {
    if (event instanceof PointerEvent && event.pointerType !== "touch") {
      hide();
    }
  });
  drawing.addEventListener("click", (event) => {
    if (event instanceof MouseEvent) {
      show(event);
    }
  });
  document.addEventListener("pointerdown", (event) => {
    if (wordsAt(event.target) === null) {
      hide();
    }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      hide();
    }
  });
  document.addEventListener("scroll", hide, { passive: true });
};
