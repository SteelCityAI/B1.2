import React from 'react';
import { X, ArrowLeft, Download, DollarSign, Percent, Building2 } from 'lucide-react';
import { FinancialData, Product } from '../types';
import { formatCurrency, formatPercentage, formatCurrencyWithDollarSign } from '../utils/formatters';

// Brand colors
const COLORS = {
  navy: "#0B1C3F",
  gold: "#B59A63",
  slate: "#334155",
  offWhite: "#F7F7F7",
};

interface FinalPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  onBack: () => void;
  onConfirm: () => void;
  payload: (FinancialData & { products: Product[] }) | null;
  isGenerating: boolean;
}

export default function FinalPreviewModal({
  isOpen,
  onClose,
  onBack,
  onConfirm,
  payload,
  isGenerating
}: FinalPreviewModalProps) {
  if (!isOpen || !payload) return null;

  console.table(payload.products.map((p, i) => ({ i, name: p.name, savings: p.savings, totalCost: p.totalCost })));

  const tick = (b?: boolean) => (b ? '✓' : '✗');

  const fmtCurrencyStr = (s: string) => {
    if (!s) return '–';
    const digits = s.replace(/[^\d.-]/g, '');
    if (digits === '' || Number.isNaN(Number(digits))) return '–';
    return formatCurrencyWithDollarSign(Number(digits)); // your existing helper
  };

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  const validProducts = payload.products.filter(p => p.lender.trim());

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4"
      onClick={handleOverlayClick}
    >
      <div 
        className="rounded-2xl shadow-2xl max-w-5xl w-full max-h-[90vh] overflow-y-auto relative animate-in fade-in-0 zoom-in-95 duration-200"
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
              <Download className="w-6 h-6 text-white" />
            </div>
            <h2 className="text-xl font-semibold text-white">Final Preview</h2>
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
        <div className="p-8 space-y-10">
          {/* Funding Position Section */}
          <div className="space-y-6">
            <div className="flex items-center space-x-3">
              <DollarSign className="w-7 h-7" style={{ color: COLORS.navy }} />
              <h3 className="text-2xl font-semibold" style={{ color: COLORS.navy }}>Funding Position</h3>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div 
                className="p-6 rounded-xl"
                style={{ backgroundColor: COLORS.offWhite }}
              >
                <div className="text-base font-medium mb-2" style={{ color: COLORS.slate }}>Target Property Price</div>
                <div className="text-2xl font-bold" style={{ color: COLORS.navy }}>
                  ${formatCurrency(payload.targetPropertyPrice)}
                </div>
              </div>
              
              <div 
                className="p-6 rounded-xl"
                style={{ backgroundColor: COLORS.offWhite }}
              >
                <div className="text-base font-medium mb-2" style={{ color: COLORS.slate }}>Client Contributions</div>
                <div className="text-2xl font-bold" style={{ color: COLORS.navy }}>
                  ${formatCurrency(payload.clientContributions)}
                </div>
              </div>
              
              <div 
                className="p-6 rounded-xl"
                style={{ backgroundColor: COLORS.offWhite }}
              >
                <div className="text-base font-medium mb-2" style={{ color: COLORS.slate }}>Estimated Loan Amount</div>
                <div className="text-2xl font-bold" style={{ color: COLORS.navy }}>
                  ${formatCurrency(payload.estimatedLoanAmount)}
                </div>
              </div>
              
              <div 
                className="p-6 rounded-xl"
                style={{ backgroundColor: COLORS.offWhite }}
              >
                <div className="text-base font-medium mb-2" style={{ color: COLORS.slate }}>Loan-to-Value Ratio</div>
                <div className="text-2xl font-bold" style={{ color: COLORS.navy }}>
                  {formatPercentage(payload.loanToValueRatio)}
                </div>
              </div>
              
              <div 
                className="p-6 rounded-xl"
                style={{ backgroundColor: COLORS.offWhite }}
              >
                <div className="text-base font-medium mb-2" style={{ color: COLORS.slate }}>Estimated Costs</div>
                <div className="text-2xl font-bold" style={{ color: COLORS.navy }}>
                  ${formatCurrency(payload.estimatedCosts)}
                </div>
              </div>
              
              <div className={`p-4 rounded-lg ${
                payload.estimatedSurplusShortfall >= 0 ? '' : ''
              }`}
              style={{ 
                backgroundColor: payload.estimatedSurplusShortfall >= 0 ? '#f0fdf4' : '#fef2f2'
              }}
            >
                <div className={`text-sm font-medium ${
                  payload.estimatedSurplusShortfall >= 0 ? 'text-green-600' : 'text-red-600'
                }`}>
                  Estimated {payload.estimatedSurplusShortfall >= 0 ? 'Surplus' : 'Shortfall'}
                </div>
                <div className={`text-2xl font-bold ${
                  payload.estimatedSurplusShortfall >= 0 ? 'text-green-900' : 'text-red-900'
                }`}>
                  {payload.estimatedSurplusShortfall >= 0 ? '+' : ''}${formatCurrency(payload.estimatedSurplusShortfall)}
                </div>
              </div>
            </div>
          </div>

          {/* Products Section */}
          <div className="space-y-6">
            <div className="flex items-center space-x-3">
              <Building2 className="w-7 h-7" style={{ color: COLORS.navy }} />
              <h3 className="text-2xl font-semibold" style={{ color: COLORS.navy }}>
                Product Comparison ({validProducts.length} product{validProducts.length !== 1 ? 's' : ''})
              </h3>
            </div>
            
            {validProducts.length === 0 ? (
              <div 
                className="text-center py-12 rounded-xl"
                style={{ 
                  backgroundColor: COLORS.offWhite,
                  color: COLORS.slate 
                }}
              >
                <p>No products selected</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table 
                  className="w-full border rounded-xl overflow-hidden"
                  style={{ borderColor: '#e2e8f0' }}
                >
                  <thead style={{ backgroundColor: COLORS.offWhite }}>
                    <tr>
                      <th className="px-6 py-4 text-left text-base font-medium" style={{ color: COLORS.slate }}>Lender</th>
                      <th className="px-6 py-4 text-left text-base font-medium" style={{ color: COLORS.slate }}>Product Name</th>
                      <th className="px-6 py-4 text-left text-base font-medium" style={{ color: COLORS.slate }}>Rate</th>
                      <th className="px-6 py-4 text-left text-base font-medium" style={{ color: COLORS.slate }}>Repayments</th>
                      <th className="px-6 py-4 text-left text-base font-medium" style={{ color: COLORS.slate }}>R/O</th>
                      <th className="px-6 py-4 text-left text-base font-medium" style={{ color: COLORS.slate }}>Savings</th>
                    </tr>
                  </thead>
                  <tbody>
                    {validProducts.map((product, index) => (
                      <tr 
                        key={index} 
                        style={{ 
                          backgroundColor: index % 2 === 0 ? 'white' : COLORS.offWhite 
                        }}
                      >
                        <td className="px-6 py-4 text-base font-medium" style={{ color: COLORS.navy }}>
                          {product.lender || '-'}
                        </td>
                        <td className="px-6 py-4 text-base" style={{ color: COLORS.slate }}>
                          {product.name || '-'}
                        </td>
                        <td className="px-6 py-4 text-base" style={{ color: COLORS.slate }}>
                          {product.rate || '-'}
                        </td>
                        <td className="px-6 py-4 text-base" style={{ color: COLORS.slate }}>
                          {product.repayments || '-'}
                        </td>
                        <td className="px-6 py-4 text-base" style={{ whiteSpace: 'nowrap', color: COLORS.slate }}>
                          {tick(product.redraw)} / {tick(product.offset)}
                        </td>
                        <td className="px-6 py-4 text-base" style={{ color: COLORS.slate }}>
                          {fmtCurrencyStr(product.savings)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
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
            onClick={onConfirm}
            disabled={isGenerating}
            className="flex items-center space-x-3 px-8 py-3 text-white rounded-xl transition-all font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:-translate-y-[1px] hover:shadow-md active:translate-y-0"
            style={{ backgroundColor: COLORS.gold }}
          >
            {isGenerating ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                <span>Exporting...</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                <span>Confirm & Export</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}