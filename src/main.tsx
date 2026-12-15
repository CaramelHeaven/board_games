import "@fontsource/pt-sans/400.css";
import "@fontsource/pt-sans/700.css";
import "@fontsource/pt-serif/400.css";
import "@fontsource/pt-serif/700.css";
import "./app/globals.css";
import { hydrate } from "preact";
import { App } from "@/app/App";
import { LocaleProvider } from "@/i18n/LocaleProvider";
import { DEFAULT_LOCALE, LOCALE_HTML_LANG } from "@/i18n/types";
import { ui } from "@/i18n/ui";

function Root() {
  return (
    <LocaleProvider>
      <App />
    </LocaleProvider>
  );
}

/*
 * The page is prerendered at build time in the default language; the client
 * then hydrates that markup and LocaleProvider applies the saved language.
 * The prerender pass runs in node, where there is no document.
 */
if (typeof window !== "undefined") {
  const root = document.getElementById("app");
  if (root) {
    hydrate(<Root />, root);
  }
}

export async function prerender() {
  const { renderToStringAsync } = await import("preact-render-to-string");
  const html = await renderToStringAsync(<Root />);

  // lang, title and description follow DEFAULT_LOCALE so they cannot drift.
  return {
    html,
    head: {
      lang: LOCALE_HTML_LANG[DEFAULT_LOCALE],
      title: ui.siteTitle[DEFAULT_LOCALE],
      elements: new Set([
        {
          type: "meta",
          props: {
            name: "description",
            content: ui.siteDescription[DEFAULT_LOCALE],
          },
        },
      ]),
    },
  };
}
