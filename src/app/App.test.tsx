import { screen } from "@testing-library/preact";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { App } from "@/app/App";
import { games } from "@/data/games";
import { renderWithLocale } from "@/test-utils";

describe("App", () => {
  it("shows a cover for every game and opens the first one", () => {
    const { container } = renderWithLocale(<App />);
    expect(container.querySelectorAll(".game-card")).toHaveLength(games.length);
    expect(screen.getAllByRole("button", { pressed: true })).toHaveLength(1);
    expect(
      screen.getByRole("heading", { level: 2, name: games[0].name.en }),
    ).toBeInTheDocument();
  });

  it("switches the sheet when another cover is chosen", async () => {
    const user = userEvent.setup();
    renderWithLocale(<App />);

    await user.click(screen.getByRole("button", { name: "Wingspan" }));
    expect(
      screen.getByRole("heading", { level: 2, name: "Wingspan" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Wingspan" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("keeps a sheet's numbers across a detour to another game", async () => {
    const user = userEvent.setup();
    renderWithLocale(<App />);

    await user.type(
      screen.getByLabelText("VP from cattle cards, player 2"),
      "13",
    );
    await user.click(screen.getByRole("button", { name: "Wingspan" }));
    await user.click(screen.getByRole("button", { name: games[0].name.en }));

    expect(screen.getByLabelText("VP from cattle cards, player 2")).toHaveValue(
      "13",
    );
  });

  it("folds the About section away and back", async () => {
    const user = userEvent.setup();
    renderWithLocale(<App />);
    const toggle = screen.getByRole("button", { name: "About" });

    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(
      screen.getByRole("link", { name: "@zxc_stepashka" }),
    ).toBeInTheDocument();

    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});
