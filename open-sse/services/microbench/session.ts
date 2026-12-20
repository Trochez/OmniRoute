import {contextualRefusalClaims} from "./refusal.ts";
import {numericFormat} from "./math-format.ts";
import { balancedSchedule } from "./exercises.ts";
import {exerciseConfidence} from "./exercise-confidence.ts";
import {metricEvidence} from "./metrics.ts";
import {powerConsistencyEvidence} from "./power-consistency.ts";
import {randomUUID} from "node:crypto";
import {classifyCodeCompleteness} from "./code-completeness.ts";
import { factualClaimCoverage } from "./factual-claim-coverage.ts";
import { semanticEvaluation } from "./semantic.ts";
import { z } from "zod";
import {
  MICROBENCH_PROFILES,
  MICROBENCH_EXERCISES,
  generateParameterizedExercises,
  PARAMETERIZED_EXERCISE_TEMPLATES,
  DEFAULT_ADAPTIVE_CONFIG,
  DEFAULT_SPEED_THRESHOLDS,
  DEFAULT_SPEED_THRESHOLD_VERSION,
  createBudgetLedger,
  reserveBudget,
  authorizeAndRecordReservation,
  settleEntry,
  validateAnswer,
  computeModelScore,
  runAdaptiveSampling,
  selectExercisesForProfile,
  type ExerciseResult,
  type MicrobenchExercise,
} from "./index.ts";
import { MeasurementFailure, type Reading } from "./telemetry.ts";
import { evaluateInstructionOrAbstention } from "./instruction-abstention.ts";

const id = z
  .string()
  .min(1)
  .max(240)
  .regex(/^[a-zA-Z0-9._:/-]+$/);
const rate = z.number().finite().min(0).max(1e6);
export const priceSchema = z
  .object({ input: rate, output: rate, cached: rate.nullable(), source: id })
  .strict();
export const targetSchema = z
  .object({ provider: id, modelId: id, connectionId: id, price: priceSchema })
  .strict();
export type Target = z.infer<typeof targetSchema>;
export const planSchema = z
  .object({
    profile: z.enum(["nano", "micro", "standard", "extended"]),
    seed: id,
    budgetUsd: z.number().finite().positive(),
    tokenBudget: z.number().int().positive().safe(),
    targets: z.array(targetSchema).min(1).max(20),
    stream: z.boolean(),
    adaptiveGeneration: z.boolean().optional(),
    excludedExerciseIds: z.array(id).max(300).optional(),
    balancedPilot: z.boolean().optional(),
    scheduleVersion: z.enum(["legacy-v1", "r7-balanced-v2", "r7-balanced-v3"]).optional(),
  })
  .strict()
  .refine(
    (p) =>
      new Set(p.targets.map((t) => JSON.stringify([t.provider, t.modelId]))).size ===
      p.targets.length
  );
export type Plan = z.infer<typeof planSchema>;
export type Dispatch = (
  target: Target,
  exercise: MicrobenchExercise,
  stream: boolean,
  signal: AbortSignal,
  outputLimit?: number
) => Promise<Reading>;
export const maxOutput = 64;
export const reserveSize = 256;
// Keep legacy reservations unchanged. Adaptive requests reserve a conservative
// UTF-8 prompt bound plus framing allowance and the authorized output limit.
export function generationBudget(prompt: string, remaining: number, escalated: boolean) {
  const inputBound = Buffer.byteLength(prompt) + 32;
  for (const outputLimit of escalated ? [512, 256, 128] : [256, 128]) {
    const reservationSize = Math.max(reserveSize, inputBound + outputLimit);
    if (reservationSize <= remaining) return { outputLimit, reservationSize };
  }
  return null;
}
type Sample = {
  target: number;
  result: ExerciseResult;
  cached: number | null;
  cost: number | null;
};
export function startRun(input: Plan) {
  const plan = planSchema.parse({ ...input, scheduleVersion: input.scheduleVersion ?? (input.balancedPilot ? "legacy-v1" : "r7-balanced-v3") });
  return {
    version: 1,
    runId: randomUUID() as string | undefined,
    plan,
    startedAt: new Date().toISOString(),
    ledger: createBudgetLedger(),
    samples: [] as Sample[],
    state: "ready" as "ready" | "pending" | "done" | "blocked" | "budget" | "cancelled",
    reason: "",
  };
}
export type Run = ReturnType<typeof startRun>;
export function schedule(plan: Plan) {
  const profile = MICROBENCH_PROFILES[plan.profile];
  if (plan.scheduleVersion === "r7-balanced-v2" || plan.scheduleVersion === "r7-balanced-v3") {
    return balancedSchedule(profile, plan.seed, plan.excludedExerciseIds, plan.scheduleVersion);
  }
  const list = selectExercisesForProfile(MICROBENCH_PROFILES.nano, plan.seed);
  const base = [...list, ...MICROBENCH_EXERCISES.filter((e) => !list.includes(e))];
  const variants = generateParameterizedExercises(
    PARAMETERIZED_EXERCISE_TEMPLATES.map((t) => ({ ...t, variantCount: 50 })),
    plan.seed
  );
  const combined: MicrobenchExercise[] = [];
  for (let i = 0; i < base.length; i++) {
    combined.push(base[i]);
    if (i % 3 === 2) combined.push(variants.shift()!);
  }
  const available = [...combined, ...variants].filter(e => !plan.excludedExerciseIds?.includes(e.id));
  if (!plan.balancedPilot) return available.slice(0, profile.targetExerciseCount);
  // Equal rounds across six categories, with deterministic order inside each.
  const categories = ["math", "factual", "instruction", "code", "abstention", "param"];
  const buckets = categories.map(category => available.filter(e => e.id.startsWith("mb-" + category + "-")));
  const result: MicrobenchExercise[] = [];
  for (let round = 0; result.length < profile.targetExerciseCount; round++) {
    const count = result.length;
    for (const bucket of buckets) {
      const item = bucket[round];
      if (item && !result.some(e => e.id === item.id)) result.push(item);
      if (result.length === profile.targetExerciseCount) break;
    }
    if (count === result.length) break;
  }
  return result;
}
export function nextTask(run: Run) {
  const { plan, samples, ledger } = run;
  const exercises = schedule(plan);
  const groups = new Map<string, number[]>();
  for (const { target, result } of samples) {
    const key = target + ":" + result.exerciseId;
    const scores = groups.get(key) ?? [];
    scores.push(Number(result.semanticStatus === "correct"));
    groups.set(key, scores);
  }
  const spent = plan.targets.map((t) =>
    ledger.entries
      .filter((e) => e.providerId === t.provider && e.modelId === t.modelId)
      .reduce((sum, e) => sum + (e.settled ? e.actualTokens : e.reservedTokens), 0)
  );
  const limit = plan.balancedPilot ? Math.floor(plan.tokenBudget / plan.targets.length) : MICROBENCH_PROFILES[plan.profile].targetCumulativeTokensPerModel;
  if (plan.balancedPilot) {
    if (plan.targets.length !== 2 || plan.profile !== "nano" || !plan.adaptiveGeneration) throw Error("invalid_balanced_pilot");
    if (ledger.entries.some(e => !e.settled)) return null;
    for (const exercise of exercises) {
      const reservationSize = Math.max(reserveSize, Buffer.byteLength(exercise.prompt) + 32 + 768);
      const pending = plan.targets.map((t, index) => ({ t, index }))
        .filter(({ index }) => !ledger.entries.some(e => e.requestId === JSON.stringify([index, exercise.id, 0])));
      if (!pending.length) continue;
      if (reservationSize * pending.length > plan.tokenBudget - ledger.totalActualTokens ||
          pending.some(({ index }) => spent[index] + reservationSize > limit)) return null;
      const { t, index } = pending[0];
      return { index, t, exercise, round: 0, outputLimit: 768, reservationSize };
    }
    return null;
  }
  for (const exercise of exercises) {
    for (let round = 0; round < 10; round++) {
      for (const [index, t] of plan.targets.entries()) {
        const previous = ledger.entries.filter(e => e.providerId === t.provider && e.modelId === t.modelId);
        const rejected = previous.some(e => e.settled && !samples.some(x => x.target === index && JSON.stringify([index, x.result.exerciseId, Number(x.result.conditions.seed.slice(plan.seed.length + 1))]) === e.requestId));
        const generation = plan.adaptiveGeneration
          ? generationBudget(exercise.prompt, Math.min(limit - spent[index], plan.tokenBudget - ledger.totalActualTokens), rejected)
          : { outputLimit: maxOutput, reservationSize: reserveSize };
        if (!generation || spent[index] + generation.reservationSize > limit) continue;
        if (plan.adaptiveGeneration && previous.some(e => e.settled && e.requestId === JSON.stringify([index, exercise.id, round]))) continue;
        const scores = groups.get(index + ":" + exercise.id) ?? [];
        if (scores.length !== round) continue;
        if (runAdaptiveSampling(t.modelId, scores, DEFAULT_ADAPTIVE_CONFIG).stoppedEarly) continue;
        return { index, t, exercise, round, ...generation };
      }
    }
  }
  return null;
}
function completedState(run: Run): "done" | "budget" {
  if (run.plan.balancedPilot && schedule(run.plan).some(e => run.plan.targets.some((_, i) => !run.ledger.entries.some(entry => entry.requestId === JSON.stringify([i, e.id, 0]))))) {
    run.reason = "paired_schedule_budget_exhausted";
    return "budget";
  }
  return "done";
}
export async function advance(
  run: Run,
  save: (state: Run) => void,
  send: Dispatch,
  signal: AbortSignal
) {
  if (run.state !== "ready" && run.state !== "cancelled") throw Error("not_resumable");
  const task = nextTask(run);
  if (!task) {
    run.state = completedState(run);
    save(run);
    return;
  }
  signal.throwIfAborted();
  const { t, index, exercise, round, outputLimit, reservationSize } = task,
    { plan, ledger } = run;
  const { provider, modelId, price } = t;
  const profile = MICROBENCH_PROFILES[plan.profile];
  const limit = plan.balancedPilot ? Math.floor(plan.tokenBudget / plan.targets.length) : profile.targetCumulativeTokensPerModel;
  const key = JSON.stringify([index, exercise.id, round]);
  if (ledger.entries.some((e) => !e.settled || e.requestId === key))
    throw Error("unresolved_request");
  const reservation = reserveBudget(
    provider,
    modelId,
    { ...profile, targetCumulativeTokensPerModel: reservationSize },
    new Set([provider]),
    new Set([modelId]),
    plan.budgetUsd,
    { inputUsdPer1M: Math.max(price.input, price.cached ?? 0), outputUsdPer1M: price.output }
  );
  try {
    if (reservation.reservedTokens !== reservationSize || ledger.totalActualTokens + reservationSize > plan.tokenBudget) throw Error("token_limit");
    authorizeAndRecordReservation(ledger, key, reservation, plan.budgetUsd, limit);
  } catch {
    run.state = "budget";
    run.reason = "reservation_refused";
    save(run);
    return;
  }
  run.state = "pending";
  run.reason = "";
  save(run);
  try {
    signal.throwIfAborted();
    const data = await send(t, exercise, plan.stream, signal, outputLimit);
    const u = data.usage;
    const cached = u?.cached ?? null;
    const cost =
      u && !(cached && price.cached === null)
        ? ((u.input - (cached ?? 0)) * price.input +
            (cached ?? 0) * (price.cached ?? 0) +
            u.output * price.output) /
          1e6
        : null;
    const settled =
      u !== null && cost !== null && settleEntry(ledger, key, u.input + u.output, cost);
    const integrated = evaluateInstructionOrAbstention(data.answer, exercise);
    const v = integrated?.validation ?? validateAnswer(data.answer, exercise.expected, exercise);
    if (v.outcome === "transport_failure" || v.outcome === "missing_usage")
      throw Error("invalid_semantics");
    const result: ExerciseResult = {
      comparisonKey: JSON.stringify(["r7-config-v1",t.connectionId,plan.stream,outputLimit,exercise.prompt,exercise.expected,exercise.allowAbstention]),
      ...(run.runId ? {requestIdentity: {version: "r7-request-v1" as const, runId: run.runId, ledgerKey: key}} : {}),
      exerciseId: exercise.id,
      providerId: provider,
      modelId,
      semanticStatus: v.outcome,
      evaluation: semanticEvaluation({ semantic: v.outcome, transport: "ok", usage: u ? "reported" : "missing", allowAbstention: exercise.allowAbstention, quality: integrated ? integrated.quality : exercise.task === "code" ? {completeness: v.outcome === "correct" ? 1 : exercise.id === "mb-code-001" ? (classifyCodeCompleteness(data.answer) === "complete" ? 1 : 0) : null} : numericFormat(data.answer,exercise), claims: contextualRefusalClaims(data.answer) ?? factualClaimCoverage(data.answer, exercise).claims ?? undefined, refused: integrated?.refused ?? false }),
      transportStatus: "ok",
      usageStatus: u ? "reported" : "missing",
      outcome: u ? v.outcome : "missing_usage",
      answer: data.answer,
      detail: v.detail,
      latencyMs: data.totalLatencyMs,
      totalLatencyMs: data.totalLatencyMs,
      ttftMs: data.ttftMs,
      outputTokensPerSec: data.outputTokensPerSec,
      inputTokens: u?.input ?? null,
      outputTokens: u?.output ?? null,
      usageMissing: !u,
      streamTiming: null,
      conditions: {
        seed: plan.seed + "-" + round,
        speedThresholdVersion: DEFAULT_SPEED_THRESHOLD_VERSION,
        providerId: provider,
        modelId,
        timingSource: "performance.now",
        cacheReused: (cached ?? 0) > 0,
        retries: 0,
        measuredAt: new Date().toISOString(),
      },
    };
    run.samples.push({ target: index, result, cost, cached });
    if (!settled || u.input + u.output > reservationSize || cost > reservation.reservedUsd) {
      run.state = "blocked";
      run.reason = settled ? "overrun" : "unknown_cost_or_usage";
    } else run.state = signal.aborted ? "cancelled" : nextTask(run) ? "ready" : completedState(run);
  } catch (err) {
    run.state = "blocked";
    run.reason = signal.aborted ? "cancelled_unknown_usage" : "dispatch_or_response_failure";
    if (err instanceof MeasurementFailure && !signal.aborted) {
      const u = err.usage;
      const reason = [
        "incomplete", "unexpected_model", "extra_packet", "extra_choice",
        "duplicate_usage", "response_limit", "response_schema_invalid", "pipeline_rejected_response"
      ].includes(err.message) ? err.message : "response_rejected";
      run.reason = "response_rejected_usage_unknown:" + reason;
      if (
        u && Number.isSafeInteger(u.input) && u.input >= 0 &&
        Number.isSafeInteger(u.output) && u.output >= 0 &&
        Number.isSafeInteger(u.input + u.output) &&
        (u.cached === null || (Number.isSafeInteger(u.cached) && u.cached >= 0 && u.cached <= u.input)) &&
        !(u.cached && price.cached === null)
      ) {
        const cost = ((u.input - (u.cached ?? 0)) * price.input +
          (u.cached ?? 0) * (price.cached ?? 0) + u.output * price.output) / 1e6;
        if (settleEntry(ledger, key, u.input + u.output, cost)) {
          run.reason = u.input + u.output > reservationSize || cost > reservation.reservedUsd
            ? "overrun"
            : "response_rejected_usage_recorded:" + reason;
          if (plan.adaptiveGeneration && reason === "incomplete" && run.reason !== "overrun") {
            run.state = nextTask(run) ? "ready" : completedState(run);
          }
        }
      }
    }
  }
  save(run);
}
export function ranking(run: Run) {
  return run.plan.targets
    .map(({ provider, modelId, connectionId, price }, i) => {
      const rows = run.samples.filter((s) => s.target === i),
        results = rows.map((s) => s.result);
      const score = computeModelScore(modelId, provider, results, DEFAULT_SPEED_THRESHOLDS);
      const evidence = run.runId ? powerConsistencyEvidence(modelId, provider, results, schedule(run.plan)) : null;
      const metrics = run.runId ? metricEvidence(modelId, provider, results, schedule(run.plan)) : null;
      const cost =
        rows.length && rows.every((s) => s.cost !== null)
          ? rows.reduce((a, s) => a + s.cost!, 0)
          : null;
      const average = (v: (number | null)[]) => {
        const nums = v.filter((n): n is number => n !== null);
        return nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : null;
      };
      const n = rows.length,
        z = 1.96,
        x = results.filter((r) => r.semanticStatus === "correct").length;
      const center = (x + (z * z) / 2) / (n + z * z),
        half = (z * Math.sqrt((x * (n - x)) / (n || 1) + (z * z) / 4)) / (n + z * z);
      const confidence = metrics ? exerciseConfidence(results) : null;
      const pct = (v: number | null) => (v === null ? null : Math.round(v * 10000) / 100);
      return {
        modelId,
        provider,
        connectionId,
        ...(evidence ? {r7PowerConsistency: evidence} : {}),
        ...(metrics ? {r7Metrics: metrics, r7ExerciseConfidence: confidence} : {}),
        global: metrics ? pct(metrics.global.global) : pct(score.composite),
        power: metrics ? pct(metrics.pc.answerable.power.power) : pct(score.power),
        consistency: metrics ? pct(null) : pct(score.consistency),
        quality: metrics ? pct(metrics.quality.quality) : pct(score.responseQuality),
        hallucinationAbsence: metrics ? pct(metrics.hallucination.absence) : pct(score.hallucinationAbsence),
        speed: metrics ? pct(metrics.speed.speed) : pct(score.responseSpeed),
        scorePerUsd: cost && !metrics && score.composite !== null ? pct(score.composite)! / cost : null,
        ttftMs: average(results.map((r) => r.ttftMs)),
        latencyMs: average(results.map((r) => r.totalLatencyMs)),
        tps: average(results.map((r) => r.outputTokensPerSec)),
        input: score.totalInputTokens,
        output: score.totalOutputTokens,
        cached:
          n && rows.every((r) => r.cached !== null)
            ? rows.reduce((a, r) => a + r.cached!, 0)
            : null,
        cost,
        priceSource: price.source,
        n,
        accuracyLow: metrics ? null : n ? pct(Math.max(0, center - half)) : null,
        accuracyHigh: metrics ? null : n ? pct(Math.min(1, center + half)) : null,
        date: results.at(-1)?.conditions.measuredAt ?? null,
      };
    })
    .sort((a, b) => (b.global ?? -1) - (a.global ?? -1));
}
