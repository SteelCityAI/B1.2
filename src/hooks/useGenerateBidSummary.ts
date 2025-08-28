import { useState, useCallback } from 'react';
import { generateBidSummary } from '../services/bidGeneration';
import type { FundingPayload, BidGenerationResponse } from '../types';

export interface GenerateBidOptions {
  signal?: AbortSignal;
  timeoutMs?: number;
}

export function useGenerateBidSummary() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generate = useCallback(
    async (
      payload: FundingPayload,
      meta?: { sessionId?: string; appVersion?: string },
      options: GenerateBidOptions = {}
    ): Promise<BidGenerationResponse> => {
      setLoading(true);
      setError(null);

      try {
        const timeoutMs = options.timeoutMs || 30000; // 30 second default for BID generation

        const result = await generateBidSummary(payload, meta, {
          timeoutMs,
          signal: options.signal,
        });

        return result;
      } catch (e: any) {
        const errorMessage = e?.message || 'Failed to generate BID summary';
        setError(errorMessage);
        throw e;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  return { generate, loading, error };
}