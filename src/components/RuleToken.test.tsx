import { fireEvent, screen } from "@testing-library/preact";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { RuleToken } from "@/components/RuleToken";
import type { FieldRule } from "@/scoring/rules/types";
import { createSumField } from "@/scoring/fields";
import { renderWithLocale } from "@/test-utils";

const art = (name: string) => ({
  src: `/${name}.webp`,
  width: 600,
  height: 400,
});

const field = createSumField("cattle", {
  ru: "ПО карт скота",
  en: "VP from cattle cards",
  zh: "牛卡得分",
});

const rule: FieldRule = {
  text: { ru: "Правило", en: "Score every cattle card.", zh: "规则" },
  icon: art("cattle"),
  art: [art("cattle-art"), art("cattle-art2")],
};

function dialog() {
  return document.querySelector("dialog")!;
}

describe("RuleToken", () => {
  it("shows the row's letter without the shared VP prefix", () => {
    renderWithLocale(<RuleToken field={field} rule={rule} />);
    expect(
      screen.getByRole("button", { name: "Rules: VP from cattle cards" }),
    ).toHaveTextContent("C");
  });

  it("is a mute letter, not a button, when there is nothing to show", () => {
    const { container } = renderWithLocale(<RuleToken field={field} />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(container.querySelector(".token-mute")).toHaveTextContent("C");
  });

  it("falls back to the field's own hint when there is no rule", async () => {
    const user = userEvent.setup();
    const hinted = createSumField(
      "money",
      { ru: "Деньги", en: "Money", zh: "钱" },
      { ru: "Подсказка", en: "1 VP per 5 Dollars", zh: "提示" },
    );
    renderWithLocale(<RuleToken field={hinted} />);

    await user.click(screen.getByRole("button", { name: "Rules: Money" }));
    expect(dialog()).toHaveTextContent("1 VP per 5 Dollars");
  });

  it("opens the rules as a modal dialog and closes it with the button", async () => {
    const user = userEvent.setup();
    renderWithLocale(<RuleToken field={field} rule={rule} />);
    expect(dialog().open).toBe(false);

    await user.click(screen.getByRole("button", { name: /Rules:/ }));
    expect(dialog().open).toBe(true);
    expect(dialog()).toHaveTextContent("Score every cattle card.");
    expect(
      screen.getByRole("heading", { name: "VP from cattle cards" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(dialog().open).toBe(false);
  });

  it("closes on a click on the backdrop but not on its content", async () => {
    const user = userEvent.setup();
    renderWithLocale(<RuleToken field={field} rule={rule} />);
    await user.click(screen.getByRole("button", { name: /Rules:/ }));

    fireEvent.click(dialog().querySelector(".rule-dialog-text")!);
    expect(dialog().open).toBe(true);

    fireEvent.click(dialog());
    expect(dialog().open).toBe(false);
  });

  it("does not fetch the artwork until the dialog is first opened", async () => {
    const user = userEvent.setup();
    renderWithLocale(<RuleToken field={field} rule={rule} />);
    expect(document.querySelectorAll(".rule-dialog-art")).toHaveLength(0);

    await user.click(screen.getByRole("button", { name: /Rules:/ }));
    const images =
      document.querySelectorAll<HTMLImageElement>(".rule-dialog-art");
    expect([...images].map((img) => img.getAttribute("src"))).toEqual([
      "/cattle-art.webp",
      "/cattle-art2.webp",
    ]);
    // Sized up front so the dialog does not jump as they load.
    expect(images[0]).toHaveAttribute("width", "600");
    expect(images[0]).toHaveAttribute("height", "400");
  });

  it("shows the component art in the dialog header", async () => {
    const user = userEvent.setup();
    renderWithLocale(<RuleToken field={field} rule={rule} />);
    await user.click(screen.getByRole("button", { name: /Rules:/ }));
    expect(dialog().querySelector(".token-art")).toHaveAttribute(
      "src",
      "/cattle.webp",
    );
  });
});
