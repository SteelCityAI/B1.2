export interface ParsedDocument {
  id: string;
  filename: string;
  content: string;
  wordCount: number;
  parsedAt: Date;
  size: number;
  status: 'parsing' | 'completed' | 'error';
  error?: string;
}

export interface ParseResult {
  success: boolean;
  content?: string;
  error?: string;
}

export interface FinancialData {
  targetPropertyPrice: number;
  clientContributions: number;
  estimatedLoanAmount: number;
  loanToValueRatio: number;
  estimatedCosts: number;
  estimatedSurplusShortfall: number;
  otherFunds?: Array<{ label: string; amount: number }>;
}

export interface Product {
  lender: string;
  name: string;
  rate: string;
  repayments: string;
  fees: string;
  features: string;
  totalCost: string;
  savings: string;
  redraw?: boolean;
  offset?: boolean;
}

// Represents the raw output from the parser before final formatting for display/export
export interface ParsedProduct {
  lender: string;
  name: string;
  rate: string;
  repayments: string;
  fees: string;
  featuresParts: string[]; // Array of feature fragments from the bucket
  totalCost: string;
  savings: string;
  totalInterest: string;
  termYears: string;
}

export type FundingPayload = FinancialData & { 
  products: Product[];
  recommendation?: RecommendationResult;
  recommendedProductIndex?: number;
};

// ===== 1.5: Recommendation types (BEGIN) =====
export interface RecommendationResult {
  idx: number;                 // 0..2 (rank3) or 0 (best1)
  reasons?: string[];          // short bullets, no prose required
  text?: string;               // optional: 1–2 sentence summary
  confidence?: number;         // 0..1
  meta?: {                     // tiny extras (optional)
    model?: string;            // e.g. "gpt-4.1-mini"
    mode?: "compact_rank3" | "compact_best1";
    elapsed_ms?: number;
  };
}

export interface RecommendationMeta {
  appVersion?: string;
  docVersion?: string;
  sessionId?: string;
  chosen_lender?: string;
}

export interface RecommendationPayload {
  meta: RecommendationMeta;
  products: Array<{
    lender?: string;
    name?: string;
    rate?: number | null;
    repayments?: number | null;
    totalCost?: number | null;
    fees?: { setup?: number|null; monthly?: number|null; annual?: number|null; discharge?: number|null } | null;
    redraw?: boolean;
    offset?: boolean;
    savings?: number | null;
  }>;
  context: {
    purchasePrice?: number | null;
    clientContributions?: number | null;
    estimatedLoanAmount?: number | null;
    lvr?: number | null;
    estimatedCosts?: number | null;
    estimatedSurplus?: number | null;
    loanTermMonths?: number | null;
  };
}
// ===== 1.5: Recommendation types (END) =====

// ===== BID Generation types (BEGIN) =====
export interface BidGenerationResponse {
  bidSummary: string;
  meta?: {
    model?: string;
    elapsed_ms?: number;
    tokens_used?: number;
  };
}
// ===== BID Generation types (END) =====