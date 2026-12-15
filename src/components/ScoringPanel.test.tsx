import { act, fireEvent, screen } from "@testing-library/preact";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ScoringPanel } from "@/components/ScoringPanel";
import { gameById, renderWithLocale } from "@/test-utils";

/*
 * The sheet end to end inside one component: typing into cells, the totals,
 * the result line, the expansion chips. `useScoreSheet` and `SheetRow` are
 * covered through it, because that is how they are used.
 */

function totals(container: Element): number[] {
  return [...container.querySelectorAll(".sheet-total")].map((cell) =>
    Number(cell.textContent),
  );
}

function cell(label: string, player: number) {
  return screen.getByLabelText(`${label}, player ${String(player)}`);
}

function renderGwt() {
  return renderWithLocale(<ScoringPanel game={gameById("gwt")} />);
}

describe("ScoringPanel", () => {
  it("renders one column per possible player and one row per field", () => {
    const { container } = renderGwt();
    expect(container.querySelectorAll(".sheet-player")).toHaveLength(4);
    expect(container.querySelectorAll(".sheet-row")).toHaveLength(11);
    expect(totals(container)).toEqual([0, 0, 0, 0]);
  });

  it("declares no result while the sheet is empty", () => {
    renderGwt();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("applies each field's own maths to the total", async () => {
    const user = userEvent.setup();
    const { container } = renderGwt();

    await user.type(cell("Dollars remaining", 1), "14"); // floor(14 / 5) = 2
    await user.type(cell("VP from building tiles", 1), "10");
    await user.type(cell("Workers on spaces 5 and 6", 1), "2"); // 2 × 4
    await user.click(cell("Disc cleared from player board", 1)); // +3

    expect(totals(container)[0]).toBe(2 + 10 + 8 + 3);
    expect(screen.getByRole("status")).toHaveTextContent("Leader: player 1");
  });

  it("cleans what is typed: digits and one leading minus", async () => {
    const user = userEvent.setup();
    const { container } = renderGwt();
    const input = cell("VP from hazard tiles", 2);

    await user.type(input, "-1a2-");
    expect(input).toHaveValue("-12");
    expect(totals(container)[1]).toBe(-12);
  });

  it("calls a tie when the best totals are equal", async () => {
    const user = userEvent.setup();
    renderGwt();

    await user.type(cell("VP from cities with discs", 1), "7");
    await user.type(cell("VP from cities with discs", 3), "7");

    expect(screen.getByRole("status")).toHaveTextContent("Tie: players 1, 3");
  });

  it("treats a 0 typed in as a result, not as an empty sheet", async () => {
    const user = userEvent.setup();
    renderGwt();

    await user.type(cell("VP from cities with discs", 2), "0");
    expect(screen.getByRole("status")).toHaveTextContent(
      "Tie: players 1, 2, 3, 4",
    );
  });

  it("keeps the numbers when the panel is remounted for the same game", async () => {
    const user = userEvent.setup();
    const first = renderGwt();
    await user.type(cell("VP from cattle cards", 1), "21");
    first.unmount();

    const { container } = renderGwt();
    expect(cell("VP from cattle cards", 1)).toHaveValue("21");
    expect(totals(container)[0]).toBe(21);
  });

  it("does not share numbers between games", async () => {
    const user = userEvent.setup();
    const first = renderGwt();
    await user.type(cell("VP from cattle cards", 1), "21");
    first.unmount();

    const { container } = renderWithLocale(
      <ScoringPanel game={gameById("wingspan")} />,
    );
    expect(totals(container)).toEqual([0, 0, 0, 0, 0]);
  });
});

describe("ScoringPanel with expansions", () => {
  it("adds an expansion's rows when its chip is switched on and remembers it", async () => {
    const user = userEvent.setup();
    const { container } = renderWithLocale(
      <ScoringPanel game={gameById("wingspan")} />,
    );
    const before = container.querySelectorAll(".sheet-row").length;
    const chip = screen.getByRole("button", { name: "Oceania" });

    expect(chip).toHaveAttribute("aria-pressed", "false");
    await user.click(chip);

    expect(chip).toHaveAttribute("aria-pressed", "true");
    expect(container.querySelectorAll(".sheet-row")).toHaveLength(before + 3);
    expect(container.querySelectorAll(".sheet-row-expansion")).toHaveLength(3);
    expect(window.localStorage.getItem("board-games:expansions:wingspan")).toBe(
      JSON.stringify(["oceania"]),
    );

    await user.click(chip);
    expect(container.querySelectorAll(".sheet-row")).toHaveLength(before);
  });

  it("scores nectar as a majority across the columns", async () => {
    const user = userEvent.setup();
    const { container } = renderWithLocale(
      <ScoringPanel game={gameById("wingspan")} />,
    );
    await user.click(screen.getByRole("button", { name: "Oceania" }));

    await user.type(cell("Nectar in the forest", 1), "4");
    await user.type(cell("Nectar in the forest", 2), "2");
    await user.type(cell("Nectar in the forest", 3), "2");

    // 5 for the most; second place is shared: (2 + 0) / 2 = 1 each.
    expect(totals(container).slice(0, 3)).toEqual([5, 1, 1]);
  });

  it("drops a switched-off expansion's points but keeps its values", async () => {
    const user = userEvent.setup();
    const { container } = renderWithLocale(
      <ScoringPanel game={gameById("wingspan")} />,
    );
    const chip = screen.getByRole("button", { name: "Oceania" });
    await user.click(chip);
    await user.type(cell("Nectar in the wetland", 1), "3");
    expect(totals(container)[0]).toBe(5);
    expect(screen.getByRole("status")).toBeInTheDocument();

    await user.click(chip);
    expect(totals(container)[0]).toBe(0);
    // The only input was on a row that is no longer live: no result.
    expect(screen.queryByRole("status")).not.toBeInTheDocument();

    await user.click(chip);
    expect(cell("Nectar in the wetland", 1)).toHaveValue("3");
  });

  it("starts with the setup saved by an earlier visit", () => {
    window.localStorage.setItem(
      "board-games:expansions:everdell",
      JSON.stringify(["spirecrest"]),
    );
    renderWithLocale(<ScoringPanel game={gameById("everdell")} />);

    expect(screen.getByRole("button", { name: "Spirecrest" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "Pearlbrook" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  it("follows a toggle made by another panel of the same game", async () => {
    const { container } = renderWithLocale(
      <>
        <ScoringPanel game={gameById("wingspan")} />
        <ScoringPanel game={gameById("wingspan")} />
      </>,
    );
    const [firstChip] = screen.getAllByRole("button", { name: "Oceania" });
    await act(() => {
      fireEvent.click(firstChip!);
    });
    expect(container.querySelectorAll(".sheet-row-expansion")).toHaveLength(6);
  });
});
