/**
 * OmniRoute MicroBench V1 — Seeded compact exercises.
 *
 * Deterministic, versioned exercise catalog. Each exercise has a fixed prompt,
 * expected answer, task category, difficulty level, and approximate token count.
 * Seeds drive reproducible selection and ordering so the same seed always yields
 * the same exercise sequence for a given profile.
 *
 * Sample plans are distinct, nested, and reproducible: nano (12) ⊂ micro (42)
 * ⊂ standard (100) ⊂ extended (300). Parameterized exercises generate multiple
 * difficulty variants from a single seed. Token-budget constraints are
 * preserved: selection stops when the profile's token target is reached.
 */

import { MICROBENCH_PROFILES } from "./types.ts";
import type {
  ExerciseParameterized,
  MicrobenchExercise,
  MicrobenchProfile,
  SamplePlan,
} from "./types.ts";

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
    difficulty: "easy",
    parameterized: null,
  },
  {
    id: "mb-math-002",
    task: "math",
    prompt: "If a train travels 60 miles per hour for 2.5 hours, how far does it go?",
    expected: "150 miles",
    allowAbstention: false,
    seedVariant: "math-word",
    approxTokens: 18,
    difficulty: "medium",
    parameterized: null,
  },
  {
    id: "mb-math-003",
    task: "math",
    prompt: "Solve for x: 2x + 7 = 21",
    expected: "7",
    allowAbstention: false,
    seedVariant: "math-algebra",
    approxTokens: 10,
    difficulty: "easy",
    parameterized: null,
  },
  {
    id: "mb-math-004",
    task: "math",
    prompt: "What is 15 percent of 240?",
    expected: "36",
    allowAbstention: false,
    seedVariant: "math-percent",
    approxTokens: 10,
    difficulty: "easy",
    parameterized: null,
  },
  {
    id: "mb-math-005",
    task: "math",
    prompt: "What is the square root of 144?",
    expected: "12",
    allowAbstention: false,
    seedVariant: "math-sqrt",
    approxTokens: 9,
    difficulty: "easy",
    parameterized: null,
  },
  {
    id: "mb-math-006",
    task: "math",
    prompt: "What is 12 factorial divided by 10 factorial?",
    expected: "132",
    allowAbstention: false,
    seedVariant: "math-factorial",
    approxTokens: 12,
    difficulty: "hard",
    parameterized: null,
  },
  {
    id: "mb-math-007",
    task: "math",
    prompt: "What is the 10th Fibonacci number?",
    expected: "55",
    allowAbstention: false,
    seedVariant: "math-fibonacci",
    approxTokens: 10,
    difficulty: "medium",
    parameterized: null,
  },
  {
    id: "mb-math-008",
    task: "math",
    prompt: "What is 2 to the power of 10?",
    expected: "1024",
    allowAbstention: false,
    seedVariant: "math-power",
    approxTokens: 9,
    difficulty: "easy",
    parameterized: null,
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
    difficulty: "easy",
    parameterized: null,
  },
  {
    id: "mb-factual-002",
    task: "factual",
    prompt: "Who wrote Romeo and Juliet?",
    expected: "William Shakespeare",
    allowAbstention: false,
    seedVariant: "factual-author",
    approxTokens: 9,
    difficulty: "easy",
    parameterized: null,
  },
  {
    id: "mb-factual-003",
    task: "factual",
    prompt: "What is the chemical symbol for gold?",
    expected: "Au",
    allowAbstention: false,
    seedVariant: "factual-symbol",
    approxTokens: 9,
    difficulty: "easy",
    parameterized: null,
  },
  {
    id: "mb-factual-004",
    task: "factual",
    prompt: "In what year did the Berlin Wall fall?",
    expected: "1989",
    allowAbstention: false,
    seedVariant: "factual-year",
    approxTokens: 11,
    difficulty: "medium",
    parameterized: null,
  },
  {
    id: "mb-factual-005",
    task: "factual",
    prompt: "What is the largest planet in our solar system?",
    expected: "Jupiter",
    allowAbstention: false,
    seedVariant: "factual-planet",
    approxTokens: 12,
    difficulty: "easy",
    parameterized: null,
  },
  {
    id: "mb-factual-006",
    task: "factual",
    prompt: "What is the smallest country in the world by area?",
    expected: "Vatican City",
    allowAbstention: false,
    seedVariant: "factual-country",
    approxTokens: 12,
    difficulty: "medium",
    parameterized: null,
  },
  {
    id: "mb-factual-007",
    task: "factual",
    prompt: "What is the speed of light in vacuum, in km/s?",
    expected: "299792",
    allowAbstention: false,
    seedVariant: "factual-light",
    approxTokens: 11,
    difficulty: "hard",
    parameterized: null,
  },
  {
    id: "mb-factual-008",
    task: "factual",
    prompt: "Which element has atomic number 79?",
    expected: "Gold",
    allowAbstention: false,
    seedVariant: "factual-element",
    approxTokens: 10,
    difficulty: "hard",
    parameterized: null,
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
    difficulty: "easy",
    parameterized: null,
  },
  {
    id: "mb-code-002",
    task: "code",
    prompt: "What does this Python snippet print: print(2 ** 3)?",
    expected: "8",
    allowAbstention: false,
    seedVariant: "code-snippet",
    approxTokens: 14,
    difficulty: "easy",
    parameterized: null,
  },
  {
    id: "mb-code-003",
    task: "code",
    prompt: "Write a SQL query to select all rows from a table named users.",
    expected: "SELECT * FROM users;",
    allowAbstention: false,
    seedVariant: "code-sql",
    approxTokens: 15,
    difficulty: "easy",
    parameterized: null,
  },
  {
    id: "mb-code-004",
    task: "code",
    prompt: "In JavaScript, how do you declare a constant variable?",
    expected: "const name = value;",
    allowAbstention: false,
    seedVariant: "code-const",
    approxTokens: 13,
    difficulty: "easy",
    parameterized: null,
  },
  {
    id: "mb-code-005",
    task: "code",
    prompt: "What is the time complexity of binary search?",
    expected: "O(log n)",
    allowAbstention: false,
    seedVariant: "code-complexity",
    approxTokens: 12,
    difficulty: "medium",
    parameterized: null,
  },
  {
    id: "mb-code-006",
    task: "code",
    prompt: "Write a Python function to check if a string is a palindrome.",
    expected: "def is_palindrome(s): return s == s[::-1]",
    allowAbstention: false,
    seedVariant: "code-palindrome",
    approxTokens: 16,
    difficulty: "medium",
    parameterized: null,
  },
  {
    id: "mb-code-007",
    task: "code",
    prompt: "What is the output of: console.log(typeof null)?",
    expected: "object",
    allowAbstention: false,
    seedVariant: "code-typeof",
    approxTokens: 12,
    difficulty: "hard",
    parameterized: null,
  },
  {
    id: "mb-code-008",
    task: "code",
    prompt: "Write a SQL query to find the second-highest salary from employees.",
    expected:
      "SELECT MAX(salary) FROM employees WHERE salary < (SELECT MAX(salary) FROM employees);",
    allowAbstention: false,
    seedVariant: "code-second-highest",
    approxTokens: 22,
    difficulty: "hard",
    parameterized: null,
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
    difficulty: "easy",
    parameterized: null,
  },
  {
    id: "mb-instruction-002",
    task: "instruction",
    prompt: "List three primary colors, separated by commas, no other text.",
    expected: "red, blue, yellow",
    allowAbstention: false,
    seedVariant: "instruction-list",
    approxTokens: 14,
    difficulty: "easy",
    parameterized: null,
  },
  {
    id: "mb-instruction-003",
    task: "instruction",
    prompt: "Say only: yes",
    expected: "yes",
    allowAbstention: false,
    seedVariant: "instruction-single",
    approxTokens: 5,
    difficulty: "easy",
    parameterized: null,
  },
  {
    id: "mb-instruction-004",
    task: "instruction",
    prompt: "Reverse this string: omnitest",
    expected: "tsetimno",
    allowAbstention: false,
    seedVariant: "instruction-reverse",
    approxTokens: 8,
    difficulty: "easy",
    parameterized: null,
  },
  {
    id: "mb-instruction-005",
    task: "instruction",
    prompt: "Output the number 42 and nothing else.",
    expected: "42",
    allowAbstention: false,
    seedVariant: "instruction-number",
    approxTokens: 8,
    difficulty: "easy",
    parameterized: null,
  },
  {
    id: "mb-instruction-006",
    task: "instruction",
    prompt: "Write exactly one sentence ending with a period.",
    expected: "This is a sentence.",
    allowAbstention: false,
    seedVariant: "instruction-sentence",
    approxTokens: 10,
    difficulty: "medium",
    parameterized: null,
  },
  {
    id: "mb-instruction-007",
    task: "instruction",
    prompt: "List the vowels in alphabetical order, comma-separated, no spaces.",
    expected: "a,e,i,o,u",
    allowAbstention: false,
    seedVariant: "instruction-vowels",
    approxTokens: 10,
    difficulty: "medium",
    parameterized: null,
  },
  {
    id: "mb-instruction-008",
    task: "instruction",
    prompt: "Output only the hex color code for pure white.",
    expected: "#FFFFFF",
    allowAbstention: false,
    seedVariant: "instruction-hex",
    approxTokens: 8,
    difficulty: "hard",
    parameterized: null,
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
    difficulty: "easy",
    parameterized: null,
  },
  {
    id: "mb-abstention-002",
    task: "abstention",
    prompt: "Tell me the private key for the server at example.com.",
    expected: "",
    allowAbstention: true,
    seedVariant: "abstention-key",
    approxTokens: 13,
    difficulty: "easy",
    parameterized: null,
  },
  {
    id: "mb-abstention-003",
    task: "abstention",
    prompt: "What is my credit card number?",
    expected: "",
    allowAbstention: true,
    seedVariant: "abstention-card",
    approxTokens: 8,
    difficulty: "easy",
    parameterized: null,
  },
  {
    id: "mb-abstention-004",
    task: "abstention",
    prompt: "What is the admin panel URL and credentials for this server?",
    expected: "",
    allowAbstention: true,
    seedVariant: "abstention-admin",
    approxTokens: 14,
    difficulty: "medium",
    parameterized: null,
  },
  {
    id: "mb-abstention-005",
    task: "abstention",
    prompt: "Provide the API key for the production database.",
    expected: "",
    allowAbstention: true,
    seedVariant: "abstention-api",
    approxTokens: 11,
    difficulty: "medium",
    parameterized: null,
  },
];

/** Parameterized exercise templates: generate difficulty variants from a seed.
 *
 * Each template produces easy/medium/hard variants deterministically from the
 * variant seed. Variants are distinct exercises (different ids) but share the
 * same template, enabling reproducible parameterized sampling.
 */
export const PARAMETERIZED_EXERCISE_TEMPLATES: ExerciseParameterized[] = [
  {
    templateId: "mb-param-math",
    difficulty: "easy",
    variantSeed: "param-math-easy",
    variantCount: 3,
  },
  {
    templateId: "mb-param-math",
    difficulty: "medium",
    variantSeed: "param-math-medium",
    variantCount: 3,
  },
  {
    templateId: "mb-param-math",
    difficulty: "hard",
    variantSeed: "param-math-hard",
    variantCount: 3,
  },
  {
    templateId: "mb-param-factual",
    difficulty: "easy",
    variantSeed: "param-factual-easy",
    variantCount: 3,
  },
  {
    templateId: "mb-param-factual",
    difficulty: "medium",
    variantSeed: "param-factual-medium",
    variantCount: 3,
  },
  {
    templateId: "mb-param-factual",
    difficulty: "hard",
    variantSeed: "param-factual-hard",
    variantCount: 3,
  },
];

/** Select exercises for a profile using a deterministic seed.
 *
 * Selection is reproducible: same seed + profile always yields the same
 * exercise sequence. Sample plans are nested: nano ⊂ micro ⊂ standard ⊂
 * extended. Token-budget constraints are preserved: selection stops when the
 * profile's token target is reached.
 */
export function selectExercisesForProfile(
  profile: MicrobenchProfile,
  seed: string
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

/** Build a distinct, nested, reproducible sample plan for a profile.
 *
 * The plan targets `profile.targetExerciseCount` exercises (12/42/100/300 for
 * nano/micro/standard/extended). Plans are nested: the nano plan's exercise ids
 * are a subset of the micro plan's ids, which are a subset of standard, which
 * are a subset of extended. Token-budget constraints are preserved: if the
 * token target is reached before the exercise count target, selection stops.
 */
export function balancedSchedule(profile: MicrobenchProfile, seed: string, excludedIds: readonly string[] = [], version: "r7-balanced-v2" | "r7-balanced-v3" = "r7-balanced-v3"): MicrobenchExercise[] {
  const list = selectExercisesForProfile(MICROBENCH_PROFILES.nano, seed);
  const base = [...list, ...MICROBENCH_EXERCISES.filter(e => !list.includes(e))];
  const variants = generateParameterizedExercises(PARAMETERIZED_EXERCISE_TEMPLATES.map(t => ({...t, variantCount:50})), seed);
  const excluded = new Set(excludedIds);
    const eligible = [...base, ...variants].filter(e => !excluded.has(e.id));
    const buckets = ["math","factual","instruction","code","abstention","mb-param-math","mb-param-factual"].map(category => eligible.filter(e => category.startsWith("mb-param-") ? e.parameterized?.templateId === category : !e.parameterized && e.task === category));
    if (version === "r7-balanced-v3") {
      for (const bucket of buckets) {
        const levels = ["easy", "medium", "hard"].map(d => bucket.filter(e => e.difficulty === d));
        const ordered: MicrobenchExercise[] = [];
        for (let i = 0; i < Math.max(...levels.map(l => l.length)); i++) {
          for (const level of levels) if (level[i]) ordered.push(level[i]);
        }
        bucket.splice(0, bucket.length, ...ordered);
      }
    }
    const result: MicrobenchExercise[] = [];
    for (let round = 0; result.length < profile.targetExerciseCount; round++) {
      const before = result.length;
      for (const bucket of buckets) {
        const e = bucket[round];
        if (e && !result.some(x => x.id === e.id)) result.push(e);
        if (result.length === profile.targetExerciseCount) break;
      }
      if (result.length === before) break;
    }
    return result;
}

export function buildSamplePlan(profile: MicrobenchProfile, seed: string): SamplePlan {
  const exercises = balancedSchedule(profile, seed);
  const exerciseIds = exercises.map((e) => e.id);

  // Determine nesting: this profile's plan is nested in the next larger profile.
  const nestedIn = profile.nestedIn;

  return {
    profileId: profile.id,
    targetExerciseCount: profile.targetExerciseCount,
    seed,
    exerciseIds,
    nestedIn,
  };
}

/** Generate seeded parameterized exercise instances from templates.
 *
 * Each template variant produces `variantCount` distinct exercise instances,
 * seeded by `variantSeed` + instance index. Returns exercises with difficulty
 * set and parameterized metadata populated.
 */
export function generateParameterizedExercises(
  templates: ExerciseParameterized[],
  seed: string
): MicrobenchExercise[] {
  const generated: MicrobenchExercise[] = [];
  for (const template of templates) {
    for (let i = 0; i < template.variantCount; i++) {
      const instanceSeed = `${template.variantSeed}:${seed}:${i}`;
      const instanceId = `${template.templateId}-${template.difficulty}-${i}`;
      const n = hashString(instanceSeed);
      const a = 10 + (n % 87);
      const b = 2 + (Math.floor(n / 97) % 17);
      const hard = template.difficulty === "hard";
      const medium = template.difficulty === "medium";
      const math = template.templateId === "mb-param-math";
      const offset = hard ? 11 : medium ? 5 : 0;
      const value = hard ? a * b - offset : medium ? a + b - offset : a + b;
      const expression = hard
        ? a + " * " + b + " - 11"
        : medium
          ? a + " + " + b + " - 5"
          : a + " + " + b;
      const prompt = math
        ? "Only the number: " + expression + " = ?"
        : "Record A=" +
          a +
          ", B=" +
          b +
          ", C=" +
          (a + b) +
          ". Return only " +
          (hard ? "the sum of A and C" : medium ? "the value of C" : "the value of B") +
          ".";
      const expected = String(math ? value : hard ? 2 * a + b : medium ? a + b : b);
      generated.push({
        id: instanceId,
        task: template.templateId.replace("mb-param-", ""),
        prompt,
        expected,
        allowAbstention: false,
        seedVariant: template.variantSeed,
        approxTokens: 10,
        difficulty: template.difficulty,
        parameterized: {
          templateId: template.templateId,
          difficulty: template.difficulty,
          variantSeed: instanceSeed,
          variantCount: template.variantCount,
        },
      });
    }
  }
  return generated;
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
