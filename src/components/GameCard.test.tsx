import { fireEvent, screen } from "@testing-library/preact";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { GameCard } from "@/components/GameCard";
import { gameById, renderWithLocale } from "@/test-utils";

describe("GameCard", () => {
  const game = gameById("wingspan");

  it("is a toggle button named after the game", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    renderWithLocale(
      <GameCard game={game} index={0} selected={false} onSelect={onSelect} />,
    );
    const button = screen.getByRole("button", { name: "Wingspan" });

    expect(button).toHaveAttribute("aria-pressed", "false");
    await user.click(button);
    expect(onSelect).toHaveBeenCalledWith(game);
  });

  it("marks the selected game as pressed", () => {
    renderWithLocale(
      <GameCard game={game} index={0} selected onSelect={() => undefined} />,
    );
    expect(screen.getByRole("button")).toHaveAttribute("aria-pressed", "true");
  });

  it("leans the same way on every render and alternates by position", () => {
    const { container, rerender } = renderWithLocale(
      <GameCard
        game={game}
        index={0}
        selected={false}
        onSelect={() => undefined}
      />,
    );
    const tilt = () =>
      container
        .querySelector<HTMLElement>(".game-card")!
        .style.getPropertyValue("--tilt");
    const even = tilt();
    expect(even).toMatch(/^-\d\.\d{2}deg$/);

    rerender(
      <GameCard
        game={game}
        index={1}
        selected={false}
        onSelect={() => undefined}
      />,
    );
    expect(tilt()).toBe(even.slice(1));
  });

  it("fades the cover in once it has loaded", () => {
    renderWithLocale(
      <GameCard
        game={game}
        index={0}
        selected={false}
        onSelect={() => undefined}
      />,
    );
    const image = screen.getByRole("img");
    expect(image).toHaveAttribute(
      "alt",
      "Online score calculator for Wingspan",
    );
    expect(image).toHaveAttribute("width", String(game.image.width));

    fireEvent.load(image);
    expect(image).toHaveClass("game-card-image-visible");
  });
});
