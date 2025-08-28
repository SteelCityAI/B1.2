import mammoth from 'mammoth';
import { ParseResult, FinancialData, Product, ParsedProduct } from '../types';

// Helper function to parse currency strings to numbers
function parseCurrencyToNumber(s: string): number | null {
  if (!s || typeof s !== 'string') return null;
  
  // Normalize the string: remove non-breaking spaces, regular spaces, and common currency symbols
  let cleaned = s.replace(/\u00A0/g, ' ').replace(/\s+/g, '').trim();
  if (!cleaned) return null;
  
  // Handle parentheses for negatives: ($1,000) -> -1000
  const isNegative = /^\(.*\)$/.test(cleaned);
  if (isNegative) {
    cleaned = cleaned.slice(1, -1); // Remove parentheses
  }
  
  // Remove currency symbols and common separators, but preserve decimal point
  // Handle various formats: $1,078,000 | 1.078.000 | 1'078'000 | 1 078 000
  cleaned = cleaned.replace(/[$£€¥]/g, ''); // Remove currency symbols
  
  // For European formats like 1.078.000,50 or 1'078'000,50, convert to standard format
  // If there are multiple dots/apostrophes, treat the last one as decimal if it has 1-2 digits after
  const lastDotMatch = cleaned.match(/[.,](\d{1,2})$/);
  if (lastDotMatch) {
    // Has decimal part - remove all separators except the last one, convert to dot
    const beforeDecimal = cleaned.slice(0, -lastDotMatch[0].length).replace(/[.,'"]/g, '');
    cleaned = beforeDecimal + '.' + lastDotMatch[1];
  } else {
    // No decimal part - remove all separators
    cleaned = cleaned.replace(/[.,'"]/g, '');
  }
  
  const number = parseFloat(cleaned);
  if (!Number.isFinite(number)) return null;
  
  return isNegative ? -number : number;
}

// Helper function to normalize labels for consistent keying
function normalizeLabel(label: string): string {
  return label.trim().replace(/\s+/g, ' ').toLowerCase();
}

// Helper function to check debug flags from multiple sources
function isDebug(name: string): boolean {
  return localStorage.getItem('cf:debug:' + name) === '1' ||
         sessionStorage.getItem('cf:debug:' + name) === '1' ||
         (window as any)['__CF_DEBUG_' + name.toUpperCase()] === true;
}

// Helper function to normalize text for consistent parsing
const norm = (s: string) =>
  s.replace(/\u00A0/g, ' ')      // NBSP → space
   .replace(/[–—]/g, '-')        // en/em dash → hyphen
   .replace(/\s+/g, ' ')         // collapse spaces
   .toLowerCase();

// Helper function to extract raw currency string from text
function extractCurrencyValue(text: string, patterns: string[]): string | null {
  for (const pattern of patterns) {
    const regex = new RegExp(pattern + '\\s*[:\\-]?\\s*\\$?([\\d,]+(?:\\.\\d{2})?)', 'i');
    const match = text.match(regex);
    if (match) {
      return match[1];
    }
  }
  return null;
}

export type ParseOptions = { includeFeatures?: boolean };
 
// Helper function to extract and format the first currency value from a string
function lastCurrency(input?: string): string {
  if (!input) return '';
  // normalize spacing, NBSP etc
  const s = input.replace(/\u00A0/g, ' ').replace(/\s+/g, ' ').trim();
  if (!s || /^(-|n\/a)$/i.test(s)) return '';

  // grab all currency-like numbers, including ($350) and 1,234.56
  const matches = s.match(/\(?\$?\s*\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?\)?/g);
  if (!matches || !matches.length) return '';

  const raw = matches[matches.length - 1]; // **last** match wins
  const isNeg = raw.includes('(') || raw.trim().startsWith('-');
  const asNumber = Number(raw.replace(/[^\d.]/g, ''));
  if (!isFinite(asNumber)) return '';

  const abs = Math.abs(asNumber);
  const formatted = `$${Intl.NumberFormat('en-AU', { maximumFractionDigits: 0 }).format(abs)}`;
  return isNeg ? `-${formatted}` : formatted;
}

// Helper to parse loan term from strings like "30yrs", "30 years", "30 yrs"
const yearsFrom = (s?: string): number | null => {
  if (!s) return null;
  const m = String(s).match(/(\d{1,2})\s*(y|yr|yrs|year|years)/i);
  return m ? Number(m[1]) : null;
};

// Helper to convert currency string to number for calculations
const currencyToNumber = (s?: string): number | null => {
  if (!s) return null;
  const raw = String(s).replace(/\u00A0/g, ' ').trim();
  if (!raw || /^(n\/a|-)$/.test(raw.toLowerCase())) return null;
  const neg = /\(([^)]+)\)/.test(raw);
  const digits = raw.replace(/[^\d.]/g, '');
  if (!digits) return null;
  const n = Number(digits);
  if (!isFinite(n)) return null;
  return neg ? -n : n;
};

// Normalize and extract the "Total Costs" figure from the doc
function extractTotalCostsFromDoc(text: string): number {
  const norm = (s: string) =>
    s.replace(/\u00A0/g, ' ')       // NBSP → space
     .replace(/[–—]/g, '-')         // en/em dash → hyphen
     .replace(/\s+/g, ' ')
     .toLowerCase();

  const m = norm(text).match(/total\s*costs\s*:?\s*\$?\s*([0-9][0-9,]*(?:\.\d{1,2})?)/i);
  if (!m) return 0;

  const n = parseCurrencyToNumber(m[1]);
  return n ?? 0;
}

// Helper to format number as currency (no $ prefix)
const fmt0 = (n: number) =>
  new Intl.NumberFormat('en-AU', { maximumFractionDigits: 0 }).format(n);

// Helper function to extract and format the first currency value from a string (DEPRECATED - use lastCurrency)
function firstCurrency(input?: string): string {
  if (!input) return '';
  const s = input.replace(/\u00A0/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
  if (!s || s === 'n/a' || s === '-') return '';

  // DEPRECATED: This was taking first match, but we need last for discharge fees
  return '';
}

// Refined normalizers that return bare string values (no $ or % added)
const toCurrency = (s: string): string => {
  if (!s) return '';
  const cleaned = String(s).replace(/\s+/g, ' ').trim();
  if (!cleaned) return '';
  // Extract numerical value with commas, remove footnotes and extra text
  // Preserve frequency units like /week, /month, /fortnight
  const match = cleaned.match(/([0-9,]+(?:\.[0-9]{1,2})?(?:\/(?:week|month|fortnight|fortnightly|weekly|monthly))?)/);
  if (!match) return '';
  return `$${match[1]}`; // Return with dollar sign (e.g., "$5,958" or "$495/week")
};

const toPercent = (s: string): string => {
  if (!s) return '';
  const cleaned = String(s).replace(/\s+/g, ' ').trim();
  if (!cleaned) return '';
  // Extract numerical percentage value
  const match = cleaned.match(/([0-9]+(?:\.[0-9]+)?)/);
  if (!match) return '';
  return match[1]; // Return bare number (e.g., "5.79")
};

// Enhanced text extractor for a cell with optional line break preservation
const textOf = (el: Element | undefined | null, options?: { preserveBreaks?: boolean }): string => {
  if (!el) return '';
  let text = el.textContent || '';

  if (options?.preserveBreaks) {
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = el.innerHTML;

    // Replace <br> tags with newlines
    Array.from(tempDiv.querySelectorAll('br')).forEach(br => br.replaceWith('\n'));

    // Add newlines after block elements (like <p>) if they are not the last child
    Array.from(tempDiv.children).forEach(child => {
      if (['P', 'DIV'].includes(child.tagName) && child !== tempDiv.lastElementChild) {
        child.insertAdjacentText('afterend', '\n');
      }
    });
    text = tempDiv.textContent || '';
  }

  // Normalize non-breaking spaces
  text = text.replace(/\u00A0/g, ' ');

  // Collapse multiple spaces/tabs into a single space, preserving newlines
  return text.replace(/[ \t]+/g, ' ').trim();
};

export async function parseDocxFile(file: File): Promise<ParseResult> {
  try {
    const arrayBuffer = await file.arrayBuffer();
    const result = await mammoth.extractRawText({ arrayBuffer });
    
    return {
      success: true,
      content: result.value.trim()
    };
  } catch (error) {
    console.error('Error parsing DOCX file:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown parsing error'
    };
  }
}

export function getWordCount(text: string): number {
  return text.trim().split(/\s+/).filter(word => word.length > 0).length;
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

export function extractFinancialData(content: string): FinancialData {
  // Helper function to extract currency values
  const extractCurrency = (text: string, patterns: string[]): number => {
    return parseCurrencyToNumber(extractCurrencyValue(text, patterns) ?? '') || 0;
  };

  // Helper function to extract percentage values
  const extractPercentage = (text: string, patterns: string[]): number => {
    for (const pattern of patterns) {
      const regex = new RegExp(pattern + '\\s*[:\\-]?\\s*([\\d.]+)%', 'i');
      const match = text.match(regex);
      if (match) {
        return parseFloat(match[1]);
      }
    }
    return 0;
  };

  // Extract Target Property Price (Purchase Amount)
  const targetPropertyPrice = extractCurrency(content, [
    'Purchase Amount',
    'Property Price',
    'Target Property Price',
    'Purchase Price'
  ]);

  // Extract Client Contributions (Own Savings)
  let clientContributions = extractCurrency(content, [
    'Own Savings',
    'Client Contributions',
    'Deposit',
    'Own Funds'
  ]);

  // Extract Estimated Loan Amount (Loan Sought)
  const estimatedLoanAmount = extractCurrency(content, [
    'Loan Sought',
    'Loan Amount',
    'Estimated Loan Amount',
    'Total Lend'
  ]);

  // Extract Loan-to-Value Ratio
  const loanToValueRatio = extractPercentage(content, [
    'Loan Value Ratio',
    'LVR',
    'Loan-to-Value Ratio',
    'LTV'
  ]);

  // Calculate Estimated Costs by summing various cost items
  const stampDuty = extractCurrency(content, ['Stamp Duty', 'Transfer of Land']);
  const titlesOffice = extractCurrency(content, ['Titles Office']);
  const legalCosts = extractCurrency(content, ['Legal Costs']);
  const otherCosts = extractCurrency(content, ['Other/Sundries', 'Sundries']);
  const establishmentFee = extractCurrency(content, ['Establishment Fee']);
  const foreignBuyerFees = extractCurrency(content, ['Foreign Buyer Fees']);
  const dischargeCost = extractCurrency(content, ['Discharge Cost']);
  const lendersInsurance = extractCurrency(content, ['Lenders Mortgage Insurance']);

  // Narrow base "Titles Office" with negative lookahead to prevent overlap with hyphenated sub-lines
  const titlesOfficeBase = extractCurrency(content, [
    String.raw`Titles?\s+Office(?!\s*(?:\u2013|\u2014|-))`  // plain label only; exclude hyphenated subtypes
  ]);

  // Titles Office – Transfer of Land (already present, keep as-is if added)
  const titlesTransfer = extractCurrency(content, [
    String.raw`Titles?\s+Office(?:\s*(?:\u2013|\u2014|-)\s*)?Transfer\s+of\s+Land`,
    String.raw`Titles?\s+Office.*Transfer\s+of\s+Land`
  ]);

  // Titles Office – Mortgage (include if present; exclude "… Mortgage Discharge" here)
  const titlesMortgage = extractCurrency(content, [
    String.raw`Titles?\s+Office(?:\s*(?:\u2013|\u2014|-)\s*)?Mortgage(?!\s*Discharge)`,
    String.raw`Titles?\s+Office.*Mortgage(?!\s*Discharge)`
  ]);

  // Titles Office – Mortgage Discharge (include; separate fee from lender's "Discharge Cost")
  const titlesMortgageDischarge = extractCurrency(content, [
    String.raw`Titles?\s+Office(?:\s*(?:\u2013|\u2014|-)\s*)?Mortgage\s+Discharge`,
    String.raw`Titles?\s+Office.*Mortgage\s+Discharge`
  ]);

  // Titles Office – Registration / Registration Fees (future-proof)
  const titlesRegistration = extractCurrency(content, [
    String.raw`Titles?\s+Office(?:\s*(?:\u2013|\u2014|-)\s*)?Registration`,
    String.raw`Titles?\s+Office.*Registration`
  ]);

  // Comprehensive itemized sum (fallback)
  const full_itemized_costs = stampDuty + titlesOfficeBase + legalCosts + otherCosts + 
                              establishmentFee + foreignBuyerFees + dischargeCost + lendersInsurance +
                              (titlesTransfer || 0) + (titlesMortgage || 0) + 
                              (titlesMortgageDischarge || 0) + (titlesRegistration || 0);

  // Prefer the doc's "Total Costs" line; fall back to itemized sum
  const fees_page_total = extractTotalCostsFromDoc(content);
  const estimatedCostsFinal = fees_page_total > 0 ? fees_page_total : full_itemized_costs;

  // Debug logging for costs (one-run only)
  if (isDebug('costs')) {
    console.log('[COSTS] page_total:', fees_page_total, 'itemized:', full_itemized_costs,
                'used:', fees_page_total > 0 ? 'page_total' : 'itemized');
    
    localStorage.removeItem('cf:debug:costs');
    sessionStorage.removeItem('cf:debug:costs');
    delete (window as any).__CF_DEBUG_COSTS;
  }

  // Guardrail proof: extract additional values for fallback comparison (kept for reference)
  const purchaseAmount = extractCurrency(content, ['Purchase Amount', 'Purchase Price']);
  const refinanceAmount = extractCurrency(content, ['Refinance Amount']);
  const subtotalFundsRequired = extractCurrency(content, ['Subtotal Funds Required', 'SubTotal Funds Required']);
  
  const base = purchaseAmount || refinanceAmount;
  const baseUsed = purchaseAmount ? "purchase" : refinanceAmount ? "refinance" : "none";
  const fees_fallback = subtotalFundsRequired - base;
  const delta = fees_fallback - estimatedCostsFinal;

  // Legacy debug block (kept for reference but not active)
  if (false && isDebug('costs')) {
    console.log('=== TITLES OFFICE BREAKDOWN ===');
    console.log({
      titlesTransfer,
      titlesMortgage,
      titlesMortgageDischarge,
      titlesRegistration
    });
    console.log('=== COSTS FALLBACK PROOF ===');
    console.log({
      purchaseAmount,
      refinanceAmount,
      subtotalFundsRequired,
      fees_itemized: full_itemized_costs,
      fees_fallback,
      baseUsed,
      delta
    });
  }

  // Remove old variables that are no longer used
  /*
  const fees_itemized = stampDuty + titlesOfficeBase + legalCosts + otherCosts + 
                        establishmentFee + foreignBuyerFees + dischargeCost + lendersInsurance; 

  const estimatedCostsFinal =
    fees_itemized
    + (titlesTransfer || 0)
    + (titlesMortgage || 0)
    + (titlesMortgageDischarge || 0)
    + (titlesRegistration || 0);
  */
  
  // Extract Surplus/Shortfall
  let estimatedSurplusShortfall = extractCurrency(content, [
    'Funds Surplus',
    'Surplus',
    'Shortfall'
  ]);

  // If surplus/shortfall not found directly, calculate it
  if (estimatedSurplusShortfall === 0 && targetPropertyPrice > 0) {
    const totalFundsRequired = extractCurrency(content, ['Total Funds Required']);
    const totalFundsAvailable = extractCurrency(content, ['Total Funds Available']);
    
    if (totalFundsRequired > 0 && totalFundsAvailable > 0) {
      estimatedSurplusShortfall = totalFundsAvailable - totalFundsRequired;
    }
  }

  // Extract "Other Funds Available" section dynamically (feature-flagged)
  let otherFunds: Array<{ label: string; amount: number }> = [];
  
  // Split content into lines for processing
  const lines = content.split(/\r?\n/);
  
  // Find start of "Other Funds Available" section
  const startIdx = lines.findIndex(line =>
    /Other\s+Funds\s+Available/i.test(line) ||
    /^Other Funds$/i.test(line.trim()) ||
    /^Additional Funds$/i.test(line.trim())
  );
  
  // Initialize debug tracking arrays
  const pairs: Array<{ label: string; amount: number; reason: 'same-line' | 'two-line' }> = [];
  const ignored: Array<{ raw: string; reason: string }> = [];
  let endIdx = -1;

  if (startIdx !== -1) {
    // Find end of section - first hit wins
    let blankCount = 0;
    endIdx = lines.length;
    
    for (let i = startIdx + 1; i < lines.length; i++) {
      const trimmedLine = lines[i].trim();
      
      // Check for "Debts to Repay" (case-insensitive, allow optional trailing colon and spaces)
      if (/^debts\s+to\s+repay\s*:?\s*$/i.test(trimmedLine)) {
        endIdx = i;
        break;
      }
      
      // Check for two consecutive blank lines
      if (!trimmedLine) {
        blankCount++;
        if (blankCount >= 2) {
          endIdx = i;
          break;
        }
      } else {
        blankCount = 0;
      }
    }

    // Process lines in slice [startIdx + 1, endIdx) with pairing logic
    let pendingLabel = '';
    let pairCount = 0;
    const MAX_PAIRS = 12;

    for (let i = startIdx + 1; i < endIdx && pairCount < MAX_PAIRS; i++) {
      // Normalize line: replace nbsp with space, map en/em dashes to hyphen
      let line = lines[i].replace(/\u00A0/g, ' ').replace(/[–—]/g, '-');
      const trimmedLine = line.trim();
      
      if (!trimmedLine) {
        pendingLabel = ''; // Reset pending label on blank line
        continue;
      }

      // Check for same-line pair: Label: $Amount
      const colonIndex = line.indexOf(':');
      if (colonIndex !== -1) {
        const beforeColon = line.substring(0, colonIndex).trim();
        const afterColon = line.substring(colonIndex + 1).trim();
        
        // Find all $ amounts in the after-colon part
        const dollarMatches = afterColon.match(/\$[0-9,]+(?:\.\d{1,2})?/g);
        
        if (dollarMatches && dollarMatches.length > 0) {
          // Same-line pair found
          const firstAmount = parseCurrencyToNumber(dollarMatches[0]);
          
          if (firstAmount !== null) {
            const normalizedLabel = beforeColon.toLowerCase().replace(/[^\w\s]/g, '').trim();
            
            // Check for zero amount
            if (firstAmount === 0) {
              ignored.push({ raw: trimmedLine, reason: 'zero-amount' });
            }
            // Check for cost label (belt-and-braces)
            else if (normalizedLabel.includes('fee') || normalizedLabel.includes('fees') || 
                     normalizedLabel.includes('cost') || normalizedLabel.includes('duty') ||
                     normalizedLabel.includes('titles office') || normalizedLabel.includes('registration') ||
                     normalizedLabel.includes('transfer of land') || normalizedLabel.includes('mortgage discharge') ||
                     normalizedLabel.includes('establishment') || normalizedLabel.includes('discharge') ||
                     normalizedLabel.includes('legal') || normalizedLabel.includes('lmi')) {
              ignored.push({ raw: trimmedLine, reason: 'cost-label' });
            }
            else {
              // Valid pair
              pairs.push({ label: beforeColon, amount: firstAmount, reason: 'same-line' });
              otherFunds.push({ label: beforeColon, amount: firstAmount });
              pairCount++;
            }
          }
          
          // Log additional $ amounts as multi-amount
          if (dollarMatches.length > 1) {
            for (let j = 1; j < dollarMatches.length; j++) {
              ignored.push({ raw: dollarMatches[j], reason: 'multi-amount' });
            }
          }
          
          pendingLabel = ''; // Reset pending label
        } else {
          // Line ends with colon - potential two-line pair
          if (trimmedLine.endsWith(':')) {
            pendingLabel = beforeColon;
          } else {
            pendingLabel = '';
          }
        }
      }
      // Check for two-line pair completion
      else if (pendingLabel) {
        const dollarMatches = trimmedLine.match(/\$[0-9,]+(?:\.\d{1,2})?/g);
        
        if (dollarMatches && dollarMatches.length > 0) {
          // Two-line pair found
          const firstAmount = parseCurrencyToNumber(dollarMatches[0]);
          
          if (firstAmount !== null) {
            const normalizedLabel = pendingLabel.toLowerCase().replace(/[^\w\s]/g, '').trim();
            
            // Check for zero amount
            if (firstAmount === 0) {
              ignored.push({ raw: `${pendingLabel}: ${trimmedLine}`, reason: 'zero-amount' });
            }
            // Check for cost label (belt-and-braces)
            else if (normalizedLabel.includes('fee') || normalizedLabel.includes('fees') || 
                     normalizedLabel.includes('cost') || normalizedLabel.includes('duty') ||
                     normalizedLabel.includes('titles office') || normalizedLabel.includes('registration') ||
                     normalizedLabel.includes('transfer of land') || normalizedLabel.includes('mortgage discharge') ||
                     normalizedLabel.includes('establishment') || normalizedLabel.includes('discharge') ||
                     normalizedLabel.includes('legal') || normalizedLabel.includes('lmi')) {
              ignored.push({ raw: `${pendingLabel}: ${trimmedLine}`, reason: 'cost-label' });
            }
            else {
              // Valid pair
              pairs.push({ label: pendingLabel, amount: firstAmount, reason: 'two-line' });
              otherFunds.push({ label: pendingLabel, amount: firstAmount });
              pairCount++;
            }
          }
          
          // Log additional $ amounts as multi-amount
          if (dollarMatches.length > 1) {
            for (let j = 1; j < dollarMatches.length; j++) {
              ignored.push({ raw: dollarMatches[j], reason: 'multi-amount' });
            }
          }
          
          pendingLabel = ''; // Reset pending label
        }
      }
      // Check for orphan $ amounts
      else {
        const dollarMatches = trimmedLine.match(/\$[0-9,]+(?:\.\d{1,2})?/g);
        if (dollarMatches && dollarMatches.length > 0) {
          // Orphan $ amount found
          ignored.push({ raw: trimmedLine, reason: 'orphan-$' });
        }
      }
    }
    
    // Handle overflow pairs
    if (pairCount >= MAX_PAIRS) {
      ignored.push({ raw: 'Additional pairs beyond limit', reason: 'overflow' });
    }
  }
  
  // Sum other funds into client contributions
  if (otherFunds.length > 0) {
    const baseCC = clientContributions; // Keep as number, no need to convert

    const otherTotal = otherFunds.reduce((sum, f) => sum + (f.amount || 0), 0);

    // Determine if the "Other Funds Available" section was found and had content  
    const hasOtherFundsSection = (startIdx !== -1 && otherFunds.length > 0);

    // Section wins: if "Other Funds Available" section exists and has content, use only its sum
    // Otherwise, keep the original base extractor result
    if (hasOtherFundsSection) {
      clientContributions = otherTotal; // Section wins
    }
    // else: keep the original base extractor result (no change to clientContributions)
    
    // EXPLICIT DEBUG - Always log this regardless of environment variable
    console.log('=== CLIENT CONTRIBUTIONS DEBUG ===');
    console.log('baseCC (original extraction):', baseCC);
    console.log('otherFunds array:', otherFunds);
    console.log('otherFunds details:');
    otherFunds.forEach((fund, index) => {
      console.log(`  ${index + 1}. ${fund.label}: $${fund.amount.toLocaleString()}`);
    });
    console.log('otherTotal (sum of other funds):', otherTotal);
    console.log('hasOtherFundsSection:', hasOtherFundsSection);
    console.log('final clientContributions:', clientContributions);
    console.log('startIdx (Other Funds section found at):', startIdx);
    console.log('===================================');
    
    // Debug logging when ?debugParse=1 is in URL
    debugClientContributions({ clientContributions, otherFunds } as FinancialData, baseCC, otherTotal, hasOtherFundsSection, {
      bounds: { startIdx, endIdx },
      pairs,
      ignored,
      otherTotal,
      finalClientContributions: clientContributions
    });
  }

  return {
    targetPropertyPrice,
    clientContributions,
    estimatedLoanAmount,
    loanToValueRatio,
    estimatedCosts: estimatedCostsFinal,
    estimatedSurplusShortfall,
    otherFunds
  };
}

// Debug function for clientContributions parsing
// Automatically enabled when ?debugParse=1 is in URL
export function debugClientContributions(
  data: FinancialData, 
  baseCC: number, 
  otherTotal: number, 
  hasOtherFundsSection: boolean,
  debugData?: {
    bounds: { startIdx: number; endIdx: number };
    pairs: Array<{ label: string; amount: number; reason: 'same-line' | 'two-line' }>;
    ignored: Array<{ raw: string; reason: string }>;
    otherTotal: number;
    finalClientContributions: number;
  }
) {
  // Temporarily force debug on for testing
  const shouldDebug = true;
  
  if (shouldDebug) {
    console.log('=== DEBUG PARSE ENABLED ===');
    if (debugData) {
      console.log('[DEBUG_PARSE] Other Funds Available Parsing Results:');
      console.log(JSON.stringify(debugData, null, 2));
    } else {
      console.log('[DEBUG_PARSE] Client Contributions Breakdown:');
      console.log(JSON.stringify({
        hasOtherFundsSection, 
        baseCC, 
        otherTotal, 
        final: data.clientContributions
      }, null, 2));
    }
    console.log('=== END DEBUG PARSE ===');
  }
}

export async function parseProductComparisonDocx(file: File, opts: ParseOptions = {}): Promise<ParsedProduct[]> {
  const { includeFeatures = false } = opts;
  console.log('[PC] Parsing product comparison document...');
  
  try {
    const arrayBuffer = await file.arrayBuffer();
    
    // Convert to structured HTML
    const { value: html } = await mammoth.convertToHtml({ arrayBuffer }, { includeDefaultStyleMap: true });
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const tables = Array.from(doc.querySelectorAll('table')) as HTMLTableElement[];
    
    if (!tables.length) {
      console.log('[PC] No tables found in document');
      return [];
    }

    // Find the left table (product comparison) and its anchor row
    let productTable: HTMLTableElement | null = null;
    let anchorRow: HTMLTableRowElement | null = null;
    let productColumnIndexes: number[] = [];
    let anchorRowUsedFallback = false;
 
    for (const table of tables) {
      const rows = Array.from(table.querySelectorAll('tr'));
      for (const row of rows) {
        const cells = Array.from(row.children);
        if (cells.length > 0) {
          const firstCellText = textOf(cells[0]).toLowerCase().trim();
          if (firstCellText.includes('product name')) { // Primary anchor
            productTable = table;
            anchorRow = row;
            // Calculate productColumnIndexes considering colspans
            productColumnIndexes = [];
            let currentVirtualCol = 0;
            for (let i = 0; i < cells.length; i++) {
              const cell = cells[i];
              const colSpan = parseInt(cell.getAttribute('colspan') || '1', 10);
              if (i === 0) { // This is the "Product Name" cell itself
                currentVirtualCol += colSpan; // Skip its span
              } else {
                for (let j = 0; j < colSpan; j++) {
                  productColumnIndexes.push(currentVirtualCol + j);
                }
                currentVirtualCol += colSpan;
              }
              // Limit to 3 products
              if (productColumnIndexes.length >= 3) {
                productColumnIndexes = productColumnIndexes.slice(0, 3);
                break;
              }
            }
            console.log(`[PC] anchor='Product Name', cols=[${productColumnIndexes.join(',')}]`);
            break;
          } else if (!productTable && firstCellText && cells.length >= 2 && textOf(cells[1]).trim()) {
            // Fallback anchor: first row with a label and at least 2 non-empty cells to the right
            productTable = table;
            anchorRow = row;
            productColumnIndexes = [1, 2, 3].slice(0, cells.length - 1); // Take available columns
            anchorRowUsedFallback = true;
            console.log(`[PC] Fallback anchor used: first cell='${firstCellText}', cols=[${productColumnIndexes.join(',')}]`);
            break;
          }
        }
      }
      if (productTable) break;
    }
    if (!productTable || !anchorRow || productColumnIndexes.length === 0) {
      console.log('[PC] Could not find product table or anchor row');
      return [];
    }

    // Initialize products array
    const products: Product[] = productColumnIndexes.map(() => ({
      name: '',
      rate: '',
      repayments: '',
      fees: '',
      features: '',
      totalCost: '',
      savings: ''
      // lender will be set in the modal
    }));

    // Row scan with carry-forward label and features aggregation
    const bucket: Record<string, string[][]> = {};
    let currentLabel = '';
    const FEATURE_SUBLABELS = ['construction', 'extra repay', 'redraw', 'offset'];

    // Capture product names from anchor row if it was explicitly found
    if (!anchorRowUsedFallback) {
      if (!bucket['product name']) {
        bucket['product name'] = productColumnIndexes.map(() => []);
      }
      productColumnIndexes.forEach((colIndex, productIndex) => {
        if (colIndex < anchorRow.children.length) {
          const cellValue = textOf(anchorRow.children[colIndex]);
          if (cellValue) {
            bucket['product name'][productIndex].push(cellValue);
          }
        }
      });
    } else {
      console.log('[PC] Fallback anchor used - leaving product names empty');
    }
    
    const allRows = Array.from(productTable.querySelectorAll('tr')); // Re-query to ensure correct order
    const anchorRowIndex = allRows.indexOf(anchorRow);
    
    // Process rows after the anchor row
    for (let i = anchorRowIndex + 1; i < allRows.length; i++) {
      const row = allRows[i];
      const cells = Array.from(row.children);
      
      if (cells.length === 0) continue;
      
      const firstCellText = textOf(cells[0]).toLowerCase().replace(/\s+/g, ' ').trim();
      
      // Determine current label
      if (firstCellText && !anchorRowUsedFallback) { // Only update currentLabel if not fallback and first cell has text
        // Check if this is a features sublabel continuation
        const isFeaturesSublabel = currentLabel === 'features' && 
          FEATURE_SUBLABELS.some(sublabel => firstCellText.includes(sublabel));
 
        if (!isFeaturesSublabel) {
          currentLabel = firstCellText;
        }
      }
      
      if (!currentLabel) continue;
      
      // Initialize bucket for this label if needed
      if (!bucket[currentLabel] && (currentLabel !== 'features' || includeFeatures)) {
        bucket[currentLabel] = productColumnIndexes.map(() => []);
      }
      
      // Extract values for each product column
      productColumnIndexes.forEach((colIndex, productIndex) => {
        if (colIndex < cells.length) {
          let cellValue = currentLabel === 'features' && includeFeatures
            ? textOf(cells[colIndex], { preserveBreaks: true })
            : textOf(cells[colIndex]);
          
          // For features sublabels, prepend the sublabel name
          if (currentLabel === 'features' && includeFeatures && firstCellText) {
            const matchedSublabel = FEATURE_SUBLABELS.find(sublabel => 
              firstCellText.includes(sublabel)
            );
            if (matchedSublabel) {
              const sublabelName = matchedSublabel.charAt(0).toUpperCase() + matchedSublabel.slice(1);
              cellValue = `${sublabelName}: ${cellValue}`;
            }
          }
          
          if (cellValue && (currentLabel !== 'features' || includeFeatures)) {
            bucket[currentLabel][productIndex].push(cellValue);
          }
        }
      });
    }

    // Log extracted values for debugging
    Object.keys(bucket).forEach(label => {
      const values = bucket[label].map(arr => arr.join('; '));
      console.log(`[PC] label='${label}', values=[${values.join(', ')}]`);
    });

    // Extract fields from left table bucket
    const parsedProducts: ParsedProduct[] = productColumnIndexes.map((_, productIndex) => {
      // Helper to pick the first present column array by label
      const pickCols = (...keys: string[]) => {
        for (const k of keys) {
          const col = bucket[k];
          if (col && col.length) return col;
        }
        return [];
      };
      
      const parsedProduct: ParsedProduct = {
        lender: '', // Lender will be set in the modal
        name: '',
        rate: '',
        repayments: '',
        featuresParts: [],
        totalCost: '',
        savings: '',
      };
      
      // Use the helper to find values with fallback keys
      const nameValues = pickCols('product name')[productIndex] || [];
      parsedProduct.name = nameValues.join(' '); // Join with space for product name
      
      // Interest rate with multiple possible keys
      const rateValues = pickCols('interest rate(s)', 'interest rate', 'rate')[productIndex] || [];
      const rateText = rateValues.join(' ');
      parsedProduct.rate = toPercent(rateText);
      
      // Repayments
      const repaymentValues = pickCols('repayments', 'monthly repayment', 'monthly payment')[productIndex] || [];
      const repaymentText = repaymentValues.join(' ');
      parsedProduct.repayments = toCurrency(repaymentText);
      
      // Features
      parsedProduct.featuresParts = includeFeatures ? (pickCols('features')[productIndex] || []) : [];
      
      // Total Loan Cost - FIX: Add the missing mapping
      const totalCostValues = pickCols('total loan cost', 'total cost', 'loan cost')[productIndex] || [];
      parsedProduct.totalCost = totalCostValues.join(' ').trim();
      
      // Savings - THIS IS THE KEY FIX
      const savingsValues = pickCols('comparative saving', 'comparative savings', 'savings', 'saving')[productIndex] || [];
      parsedProduct.savings = savingsValues.join(' ').trim(); // Keep as raw string, don't format
      
      // Total Interest
      const totalInterestValues = pickCols('total interest', 'total interest paid', 'interest paid')[productIndex] || [];
      parsedProduct.totalInterest = totalInterestValues.join(' ').trim();
      
      // Term Years
      const termValues = pickCols('loan term', 'term', 'loan period')[productIndex] || [];
      parsedProduct.termYears = termValues.join(' ').trim();
      
      // Fees - Defensive aliases match your logs
      // Separate annual fee (per year) from total of annual fees (over loan term)
      const setupRaw       = pickCols('total setup costs', 'setup costs')[productIndex] || [];
      const monthlyRaw     = pickCols('monthly fee', 'monthly fees')[productIndex] || [];
      const totalMonthlyRaw = pickCols('total monthly fees', 'total of monthly fees')[productIndex] || [];
      const annualRaw      = pickCols('annual fee', 'annual fees', 'package fee')[productIndex] || [];
      const annualTotalRaw = pickCols('total of annual fees', 'total annual fees')[productIndex] || [];
      const termRaw        = pickCols('loan term', 'term')[productIndex] || [];
      const dischargeRaw   = pickCols('discharge fees', 'discharge fee')[productIndex] || [];

      const setup   = lastCurrency(setupRaw.join(' '));
      let monthly = lastCurrency(monthlyRaw.join(' '));
      const discharge = lastCurrency(dischargeRaw.join(' '));
      
      // Monthly fee validation guard - prevent total monthly fees from being used as per-period fee
      if (monthly) {
        const totalMonthly = lastCurrency(totalMonthlyRaw.join(' '));
        const monthlyNum = currencyToNumber(monthly);
        const totalMonthlyNum = currencyToNumber(totalMonthly);
        
        // If monthly fee equals or exceeds total monthly fees, it's likely wrong
        if (totalMonthlyNum && monthlyNum && monthlyNum >= totalMonthlyNum) {
          // Calculate correct per-month fee from total (assume 30 year loan)
          const correctedMonthly = Math.round(totalMonthlyNum / (30 * 12));
          monthly = `$${fmt0(correctedMonthly)}`;
          console.warn(`[PC] Monthly fee validation: corrected ${monthlyNum} to ${correctedMonthly} based on total ${totalMonthlyNum}`);
        }
      }
      
      // Smart annual fee logic: prefer explicit annual fee, derive from total if needed
      let annual = lastCurrency(annualRaw.join(' '));
      
      // If no explicit annual fee, derive from total annual fees ÷ loan term
      if (!annual) {
        const totalAnnualNum = currencyToNumber(annualTotalRaw.join(' '));
        if (totalAnnualNum != null) {
          const years = yearsFrom(termRaw.join(' ')) ?? 30; // safe default
          annual = `$${fmt0(Math.round(totalAnnualNum / years))}`;
        }
      }

      const feeParts: string[] = [];
      if (setup)     feeParts.push(`Setup: ${setup}`);
      if (monthly)   feeParts.push(`Monthly: ${monthly}`);
      if (annual)    feeParts.push(`Annual: ${annual}`);
      if (discharge) feeParts.push(`Discharge: ${discharge}`);

      parsedProduct.fees = feeParts.join(' · ');

      // TEMP debug — keep until green
      console.log('[PC][fees-src]', { 
        i: productIndex, 
        setupRaw: setupRaw.join(' '), 
        monthlyRaw: monthlyRaw.join(' '), 
        totalMonthlyRaw: totalMonthlyRaw.join(' '),
        annualRaw: annualRaw.join(' '), 
        annualTotalRaw: annualTotalRaw.join(' '), 
        termRaw: termRaw.join(' '), 
        dischargeRaw: dischargeRaw.join(' ') 
      });
      console.log('[PC][fees]', { i: productIndex, setup, monthly, annual, discharge, out: parsedProduct.fees });
      
      return parsedProduct;
    });

    // Find and process right table for fees/total cost/savings
    for (const table of tables) {
      if (table === productTable) continue; // Skip the product table we already processed
      
      const rows = Array.from(table.querySelectorAll('tr'));
      let hasRightTableData = false;
      
      // Check if this table contains the right table data
      for (const row of rows) {
        const cells = Array.from(row.children);
        if (cells.length > 0) {
          const firstCellText = textOf(cells[0]).toLowerCase();
          if (firstCellText.includes('total setup cost') ||
              firstCellText.includes('total loan cost') || 
              firstCellText.includes('comparative saving') ||
              firstCellText.includes('saving') ||
              firstCellText.includes('discharge fee')) {
            hasRightTableData = true;
            console.log(`[PC] Found right table with indicator: "${firstCellText}"`);
            break;
          }
        }
      }
      
      if (!hasRightTableData) continue;
      
      // Process right table with same logic
      const rightBucket: Record<string, string[][]> = {};
      let rightCurrentLabel = '';

      for (const row of rows) {
        const cells = Array.from(row.children);
        if (cells.length === 0) continue;
        
        const firstCellText = textOf(cells[0]).toLowerCase().trim();
        
        if (firstCellText) {
          rightCurrentLabel = firstCellText; // Update currentLabel for right table
        }
        
        if (!rightCurrentLabel) continue;
        
        // Log what we're processing in the right table
        console.log(`[PC] Processing right table row: label="${rightCurrentLabel}"`);
        
        // Initialize bucket for this label if needed
        if (!rightBucket[rightCurrentLabel]) {
          rightBucket[rightCurrentLabel] = productColumnIndexes.map(() => []);
        }
        
        // Extract values for each product column (using same column indexes)
        productColumnIndexes.forEach((colIndex, productIndex) => {
          if (colIndex < cells.length) {
            const cellValue = textOf(cells[colIndex]); // Use textOf for general text extraction
            if (cellValue) {
              rightBucket[rightCurrentLabel][productIndex].push(cellValue);
            }
          }
        });
      }

      // Log the right bucket contents
      console.log('[PC] Right table bucket contents:');
      Object.keys(rightBucket).forEach(label => {
        const values = rightBucket[label].map(arr => arr.join('; '));
        console.log(`[PC] right table label='${label}', values=[${values.join(', ')}]`);
      });

      // Extract fees, total cost, and savings
      parsedProducts.forEach((product, productIndex) => {
        // Helper for right table
        const pickRightCols = (...keys: string[]) => {
          for (const k of keys) {
            const col = rightBucket[k];
            if (col && col.length) return col;
          }
          return [];
        };
        
        // Total Cost (Total Loan Cost)
        const totalCostValues = pickRightCols('total loan cost')[productIndex] || [];
        const totalCostText = totalCostValues.join(' ');
        product.totalCost = toCurrency(totalCostText);
        
        // Savings - Override with right table if available (but we already got it from main bucket)
        const rightSavingsValues = pickRightCols('comparative saving', 'comparative savings', 'savings', 'saving')[productIndex] || [];
        if (rightSavingsValues.length > 0) {
          const rightSavingsText = rightSavingsValues.join(' ').trim();
          if (rightSavingsText) {
            product.savings = rightSavingsText; // Keep as raw string
          }
        }
      });

      break; // Found and processed the right table
    }

    // Log final parsed products for debugging
    console.log('[PC] Final parsed products with savings (after fix):');
    parsedProducts.forEach((product, index) => {
      console.log(`[PC] Product ${index + 1}: name="${product.name}" savings="${product.savings}" totalCost="${product.totalCost}"`);
    });

    // Log final parsed products
    products.forEach((product, index) => {
      console.log(`[PC] product ${index + 1}:`, product);
    });

    // Filter out completely empty products (but keep products with any non-empty field from parsed data)
    const validProducts = parsedProducts.filter(product => {
      return product.name || product.rate || product.repayments ||
             product.fees || product.featuresParts.length > 0 || product.totalCost || product.savings;
    });

    console.log(`[PC] valid products count: ${validProducts.length}`);
    return validProducts;
    
  } catch (error) {
    console.error('[PC] Error parsing product comparison:', error);
    return [];
  }
}