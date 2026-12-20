/**
 * OmniRoute MicroBench V1 — Model/provider selection contracts.
 *
 * Deterministic selection of which model/provider to benchmark. Selection is
 * fail-closed: if provider identity or model identity cannot be established, or
 * if actual usage bounds cannot be established, the request does not proceed.
 * No silent fallback.
 *
 * Candidates are provider-qualified allowlisted pairs (modelId, providerId)
 * with verified capability metadata. Budget reservation is claimed only when
 * reserveBudget() actually returned "reserved".
 */

import type {
  BudgetReservation,
  CapabilityMetadata,
  ModelSelectionInput,
  ModelSelectionResult,
} from "./types.ts";

/** Candidate model/provider with established identity and usage bounds. */
export interface EstablishedCandidate {
  modelId: string;
  providerId: string;
  /** Whether the provider identity is established (not anonymous/unknown). */
  providerEstablished: boolean;
  /** Whether the model identity is established (known in catalog). */
  modelEstablished: boolean;
  /** Whether actual usage bounds can be established for this candidate. */
  usageBounded: boolean;
  /** Deterministic sort key for selection. */
  sortKey: string;
  /** Verified capability metadata for this provider/model pair. */
  capabilities: CapabilityMetadata;
}

/** Establish identity and usage bounds for a candidate. Returns null if the
 * candidate cannot be established at all (fail-closed). Capability metadata
 * must be verified (known pricing) for the candidate to be usage-bounded.
 */
export function establishCandidate(
  modelId: string,
  providerId: string,
  knownModels: Set<string>,
  knownProviders: Set<string>,
  capabilities: CapabilityMetadata | null,
): EstablishedCandidate | null {
  const providerEstablished = knownProviders.has(providerId);
  const modelEstablished = knownModels.has(modelId);

  // Fail-closed: if either identity cannot be established, the candidate is unusable.
  if (!providerEstablished || !modelEstablished) {
    return null;
  }

  // Usage bounds require verified capability metadata (known pricing).
  // Without verified pricing, actual usage bounds cannot be established.
  const usageBounded = capabilities !== null && capabilities.knownPricing;

  const sortKey = `${providerId}::${modelId}`;

  return {
    modelId,
    providerId,
    providerEstablished,
    modelEstablished,
    usageBounded,
    sortKey,
    capabilities: capabilities ?? {
      providerId,
      modelId,
      supportsStreaming: false,
      supportsToolUse: false,
      maxOutputTokens: 0,
      knownPricing: false,
      pricePer1MInputTokensUsd: 0,
      pricePer1MOutputTokensUsd: 0,
    },
  };
}

/** Select a model/provider from candidates using deterministic ordering.
 *
 * Candidates are provider-qualified allowlisted pairs. Selection is
 * deterministic: candidates are sorted by sortKey and the first
 * usage-bounded candidate wins. If no candidate is usage-bounded, selection is
 * fail-closed (failClosed: true, no model/provider selected).
 *
 * budgetReserved is true only when reserveBudget() actually returned
 * "reserved" for this candidate — it is never claimed merely because an
 * identity exists.
 */
export function selectModelProvider(
  input: ModelSelectionInput,
  knownModels: Set<string>,
  knownProviders: Set<string>,
  capabilityRegistry: Map<string, CapabilityMetadata>,
  reservation?: BudgetReservation,
): ModelSelectionResult {
  const candidates: EstablishedCandidate[] = [];

  // Establish every provider-qualified allowlisted pair (modelId, providerId).
  // No arbitrary Cartesian products: only pairs present in both allowlists.
  for (const modelId of input.models) {
    for (const providerId of input.providers) {
      const key = `${providerId}::${modelId}`;
      const capabilities = capabilityRegistry.get(key) ?? null;
      const c = establishCandidate(
        modelId,
        providerId,
        knownModels,
        knownProviders,
        capabilities,
      );
      if (c) candidates.push(c);
    }
  }

  // Deterministic sort by sortKey.
  candidates.sort((a, b) => a.sortKey.localeCompare(b.sortKey));

  // Fail-closed: pick the first usage-bounded candidate.
  const chosen = candidates.find((c) => c.usageBounded);

  if (!chosen) {
    return {
      modelId: "",
      providerId: "",
      reason: "fail_closed: no candidate with established identity and usage bounds",
      failClosed: true,
      budgetReserved: false,
    };
  }

  // Budget reservation is claimed only when reserveBudget() actually returned
  // "reserved" for this candidate.
  const budgetReserved =
    reservation !== undefined &&
    reservation.decision === "reserved" &&
    reservation.providerId === chosen.providerId &&
    reservation.modelId === chosen.modelId;

  return {
    modelId: chosen.modelId,
    providerId: chosen.providerId,
    reason: `deterministic selection: ${chosen.providerId}::${chosen.modelId} (task=${input.task}, profile=${input.profile.id})`,
    failClosed: false,
    budgetReserved,
  };
}

/** Validate that a selection input is well-formed. */
export function validateSelectionInput(input: ModelSelectionInput): string[] {
  const errors: string[] = [];
  if (!input.models || input.models.length === 0) errors.push("models must be non-empty");
  if (!input.providers || input.providers.length === 0) errors.push("providers must be non-empty");
  if (!input.task) errors.push("task is required");
  if (!Number.isFinite(input.budgetUsd) || input.budgetUsd < 0)
    errors.push("budgetUsd must be a non-negative number");
  if (!input.profile) errors.push("profile is required");
  if (!input.seed) errors.push("seed is required");
  return errors;
}

/** Default known model/provider sets for offline development (mock). */
export const DEFAULT_KNOWN_MODELS = new Set([
  "gpt-4o-mini",
  "gpt-4o",
  "claude-3-haiku",
  "claude-3-sonnet",
  "llama-3.1-8b",
  "llama-3.1-70b",
  "gemini-1.5-flash",
  "gemini-1.5-pro",
]);

export const DEFAULT_KNOWN_PROVIDERS = new Set([
  "openai",
  "anthropic",
  "meta",
  "google",
]);
