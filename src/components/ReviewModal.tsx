import React from 'react';
import { X, DollarSign, Percent, Calculator, RotateCcw } from 'lucide-react';
import { formatCurrency, formatPercentage } from '../utils/formatters';

// Brand colors
const COLORS = {
  navy: "#0B1C3F",
  gold: "#B59A63",
  slate: "#334155",
  offWhite: "#F7F7F7",
};

interface ReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  onEdit: () => void;
  isGeneratingReport: boolean;
  data: {
    targetPropertyPrice: number;
    clientContributions: number;
    estimatedLoanAmount: number;
    loanToValueRatio: number;
    estimatedCosts: number;
    estimatedSurplusShortfall: number;
  };
  onDataChange?: (data: {
    targetPropertyPrice: number;
    clientContributions: number;
    estimatedLoanAmount: number;
    loanToValueRatio: number;
    estimatedCosts: number;
    estimatedSurplusShortfall: number;
  }) => void;
  originalData?: {
    targetPropertyPrice: number;
    clientContributions: number;
    estimatedLoanAmount: number;
    loanToValueRatio: number;
    estimatedCosts: number;
    estimatedSurplusShortfall: number;
  };
}

export default function ReviewModal({ isOpen, onClose, onConfirm, onEdit, data, onDataChange, originalData, isGeneratingReport }: ReviewModalProps) {
  if (!isOpen) return null;

  const handleFieldChange = (field: keyof typeof data, value: string) => {
    if (!onDataChange) return;
    
    // Parse the input value to a number
    const numericValue = parseFloat(value.replace(/[^\d.-]/g, '')) || 0;
    
    const updatedData = {
      ...data,
      [field]: numericValue
    };
    
    // Auto-calculate dependent fields
    if (field === 'targetPropertyPrice' || field === 'estimatedLoanAmount') {
      // Recalculate LVR when property price or loan amount changes
      if (updatedData.targetPropertyPrice > 0) {
        updatedData.loanToValueRatio = (updatedData.estimatedLoanAmount / updatedData.targetPropertyPrice) * 100;
      }
    }
    
    if (field === 'targetPropertyPrice' || field === 'clientContributions' || field === 'estimatedLoanAmount' || field === 'estimatedCosts') {
      // Recalculate surplus/shortfall
      const totalFundsAvailable = updatedData.clientContributions + updatedData.estimatedLoanAmount;
      const totalFundsRequired = updatedData.targetPropertyPrice + updatedData.estimatedCosts;
      updatedData.estimatedSurplusShortfall = totalFundsAvailable - totalFundsRequired;
    }
    
    onDataChange(updatedData);
  };

  const handleRevert = () => {
    if (!onDataChange || !originalData) return;
    onDataChange(originalData);
  };

  const hasChanges = originalData && (
    data.targetPropertyPrice !== originalData.targetPropertyPrice ||
    data.clientContributions !== originalData.clientContributions ||
    data.estimatedLoanAmount !== originalData.estimatedLoanAmount ||
    data.loanToValueRatio !== originalData.loanToValueRatio ||
    data.estimatedCosts !== originalData.estimatedCosts ||
    data.estimatedSurplusShortfall !== originalData.estimatedSurplusShortfall
  );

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
        className="rounded-2xl shadow-2xl max-w-lg w-full relative animate-in fade-in-0 zoom-in-95 duration-200"
        style={{ backgroundColor: 'white' }}
      >
        {/* Header */}
        <div 
          className="flex items-center justify-between p-8 border-b rounded-t-2xl"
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
              <Calculator className="w-6 h-6 text-white" />
            </div>
            <h2 className="text-xl font-semibold text-white">Review Financial Details</h2>
          </div>
          <div className="flex items-center space-x-3">
            {originalData && hasChanges && (
              <button
                onClick={handleRevert}
                className="flex items-center space-x-2 px-4 py-2 bg-white bg-opacity-10 hover:bg-opacity-20 rounded-lg transition-colors text-white text-sm font-medium"
                title="Revert to original values from document"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Revert</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 hover:bg-white hover:bg-opacity-10 rounded-lg transition-colors"
              aria-label="Close modal"
            >
              <X className="w-5 h-5 text-white" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-8 space-y-4">
          {/* Target Property Price */}
          <div 
            className="p-5 rounded-xl flex justify-between items-center"
            style={{ backgroundColor: COLORS.offWhite }}
          >
            <span className="font-medium" style={{ color: COLORS.slate }}>Target Property Price</span>
            <input
              type="text"
              value={formatCurrency(data.targetPropertyPrice)}
              onChange={(e) => handleFieldChange('targetPropertyPrice', e.target.value)}
              className="font-semibold text-lg text-right bg-transparent border-none outline-none focus:bg-white focus:px-2 focus:rounded transition-all"
              style={{ color: COLORS.navy, minWidth: '120px' }}
              disabled={!onDataChange}
            />
          </div>

          {/* Client Contributions */}
          <div 
            className="p-5 rounded-xl flex justify-between items-center"
            style={{ backgroundColor: COLORS.offWhite }}
          >
            <span className="font-medium" style={{ color: COLORS.slate }}>Client Contributions</span>
            <input
              type="text"
              value={formatCurrency(data.clientContributions)}
              onChange={(e) => handleFieldChange('clientContributions', e.target.value)}
              className="font-semibold text-lg text-right bg-transparent border-none outline-none focus:bg-white focus:px-2 focus:rounded transition-all"
              style={{ color: COLORS.navy, minWidth: '120px' }}
              disabled={!onDataChange}
            />
          </div>

          {/* Estimated Loan Amount */}
          <div 
            className="p-5 rounded-xl flex justify-between items-center"
            style={{ backgroundColor: COLORS.offWhite }}
          >
            <span className="font-medium" style={{ color: COLORS.slate }}>Estimated Loan Amount</span>
            <input
              type="text"
              value={formatCurrency(data.estimatedLoanAmount)}
              onChange={(e) => handleFieldChange('estimatedLoanAmount', e.target.value)}
              className="font-semibold text-lg text-right bg-transparent border-none outline-none focus:bg-white focus:px-2 focus:rounded transition-all"
              style={{ color: COLORS.navy, minWidth: '120px' }}
              disabled={!onDataChange}
            />
          </div>

          {/* Loan-to-Value Ratio */}
          <div 
            className="p-5 rounded-xl flex justify-between items-center"
            style={{ backgroundColor: COLORS.offWhite }}
          >
            <span className="font-medium" style={{ color: COLORS.slate }}>Loan-to-Value Ratio (LVR)</span>
            <input
              type="text"
              value={`${data.loanToValueRatio.toFixed(2)}%`}
              onChange={(e) => handleFieldChange('loanToValueRatio', e.target.value)}
              className="font-semibold text-lg text-right bg-transparent border-none outline-none focus:bg-white focus:px-2 focus:rounded transition-all"
              style={{ color: COLORS.navy, minWidth: '80px' }}
              disabled={!onDataChange}
            />
          </div>

          {/* Estimated Costs */}
          <div 
            className="p-5 rounded-xl flex justify-between items-center"
            style={{ backgroundColor: COLORS.offWhite }}
          >
            <span className="font-medium" style={{ color: COLORS.slate }}>Estimated Costs</span>
            <input
              type="text"
              value={formatCurrency(data.estimatedCosts)}
              onChange={(e) => handleFieldChange('estimatedCosts', e.target.value)}
              className="font-semibold text-lg text-right bg-transparent border-none outline-none focus:bg-white focus:px-2 focus:rounded transition-all"
              style={{ color: COLORS.navy, minWidth: '120px' }}
              disabled={!onDataChange}
            />
          </div>

          {/* Estimated Surplus/Shortfall */}
          <div 
            className="p-5 rounded-xl flex justify-between items-center"
            style={{ backgroundColor: COLORS.offWhite }}
          >
            <span className="font-medium" style={{ color: COLORS.slate }}>Estimated Surplus/Shortfall</span>
            <input
              type="text"
              value={`${data.estimatedSurplusShortfall >= 0 ? '+' : ''}${formatCurrency(Math.abs(data.estimatedSurplusShortfall))}`}
              onChange={(e) => handleFieldChange('estimatedSurplusShortfall', e.target.value)}
              className={`font-semibold text-lg text-right bg-transparent border-none outline-none focus:bg-white focus:px-2 focus:rounded transition-all ${
                data.estimatedSurplusShortfall >= 0 ? 'text-green-600' : 'text-red-600'
              }`}
              style={{ minWidth: '120px' }}
              disabled={!onDataChange}
            />
          </div>
        </div>

        {/* Footer */}
        <div 
          className="flex items-center justify-end space-x-4 p-8 border-t rounded-b-2xl"
          style={{ 
            borderColor: '#e2e8f0',
            backgroundColor: COLORS.offWhite 
          }}
        >
          <div className="w-full flex justify-center">
            <button
              onClick={onConfirm}
              disabled={isGeneratingReport}
              className="px-8 py-3 text-white rounded-xl transition-all font-medium flex items-center space-x-3 disabled:opacity-50 disabled:cursor-not-allowed hover:-translate-y-[1px] hover:shadow-md active:translate-y-0"
              style={{ backgroundColor: COLORS.gold }}
            >
              {isGeneratingReport ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  <span>Generating...</span>
                </>
              ) : (
                <span>Confirm</span>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}