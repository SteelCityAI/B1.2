// Compact, numeric-only schema for recommendation API
export type RecoCompact = {
  meta?: { v?: string; sid?: string };                 // tiny metadata
  ctx: { loan_amt: number; lvr_bps: number };          // dollars, basis points
  fields: ["l","rbps","rep","tc","sav","rd","of","fs","fm","fa","fd"];
  products: Array<
    [string,number,number,number,number,0|1,0|1,number,number,number,number]
  >; // [lender, rate_bps, repayment, total_cost, savings, redraw, offset, fee_setup, fee_monthly, fee_annual, fee_discharge]
  // Optional deriveds to help the model rank without extra tokens:
  base?: "tc";                                        // what we consider primary objective
  deltas?: number[];                                  // tc - min(tc) for each product
};