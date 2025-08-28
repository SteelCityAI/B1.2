import React, { useState, useCallback, useRef, useEffect } from 'react';
import { useDropzone } from 'react-dropzone';
import { X, Upload, FileText, AlertCircle, ArrowLeft, ArrowRight, DollarSign, Building2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { Product, FinancialData } from '../types';
import { parseProductComparisonDocx, ParsedProduct } from '../utils/docxParser';
import { formatCurrency, formatPercentage } from '../utils/formatters';
import { formatCurrencyWithDollarSign, formatPercentage as formatPercentageHelper } from '../utils/formatters';

// Brand colors
const COLORS = {
  navy: "#0B1C3F",
  gold: "#B59A63",
  slate: "#334155",
  offWhite: "#F7F7F7",
};

interface ProductComparisonModalProps {
  isOpen: boolean;
  onClose: () => void;
  onBack: () => void;
  onContinue: (payload: FinancialData & { products: Product[] }) => void;
  fundingData: FinancialData;
}

export default function ProductComparisonModal({
  isOpen,
  onClose,
  onBack,
  onContinue,
  fundingData
}: ProductComparisonModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [parsedProducts, setParsedProducts] = useState<ParsedProduct[]>([]);
  const [lenders, setLenders] = useState<[string, string, string]>(['', '', '']);
  const [productFlags, setProductFlags] = useState<Array<{redraw:boolean; offset:boolean}>>([]);
  const parseSequenceRef = useRef(0);

  useEffect(() => {
    setProductFlags(prev =>
      parsedProducts.map((p, i) => prev[i] ?? { redraw: false, offset: false })
    );
  }, [parsedProducts]);

  const onDrop = useCallback(async (acceptedFiles: File[], rejectedFiles: any[]) => {
    if (rejectedFiles.length > 0) {
      toast.error('Please upload a .docx (Word) file');
      return;
    }
    
    const f = acceptedFiles[0];
    if (!f) return;
    
    setFile(f);
    const currentSeq = ++parseSequenceRef.current;
    setIsParsing(true);
    try {
      const rows = await parseProductComparisonDocx(f, { includeFeatures: false }); // returns 0–3 rows, lender: ''
      if (currentSeq === parseSequenceRef.current) {
        const first3 = rows.slice(0, 3);
        setParsedProducts(first3);
        console.table(first3.map((p, i) => ({ i, name: p.name, fees: p.fees, savings: p.savings, totalCost: p.totalCost })));
        toast.success(`Parsed ${rows.length} product${rows.length === 1 ? '' : 's'}`);
      } else {
        console.log('[PC] Stale parse result, ignoring.');
      }
    } catch (e) {
      console.error(e);
      if (currentSeq === parseSequenceRef.current) {
        setParsedProducts([]);
        toast.error('Could not parse the document. Re-check format or fill lenders to proceed.');
      }
    } finally {
      setIsParsing(false);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    onDrop,
    accept: {
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx']
    },
    multiple: false,
    disabled: isParsing
  });

  const buildPreviewPayload = (funding: FinancialData) => {
    const names = lenders.filter(x => x.trim() !== '').map(x => x.trim()).slice(0, 3);
    const N = names.length;
    
    const merged: Product[] = [];
    
    // Create products for each lender name
    for (let i = 0; i < N; i++) {
      const parsedProduct: ParsedProduct = parsedProducts[i] || {
        lender: '',
        name: '',
        rate: '',
        repayments: '',
        fees: '',
        featuresParts: [], // Initialize as empty array
        totalCost: '',
        savings: ''
      };
      
      // Apply formatting here (Option A - Single Formatting Point)
      const formattedProduct: Product = {
        // Use the lender name from input, or fallback to parsed if available (though parser returns empty)
        // The parser's lender field is intentionally empty, so we always use the user-provided name.
        lender: names[i], 
        name: parsedProduct.name,
        rate: parsedProduct.rate ? `${parsedProduct.rate}%` : '',
        repayments: parsedProduct.repayments ? `$${parsedProduct.repayments}` : '',
        fees: parsedProduct.fees || '',
        features: '',
        totalCost: parsedProduct.totalCost || '',
        savings: parsedProduct.savings ?? '',  // <-- do not drop it, no formatting here
        redraw: productFlags[i]?.redraw ?? false,
        offset: productFlags[i]?.offset ?? false
      };
      
      merged.push(formattedProduct);
    }
    
    // Pad to 3 with blank entries
    while (merged.length < 3) {
      merged.push({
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
    
    console.table(merged.map((p, i) => ({ i, lender: p.lender, name: p.name, fees: p.fees, savings: p.savings, totalCost: p.totalCost })));
    console.table(merged.map(m => ({
      lender: m.lender, name: m.name, fees: m.fees, savings: m.savings, totalCost: m.totalCost,
      redraw: m.redraw, offset: m.offset,
    })));
    return { ...funding, products: merged };
  };

  const nonEmptyLenders = lenders.filter(s => s.trim() !== '');
  const canPreview = nonEmptyLenders.length > 0 && !isParsing;
  const previewPayload = canPreview ? buildPreviewPayload(fundingData) : null;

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

  // Filter out blank products for display
  const validProducts = previewPayload ? previewPayload.products.filter(p => p.lender.trim()) : [];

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
          className="flex items-center justify-between p-8 border-b sticky top-0 rounded-t-2xl"
          style={{ 
            borderColor: '#e2e8f0',
            backgroundColor: COLORS.navy 
          }}
        >
          <div className="flex items-center space-x-3">
            <div 
              className="p-3 rounded-xl"
              style={{ backgroundColor: 'rgba(255,255,255,0.1)' }}
            >
              <FileText className="w-6 h-6 text-white" />
            </div>
            <h2 className="text-xl font-semibold text-white">Product Comparison</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-white hover:bg-opacity-10 rounded-lg transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5 text-white" />
          </button>
        </div>

        {/* Content */}
        <div className="p-8 space-y-8">
          {/* File Upload Section */}
          <div className="space-y-6">
            <h3 className="text-xl font-medium" style={{ color: COLORS.navy }}>Upload Product Document</h3>
            
            <div
              {...getRootProps()}
              className={`
                border-2 border-dashed rounded-xl p-8 text-center cursor-pointer
                transition-all duration-200 ease-in-out
                ${isDragActive && !isDragReject 
                  ? 'bg-white shadow-lg' 
                  : isDragReject 
                  ? 'border-red-400 bg-red-50' 
                  : 'bg-white hover:shadow-md hover:-translate-y-[1px]'
                }
                ${isParsing ? 'cursor-not-allowed opacity-60' : ''}
              `}
              style={{
                borderColor: isDragActive && !isDragReject ? COLORS.gold : isDragReject ? '#f87171' : '#d1d5db',
                backgroundColor: 'white'
              }}
            >
              <input {...getInputProps()} />
              
              <div className="flex flex-col items-center space-y-4">
                {isDragReject ? (
                  <AlertCircle className="w-12 h-12 text-red-400" />
                ) : (
                  <div className={`
                    w-16 h-16 rounded-full flex items-center justify-center border-2
                    transition-colors duration-200
                  `}
                  style={{
                    backgroundColor: isDragActive ? COLORS.offWhite : COLORS.offWhite,
                    borderColor: isDragActive ? COLORS.gold : '#e2e8f0'
                  }}
                >
                    {isDragActive ? (
                      <FileText className="w-8 h-8" style={{ color: COLORS.gold }} />
                    ) : (
                      <Upload className="w-8 h-8" style={{ color: COLORS.slate }} />
                    )}
                  </div>
                )}
                
                <div className="space-y-2">
                  {isDragReject ? (
                    <p className="text-base font-medium text-red-600">
                      Only DOCX files are supported
                    </p>
                  ) : isDragActive ? (
                    <p className="text-base font-medium" style={{ color: COLORS.gold }}>
                      Drop your DOCX file here
                    </p>
                  ) : (
                    <div>
                      <p className="text-base font-medium" style={{ color: COLORS.navy }}>
                        {file ? file.name : 'Drop DOCX file here or click to browse'}
                      </p>
                      <p className="text-sm" style={{ color: COLORS.slate }}>
                        {isParsing ? 'Parsing...' : 'Auto-parses on upload'}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Lender Inputs */}
          <div className="space-y-6">
            <h3 className="text-xl font-medium" style={{ color: COLORS.navy }}>Lender Names</h3>
            <div className="space-y-4">
              {[0, 1, 2].map((index) => (
                <div key={index} className="flex items-center space-x-6">
                  <div className="flex-1">
                  <label className="block text-base font-medium mb-2" style={{ color: COLORS.slate }}>
                    Lender {index + 1}
                  </label>
                  <input
                    type="text"
                    placeholder={`Enter lender ${index + 1} name`}
                    value={lenders[index]}
                    onChange={(e) => updateLender(index, e.target.value)}
                    className="w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:border-transparent text-base"
                    style={{ 
                      borderColor: '#d1d5db',
                      focusRingColor: COLORS.gold 
                    }}
                  />
                  </div>
                  <div className="flex items-center space-x-4" style={{ whiteSpace: 'nowrap' }}>
                    <label className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                       className="w-5 h-5 rounded"
                       style={{ accentColor: COLORS.gold }}
                        checked={productFlags[index]?.redraw ?? false}
                        onChange={e => setProductFlags(f => {
                          const c = [...f]; c[index] = { ...(c[index] ?? {redraw:false,offset:false}), redraw: e.target.checked }; return c;
                        })}
                      />
                      <span className="text-base" style={{ color: COLORS.slate }}>Redraw</span>
                    </label>
                    <label className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                       className="w-5 h-5 rounded"
                       style={{ accentColor: COLORS.gold }}
                        checked={productFlags[index]?.offset ?? false}
                        onChange={e => setProductFlags(f => {
                          const c = [...f]; c[index] = { ...(c[index] ?? {redraw:false,offset:false}), offset: e.target.checked }; return c;
                        })}
                      />
                      <span className="text-base" style={{ color: COLORS.slate }}>Offset</span>
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Live Preview */}
          {previewPayload && (
            <div className="border-t pt-8" style={{ borderColor: '#e2e8f0' }}>
              <h3 className="text-xl font-medium mb-6" style={{ color: COLORS.navy }}>Preview</h3>
              
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Funding Summary */}
                <div 
                  className="rounded-xl p-6"
                  style={{ backgroundColor: COLORS.offWhite }}
                >
                  <div className="flex items-center space-x-3 mb-4">
                    <DollarSign className="w-6 h-6" style={{ color: COLORS.navy }} />
                    <h4 className="font-medium text-lg" style={{ color: COLORS.navy }}>Funding Summary</h4>
                  </div>
                  <div className="space-y-3 text-base">
                    <div className="flex justify-between">
                      <span style={{ color: COLORS.slate }}>Property Price:</span>
                      <span className="font-medium" style={{ color: COLORS.navy }}>${formatCurrency(previewPayload.targetPropertyPrice)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span style={{ color: COLORS.slate }}>Client Contributions:</span>
                      <span className="font-medium" style={{ color: COLORS.navy }}>${formatCurrency(previewPayload.clientContributions)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span style={{ color: COLORS.slate }}>Loan Amount:</span>
                      <span className="font-medium" style={{ color: COLORS.navy }}>${formatCurrency(previewPayload.estimatedLoanAmount)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span style={{ color: COLORS.slate }}>LVR:</span>
                      <span className="font-medium" style={{ color: COLORS.navy }}>{formatPercentage(previewPayload.loanToValueRatio)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span style={{ color: COLORS.slate }}>Estimated Costs:</span>
                      <span className="font-medium" style={{ color: COLORS.navy }}>${formatCurrency(previewPayload.estimatedCosts)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span style={{ color: COLORS.slate }}>Surplus/Shortfall:</span>
                      <span className={`font-medium ${
                        previewPayload.estimatedSurplusShortfall >= 0 ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {previewPayload.estimatedSurplusShortfall >= 0 ? '+' : ''}${formatCurrency(previewPayload.estimatedSurplusShortfall)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Products Table */}
                <div 
                  className="rounded-xl p-6"
                  style={{ backgroundColor: COLORS.offWhite }}
                >
                  <div className="flex items-center space-x-3 mb-4">
                    <Building2 className="w-6 h-6" style={{ color: COLORS.navy }} />
                    <h4 className="font-medium text-lg" style={{ color: COLORS.navy }}>Products ({validProducts.length})</h4>
                  </div>
                  {validProducts.length === 0 ? (
                    <p className="text-base" style={{ color: COLORS.slate }}>No products with lenders yet</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b" style={{ borderColor: '#d1d5db' }}>
                            <th className="text-left py-2 font-medium" style={{ color: COLORS.slate }}>Lender</th>
                            <th className="text-left py-2 font-medium" style={{ color: COLORS.slate }}>Interest Rate</th>
                            <th className="text-left py-2 font-medium" style={{ color: COLORS.slate }}>Repayments</th>
                          </tr>
                        </thead>
                        <tbody>
                          {validProducts.map((product, index) => (
                            <tr key={index} className="border-b" style={{ borderColor: '#f1f5f9' }}>
                              <td className="py-2 font-medium" style={{ color: COLORS.navy }}>{product.lender}</td>
                              <td className="py-2" style={{ color: COLORS.slate }}>{product.rate || '-'}</td>
                              <td className="py-2" style={{ color: COLORS.slate }}>{product.repayments || '-'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div 
          className="flex items-center justify-between p-8 border-t rounded-b-2xl"
          style={{ 
            borderColor: '#e2e8f0',
            backgroundColor: COLORS.offWhite 
          }}
        >
          <button
            onClick={onBack}
            className="flex items-center space-x-3 px-8 py-3 bg-white border rounded-xl transition-all font-medium hover:-translate-y-[1px] hover:shadow-md active:translate-y-0"
            style={{ 
              color: COLORS.slate,
              borderColor: '#d1d5db'
            }}
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
          
          <button
            disabled={!nonEmptyLenders.length || isParsing}
            onClick={() => onContinue(previewPayload!)}
            className="flex items-center space-x-3 px-8 py-3 text-white rounded-xl transition-all font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:-translate-y-[1px] hover:shadow-md active:translate-y-0"
            style={{ backgroundColor: COLORS.gold }}
          >
            <span>Continue</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}