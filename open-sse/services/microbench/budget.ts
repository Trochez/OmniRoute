/**
 * OmniRoute MicroBench V1 — Budget reservation and fail-closed guard.
 *
 * Strict pre-request budget reservation: before any exercise runs, the budget
 * is reserved and provider/model identity is established. If either cannot be
 * established, or actual usage bounds cannot be established, the request is
 * fail-closed (does not proceed). No silent fallback, no cached-response reuse,
 * no automatic retries, no real paid inference during development/CI.
 */

import type {
  BudgetReservation,
  BudgetDecision,
  FailClosedGuard,
  MicrobenchProfile,
} from "./types.ts";

/** Reserve budget strictly before a request. Fail-closed if identity or usage
 * bounds cannot be established. */
export function reserveBudget(
  providerId: string,
  modelId: string,
  profile: MicrobenchProfile,
  knownProviders: Set<string>,
  knownModels: Set<string>,
  budgetUsd: number,
): BudgetReservation {
  const providerEstablished = knownProviders.has(providerId);
  const modelEstablished = knownModels.has(modelId);

  // Fail-closed: identity must be established.
  if (!providerEstablished || !modelEstablished) {
    return {
      decision: "unknown_identity",
      providerId,
      modelId,
      reservedTokens: 0,
      reservedUsd: 0,
      reason: `identity not established: providerEstablished=${providerEstablished}, modelEstablished=${modelEstablished}`,
    };
  }

  // Compute reserved tokens from profile target.
  const reservedTokens = profile.targetCumulativeTokensPerModel;
  // Rough USD estimate: $0.000001 per token (placeholder, not real pricing).
  const reservedUsd = Math.round((reservedTokens * 0.000001 + Number.EPSILON) * 1e6) / 1e6;

  // Budget check: if budget is set and reservation exceeds it, fail closed.
  if (Number.isFinite(budgetUsd) && budgetUsd >= 0 && reservedUsd > budgetUsd) {
    return {
      decision: "exhausted",
      providerId,
      modelId,
      reservedTokens: 0,
      reservedUsd: 0,
      reason: `budget exhausted: reserved ${reservedUsd} USD > budget ${budgetUsd} USD`,
    };
  }

  return {
    decision: "reserved",
    providerId,
    modelId,
    reservedTokens,
    reservedUsd,
    reason: `budget reserved: ${reservedTokens} tokens (~${reservedUsd} USD) for ${providerId}::${modelId}`,
  };
}

/** Fail-closed guard: determine whether a request may proceed. */
export function buildFailClosedGuard(
  reservation: BudgetReservation,
): FailClosedGuard {
  const mayProceed = reservation.decision === "reserved";
  return {
    mayProceed,
    reason: reservation.reason,
    providerEstablished: reservation.decision !== "unknown_identity",
    modelEstablished: reservation.decision !== "unknown_identity",
    usageBounded: reservation.decision === "reserved",
  };
}

/** Enforce fail-closed: throw if the request may not proceed. */
export function enforceFailClosed(guard: FailClosedGuard): void {
  if (!guard.mayProceed) {
    throw new Error(
      `MicroBench fail-closed: ${guard.reason} (providerEstablished=${guard.providerEstablished}, modelEstablished=${guard.modelEstablished}, usageBounded=${guard.usageBounded})`,
    );
  }
}

/** Default budget (unbounded but still reserved). */
export const DEFAULT_BUDGET_USD = 0;
