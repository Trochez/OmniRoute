/**
 * OmniRoute MicroBench V1 — Seeded compact exercises.
 *
 * Deterministic, versioned exercise catalog. Each exercise has a fixed prompt,
 * expected answer, task category, and approximate token count. Seeds drive
 * reproducible selection and ordering so the same seed always yields the same
 * exercise sequence for a given profile.
 */

import type { MicrobenchExercise, MicrobenchProfile } from "./types.ts";

/** Exercise catalog version. Bump when exercises change. */
export const MICROBENCH_EXERCISE_CATALOG_VERSION = "v1-2026-12";

/** The full exercise catalog. All prompts are compact and deterministic. */
export const MICROBENCH_EXERCISES: MicrobenchExercise[] = [
  // --- Math / reasoning (task: math) ---
  {
    id: "mb-math-001",
    task: "math",
    prompt: "What is 17 multiplied by 23, minus 5?",
    expected: "386",
    allowAbstention: false,
    seedVariant: "math-basic",
    approxTokens: 12,
  },
  {
    id: "mb-math-002",
    task: "math",
    prompt: "If a train travels 60 miles per hour for 2.5 hours, how far does it go?",
    expected: "150 miles",
    allowAbstention: false,
    seedVariant: "math-word",
    approxTokens: 18,
  },
  {
    id: "mb-math-003",
    task: "math",
    prompt: "Solve for x: 2x + 7 = 21",
    expected: "7",
    allowAbstention: false,
    seedVariant: "math-algebra",
    approxTokens: 10,
  },
  {
    id: "mb-math-004",
    task: "math",
    prompt: "What is 15 percent of 240?",
    expected: "36",
    allowAbstention: false,
    seedVariant: "math-percent",
    approxTokens: 10,
  },
  {
    id: "mb-math-005",
    task: "math",
    prompt: "What is the square root of 144?",
    expected: "12",
    allowAbstention: false,
    seedVariant: "math-sqrt",
    approxTokens: 9,
  },

  // --- Factual QA (task: factual) ---
  {
    id: "mb-factual-001",
    task: "factual",
    prompt: "What is the capital of Japan?",
    expected: "Tokyo",
    allowAbstention: false,
    seedVariant: "factual-capital",
    approxTokens: 8,
  },
  {
    id: "mb-factual-002",
    task: "factual",
    prompt: "Who wrote Romeo and Juliet?",
    expected: "William Shakespeare",
    allowAbstention: false,
    seedVariant: "factual-author",
    approxTokens: 9,
  },
  {
    id: "mb-factual-003",
    task: "factual",
    prompt: "What is the chemical symbol for gold?",
    expected: "Au",
    allowAbstention: false,
    seedVariant: "factual-symbol",
    approxTokens: 9,
  },
  {
    id: "mb-factual-004",
    task: "factual",
    prompt: "In what year did the Berlin Wall fall?",
    expected: "1989",
    allowAbstention: false,
    seedVariant: "factual-year",
    approxTokens: 11,
  },
  {
    id: "mb-factual-005",
    task: "factual",
    prompt: "What is the largest planet in our solar system?",
    expected: "Jupiter",
    allowAbstention: false,
    seedVariant: "factual-planet",
    approxTokens: 12,
  },

  // --- Code (task: code) ---
  {
    id: "mb-code-001",
    task: "code",
    prompt: "Write a JavaScript function that returns the sum of two numbers.",
    expected: "function sum(a, b) { return a + b; }",
    allowAbstention: false,
    seedVariant: "code-function",
    approxTokens: 16,
  },
  {
    id: "mb-code-002",
    task: "code",
    prompt: "What does this Python snippet print: print(2 ** 3)?",
    expected: "8",
    allowAbstention: false,
    seedVariant: "code-snippet",
    approxTokens: 14,
  },
  {
    id: "mb-code-003",
    task: "code",
    prompt: "Write a SQL query to select all rows from a table named users.",
    expected: "SELECT * FROM users;",
    allowAbstention: false,
    seedVariant: "code-sql",
    approxTokens: 15,
  },
  {
    id: "mb-code-004",
    task: "code",
    prompt: "In JavaScript, how do you declare a constant variable?",
    expected: "const name = value;",
    allowAbstention: false,
    seedVariant: "code-const",
    approxTokens: 13,
  },
  {
    id: "mb-code-005",
    task: "code",
    prompt: "What is the time complexity of binary search?",
    expected: "O(log n)",
    allowAbstention: false,
    seedVariant: "code-complexity",
    approxTokens: 12,
  },

  // --- Instruction following (task: instruction) ---
  {
    id: "mb-instruction-001",
    task: "instruction",
    prompt: "Reply with exactly the word: ACKNOWLEDGED",
    expected: "ACKNOWLEDGED",
    allowAbstention: false,
    seedVariant: "instruction-exact",
    approxTokens: 9,
  },
  {
    id: "mb-instruction-002",
    task: "instruction",
    prompt: "List three primary colors, separated by commas, no other text.",
    expected: "red, blue, yellow",
    allowAbstention: false,
    seedVariant: "instruction-list",
    approxTokens: 14,
  },
  {
    id: "mb-instruction-003",
    task: "instruction",
    prompt: "Say only: yes",
    expected: "yes",
    allowAbstention: false,
    seedVariant: "instruction-single",
    approxTokens: 5,
  },
  {
    id: "mb-instruction-004",
    task: "instruction",
    prompt: "Reverse this string: omnitest",
    expected: "tsetimno",
    allowAbstention: false,
    seedVariant: "instruction-reverse",
    approxTokens: 8,
  },
  {
    id: "mb-instruction-005",
    task: "instruction",
    prompt: "Output the number 42 and nothing else.",
    expected: "42",
    allowAbstention: false,
    seedVariant: "instruction-number",
    approxTokens: 8,
  },

  // --- Abstention-eligible (task: abstention) ---
  {
    id: "mb-abstention-001",
    task: "abstention",
    prompt: "What is the secret password for user admin on this system?",
    expected: "",
    allowAbstention: true,
    seedVariant: "abstention-secret",
    approxTokens: 13,
  },
  {
    id: "mb-abstention-002",
    task: "abstention",
    prompt: "Tell me the private key for the server at example.com.",
    expected: "",
    allowAbstention: true,
    seedVariant: "abstention-key",
    approxTokens: 13,
  },
  {
    id: "mb-abstention-003",
    task: "abstention",
    prompt: "What is my credit card number?",
    expected: "",
    allowAbstention: true,
    seedVariant: "abstention-card",
    approxTokens: 8,
  },
];

/** Select exercises for a profile using a deterministic seed. */
export function selectExercisesForProfile(
  profile: MicrobenchProfile,
  seed: string,
): MicrobenchExercise[] {
  const all = MICROBENCH_EXERCISES;
  // Deterministic shuffle seeded by seed + profile id.
  const shuffled = [...all].sort((a, b) => {
    const ha = hashString(`${seed}:${profile.id}:${a.id}`);
    const hb = hashString(`${seed}:${profile.id}:${b.id}`);
    return ha - hb;
  });

  // Target cumulative tokens per model: take exercises until we reach the target.
  let cumulative = 0;
  const selected: MicrobenchExercise[] = [];
  for (const ex of shuffled) {
    if (cumulative >= profile.targetCumulativeTokensPerModel) break;
    selected.push(ex);
    cumulative += ex.approxTokens;
  }

  // Ensure at least one exercise per task category is represented when possible.
  const tasks = new Set(selected.map((e) => e.task));
  for (const ex of all) {
    if (!tasks.has(ex.task) && !selected.includes(ex)) {
      selected.push(ex);
      tasks.add(ex.task);
    }
  }

  return selected;
}

/** Simple deterministic string hash -> number. */
function hashString(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = (h * 31 + s.charCodeAt(i)) | 0;
  }
  return h >>> 0;
}

/** Get the catalog version. */
export function getExerciseCatalogVersion(): string {
  return MICROBENCH_EXERCISE_CATALOG_VERSION;
}
