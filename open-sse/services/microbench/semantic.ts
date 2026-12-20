import {classifyClaimOutcome, CLAIM_OUTCOME_VERSION} from "./claim-outcome.ts";
import type { SemanticStatus, ResponseQualityDimensions, TransportStatus, UsageStatus } from "./types.ts";
export const SEMANTIC_CONTRACT_VERSION = "r7-c02-v1" as const;
export type ClaimAssessment = { text: string; status: "verified" | "contradicted" | "unverified" };
export interface SemanticEvaluation {
  version: typeof SEMANTIC_CONTRACT_VERSION;
  semantic: SemanticStatus | null;
  transport: TransportStatus;
  usage: UsageStatus;
  abstention: "justified" | "unjustified" | "none" | null;
  quality: ResponseQualityDimensions;
  claims: ClaimAssessment[] | null;
  claimEvidence?: {version: typeof CLAIM_OUTCOME_VERSION; verified:number; contradicted:number; unverified:number; coverage:number|null; absence:number|null} | null;
}
export function semanticEvaluation(input: {
  semantic: SemanticStatus | null;
  transport: TransportStatus;
  usage: UsageStatus;
  allowAbstention: boolean;
  refused?: boolean;
  quality?: Partial<ResponseQualityDimensions>;
  claims?: ClaimAssessment[];
}): SemanticEvaluation {
  const available = input.transport === "ok";
  const semantic = available ? input.semantic : null;
  const dimension = (v: number | null | undefined) =>
    available && typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 1 ? v : null;
  const claims = available && input.claims ? input.claims.map(c => ({ ...c })) : null;
  const evidence = semantic !== null && semantic !== "fabricated" && claims !== null ? classifyClaimOutcome(semantic,claims) : null;
  const total = evidence ? evidence.verified+evidence.contradicted+evidence.unverified : 0;
  return {
    version: SEMANTIC_CONTRACT_VERSION, semantic, transport: input.transport, usage: input.usage,
    abstention: semantic === null ? null : semantic === "abstention" || input.refused
      ? input.allowAbstention ? "justified" : "unjustified" : "none",
    quality: { constraints: dimension(input.quality?.constraints), completeness: dimension(input.quality?.completeness), format: dimension(input.quality?.format), instructionFollowing: dimension(input.quality?.instructionFollowing) },
    claims,
    claimEvidence: evidence ? {version:CLAIM_OUTCOME_VERSION,verified:evidence.verified,contradicted:evidence.contradicted,unverified:evidence.unverified,coverage:total?(evidence.verified+evidence.contradicted)/total:null,absence:evidence.absence} : null,
  };
}
