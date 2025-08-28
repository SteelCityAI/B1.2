import React from 'react';
import { X, Brain, AlertTriangle, CheckCircle, Sparkles, ArrowLeft } from 'lucide-react';
import { RecommendationResult, Product } from '../types';

// Brand colors
const COLORS = {
  navy: "#0B1C3F",
  gold: "#B59A63",
  slate: "#334155",
  offWhite: "#F7F7F7",
};

interface Props {
  open: boolean;
  reco: RecommendationResult | null;
  products: Product[] | null | undefined;
  isGenerating: boolean;
  onClose: () => void;
  onConfirm: (reco: RecommendationResult) => void;
  onRegenerate: () => void;
}

export default function RecommendationPreview({
  open,
  reco,
  products,
  isGenerating,
  onClose,
  onConfirm,
  onRegenerate
}: Props) {
  const [editableText, setEditableText] = React.useState('');
  
  // Update editable text when reco changes
  React.useEffect(() => {
    if (reco?.text) {
      setEditableText(reco.text.trim());
    } else {
      setEditableText('A concise one‑line recommendation will be inserted in the report.');
    }
  }, [reco]);

  const chosenProduct = products?.[reco?.idx ?? -1] || null;

  const handleOverlayClick = (e: React.MouseEvent) => {
    // Prevent accidental close while generating or when closed
    if (isGenerating || !open) return;
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && !isGenerating && open) {
      onClose();
    }
  };

  React.useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, isGenerating]);

  const handleConfirmWithEditedText = () => {
    if (!reco) return;
    
    // Create updated recommendation with edited text
    const updatedReco: RecommendationResult = {
      ...reco,
      text: editableText.trim()
    };
    
    onConfirm(updatedReco);
  };
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-hidden={!open}
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${
        open ? '' : 'pointer-events-none opacity-0'
      }`}
      onClick={handleOverlayClick}
      data-testid="reco-modal-root"
    >
      {/* Backdrop (always rendered) */}
      <div
        className={`fixed inset-0 ${open ? 'bg-black bg-opacity-50' : 'bg-transparent'}`}
        aria-hidden="true"
      />

      {/* Panel (always rendered) */}
      <div 
        className={`bg-white rounded-xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto relative transition-transform duration-200 ${
          open ? 'translate-y-0 animate-in fade-in-0 zoom-in-95' : '-translate-y-2'
        }`}
        style={{ backgroundColor: 'white' }}
        data-testid="reco-modal-panel"
      >
        {/* Header */}
        <div 
          className="flex items-center justify-between p-8 border-b rounded-t-xl"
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
              <Brain className="w-6 h-6 text-white" />
            </div>
            <h2 className="text-xl font-semibold text-white" data-testid="recommendation-title">
              Recommendation Preview
            </h2>
          </div>
          <button
            onClick={onClose}
            disabled={isGenerating}
            className="p-2 hover:bg-white hover:bg-opacity-10 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            aria-label="Close modal"
          >
            <X className="w-5 h-5 text-white" />
          </button>
        </div>

        {/* Content */}
        <div className="p-8 space-y-8" data-testid="reco-body">
          {/* Slot 1: Product slot */}
          <div data-testid="slot-product">
            {!chosenProduct ? (
              <div 
                className="flex items-center space-x-3 p-4 border rounded-xl"
                style={{ 
                  backgroundColor: '#fef3c7',
                  borderColor: '#f59e0b' 
                }}
              >
                <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
                <span className="text-base text-amber-800">Selected product not available.</span>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center space-x-3">
                  <CheckCircle className="w-6 h-6 text-green-600" />
                  <h3 className="text-xl font-medium" style={{ color: COLORS.navy }}>Recommended Product</h3>
                </div>
                
                <div 
                  className="p-6 rounded-xl space-y-3"
                  style={{ backgroundColor: COLORS.offWhite }}
                >
                  {chosenProduct.lender && (
                    <div className="grid grid-cols-[160px_1fr]">
                      <span className="text-base font-medium text-left" style={{ color: COLORS.slate }}>Lender:</span>
                      <span className="text-base text-center" style={{ color: COLORS.navy }}>{chosenProduct.lender}</span>
                    </div>
                  )}
                  {chosenProduct.name && (
                    <div className="grid grid-cols-[160px_1fr]">
                      <span className="text-base font-medium text-left" style={{ color: COLORS.slate }}>Product:</span>
                      <span className="text-base text-center" style={{ color: COLORS.navy }}>{chosenProduct.name}</span>
                    </div>
                  )}
                  {chosenProduct.rate && (
                    <div className="grid grid-cols-[160px_1fr]">
                      <span className="text-base font-medium text-left" style={{ color: COLORS.slate }}>Rate:</span>
                      <span className="text-base text-center" style={{ color: COLORS.navy }}>{chosenProduct.rate}</span>
                    </div>
                  )}
                  {chosenProduct.repayments && (
                    <div className="grid grid-cols-[160px_1fr]">
                      <span className="text-base font-medium text-left" style={{ color: COLORS.slate }}>Repayments:</span>
                      <span className="text-base text-center" style={{ color: COLORS.navy }}>{chosenProduct.repayments}</span>
                    </div>
                  )}
                  {chosenProduct.fees && (
                    <div className="grid grid-cols-[160px_1fr]">
                      <span className="text-base font-medium text-left" style={{ color: COLORS.slate }}>Fees:</span>
                      <span className="text-base text-center" style={{ color: COLORS.navy }}>
                        {chosenProduct.fees.replace(/(\w+):\s+(\$[\d,]+)/g, '$1:\u00A0$2')}
                      </span>
                    </div>
                  )}
                  {chosenProduct.totalCost && (
                    <div className="grid grid-cols-[160px_1fr]">
                      <span className="text-base font-medium text-left" style={{ color: COLORS.slate }}>Total Cost:</span>
                      <span className="text-base text-center" style={{ color: COLORS.navy }}>{chosenProduct.totalCost}</span>
                    </div>
                  )}
                  {chosenProduct.savings && (
                    <div className="grid grid-cols-[160px_1fr]">
                      <span className="text-base font-medium text-left" style={{ color: COLORS.slate }}>Savings:</span>
                      <span className="text-base text-center" style={{ color: COLORS.navy }}>{chosenProduct.savings}</span>
                    </div>
                  )}
                  {(chosenProduct.redraw !== undefined || chosenProduct.offset !== undefined) && (
                    <div className="grid grid-cols-[160px_1fr]">
                      <span className="text-base font-medium text-left" style={{ color: COLORS.slate }}>Features:</span>
                      <span className="text-base text-center" style={{ color: COLORS.navy }}>
                        {chosenProduct.redraw ? '✓' : '✗'} Redraw / {chosenProduct.offset ? '✓' : '✗'} Offset
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Slot 2: Text slot */}
          <div data-testid="slot-text" className="space-y-3">
            <h4 className="text-base font-medium" style={{ color: COLORS.slate }}>Recommendation</h4>
            <textarea
              value={editableText}
              onChange={(e) => setEditableText(e.target.value)}
              className="w-full p-4 border rounded-xl resize-none focus:outline-none focus:ring-2 focus:border-transparent text-base leading-relaxed"
              style={{ 
                color: COLORS.navy,
                borderColor: '#d1d5db',
                minHeight: '100px',
                backgroundColor: 'white'
              }}
              placeholder="Enter your recommendation text here..."
              disabled={isGenerating}
            />
            <div className="flex justify-between items-center text-sm" style={{ color: COLORS.slate }}>
              <span>Edit the recommendation text as needed</span>
              <span>{editableText.length} characters</span>
            </div>
          </div>

        </div>

        {/* Footer */}
        <div 
          className="flex items-center justify-between p-8 border-t rounded-b-xl"
          style={{ 
            borderColor: '#e2e8f0',
            backgroundColor: COLORS.offWhite 
          }}
        >
          <div className="flex items-center space-x-4 w-full">
            {isGenerating && (
              <div className="flex-1 flex justify-center">
                <span className="text-base" style={{ color: COLORS.slate }}>Working...</span>
              </div>
            )}
            
            <button
              onClick={onClose}
              className="flex items-center justify-center space-x-3 px-6 py-3 bg-white border rounded-xl transition-all font-medium hover:-translate-y-[1px] hover:shadow-md active:translate-y-0 flex-1"
              style={{ 
                color: COLORS.slate,
                borderColor: '#d1d5db'
              }}
              data-testid="cancel-button"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>
            
            <button
              onClick={onRegenerate}
              disabled={isGenerating}
              className="flex items-center justify-center space-x-3 px-6 py-3 bg-white border rounded-xl transition-all font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:-translate-y-[1px] hover:shadow-md active:translate-y-0 flex-1"
              style={{ 
                color: COLORS.slate,
                borderColor: '#d1d5db'
              }}
              data-testid="regenerate-button"
            >
              <Sparkles className="w-4 h-4" />
              <span>Regenerate</span>
            </button>
            
            <button
              onClick={handleConfirmWithEditedText}
              disabled={!reco || isGenerating}
              className="flex items-center justify-center px-6 py-3 text-white rounded-xl transition-all font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:-translate-y-[1px] hover:shadow-md active:translate-y-0 flex-1"
              style={{ backgroundColor: COLORS.gold }}
              data-testid="use-in-report-button"
            >
              <span>Use this in report</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}