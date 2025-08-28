import { callEdge, type EdgeOptions } from "../lib/edge";
import type { FundingPayload } from "../types";

export type BidGenerationInput = {
  payload: FundingPayload;
  meta?: {
    sessionId?: string;
    appVersion?: string;
  };
};

export type BidGenerationResponse = {
  bidSummary: string;
  meta?: {
    model?: string;
    elapsed_ms?: number;
    tokens_used?: number;
  };
};

export async function generateBidSummary(
  payload: FundingPayload,
  meta?: { sessionId?: string; appVersion?: string },
  opts?: EdgeOptions
): Promise<BidGenerationResponse> {
  const input: BidGenerationInput = {
    payload,
    meta
  };

  return await callEdge<BidGenerationInput, BidGenerationResponse>(
    "generate-bid-summary",
    input,
    opts
  );
}