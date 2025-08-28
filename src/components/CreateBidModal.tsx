import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { X, Upload, FileText, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { useGenerateBidSummary } from '../hooks/useGenerateBidSummary';
import { parseDocxFile, extractFinancialData, parseProductComparisonDocx, ParsedProduct } from '../utils/docxParser';
import { FinancialData } from '../types';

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

// Castle Finance color palette
const COLORS = {
  navy: "#1B2F5C",
  gold: "#E3B23C", 
  background: "#F7F9FC",
  grey: "#8A94A6",
  offWhite: "#F7F7F7",
};

interface CreateBidModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function CreateBidModal({ isOpen, onClose }: CreateBidModalProps) {
  const { generate: generateBidSummary, loading: isGeneratingBid, error: bidError } = useGenerateBidSummary();
  
  const [fundingFile, setFundingFile] = useState<File | null>(null);
  const [productFile, setProductFile] = useState<File | null>(null);
  const [lenders, setLenders] = useState<[string, string, string]>(['', '', '']);
  const [parsedFundingData, setParsedFundingData] = useState<FinancialData | null>(null);
  const [parsedProductComparisonData, setParsedProductComparisonData] = useState<ParsedProduct[]>([]);
  const [productFlags, setProductFlags] = useState<Array<{ redraw: boolean; offset: boolean }>>([]);
  const [isParsingFunding, setIsParsingFunding] = useState(false);
  const [isParsingProduct, setIsParsingProduct] = useState(false);
  const [exportedJson, setExportedJson] = useState('');

  // Helper function to infer payment frequency from repayment string
  const inferFrequency = (repaymentStr: string): "weekly" | "fortnightly" | "monthly" => {
    console.log('[FREQ] Input repaymentStr:', JSON.stringify(repaymentStr));
    const lower = repaymentStr.toLowerCase();
    console.log('[FREQ] Lowercase:', JSON.stringify(lower));
    
    // Check for explicit frequency indicators in the repayment string
    if (lower.includes('/week') || lower.includes(' week') || lower.includes('weekly') || lower.includes('per week')) {
      console.log('[FREQ] Detected weekly');
      return 'weekly';
    }
    if (lower.includes('/fortnight') || lower.includes(' fortnight') || lower.includes('fortnightly') || lower.includes('per fortnight')) {
      console.log('[FREQ] Detected fortnightly');
      return 'fortnightly';
    }
    if (lower.includes('/month') || lower.includes(' month') || lower.includes('monthly') || lower.includes('per month')) {
      console.log('[FREQ] Detected monthly');
      return 'monthly';
    }
    
    // If no frequency indicator found, log warning and default to monthly
    console.warn('[FREQ] No frequency indicator found, defaulting to monthly');
    return 'monthly';
  };

  // Helper function to parse fees string
  const parseFeesString = (feesStr?: string): { 
    monthlyFee?: number; 
    annualFee?: number; 
    setupCosts?: number; 
    dischargeFee?: number; 
  } => {
    if (!feesStr) return {};
    
    const fees: any = {};
    
    const setupMatch = feesStr.match(/Setup:\s*(\$?[0-9,]+(?:\.[0-9]{1,2})?)/i);
    const monthlyMatch = feesStr.match(/Monthly:\s*(\$?[0-9,]+(?:\.[0-9]{1,2})?)/i);
    const annualMatch = feesStr.match(/Annual:\s*(\$?[0-9,]+(?:\.[0-9]{1,2})?)/i);
    const dischargeMatch = feesStr.match(/Discharge:\s*(\$?[0-9,]+(?:\.[0-9]{1,2})?)/i);
    
    if (setupMatch) fees.setupCosts = currencyToNumber(setupMatch[1]) || 0;
    if (monthlyMatch) fees.monthlyFee = currencyToNumber(monthlyMatch[1]) || 0;
    if (annualMatch) fees.annualFee = currencyToNumber(annualMatch[1]) || 0;
    if (dischargeMatch) fees.dischargeFee = currencyToNumber(dischargeMatch[1]) || 0;
    
    return fees;
  };
  // Helper to format currency consistently
  const formatCurrency = (amount: number): string => {
    return `$${amount.toLocaleString()}`;
  };

  // Funding Position dropzone
  const onDropFunding = useCallback(async (acceptedFiles: File[], rejectedFiles: any[]) => {
    if (rejectedFiles.length > 0) {
      toast.error('Please upload a .docx (Word) file');
      return;
    }
    const file = acceptedFiles[0];
    if (file) {
      setFundingFile(file);
      setIsParsingFunding(true);
      
      try {
        const parseResult = await parseDocxFile(file);
        if (parseResult.success && parseResult.content) {
          const financialData = extractFinancialData(parseResult.content);
          setParsedFundingData(financialData);
          toast.success('Funding position document parsed successfully');
        } else {
          toast.error('Failed to parse funding position document');
          setParsedFundingData(null);
        }
      } catch (error) {
        console.error('Error parsing funding document:', error);
        toast.error('Error parsing funding position document');
        setParsedFundingData(null);
      } finally {
        setIsParsingFunding(false);
      }
    }
  }, []);

  const {
    getRootProps: getFundingRootProps,
    getInputProps: getFundingInputProps,
    isDragActive: isFundingDragActive,
    isDragReject: isFundingDragReject
  } = useDropzone({
    onDrop: onDropFunding,
    accept: {
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx']
    },
    multiple: false
  });

  // Product Comparison dropzone
  const onDropProduct = useCallback(async (acceptedFiles: File[], rejectedFiles: any[]) => {
    if (rejectedFiles.length > 0) {
      toast.error('Please upload a .docx (Word) file');
      return;
    }
    const file = acceptedFiles[0];
    if (file) {
      setProductFile(file);
      setIsParsingProduct(true);
      
      try {
        const parsedProducts = await parseProductComparisonDocx(file, { includeFeatures: false });
        setParsedProductComparisonData(parsedProducts);
        // Initialize productFlags for each parsed product
        setProductFlags(parsedProducts.map(() => ({ redraw: false, offset: true })));
        toast.success(`Parsed ${parsedProducts.length} product${parsedProducts.length === 1 ? '' : 's'}`);
      } catch (error) {
        console.error('Error parsing product comparison document:', error);
        toast.error('Error parsing product comparison document');
        setParsedProductComparisonData([]);
        setProductFlags([]);
      } finally {
        setIsParsingProduct(false);
      }
    }
  }, []);

  const {
    getRootProps: getProductRootProps,
    getInputProps: getProductInputProps,
    isDragActive: isProductDragActive,
    isDragReject: isProductDragReject
  } = useDropzone({
    onDrop: onDropProduct,
    accept: {
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx']
    },
    multiple: false
  });

  // Handle Generate BID button click
  const handleGenerateBid = async () => {
    const bidJson = {
      products: lenders
        .map((lender, index) => {
          if (!lender.trim()) return null;
          
          const parsedProduct = parsedProductComparisonData[index];
          if (!parsedProduct) return null;
          
          console.log(`[BID] Product ${index + 1}:`, {
            lender: lender.trim(),
            repayments: parsedProduct.repayments,
            rate: parsedProduct.rate
          });
          
          const fees = parseFeesString(parsedProduct.fees);
          const termYears = yearsFrom(parsedProduct.termYears) || 30; // Default to 30 years
          
          // Calculate total fees over term (only include if non-zero)
          const monthlyFeeNum = fees.monthlyFee || 0;
          const annualFeeNum = fees.annualFee || 0;
          const monthlyFeeTotalOverTerm = monthlyFeeNum > 0 ? monthlyFeeNum * termYears * 12 : null;
          const annualFeeTotalOverTerm = annualFeeNum > 0 ? annualFeeNum * termYears : null;
          
          // Build features array
          const features: string[] = [];
          if (productFlags[index]?.redraw) features.push('redraw');
          if (productFlags[index]?.offset) features.push('offset');
          // Check for extra repayment in features
          if (parsedProduct.featuresParts.some(f => f.toLowerCase().includes('extra repay'))) {
            features.push('extraRepay');
          }
          
          // Build fees object (only include non-null values)
          const feesObj: any = {};
          if (fees.monthlyFee) feesObj.monthlyFee = formatCurrency(fees.monthlyFee);
          if (monthlyFeeTotalOverTerm) feesObj.monthlyFeeTotalOverTerm = formatCurrency(monthlyFeeTotalOverTerm);
          if (fees.annualFee) feesObj.annualFee = formatCurrency(fees.annualFee);
          if (annualFeeTotalOverTerm) feesObj.annualFeeTotalOverTerm = formatCurrency(annualFeeTotalOverTerm);
          if (fees.setupCosts) feesObj.setupCosts = formatCurrency(fees.setupCosts);
          if (fees.dischargeFee) feesObj.dischargeFee = formatCurrency(fees.dischargeFee);
          
          return {
            lender: lender.trim(),
            rate: parsedProduct.rate ? `${parsedProduct.rate}%` : "0%", 
            repayment: parsedProduct.repayments || "$0", // Keep original format with suffix
            frequency: parsedProduct.repayments ? inferFrequency(parsedProduct.repayments) : null,
            termYears: termYears,
            totalInterest: parsedProduct.totalInterest || "$0",
            totalLoanCost: parsedProduct.totalCost || "$0",
            fees: feesObj,
            features: features.length > 0 ? features : ["offset"] // Default to offset if no features detected
          };
        })
        .filter(Boolean),
      
      fundingPosition: parsedFundingData ? {
        purchasePrice: formatCurrency(parsedFundingData.targetPropertyPrice || 0),
        deposit: formatCurrency(parsedFundingData.clientContributions || 0),
        loanAmount: formatCurrency(parsedFundingData.estimatedLoanAmount || 0),
        termYears: 30, // Add term years for consistency
        notes: `LVR: ${parsedFundingData.loanToValueRatio}%, Estimated Costs: ${formatCurrency(parsedFundingData.estimatedCosts || 0)}, Surplus/Shortfall: ${formatCurrency(parsedFundingData.estimatedSurplusShortfall || 0)}`
      } : null,
      
      meta: {
        source: "product-comparison",
        documentName: productFile?.name || null,
        fundingDocument: fundingFile?.name || null,
        generatedAt: new Date().toISOString()
      }
    };
    
    // Log to console for review
    console.log('Generated BID JSON:', bidJson);
    
    try {
      // Generate BID summary using LLM
      console.log('[BID] Sending JSON to LLM for BID generation...');
      const bidResult = await generateBidSummary(bidJson, {
        v: import.meta.env.VITE_APP_VERSION || "1.0.0",
        sid: crypto.randomUUID()
      });
      
      console.log('[BID] BID summary generated successfully:', bidResult.bidSummary);
      
      // Display the generated BID summary in UI
      setExportedJson(bidResult.bidSummary);
      
      toast.success('BID summary generated successfully!');
    } catch (error) {
      console.error('[BID] BID generation failed:', error);
      
      // Fallback to showing the JSON if BID generation fails
      setExportedJson(JSON.stringify(bidJson, null, 2));
      
      toast.error(`BID generation failed: ${error instanceof Error ? error.message : 'Unknown error'}. Showing JSON instead.`);
    }
  };

  const updateLender = (index: number, value: string) => {
    const next = [...lenders] as typeof lenders;
    next[index] = value;
    setLenders(next);
  };

  if (!isOpen) return null;

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4"
      onClick={handleOverlayClick}
    >
      <div 
        className="rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto relative animate-in fade-in-0 zoom-in-95 duration-200"
        style={{ backgroundColor: 'white' }}
      >
        {/* Header */}
        <div 
          className="flex items-center justify-between p-6 border-b rounded-t-2xl"
          style={{ 
            borderColor: '#e2e8f0',
            backgroundColor: COLORS.background 
          }}
        >
          <div className="space-y-1">
            <h2 className="text-2xl font-bold" style={{ color: COLORS.navy }}>
              Create BID
            </h2>
            <p className="text-base" style={{ color: COLORS.grey }}>
              Upload documents and generate a BID summary
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            aria-label="Close modal"
          >
            <X className="w-6 h-6" style={{ color: COLORS.grey }} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Upload Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Left Panel - Upload Funding Position */}
            <div 
              {...getFundingRootProps()}
              className="border-2 border-dashed rounded-2xl p-8 text-center transition-colors"
              style={{ 
                borderColor: isFundingDragActive && !isFundingDragReject ? COLORS.gold : isFundingDragReject ? '#f87171' : COLORS.grey,
                backgroundColor: isFundingDragActive && !isFundingDragReject ? COLORS.background : isFundingDragReject ? '#fef2f2' : COLORS.background,
                cursor: 'pointer'
              }}
            >
              <input {...getFundingInputProps()} />
              <div className="flex flex-col items-center space-y-4">
                {isFundingDragReject ? (
                  <AlertCircle className="w-16 h-16 text-red-400" />
                ) : (
                  <div 
                    className="w-16 h-16 rounded-full flex items-center justify-center border-2"
                    style={{
                      backgroundColor: COLORS.offWhite,
                      borderColor: isFundingDragActive ? COLORS.gold : '#e2e8f0'
                    }}
                  >
                    {isFundingDragActive ? (
                      <FileText className="w-8 h-8" style={{ color: COLORS.gold }} />
                    ) : (
                      <Upload className="w-8 h-8" style={{ color: COLORS.grey }} />
                    )}
                  </div>
                )}
                <div className="space-y-2">
                  {isFundingDragReject ? (
                    <div>
                      <h3 className="text-lg font-medium text-red-600">
                        Only DOCX files supported
                      </h3>
                    </div>
                  ) : isFundingDragActive ? (
                    <div>
                      <h3 className="text-lg font-medium" style={{ color: COLORS.gold }}>
                        Drop your DOCX file here
                      </h3>
                    </div>
                  ) : (
                    <div>
                      <h3 className="text-lg font-medium" style={{ color: COLORS.navy }}>
                        {fundingFile ? fundingFile.name : 'Upload Funding Position'}
                      </h3>
                      <p className="text-sm" style={{ color: COLORS.grey }}>
                        {isParsingFunding ? 'Parsing...' : fundingFile ? 'File uploaded & parsed' : 'Drop file or click to upload'}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Right Panel - Upload Product Comparison */}
            <div 
              {...getProductRootProps()}
              className="border-2 border-dashed rounded-2xl p-8 text-center transition-colors"
              style={{ 
                borderColor: isProductDragActive && !isProductDragReject ? COLORS.gold : isProductDragReject ? '#f87171' : COLORS.grey,
                backgroundColor: isProductDragActive && !isProductDragReject ? COLORS.background : isProductDragReject ? '#fef2f2' : COLORS.background,
                cursor: 'pointer'
              }}
            >
              <input {...getProductInputProps()} />
              <div className="flex flex-col items-center space-y-4">
                {isProductDragReject ? (
                  <AlertCircle className="w-16 h-16 text-red-400" />
                ) : (
                  <div 
                    className="w-16 h-16 rounded-full flex items-center justify-center border-2"
                    style={{
                      backgroundColor: COLORS.offWhite,
                      borderColor: isProductDragActive ? COLORS.gold : '#e2e8f0'
                    }}
                  >
                    {isProductDragActive ? (
                      <FileText className="w-8 h-8" style={{ color: COLORS.gold }} />
                    ) : (
                      <Upload className="w-8 h-8" style={{ color: COLORS.grey }} />
                    )}
                  </div>
                )}
                <div className="space-y-2">
                  {isProductDragReject ? (
                    <div>
                      <h3 className="text-lg font-medium text-red-600">
                        Only DOCX files supported
                      </h3>
                    </div>
                  ) : isProductDragActive ? (
                    <div>
                      <h3 className="text-lg font-medium" style={{ color: COLORS.gold }}>
                        Drop your DOCX file here
                      </h3>
                    </div>
                  ) : (
                    <div>
                      <h3 className="text-lg font-medium" style={{ color: COLORS.navy }}>
                        {productFile ? productFile.name : 'Upload Product Comparison'}
                      </h3>
                      <p className="text-sm" style={{ color: COLORS.grey }}>
                        {isParsingProduct ? 'Parsing...' : productFile ? 'File uploaded & parsed' : 'Drop file or click to upload'}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Lender Confirmation Row */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium" style={{ color: COLORS.navy }}>
              Lender Confirmation
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: COLORS.grey }}>
                  Lender 1
                </label>
                <input
                  type="text"
                  className="w-full px-4 py-3 border rounded-2xl focus:outline-none focus:ring-2 focus:border-transparent text-base"
                  style={{ 
                    borderColor: '#d1d5db',
                    backgroundColor: 'white'
                  }}
                  placeholder="Enter lender name"
                  value={lenders[0]}
                  onChange={(e) => updateLender(0, e.target.value)}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: COLORS.grey }}>
                  Lender 2
                </label>
                <input
                  type="text"
                  className="w-full px-4 py-3 border rounded-2xl focus:outline-none focus:ring-2 focus:border-transparent text-base"
                  style={{ 
                    borderColor: '#d1d5db',
                    backgroundColor: 'white'
                  }}
                  placeholder="Enter lender name"
                  value={lenders[1]}
                  onChange={(e) => updateLender(1, e.target.value)}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: COLORS.grey }}>
                  Lender 3
                </label>
                <input
                  type="text"
                  className="w-full px-4 py-3 border rounded-2xl focus:outline-none focus:ring-2 focus:border-transparent text-base"
                  style={{ 
                    borderColor: '#d1d5db',
                    backgroundColor: 'white'
                  }}
                  placeholder="Enter lender name"
                  value={lenders[2]}
                  onChange={(e) => updateLender(2, e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Action Row */}
          <div className="flex justify-center">
            <button
              onClick={handleGenerateBid}
              className="w-full md:w-auto px-12 py-4 text-white rounded-2xl transition-all font-medium shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
              style={{ 
                backgroundColor: COLORS.navy
              }}
              disabled={(!fundingFile && !productFile) || isGeneratingBid}
            >
              {isGeneratingBid ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2 inline-block"></div>
                  Generating BID...
                </>
              ) : (
                'Generate BID'
              )}
            </button>
          </div>

          {/* Preview Panel */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium" style={{ color: COLORS.navy }}>
              {exportedJson.includes('**') ? 'Generated BID Summary' : 'BID Preview'}
            </h3>
            <div 
              className="rounded-2xl border shadow-md"
              style={{ 
                backgroundColor: COLORS.background,
                borderColor: '#d1d5db'
              }}
            >
              <textarea
                className="w-full h-64 p-4 rounded-2xl resize-none focus:outline-none focus:ring-2 focus:border-transparent text-base"
                style={{ 
                  backgroundColor: COLORS.background,
                  color: COLORS.grey,
                  border: 'none',
                  fontFamily: exportedJson.includes('**') ? 'inherit' : 'monospace'
                }}
                placeholder="BID JSON will appear here after generation"
                value={exportedJson}
                readOnly
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}