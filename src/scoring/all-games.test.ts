import { describe, expect, it } from "vitest";
import { games } from "@/data/games";
import { calculatePlayerTotal, createEmptyPlayerScores } from "./fields";
import { getScoringDefinition } from "./registry";
import type {
  GameScoringDefinition,
  PlayerScores,
  ScoreFieldDefinition,
} from "./types";

/*
 * Behaviour every game must share, whatever its maths. These are the cheap
 * guarantees a new game gets for free the moment it is registered: an empty
 * sheet scores nothing, and no input a person can type makes a total stop
 * being a whole number.
 */

/** Every combination of the game's expansions, the base game included. */
function setups(definition: GameScoringDefinition) {
  const expansions = definition.expansions ?? [];
  const result: { name: string; fields: ScoreFieldDefinition[] }[] = [];

  for (let mask = 0; mask < 1 << expansions.length; mask += 1) {
    const enabled = expansions.filter((_, bit) => mask & (1 << bit));
    result.push({
      name: ["base", ...enabled.map((e) => e.id)].join("+"),
      fields: [
        ...definition.fields,
        ...enabled.flatMap((expansion) => expansion.fields),
      ],
    });
  }
  return result;
}

/*
 * What can land in a cell. The sanitiser strips most of the nonsense before it
 * gets here, but the score functions must not depend on that.
 */
const NUMBER_INPUTS = [
  "",
  "-",
  "-0",
  "0",
  "1",
  "7",
  "-3",
  "99",
  "1000000",
  "12abc",
  " 5 ",
];

/** A small deterministic PRNG, so a failure is reproducible. */
function prng(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state / 2147483648;
  };
}

function randomColumn(
  fields: readonly ScoreFieldDefinition[],
  next: () => number,
): PlayerScores {
  return Object.fromEntries(
    fields.map((field) => [
      field.id,
      field.kind === "checkbox"
        ? next() < 0.5
        : String(Math.floor(next() * 60) - 5),
    ]),
  );
}

describe.each(games.map((game) => [game.id] as const))("%s", (gameId) => {
  const definition = getScoringDefinition(gameId);

  describe.each(
    setups(definition).map((setup) => [setup.name, setup] as const),
  )("%s", (_name, { fields }) => {
    it("scores an empty sheet as zero for every player", () => {
      const players = Array.from({ length: definition.maxPlayers }, () =>
        createEmptyPlayerScores(fields),
      );
      for (const column of players) {
        expect(calculatePlayerTotal(fields, column, players)).toBe(0);
      }
    });

    it("seeds a cell for every field, of the right kind", () => {
      const empty = createEmptyPlayerScores(fields);
      expect(Object.keys(empty).sort()).toEqual(fields.map((f) => f.id).sort());
      for (const field of fields) {
        expect(empty[field.id]).toBe(field.kind === "checkbox" ? false : "");
      }
    });

    it("turns any single input into a whole number", () => {
      for (const field of fields) {
        const inputs: (string | boolean)[] =
          field.kind === "checkbox" ? [true, false] : NUMBER_INPUTS;
        for (const raw of inputs) {
          const column = {
            ...createEmptyPlayerScores(fields),
            [field.id]: raw,
          };
          const total = calculatePlayerTotal(fields, column, [column]);
          expect(
            Number.isInteger(total),
            `${field.id} ← ${JSON.stringify(raw)}`,
          ).toBe(true);
        }
      }
    });

    it("turns random full sheets into whole numbers", () => {
      const next = prng(gameId.length * 7919);
      for (let round = 0; round < 25; round += 1) {
        const players = Array.from({ length: definition.maxPlayers }, () =>
          randomColumn(fields, next),
        );
        for (const column of players) {
          const total = calculatePlayerTotal(fields, column, players);
          expect(Number.isInteger(total)).toBe(true);
        }
      }
    });

    it("does not depend on the order of the other columns", () => {
      // A total is a property of a player, not of where their column sits.
      const next = prng(42);
      const players = Array.from({ length: definition.maxPlayers }, () =>
        randomColumn(fields, next),
      );
      const reversed = [...players].reverse();
      players.forEach((column) => {
        expect(calculatePlayerTotal(fields, column, reversed)).toBe(
          calculatePlayerTotal(fields, column, players),
        );
      });
    });
  });
});
