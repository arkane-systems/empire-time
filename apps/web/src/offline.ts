/**
 * Has the browser keep a copy of the page, so that the clock runs without a connection. A new version of the page takes
 * over when the reader is not looking, so that nothing changes under their eyes.
 */
export const keepCopy = (): void => {
  // Only where the page is published. A copy would get in the way of anyone working on it.
  if (location.protocol !== "https:" || !("serviceWorker" in navigator)) {
    return;
  }
  const workers = navigator.serviceWorker;
  // The first copy is of the very page that is open, so there is nothing to change.
  let changing = workers.controller !== null;
  workers.addEventListener("controllerchange", () => {
    if (!changing) {
      changing = true;
      return;
    }
    const reload = (): void => {
      if (document.hidden) {
        location.reload();
      }
    };
    document.addEventListener("visibilitychange", reload);
    reload();
  });
  workers.register("./worker.js").catch((error: unknown) => {
    // The page works as well without a copy.
    console.warn("This device keeps no copy of the clock.", error);
  });
};
