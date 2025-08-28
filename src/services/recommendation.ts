// src/services/recommendation.ts
import { callEdge, type EdgeOptions } from "../lib/edge";
import type { RecommendationResult, RecoCompact } from "../types";

export type RecoResponse =
  | { ok: true; data: RecommendationResult }
  | { ok: false; error: string };

// The Edge returns 200 with either { error } or a RecommendationResult.
type RawReco = RecommendationResult | { error: string };

export async function getRecommendation(
  input: RecoCompact,
  opts?: EdgeOptions
): Promise<RecoResponse> {
  const raw = await callEdge<RecoCompact, RawReco>("recommend", input, opts);

  if (typeof (raw as any)?.error === "string") {
    return { ok: false, error: (raw as any).error as string };
  }
  return { ok: true, data: raw as RecommendationResult };
}