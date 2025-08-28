import Docxtemplater from 'docxtemplater';
import PizZip from 'pizzip';
import { FinancialData, Product } from '../types';
import { formatCurrency, formatPercentage, formatCurrencyWithDollarSign } from './formatters';

/**
 * Helper function to format string currency values for DOCX export
 * Handles various input formats and returns formatted currency or empty string
 */
function formatStringCurrencyForDocx(value: string): string {
  if (!value || value.trim() === '' || value.toLowerCase() === 'n/a') {
    return '';
  }
  
  // Extract numerical value, handling commas and dollar signs
  const cleaned = value.replace(/[^\d.-]/g, '');
  const number = parseFloat(cleaned);
  
  if (isNaN(number)) {
    return '';
  }
  
  return formatCurrencyWithDollarSign(number);
}

const tick = (b?: boolean) => (b ? '✓' : '✗');

// Template configuration for modular template support
interface TemplateConfig {
  filename: string;
  name: string;
  description: string;
}

// Available templates - easily extensible for future templates
export const AVAILABLE_TEMPLATES = {
  FUNDING_POSITION: {
    filename: 'Funding_Position_Export_template.docx',
    name: 'Funding Position Export',
    description: 'Financial report template for funding position analysis'
  },
  TEST_TEMPLATE: {
    filename: 'test_template.docx',
    name: 'Test Report',
    description: 'A simple template for testing DOCX generation'
  }
  // Future templates can be added here:
  // LOAN_APPLICATION: {
  //   filename: 'Loan_Application_template.docx',
  //   name: 'Loan Application',
  //   description: 'Template for loan application documents'
  // }
} as const;

/**
 * Creates a simple in-memory DOCX template for testing
 * This bypasses the problematic uploaded template file
 */
function createSimpleTestTemplate(): ArrayBuffer {
  // Create a minimal DOCX structure
  const zip = new PizZip();
  
  // Add required DOCX files
  zip.file('[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`);

  zip.file('_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`);

  zip.file('word/_rels/document.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
</Relationships>`);

  // Create the main document with clean template tags
  zip.file('word/document.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    <w:p>
      <w:r>
        <w:t>Test Report</w:t>
      </w:r>
    </w:p>
    <w:p>
      <w:r>
        <w:t></w:t>
      </w:r>
    </w:p>
    <w:p>
      <w:r>
        <w:t>Property Price: </w:t>
      </w:r>
    </w:p>
    <w:p>
      <w:r>
        <w:t>{test_price}</w:t>
      </w:r>
    </w:p>
    <w:p>
      <w:r>
        <w:t>Loan Amount: </w:t>
      </w:r>
    </w:p>
    <w:p>
      <w:r>
        <w:t>{test_loan}</w:t>
      </w:r>
    </w:p>
    <w:p>
      <w:r>
        <w:t>Generated on: </w:t>
      </w:r>
    </w:p>
    <w:p>
      <w:r>
        <w:t>{currentDate}</w:t>
      </w:r>
    </w:p>
    <w:p>
      <w:r>
        <w:t></w:t>
      </w:r>
    </w:p>
    <w:p>
      <w:r>
        <w:t>This is a simple test template to verify DOCX generation functionality.</w:t>
      </w:r>
    </w:p>
  </w:body>
</w:document>`);

  return zip.generate({ type: 'arraybuffer' });
}

/**
 * Generates a financial report DOCX using the Funding Position template
 * @param data - Financial data to populate the template
 * @param templateType - Template type to use (defaults to FUNDING_POSITION)
 * @param bidSummary - Optional BID summary to include in the document
 * @returns Promise<ArrayBuffer> - Generated DOCX file as ArrayBuffer
 */
export async function generateFinancialReportDocx(
  data: FinancialData & { products?: Product[] }, 
  templateType: keyof typeof AVAILABLE_TEMPLATES = 'FUNDING_POSITION',
  bidSummary?: string
): Promise<ArrayBuffer> {
  const template = AVAILABLE_TEMPLATES[templateType];
  try {
    console.log(`Starting DOCX generation with template: ${template.name}`);
    console.log('Template config:', template);
    console.log('Input data:', data);
    
    let arrayBuffer: ArrayBuffer;
    
    if (templateType === 'TEST_TEMPLATE') {
      // Use in-memory template for testing to avoid file corruption issues
      console.log('Using in-memory test template to avoid file corruption issues...');
      arrayBuffer = createSimpleTestTemplate();
      console.log('In-memory template created, size:', arrayBuffer.byteLength, 'bytes');
    } else {
      // Fetch the specified template from the public directory for other templates
      const templateUrl = `/${template.filename}`;
      console.log(`Fetching template from ${templateUrl}...`);
      const response = await fetch(templateUrl);
      console.log('Fetch response status:', response.status, response.statusText);
      
      if (!response.ok) {
        console.error('Failed to fetch template. Status:', response.status, 'StatusText:', response.statusText);
        throw new Error(`Failed to fetch template file. Make sure ${template.filename} is in the public directory.`);
      }
      
      console.log('Template fetched successfully, converting to ArrayBuffer...');
      arrayBuffer = await response.arrayBuffer();
      console.log('ArrayBuffer size:', arrayBuffer.byteLength, 'bytes');
      
      // Validate that we have a non-empty buffer
      if (arrayBuffer.byteLength === 0) {
        console.error('Template file is empty (0 bytes)');
        throw new Error(`Template file is empty. Please check that ${template.filename} is a valid DOCX file.`);
      }
    }
    
    // Load the template into PizZip
    console.log('Loading template into PizZip...');
    const zip = new PizZip(arrayBuffer);
    console.log('PizZip loaded successfully');
    
    // Create Docxtemplater instance
    console.log('Creating Docxtemplater instance...');
    const doc = new Docxtemplater(zip, {
      paragraphLoop: true,
      linebreaks: true,
      nullGetter: () => ''  // Return empty string for undefined data instead of throwing
    });
    console.log('Docxtemplater instance created successfully');

    // Prepare the data object with formatted values for Funding Position template
    console.log('Preparing template data...');
    const templateData = prepareTemplateData(data, templateType, bidSummary);
    console.log('Template data prepared:', templateData);

    // Set the template data
    console.log('Setting template data...');
    console.log('[DOCX fees]', templateData.products ? templateData.products.map((p: any) => p.fees) : 'No products in templateData');
    console.log('[DOCX flags]', (data as any).products?.map((p: any) => ({ name: p.name, redraw: p.redraw, offset: p.offset })) || 'No products');
    
    doc.setData(templateData);
    console.log('Template data set successfully');

    // Render the document (replace placeholders with data)
    console.log('Rendering document...');
    try {
      doc.render();
    } catch (e: any) {
      console.error('Docxtemplater render error caught:', e);
      
      // Log detailed error information if available
      if (e.properties && Array.isArray(e.properties.errors)) {
        console.error('Detailed template errors:');
        e.properties.errors.forEach((err: any, index: number) => {
          console.error(`Error ${index + 1}:`, {
            explanation: err.properties?.explanation || 'No explanation available',
            id: err.properties?.id || 'Unknown ID',
            tag: err.properties?.tag || 'Unknown tag',
            offset: err.properties?.offset || 'Unknown offset',
            context: err.properties?.context || 'No context'
          });
        });
        
        // Create a more informative error message
        const errorExplanations = e.properties.errors
          .map((err: any) => err.properties?.explanation || 'Unknown error')
          .join('\n');
        console.error('Combined error explanations:\n', errorExplanations);
      } else {
        console.error('No detailed error properties available');
      }
      
      throw e;
    }
    console.log('Document rendered successfully');

    // Generate the output document
    console.log('Generating output document...');
    const output = doc.getZip().generate({
      type: 'arraybuffer',
      compression: 'DEFLATE'
    });
    console.log('Output document generated successfully, size:', output.byteLength, 'bytes');

    return output;
  } catch (error) {
    console.error('Error generating DOCX:', error);
    throw new Error(`DOCX generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Prepares template data based on the template type
 * This function can be extended to handle different template formats
 * @param data - Raw financial data
 * @param templateType - Type of template being used
 * @param bidSummary - Optional BID summary to include
 * @returns Formatted data object for template population
 */
function prepareTemplateData(
  data: FinancialData & { products?: Product[] }, 
  templateType: keyof typeof AVAILABLE_TEMPLATES,
  bidSummary?: string
): Record<string, any> {
  // Base data that's common across all templates
  const baseData = {
    // Date fields
    currentDate: new Date().toLocaleDateString(),
    currentDateTime: new Date().toLocaleString(),
    reportGeneratedDate: new Date().toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    })
  };

  // Template-specific data preparation
  switch (templateType) {
    case 'FUNDING_POSITION':
      // --- Begin reco block (must be before mapping) ---
      const idx =
        Number.isFinite((data as any)?.recommendedProductIndex)
          ? (data as any).recommendedProductIndex
          : -1;

      const chosen =
        idx >= 0 && Array.isArray((data as any)?.products)
          ? (data as any).products[idx]
          : null;

      const hasName = !!chosen?.name;
      const rate = chosen?.rate != null ? String(chosen.rate) : '';
      const fees = chosen?.fees != null ? String(chosen.fees) : '';

      const hasLender = !!chosen?.lender;

      const textLine =
        (data as any)?.recommendation?.text &&
        String((data as any).recommendation.text).trim().length > 0
          ? String((data as any).recommendation.text).trim()
          : 'A concise one‑line recommendation will be inserted in the report.';

      const reasons = Array.isArray((data as any)?.recommendation?.reasons)
        ? (data as any).recommendation.reasons.filter(Boolean).map(String)
        : [];

      const reasonsBlock =
        reasons.length > 0 ? reasons.map(r => `• ${r}`).join('\n') : '';

      const parts = [textLine, reasonsBlock].filter(Boolean);

      // Define recoString BEFORE using it anywhere else
      const recoString = parts.join('\n\n');
      // --- End reco block ---

      // Products are already padded to 3 from the modal
      const prods = (data as any).products ?? []; // already padded to 3
      const map = (p: Product, n: number) => ({
        [`lender_${n}`]: p.lender || '',
        [`product_name_${n}`]: p.lender || '',
        [`rate_${n}`]: p.rate || '',
        [`repayments_${n}`]: p.repayments || '',
        [`fees_${n}`]: p.fees || '',
        [`features_${n}`]: p.features || '',
        [`total_cost_${n}`]: formatStringCurrencyForDocx(p.totalCost || ''),
        [`savings_${n}`]: formatStringCurrencyForDocx(p.savings || ''),
      });
      const p1 = map(prods[0] || {} as Product, 1);
      const p2 = map(prods[1] || {} as Product, 2);
      const p3 = map(prods[2] || {} as Product, 3);
      
      const ro = (idx: number) => `${tick(prods[idx]?.redraw)} / ${tick(prods[idx]?.offset)}`;
      
      let templateData = {
        ...baseData,
        // Funding Position specific data mapping
        // Map to the exact tag names found in the template
        purchase_price: formatCurrencyWithDollarSign(data.targetPropertyPrice),
        loan_amount: formatCurrencyWithDollarSign(data.estimatedLoanAmount),
        lvr: formatPercentage(data.loanToValueRatio),
        estimated_costs: formatCurrencyWithDollarSign(data.estimatedCosts),
        surplus_or_gap: data.estimatedSurplusShortfall >= 0 
          ? formatCurrencyWithDollarSign(data.estimatedSurplusShortfall)
          : `-${formatCurrencyWithDollarSign(Math.abs(data.estimatedSurplusShortfall))}`,

        // Spread the mapped product data
        ...p1, ...p2, ...p3,
        ro_1: ro(0),
        ro_2: ro(1),
        ro_3: ro(2),

        'Insert Date': new Date().toLocaleDateString('en-AU', { timeZone: 'Australia/Sydney' }),
      };

      // Calculate combined client contributions (base + other funds)
      // data.clientContributions is already a number from the parser (no re-summing needed)
      const totalContributions = data.clientContributions || 0;
      
      // IMPORTANT: put client_contributions after spreads so it can't be overwritten  
      templateData = {
        ...templateData,
        client_contributions: formatCurrencyWithDollarSign(totalContributions),
      };
      
      // Debug: Log existing templateData keys to discover placeholder candidates
      if (import.meta?.env?.VITE_DOCX_DEBUG === 'true') {
        console.debug('[DOCX][FUNDING_POSITION] existing templateData keys:',
          Object.keys(templateData));
      }

      // Process Other Funds Available (feature-flagged)
      if (import.meta?.env?.VITE_PARSE_OTHER_FUNDS === 'true' && data.otherFunds) {
        let otherFundsBlock = '';
        
        let processedOtherFunds: Array<{ label: string; amount: number }>;

        // Tolerant adapter: Handle both Array and Record shapes for otherFunds
        if (Array.isArray(data.otherFunds)) {
          // New shape: Array<{ label: string; amount: number }>
          processedOtherFunds = data.otherFunds;
        } else if (typeof data.otherFunds === 'object' && data.otherFunds !== null) {
          // Legacy shape: Record<string, number>
          processedOtherFunds = Object.entries(data.otherFunds).map(([label, amount]) => ({
            label,
            amount: Number(amount)
          }));
        } else {
          processedOtherFunds = [];
        }

        if (processedOtherFunds.length > 0) {
          const otherFundsForTemplate = processedOtherFunds
            .filter(item => {
              // Apply same value capping as parser (unless VITE_PARSE_ALLOW_LARGE=true)
              const allowLarge = import.meta?.env?.VITE_PARSE_ALLOW_LARGE === 'true';
              return allowLarge || Math.abs(item.amount) <= 100_000_000;
            })
            .map(item => ({
              label: item.label.charAt(0).toUpperCase() + item.label.slice(1), // Capitalize first letter
              value: formatCurrencyWithDollarSign(item.amount)
            }))
            .sort((a, b) => a.label.localeCompare(b.label));
          
          // Build display block
          otherFundsBlock = otherFundsForTemplate
            .map(item => `• ${item.label}: ${item.value}`)
            .join('\n');
        }
        // Find target placeholder key
        const candidateKeys = [
          'Other_Funds_Available',
          'Other_Funds',
          'Additional_Funds',
          'OtherFunds',
          'OtherFundsAvailable',
          'Other_funds_available',
          'Funding_Position_Summary',
          'Notes',
        ];
        
        const targetKey = candidateKeys.find(k => 
          Object.prototype.hasOwnProperty.call(templateData, k)
        );
        
        if (targetKey) {
          templateData[targetKey] = otherFundsBlock; // This is where the block is inserted
        }
        
        if (import.meta?.env?.VITE_DOCX_DEBUG === 'true') {
          console.debug('[DOCX][otherFunds] targetKey:', targetKey, 'length:', otherFundsBlock.length);
          if (otherFundsBlock) {
            console.debug('[DOCX][otherFunds] preview:', otherFundsBlock.slice(0, 100) + '...');
          }
        }
      }

      // Map recommendation to placeholder
      const placeholderKey = 'Insert_recommended_product_here'; // exact
      
      if (!parts.length) {
        templateData[placeholderKey] = ''; // leave blank
      } else {
        templateData[placeholderKey] = recoString;
      }

      // Add BID summary to template data
      if (bidSummary) {
        templateData['bid_summary'] = bidSummary;
        console.log('[DOCX] BID summary added to template data, length:', bidSummary.length);
        console.log('[DOCX] BID summary added to template data, length:', bidSummary.length);
      } else {
        templateData['bid_summary'] = '';
        console.log('[DOCX] No BID summary provided');
        console.log('[DOCX] No BID summary provided');
      }

      return templateData;
    
    case 'TEST_TEMPLATE':
      return {
        ...baseData,
        test_price: formatCurrencyWithDollarSign(data.targetPropertyPrice),
        test_loan: formatCurrencyWithDollarSign(data.estimatedLoanAmount),
        bid_summary: bidSummary || 'No BID summary generated',
      };
    
    default:
      // Fallback to funding position template for unknown types
      console.warn(`Unknown template type: ${templateType}, falling back to FUNDING_POSITION`);
      return prepareTemplateData(data, 'FUNDING_POSITION', bidSummary);
  }
}

/**
 * Downloads a generated DOCX file to the user's device
 * @param arrayBuffer - The generated DOCX file as ArrayBuffer
 * @param filename - Desired filename for the download
 */
export function downloadDocx(
  arrayBuffer: ArrayBuffer, 
  filename: string = 'financial-report.docx'
): void {
  try {
    console.log(`Initiating download for file: ${filename}`);
    console.log(`File size: ${arrayBuffer.byteLength} bytes`);
    
    // Create a blob from the array buffer
    const blob = new Blob([arrayBuffer], {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    });

    // Create a temporary URL for the blob
    const url = URL.createObjectURL(blob);

    // Create a temporary anchor element and trigger download
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();

    // Clean up
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    console.log('Download completed successfully');
  } catch (error) {
    console.error('Error downloading DOCX:', error);
    throw new Error(`Download failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Helper functions for product management
 */
const MAX_PRODUCTS = 3;

export function padProducts(products: Product[] = [], max = MAX_PRODUCTS): Product[] {
  const copy = products.slice(0, max);
  while (copy.length < max) {
    copy.push({ 
      lender: '', 
      name: '', 
      rate: '', 
      repayments: '', 
      fees: '', 
      features: '', 
      totalCost: '', 
      savings: '' 
    });
  }
  return copy;
}

export function atLeastOneValid(products: Product[]): boolean {
  return products.some(p => p.lender.trim() && p.name.trim() && p.rate.trim());
}