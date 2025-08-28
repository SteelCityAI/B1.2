import { useState, useCallback } from 'react';
import { getRecommendation } from '../services/recommendation';
import { buildRecommendationInputCompact } from '../utils/recommendationInputCompact';
import { FundingPayload, RecommendationResult } from '../types';

export interface GenerateOptions {
  signal?: AbortSignal;
  timeoutMs?: number;
  mode?: "compact_rank3" | "compact_best1";
}

export function useGenerateRecommendation() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generate = useCallback(
    async (
      payload: FundingPayload,
      meta?: { v?: string; sid?: string },
      options: GenerateOptions = {}
    ): Promise<RecommendationResult> => {
      setLoading(true);
      setError(null);

      try {
        // Use default mode if not provided
        const mode = options.mode || "compact_best1";
        const timeoutMs = options.timeoutMs || 25000; // 25 second default

        // Build the compact payload
        const input = buildRecommendationInputCompact(payload, meta, mode);

        // Call the recommendation service
        const res = await getRecommendation(input, {
          timeoutMs,
          signal: options.signal,
        });

        // Type-safe success check
        if (!res.ok) {
          const rawError = res.error;
          console.debug('[RECO] Raw error code:', rawError);

          // Error mapping with normalized messages
          let userMessage: string;
          if (rawError === 'timeout') {
            userMessage = 'Request timed out. Please try again.';
          } else if (rawError.includes('401') || rawError === 'unauthorized') {
            userMessage = 'Session expired, please re-try.';
          } else if (rawError.includes('429') || rawError === 'rate_limit') {
            userMessage = 'Model is busy; re-try in a moment.';
          } else if (rawError.includes('5') && (rawError.includes('00') || rawError.includes('02') || rawError.includes('03'))) {
            userMessage = 'Temporary issue; please re-try.';
          } else {
            userMessage = `Recommendation failed: ${rawError}`;
          }

          throw new Error(userMessage);
        }

        return res.data;
      } catch (e: any) {
        const errorMessage = e?.message || 'Unknown error occurred';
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