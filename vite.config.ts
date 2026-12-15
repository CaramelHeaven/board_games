import { readFile } from "node:fs/promises";
import preact from "@preact/preset-vite";
import { imageSize } from "image-size";
import { defineConfig, type Plugin } from "vitest/config";

/*
 * A static image import yields `{ src, width, height }` — the shape the game
 * catalogue and the rules dialog read, and the one Next's `StaticImageData`
 * used to provide. The file itself is emitted untouched through Vite's own
 * `?url` handling: the rulebook crops are hand-tuned webp, and re-encoding
 * them here would quietly undo that work.
 *
 * Only bare imports are handled; anything with a query is left to Vite.
 */
function imageDimensions(): Plugin {
  const IMAGE = /\.(?:webp|jpe?g|png)$/;

  return {
    name: "board-games:image-dimensions",
    enforce: "pre",
    async load(id) {
      if (!IMAGE.test(id)) {
        return null;
      }

      const { width, height } = imageSize(await readFile(id));
      if (!width || !height) {
        this.error(`Could not read the dimensions of ${id}`);
      }

      return [
        `import src from ${JSON.stringify(`${id}?url`)};`,
        `export default { src, width: ${String(width)}, height: ${String(height)} };`,
      ].join("\n");
    },
  };
}

// The site is served from GitHub Pages under /board_games/.
export default defineConfig({
  base: "/board_games/",
  plugins: [
    imageDimensions(),
    preact({
      prerender: {
        enabled: true,
        renderTarget: "#app",
      },
    }),
  ],
  resolve: { tsconfigPaths: true },
  build: {
    outDir: "out",
    // Every target browser has <dialog>; nothing older can use the site.
    target: "es2022",
    // Small icons stay separate files: they are cached across deploys and
    // fetched only when a rules dialog opens.
    assetsInlineLimit: 0,
  },
  test: {
    /*
     * Two kinds of tests. The scoring core and i18n are plain functions and run
     * in node (`*.test.ts`); components need a DOM (`*.test.tsx`).
     */
    projects: [
      {
        extends: true,
        test: {
          name: "core",
          include: ["src/**/*.test.ts"],
          environment: "node",
        },
      },
      {
        extends: true,
        test: {
          name: "dom",
          include: ["src/**/*.test.tsx"],
          environment: "happy-dom",
          setupFiles: ["./src/test-setup.ts"],
        },
      },
    ],
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx}"],
      exclude: [
        "src/**/*.test.{ts,tsx}",
        "src/test-setup.ts",
        "src/test-utils.tsx",
        // The entry point only hydrates and prerenders; e2e covers it.
        "src/main.tsx",
      ],
      reporter: ["text-summary", "html"],
      // A floor, not a goal: it stops coverage sliding unnoticed.
      thresholds: {
        statements: 95,
        lines: 95,
        functions: 95,
        branches: 85,
      },
    },
  },
});
