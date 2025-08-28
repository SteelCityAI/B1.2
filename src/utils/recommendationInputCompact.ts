import { FundingPayload } from "../types";
import { RecoCompact } from "../types/recommendationCompact";

// Helper function to convert various input formats to numbers
const toNumber = (v: any): number | null => {
  if (v == null) return null;
  if (typeof v === "number" && Number.isFinite(v)) return v;
  const s = String(v).replace(/\u00A0/g, " ").trim();
  if (!s) return null;
  // Handle money like "$1,234.56" or "1,234" or "$0"
  const money = s.replace(/[^0-9.\-]/g, "");
  const n = Number(money);
  return Number.isFinite(n) ? n : null;
};

// Helper to convert percentage strings to decimal numbers
const percentToNumber = (v: any): number | null => {
  const n = toNumber(v);
  return n == null ? null : n; // Keep as basis points for compact format
};

// Helper to parse fees string into structured object
const parseFeesString = (feesStr?: string): { setup?: number|null; monthly?: number|null; annual?: number|null; discharge?: number|null } | null => {
  if (!feesStr) return null;
  
  const fees: { setup?: number|null; monthly?: number|null; annual?: number|null; discharge?: number|null } = {};
  
  // Parse patterns like "Setup: $721 · Monthly: $0 · Annual: $395 · Discharge: $350"
  const setupMatch = feesStr.match(/Setup:\s*\$?([0-9,]+(?:\.[0-9]{1,2})?)/i);
  const monthlyMatch = feesStr.match(/Monthly:\s*\$?([0-9,]+(?:\.[0-9]{1,2})?)/i);
  const annualMatch = feesStr.match(/Annual:\s*\$?([0-9,]+(?:\.[0-9]{1,2})?)/i);
  const dischargeMatch = feesStr.match(/Discharge:\s*\$?([0-9,]+(?:\.[0-9]{1,2})?)/i);
  
  if (setupMatch) fees.setup = toNumber(setupMatch[1]);
  if (monthlyMatch) fees.monthly = toNumber(monthlyMatch[1]);
  if (annualMatch) fees.annual = toNumber(annualMatch[1]);
  if (dischargeMatch) fees.discharge = toNumber(dischargeMatch[1]);
  
  return Object.keys(fees).length > 0 ? fees : null;
};

// Build the base rank3 structure for all 3 products
function buildRank3(p: FundingPayload, meta?: { v?: string; sid?: string }): RecoCompact {
  const P = p.products || [];

  // Pull numbers once, in dollars and basis points
  const rows = P.map(prod => {
    const rbps = percentToNumber(prod.rate) ?? 0;        // Keep as provided (should be basis points)
    const rep = toNumber(prod.repayments) ?? 0;          // "$5,958" -> 5958
    const tc = toNumber(prod.totalCost) ?? 0;
    const sav = toNumber(prod.savings) ?? 0;
    
    // Parse fees string into components
    const parsedFees = parseFeesString(prod.fees);
    const fs = parsedFees?.setup ?? 0;
    const fm = parsedFees?.monthly ?? 0;
    const fa = parsedFees?.annual ?? 0;
    const fd = parsedFees?.discharge ?? 0;
    
    return [
      prod.lender || "",                               // l
      rbps,                                           // rbps
      rep,                                            // rep
      tc,                                             // tc
      sav,                                            // sav
      prod.redraw ? 1 : 0,                            // rd
      prod.offset ? 1 : 0,                            // of
      fs,                                             // fs
      fm,                                             // fm
      fa,                                             // fa
      fd                                              // fd
    ] as RecoCompact["products"][number];
  });

  const tcs = rows.map(r => r[3]); // total cost is now at index 3
  const minTc = Math.min(...tcs.filter(n => Number.isFinite(n) && n > 0));
  const deltas = rows.map(r => (r[3] > 0 && Number.isFinite(r[3]) ? r[3] - minTc : 0));

  return {
    meta,
    ctx: {
      loan_amt: toNumber(p.estimatedLoanAmount) ?? 0,
      lvr_bps: percentToNumber(p.loanToValueRatio) ?? 0,
    },
    fields: ["l","rbps","rep","tc","sav","rd","of","fs","fm","fa","fd"],
    products: rows,
    base: "tc",
    deltas
  };
}

// Rank products locally with deterministic tie-breaking
function rankLocally(products: RecoCompact["products"]): { bestIdx: number; deltas: number[] } {
  if (products.length === 0) return { bestIdx: 0, deltas: [] };
  
  let bestIdx = 0;
  let bestTc = products[0][3]; // total cost (adjusted index)
  let bestRate = products[0][1]; // rate bps (adjusted index)
  let bestSavings = products[0][4]; // savings (adjusted index)
  
  for (let i = 1; i < products.length; i++) {
    const tc = products[i][3];
    const rate = products[i][1];
    const savings = products[i][4];
    
    // Deterministic tie-breaking: total cost (asc), then rate (asc), then savings (desc)
    if (tc < bestTc || 
        (tc === bestTc && rate < bestRate) ||
        (tc === bestTc && rate === bestRate && savings > bestSavings)) {
      bestIdx = i;
      bestTc = tc;
      bestRate = rate;
      bestSavings = savings;
    }
  }
  
  const best = products[bestIdx];
  const deltas = products.map(p => p[3] - best[3]); // total cost deltas
  
  return { bestIdx, deltas };
}

// Main builder function supporting both modes
export function buildRecommendationInputCompact(
  p: FundingPayload,
  meta?: { v?: string; sid?: string },
  mode: "compact_rank3" | "compact_best1" = "compact_rank3"
): RecoCompact | any {
  const base = buildRank3(p, meta);
  
  if (mode === "compact_best1") {
    const { bestIdx } = rankLocally(base.products);
    const best = base.products[bestIdx];
    const others = base.products
      .map((r, i) => ({ i, r, delta_tc: r[3] - best[3], rbps: r[1], rd: r[5], of: r[6] }))
      .filter(o => o.i !== bestIdx)
      .map(o => ({ delta_tc: o.delta_tc, rbps: o.rbps, rd: o.rd, of: o.of }));

    return {
      meta,
      ctx: base.ctx,
      best,          // one row: [l, rbps, rep, tc, sav, rd, of, fs, fm, fa, fd]
      others,
      fields: base.fields,
      base: "tc"
    };
  }
  
  return base;
}