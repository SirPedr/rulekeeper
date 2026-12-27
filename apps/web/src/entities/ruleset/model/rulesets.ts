export interface Ruleset {
  /** Same ID as in `RULESETS` in apps/rulekeeper/src/rules.ts. */
  id: string;
  name: string;
  /** Whether its rulebook has been ingested. Until then the game shows up but can't be asked about. */
  indexed: boolean;
  /** Pulls on the coast at seven even steps, in percent of the land's width. Every game needs seven. */
  coast: readonly number[];
  /** Colour of its page references. Used for nothing else. */
  mark: string;
  examples: readonly string[];
}

export const RULESETS: readonly [Ruleset, ...Ruleset[]] = [
  {
    id: "avatar-legends",
    name: "Avatar Legends",
    indexed: true,
    coast: [70, 93, 72, 90, 104, 70, 88],
    mark: "#a5dcff",
    examples: ["How do players clear fatigue?", "What does each condition do?", "What if all five fatigue boxes are full?"],
  },
  { id: "dnd-5e", name: "D&D 5e", indexed: false, coast: [98, 72, 96, 70, 78, 105, 76], mark: "#ffb5a3", examples: [] },
  { id: "pathfinder-2e", name: "Pathfinder 2e", indexed: false, coast: [72, 105, 78, 70, 98, 74, 103], mark: "#b7e79f", examples: [] },
  { id: "call-of-cthulhu", name: "Call of Cthulhu", indexed: false, coast: [95, 69, 74, 107, 76, 99, 70], mark: "#dcc6ff", examples: [] },
];

export const findRuleset = (id: string | undefined) => RULESETS.find((ruleset) => ruleset.id === id);
