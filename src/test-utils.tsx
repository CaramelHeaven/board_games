import { render } from "@testing-library/preact";
import type { ComponentChildren } from "preact";
import { games, type Game, type GameId } from "@/data/games";
import { LocaleProvider } from "@/i18n/LocaleProvider";

/** Renders inside the provider every component expects to find above it. */
export function renderWithLocale(ui: ComponentChildren) {
  const result = render(<LocaleProvider>{ui}</LocaleProvider>);
  return {
    ...result,
    rerender: (next: ComponentChildren) => {
      result.rerender(<LocaleProvider>{next}</LocaleProvider>);
    },
  };
}

export function gameById(id: GameId): Game {
  const game = games.find((candidate) => candidate.id === id);
  if (!game) {
    throw new Error(`no game ${id}`);
  }
  return game;
}
