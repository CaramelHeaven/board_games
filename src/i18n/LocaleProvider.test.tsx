import { render, screen } from "@testing-library/preact";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LocaleSwitcher } from "@/components/LocaleSwitcher";
import { useLocale } from "@/i18n/LocaleProvider";
import { renderWithLocale } from "@/test-utils";

function Probe() {
  const { ut, t } = useLocale();
  return (
    <p>
      {ut("total")} / {t({ ru: "один", en: "one", zh: "一" })}
    </p>
  );
}

function renderApp() {
  return renderWithLocale(
    <>
      <LocaleSwitcher />
      <Probe />
    </>,
  );
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("LocaleProvider", () => {
  it("follows the browser's language when nothing was chosen", () => {
    vi.spyOn(navigator, "languages", "get").mockReturnValue(["ru-RU", "en"]);
    renderApp();
    expect(screen.getByText("Итого / один")).toBeInTheDocument();
    expect(document.documentElement.lang).toBe("ru");
  });

  it("falls back to English for a language it does not speak", () => {
    vi.spyOn(navigator, "languages", "get").mockReturnValue(["de-DE"]);
    renderApp();
    expect(screen.getByText("Total / one")).toBeInTheDocument();
  });

  it("prefers a saved choice over the browser's language", () => {
    vi.spyOn(navigator, "languages", "get").mockReturnValue(["ru"]);
    window.localStorage.setItem("board-games:locale", "zh");
    renderApp();
    expect(screen.getByText("总分 / 一")).toBeInTheDocument();
    expect(document.documentElement.lang).toBe("zh-Hans");
  });

  it("ignores a saved value that is not a locale", () => {
    vi.spyOn(navigator, "languages", "get").mockReturnValue(["en"]);
    window.localStorage.setItem("board-games:locale", "klingon");
    renderApp();
    expect(screen.getByText("Total / one")).toBeInTheDocument();
  });

  it("switches language, title and lang, and remembers the choice", async () => {
    const user = userEvent.setup();
    vi.spyOn(navigator, "languages", "get").mockReturnValue(["en"]);
    renderApp();

    await user.click(screen.getByRole("button", { name: "РУС" }));

    expect(screen.getByText("Итого / один")).toBeInTheDocument();
    expect(document.documentElement.lang).toBe("ru");
    expect(document.title).toBe("Онлайн-подсчёт очков | Настольные игры");
    expect(window.localStorage.getItem("board-games:locale")).toBe("ru");
    expect(screen.getByRole("button", { name: "РУС" })).toHaveAttribute(
      "aria-current",
      "true",
    );
    expect(screen.getByRole("button", { name: "ENG" })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it("keeps working when storage is blocked", async () => {
    const user = userEvent.setup();
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError");
    });
    renderApp();

    await user.click(screen.getByRole("button", { name: "中文" }));
    expect(screen.getByText("总分 / 一")).toBeInTheDocument();
  });

  it("refuses to be used outside the provider", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(() => {
      // Rendering the hook bare is the mistake this guards against.
      render(<Probe />);
    }).toThrow("useLocale called outside LocaleProvider");
  });
});
