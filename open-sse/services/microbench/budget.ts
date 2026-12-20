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

  // Validate reserved token count – must be a positive safe integer.
  if (!Number.isSafeInteger(reservedTokens) || reservedTokens <= 0) {
    return {
      decision: "exhausted",
      providerId,
      modelId,
      reservedTokens: 0,
      reservedUsd: 0,
      reason: `invalid reservedTokens: must be a positive safe integer, got ${reservedTokens}`,
    };
  }

  // Pricing must be supplied; otherwise we cannot safely reserve.
  if (!capabilityPricing) {
    return {
      decision: "exhausted",
      providerId,
      modelId,
      reservedTokens: 0,
      reservedUsd: 0,
      reason: "unknown pricing",
    };
  }

  // Validate pricing values – reject negative, NaN, or infinite values.
  const { inputUsdPer1M, outputUsdPer1M } = capabilityPricing;
  if (!Number.isFinite(inputUsdPer1M) || inputUsdPer1M < 0) {
    return {
      decision: "exhausted",
      providerId,
      modelId,
      reservedTokens: 0,
      reservedUsd: 0,
      reason: `invalid input pricing: ${inputUsdPer1M}`,
    };
  }
  if (!Number.isFinite(outputUsdPer1M) || outputUsdPer1M < 0) {
    return {
      decision: "exhausted",
      providerId,
      modelId,
      reservedTokens: 0,
      reservedUsd: 0,
      reason: `invalid output pricing: ${outputUsdPer1M}`,
    };
  }

  // Calculate reserved USD using supplied pricing. No rounding that could zero‑out a positive cost.
  const reservedUsd = (reservedTokens / 1e6) * inputUsdPer1M + (reservedTokens / 1e6) * outputUsdPer1M;

  // Ensure the calculated cost is finite.
  if (!Number.isFinite(reservedUsd)) {
    return {
      decision: "exhausted",
      providerId,
      modelId,
      reservedTokens: 0,
      reservedUsd: 0,
      reason: `calculated cost is non‑finite: ${reservedUsd}`,
    };
  }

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
  // Validation before mutating the ledger.
  // 1. requestId must be non‑empty and not just whitespace.
  if (!requestId || requestId.trim().length === 0) {
    throw new Error('recordReservation: requestId is empty or whitespace');
  }
  // 2. requestId must be unique within the ledger.
  if (ledger.entries.some((e) => e.requestId === requestId)) {
    throw new Error(`recordReservation: requestId "${requestId}" already exists in ledger`);
  }
  // 3. reservedTokens must be a positive safe integer.
  if (!Number.isSafeInteger(reservedTokens) || reservedTokens <= 0) {
    throw new Error('recordReservation: reservedTokens must be a positive safe integer');
  }
  // 4. reservedUsd must be non‑negative, finite (NaN or infinite are invalid). Zero is allowed.
  if (!Number.isFinite(reservedUsd) || reservedUsd < 0) {
    throw new Error('recordReservation: reservedUsd must be a non‑negative finite number');
  }
  // 5. Adding reservedTokens must not overflow a safe integer.
  const newTotalTokens = ledger.totalReservedTokens + reservedTokens;
  if (!Number.isSafeInteger(newTotalTokens)) {
    throw new Error('recordReservation: totalReservedTokens would exceed safe integer range');
  }
  // 6. Adding reservedUsd must remain finite.
  const newTotalUsd = ledger.totalReservedUsd + reservedUsd;
  if (!Number.isFinite(newTotalUsd)) {
    throw new Error('recordReservation: totalReservedUsd would become non‑finite');
  }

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
  ledger.totalReservedTokens = newTotalTokens;
  ledger.totalReservedUsd = newTotalUsd;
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
  // 1. Return false if the request does not exist or is already settled.
  if (!entry || entry.settled) return false;
  // 2. Validate actualUsd: must be finite and non‑negative (zero is allowed).
  if (!Number.isFinite(actualUsd) || actualUsd < 0) return false;
  // 3. Compute the prospective new totalActualUsd and ensure it is finite and non‑negative.
  const newTotalActualUsd = ledger.totalActualUsd + actualUsd;
  if (!Number.isFinite(newTotalActualUsd) || newTotalActualUsd < 0) return false;
  // Record the actual usage, even if it exceeds the original reservation.
  // Validate actualTokens: must be a safe integer and non‑negative.
  if (!Number.isSafeInteger(actualTokens) || actualTokens < 0) return false;
  // Compute prospective new totalActualTokens and ensure it is safe.
  const newTotalActualTokens = ledger.totalActualTokens + actualTokens;
  if (!Number.isSafeInteger(newTotalActualTokens) || newTotalActualTokens < 0) return false;
  entry.actualTokens = actualTokens;
  entry.actualUsd = actualUsd;
  entry.settled = true;
  entry.settledAt = new Date().toISOString();
  ledger.totalActualTokens = newTotalActualTokens;
  ledger.totalActualUsd = newTotalActualUsd;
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
  additionalReservedUsd: number = 0,
): { ok: boolean; reason: string } {
  // Validate inputs
  if (!Number.isFinite(budgetUsd) || budgetUsd < 0) {
    return { ok: false, reason: `invalid budget: ${budgetUsd}` };
  }
  if (!Number.isFinite(additionalReservedUsd) || additionalReservedUsd < 0) {
    return { ok: false, reason: `invalid additionalReservedUsd: ${additionalReservedUsd}` };
  }

  // Compute reserved USD for unsettled entries only (to avoid double‑counting settled entries).
  const reservedUsdUnsettled = ledger.entries
    .filter((e) => !e.settled)
    .reduce((sum, e) => sum + e.reservedUsd, 0);

  // Validate ledger monetary values (actual and reserved) for negativity or non‑finite numbers.
  if (!Number.isFinite(ledger.totalActualUsd) || ledger.totalActualUsd < 0) {
    return { ok: false, reason: `invalid ledger totalActualUsd: ${ledger.totalActualUsd}` };
  }
  if (!Number.isFinite(reservedUsdUnsettled) || reservedUsdUnsettled < 0) {
    return { ok: false, reason: `invalid ledger reservedUsdUnsettled: ${reservedUsdUnsettled}` };
  }

  const committedUsd = ledger.totalActualUsd + reservedUsdUnsettled + additionalReservedUsd;

  if (!Number.isFinite(committedUsd)) {
    return { ok: false, reason: `calculated total is non‑finite: ${committedUsd}` };
  }

  if (committedUsd > budgetUsd) {
    return {
      ok: false,
      reason: `cumulative budget exceeded: committed ${committedUsd} USD > budget ${budgetUsd} USD`,
    };
  }

  return { ok: true, reason: "cumulative budget within bounds" };
}

/** Check whether cumulative token usage for a specific provider/model stays within a token budget.
 * Returns `{ ok: true }` if the committed tokens (actual + reserved + additional) are
 * less than or equal to `tokenBudget`. Returns `{ ok: false, reason }` for any
 * validation failure or budget overflow.
 */
export function checkCumulativeTokens(
  ledger: BudgetLedger,
  providerId: string,
  modelId: string,
  tokenBudget: number,
  additionalReservedTokens: number = 0,
): { ok: boolean; reason: string } {
  // Validate identifiers
  if (!providerId || providerId.trim().length === 0) {
    return { ok: false, reason: "providerId is empty or whitespace" };
  }
  if (!modelId || modelId.trim().length === 0) {
    return { ok: false, reason: "modelId is empty or whitespace" };
  }

  // Validate tokenBudget and additionalReservedTokens
  if (!Number.isSafeInteger(tokenBudget) || tokenBudget < 0) {
    return { ok: false, reason: `invalid tokenBudget: ${tokenBudget}` };
  }
  if (!Number.isSafeInteger(additionalReservedTokens) || additionalReservedTokens < 0) {
    return { ok: false, reason: `invalid additionalReservedTokens: ${additionalReservedTokens}` };
  }

  // Filter entries for the given provider/model
  const relevantEntries = ledger.entries.filter(
    (e) => e.providerId === providerId && e.modelId === modelId,
  );

  // Sum actual tokens from settled entries and reserved tokens from unsettled entries
  let actualTokens = 0;
  let reservedTokens = 0;
  for (const e of relevantEntries) {
    if (e.settled) {
      if (!Number.isSafeInteger(e.actualTokens) || e.actualTokens < 0) {
        return { ok: false, reason: `invalid actualTokens in entry ${e.requestId}` };
      }
      actualTokens += e.actualTokens;
    } else {
      if (!Number.isSafeInteger(e.reservedTokens) || e.reservedTokens < 0) {
        return { ok: false, reason: `invalid reservedTokens in entry ${e.requestId}` };
      }
      reservedTokens += e.reservedTokens;
    }
    // Detect overflow during accumulation
    if (!Number.isSafeInteger(actualTokens) || !Number.isSafeInteger(reservedTokens)) {
      return { ok: false, reason: "token count overflow during accumulation" };
    }
  }

  const committed = actualTokens + reservedTokens + additionalReservedTokens;
  if (!Number.isSafeInteger(committed)) {
    return { ok: false, reason: "committed token count exceeds safe integer range" };
  }

  if (committed > tokenBudget) {
    return { ok: false, reason: `cumulative token budget exceeded: ${committed} > ${tokenBudget}` };
  }

  return { ok: true, reason: "cumulative token budget within bounds" };
}

/**
 * Authorize a reservation and record it atomically.
 *
 * This helper combines the existing validation utilities to ensure that a
 * reservation is allowed before mutating the ledger. It performs the following
 * steps in order:
 *   1. Verify the reservation decision is "reserved" – otherwise an error is
 *      thrown.
 *   2. Check that adding the reservation's USD cost does not exceed the overall
 *      budget via {@link checkCumulativeBudget}. If the check fails, an error
 *      is thrown.
 *   3. Check that adding the reservation's token count does not exceed the token
 *      budget for the specific provider/model via {@link checkCumulativeTokens}.
 *      If the check fails, an error is thrown.
 *   4. Record the reservation using {@link recordReservation} and return the
 *      created {@link BudgetLedgerEntry}.
 *
 * The function is synchronous and does not duplicate any validation logic –
 * it delegates to the existing helpers. If any validation step throws, the
 * ledger remains unchanged because {@link recordReservation} is only called
 * after all checks have passed.
 */
export function authorizeAndRecordReservation(
  ledger: BudgetLedger,
  requestId: string,
  reservation: BudgetReservation,
  budgetUsd: number,
  tokenBudget: number,
): BudgetLedgerEntry {
  // Block authorization after reservation overrun.
  const overrun = ledger.entries.find(
    (entry) =>
      entry.settled &&
      (
        entry.actualTokens > entry.reservedTokens ||
        entry.actualUsd > entry.reservedUsd
      ),
  );

  if (overrun) {
    throw new Error(
      `Reservation overrun detected: ${overrun.requestId}`,
    );
  }

  // 1. Ensure the reservation was actually granted.
  if (reservation.decision !== "reserved") {
    throw new Error(
      `authorizeAndRecordReservation: reservation decision is not "reserved" (got "${reservation.decision}")`,
    );
  }

  // 2. Validate cumulative USD budget.
  const budgetCheck = checkCumulativeBudget(ledger, budgetUsd, reservation.reservedUsd);
  if (!budgetCheck.ok) {
    throw new Error(`authorizeAndRecordReservation: ${budgetCheck.reason}`);
  }

  // 3. Validate cumulative token budget for the specific provider/model.
  const tokenCheck = checkCumulativeTokens(
    ledger,
    reservation.providerId,
    reservation.modelId,
    tokenBudget,
    reservation.reservedTokens,
  );
  if (!tokenCheck.ok) {
    throw new Error(`authorizeAndRecordReservation: ${tokenCheck.reason}`);
  }

  // 4. Record the reservation – this mutates the ledger.
  return recordReservation(
    ledger,
    requestId,
    reservation.providerId,
    reservation.modelId,
    reservation.reservedTokens,
    reservation.reservedUsd,
  );
}
