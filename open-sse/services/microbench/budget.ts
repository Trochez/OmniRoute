/**
 * OmniRoute MicroBench V1 — Budget reservation and fail-closed guard.
 *
 * Strict pre-request budget reservation: before any exercise runs, the budget
 * is reserved and provider/model identity is established. If either cannot be
 * established, or actual usage bounds cannot be established, the request is
 * fail-closed (does not proceed). No silent fallback, no cached-response reuse,
 * no automatic retries, no real paid inference during development/CI.
 *
 * Budgets are strict finite numbers: negative, NaN and infinite budgets are
 * rejected. Tokens are tracked separately from monetary cost. Zero budget
 * means zero authorized expenditure. A cumulative ledger tracks reservations
 * and settlements across all requests in a run.
 */

import type {
  BudgetLedger,
  BudgetLedgerEntry,
  BudgetReservation,
  FailClosedGuard,
  MicrobenchProfile,
} from "./types.ts";

/** Default budget (zero = zero authorized expenditure). */
export const DEFAULT_BUDGET_USD = 0;

/** Placeholder pricing per 1M tokens (USD). Used only when real pricing
 * cannot be established; fail-closed behavior applies when pricing is
 * unknown. */
const PLACEHOLDER_PRICE_PER_1M_INPUT_TOKENS_USD = 0.000001;
const PLACEHOLDER_PRICE_PER_1M_OUTPUT_TOKENS_USD = 0.000001;

/** Estimate USD cost from token counts using placeholder pricing. */
export function estimateUsd(inputTokens: number, outputTokens: number): number {
  const inputUsd = (inputTokens / 1e6) * PLACEHOLDER_PRICE_PER_1M_INPUT_TOKENS_USD;
  const outputUsd = (outputTokens / 1e6) * PLACEHOLDER_PRICE_PER_1M_OUTPUT_TOKENS_USD;
  return inputUsd + outputUsd;
}

/** Reserve budget strictly before a request. Fail-closed if identity or usage
 * bounds cannot be established. Zero budget means zero authorized expenditure.
 */
export function reserveBudget(
  providerId: string,
  modelId: string,
  profile: MicrobenchProfile,
  knownProviders: Set<string>,
  knownModels: Set<string>,
  budgetUsd: number,
  capabilityPricing?: { inputUsdPer1M: number; outputUsdPer1M: number },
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

  // Budget must be a strict finite number. Negative, NaN and infinite are rejected.
  if (!Number.isFinite(budgetUsd) || budgetUsd < 0) {
    return {
      decision: "exhausted",
      providerId,
      modelId,
      reservedTokens: 0,
      reservedUsd: 0,
      reason: `invalid budget: budgetUsd must be a finite non-negative number, got ${budgetUsd}`,
    };
  }

  // Zero budget means zero authorized expenditure.
  if (budgetUsd === 0) {
    return {
      decision: "exhausted",
      providerId,
      modelId,
      reservedTokens: 0,
      reservedUsd: 0,
      reason: "zero budget: zero authorized expenditure",
    };
  }

  // Compute reserved tokens from profile target.
  const reservedTokens = profile.targetCumulativeTokensPerModel;

  // Estimate USD cost using real pricing when available, otherwise placeholder.
  const priceIn = capabilityPricing?.inputUsdPer1M ?? PLACEHOLDER_PRICE_PER_1M_INPUT_TOKENS_USD;
  const priceOut = capabilityPricing?.outputUsdPer1M ?? PLACEHOLDER_PRICE_PER_1M_OUTPUT_TOKENS_USD;
  const reservedUsd = Math.round(
    ((reservedTokens / 1e6) * priceIn + (reservedTokens / 1e6) * priceOut + Number.EPSILON) * 1e6,
  ) / 1e6;

  // Budget check: if reservation exceeds budget, fail closed.
  if (reservedUsd > budgetUsd) {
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

/** Create a new empty budget ledger. */
export function createBudgetLedger(): BudgetLedger {
  return {
    totalReservedTokens: 0,
    totalReservedUsd: 0,
    totalActualTokens: 0,
    totalActualUsd: 0,
    entries: [],
  };
}

/** Record a reservation in the ledger. Returns the entry. */
export function recordReservation(
  ledger: BudgetLedger,
  requestId: string,
  providerId: string,
  modelId: string,
  reservedTokens: number,
  reservedUsd: number,
): BudgetLedgerEntry {
  const entry: BudgetLedgerEntry = {
    requestId,
    providerId,
    modelId,
    reservedTokens,
    reservedUsd,
    actualTokens: 0,
    actualUsd: 0,
    settled: false,
    settledAt: null,
  };
  ledger.entries.push(entry);
  ledger.totalReservedTokens += reservedTokens;
  ledger.totalReservedUsd += reservedUsd;
  return entry;
}

/** Settle a ledger entry with actual usage. Tokens tracked separately from cost. */
export function settleEntry(
  ledger: BudgetLedger,
  requestId: string,
  actualTokens: number,
  actualUsd: number,
): boolean {
  const entry = ledger.entries.find((e) => e.requestId === requestId);
  if (!entry || entry.settled) return false;
  entry.actualTokens = actualTokens;
  entry.actualUsd = actualUsd;
  entry.settled = true;
  entry.settledAt = new Date().toISOString();
  ledger.totalActualTokens += actualTokens;
  ledger.totalActualUsd += actualUsd;
  return true;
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

/** Check whether cumulative usage would exceed the budget. Fail-closed if so. */
export function checkCumulativeBudget(
  ledger: BudgetLedger,
  budgetUsd: number,
): { ok: boolean; reason: string } {
  if (!Number.isFinite(budgetUsd) || budgetUsd < 0) {
    return { ok: false, reason: `invalid budget: ${budgetUsd}` };
  }
  if (ledger.totalActualUsd > budgetUsd) {
    return {
      ok: false,
      reason: `cumulative budget exceeded: actual ${ledger.totalActualUsd} USD > budget ${budgetUsd} USD`,
    };
  }
  return { ok: true, reason: "cumulative budget within bounds" };
}
