import { useLayoutEffect, useRef, useState } from "preact/hooks";

/*
 * Set once the first effect anywhere has run, i.e. once the prerendered markup
 * has been hydrated. From then on a component mounting fresh can read the live
 * value straight away instead of starting from the server snapshot.
 */
let hydrated = false;

/**
 * Reads external state (localStorage) the way React's useSyncExternalStore
 * does, including the part Preact's compat shim leaves out: the server
 * snapshot.
 *
 * The page is prerendered with the server snapshot — the default language, no
 * expansions — and hydration must see exactly that markup, or Preact keeps the
 * prerendered text where it no longer belongs. So the first render during
 * hydration returns the server value, and a layout effect switches to the
 * client value before the browser paints.
 *
 * `getSnapshot` must return a referentially stable value while nothing has
 * changed; both stores in this project cache for exactly that reason.
 */
export function useExternalStore<T>(
  subscribe: (onChange: () => void) => () => void,
  getSnapshot: () => T,
  getServerSnapshot: () => T,
): T {
  const [value, setValue] = useState<T>(() =>
    hydrated ? getSnapshot() : getServerSnapshot(),
  );

  // The latest reader, so an inline arrow does not resubscribe every render.
  const readRef = useRef(getSnapshot);
  useLayoutEffect(() => {
    readRef.current = getSnapshot;
  });

  useLayoutEffect(() => {
    hydrated = true;
    const sync = () => {
      setValue(() => readRef.current());
    };
    sync();
    return subscribe(sync);
  }, [subscribe]);

  return value;
}

/** Test hook: return to the "not yet hydrated" state. */
export function resetHydrationForTests(): void {
  hydrated = false;
}
