import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/preact";
import { afterEach } from "vitest";
import { resetHydrationForTests } from "@/components/useExternalStore";
import { resetSavedScoresForTests } from "@/components/useScoreSheet";
import { resetLocaleForTests } from "@/i18n/LocaleProvider";
import { resetExpansionsForTests } from "@/scoring/expansions";

/*
 * Vitest runs without globals, so Testing Library cannot register its own
 * cleanup. Every store in the app keeps module-level state that a reload would
 * drop; each test starts from that freshly loaded page.
 */
afterEach(() => {
  cleanup();
  window.localStorage.clear();
  resetHydrationForTests();
  resetSavedScoresForTests();
  resetLocaleForTests();
  resetExpansionsForTests();
});
