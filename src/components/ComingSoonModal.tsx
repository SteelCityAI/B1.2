import React from 'react';
import { X, Clock } from 'lucide-react';

// Brand colors
const COLORS = {
  navy: "#0B1C3F",
  gold: "#B59A63",
  slate: "#334155",
  offWhite: "#F7F7F7",
};

interface ComingSoonModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function ComingSoonModal({ isOpen, onClose }: ComingSoonModalProps) {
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
        className="rounded-2xl shadow-2xl max-w-md w-full relative animate-in fade-in-0 zoom-in-95 duration-200"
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
              <Clock className="w-6 h-6 text-white" />
            </div>
            <h2 className="text-xl font-semibold text-white">Coming Soon!</h2>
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
        <div className="p-8 text-center space-y-6">
          <div className="space-y-4">
            <h3 className="text-2xl font-semibold" style={{ color: COLORS.navy }}>
              Feature In Development
            </h3>
            <p className="text-lg leading-relaxed" style={{ color: COLORS.slate }}>
              This workflow is currently under development and will be available in a future release.
            </p>
            <p className="text-base" style={{ color: COLORS.slate }}>
              For now, you can use the <strong>Funding Position</strong> workflow to get started with document processing and AI-powered recommendations.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div 
          className="flex items-center justify-center p-8 border-t rounded-b-2xl"
          style={{ 
            borderColor: '#e2e8f0',
            backgroundColor: COLORS.offWhite 
          }}
        >
          <button
            onClick={onClose}
            className="px-8 py-3 text-white rounded-xl transition-all font-medium hover:-translate-y-[1px] hover:shadow-md active:translate-y-0"
            style={{ backgroundColor: COLORS.gold }}
          >
            Got it!
          </button>
        </div>
      </div>
    </div>
  );
}