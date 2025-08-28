import React, { useState } from 'react';
import { Toaster } from 'react-hot-toast';
import toast from 'react-hot-toast';
import { FileText, Download, Eye, FileOutput, FileDown, LogOut, ArrowLeft } from 'lucide-react';
import { useSupabaseSession } from './hooks/useSupabaseSession';
import { useGenerateRecommendation } from './hooks/useGenerateRecommendation';
import { useGenerateBidSummary } from './hooks/useGenerateBidSummary';
import { AUTH_MODE } from './config/auth';
import LandingPage from './components/LandingPage';
import AuthOTP from './components/AuthOTP';
import AuthMagicLink from './components/AuthMagicLink';
import FileUpload from './components/FileUpload';
import DocumentTable from './components/DocumentTable';
import ReviewModal from './components/ReviewModal';
import ProductComparisonModal from './components/ProductComparisonModal';
import FinalPreviewModal from './components/FinalPreviewModal';
import RecommendationPreview from './components/RecommendationPreview';
import { ParsedDocument, FinancialData, Product } from './types';
import { parseDocxFile, getWordCount, extractFinancialData } from './utils/docxParser';
import { generateFinancialReportDocx, downloadDocx, AVAILABLE_TEMPLATES } from './utils/docxGenerator';
import { buildRecommendationInputCompact } from './utils/recommendationInputCompact';
import { RecommendationResult, FundingPayload } from './types';
import { supabase } from './lib/supabase';

// Brand colors from landing page
const COLORS = {
  navy: "#0B1C3F",
  gold: "#B59A63",
  slate: "#334155",
  offWhite: "#F7F7F7",
};

const LOGO_SRC = "/brand/castle-primary.png";

function App() {
  const { session, loading } = useSupabaseSession();
  const { generate: generateRecommendation, loading: isGeneratingRecommendation, error: recommendationError } = useGenerateRecommendation();
  const { generate: generateBidSummary, loading: isGeneratingBid, error: bidError } = useGenerateBidSummary();
  
  // Landing page state
  const [showMainApp, setShowMainApp] = useState(false);
  
  const [documents, setDocuments] = useState<ParsedDocument[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  
  // Modal states
  const [isReviewOpen, setIsReviewOpen] = useState(false);
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [showRecommendationPreview, setShowRecommendationPreview] = useState(false);
  
  // Processing states
  const [isParsingProducts, setIsParsingProducts] = useState(false);
  const [isDownloadingTemplate, setIsDownloadingTemplate] = useState(false);
  
  // Data states
  const [reviewFinancialData, setReviewFinancialData] = useState<FinancialData | null>(null);
  const [originalFinancialData, setOriginalFinancialData] = useState<FinancialData | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [previewPayload, setPreviewPayload] = useState<(FinancialData & { products: Product[] }) | null>(null);
  const [currentRecommendation, setCurrentRecommendation] = useState<RecommendationResult | null>(null);
  
  // Export loading state
  const [isExportingDocx, setIsExportingDocx] = useState(false);
  
  // Session ID for recommendation correlation
  const [sessionId] = useState(() => crypto.randomUUID());

  // Show loading state while checking authentication
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  // Show auth form if not signed in
  if (!session) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
        {AUTH_MODE === 'otp' ? <AuthOTP /> : <AuthMagicLink />}
      </div>
    );
  }

  // Show landing page if main app is not launched
  if (!showMainApp) {
    return <LandingPage onLaunchFundingApp={() => setShowMainApp(true)} />;
  }

  const handleBackToLanding = () => {
    setShowMainApp(false);
  };

  const handleFilesUploaded = async (files: File[]) => {
    setIsProcessing(true);

    // Create initial document entries with parsing status
    const newDocuments: ParsedDocument[] = files.map(file => ({
      id: crypto.randomUUID(),
      filename: file.name,
      content: '',
      wordCount: 0,
      parsedAt: new Date(),
      size: file.size,
      status: 'parsing'
    }));

    setDocuments(prev => [...prev, ...newDocuments]);

    // Process each file
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const docId = newDocuments[i].id;

      try {
        const parseResult = await parseDocxFile(file);
        
        // Extract financial data from the parsed content
        if (parseResult.success && parseResult.content) {
          const financialData = extractFinancialData(parseResult.content);
          
          // Update the review financial data with the latest extracted data
          // In a real app, you might want to merge data from multiple documents
          // or let the user choose which document's data to use
          setReviewFinancialData(financialData);
          
          // Store original data for revert functionality
          setOriginalFinancialData(financialData);
        }
        
        setDocuments(prev => prev.map(doc => 
          doc.id === docId 
            ? {
                ...doc,
                content: parseResult.content || '',
                wordCount: parseResult.content ? getWordCount(parseResult.content) : 0,
                status: parseResult.success ? 'completed' : 'error',
                error: parseResult.error
              }
            : doc
        ));
      } catch (error) {
        setDocuments(prev => prev.map(doc => 
          doc.id === docId 
            ? {
                ...doc,
                status: 'error',
                error: 'Failed to process file'
              }
            : doc
        ));
      }
    }

    setIsProcessing(false);
  };

  const handleRemoveDocument = (id: string) => {
    setDocuments(prev => prev.filter(doc => doc.id !== id));
  };

  const handleExportData = () => {
    const completedDocs = documents.filter(doc => doc.status === 'completed');
    
    if (completedDocs.length === 0) return;

    const exportData = completedDocs.map(doc => ({
      filename: doc.filename,
      wordCount: doc.wordCount,
      size: doc.size,
      parsedAt: doc.parsedAt.toISOString(),
      content: doc.content
    }));

    const blob = new Blob([JSON.stringify(exportData, null, 2)], {
      type: 'application/json'
    });
    
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `parsed-documents-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleOpenReviewModal = () => {
    setIsReviewOpen(true);
  };

  const handleCloseReviewModal = () => {
    setIsReviewOpen(false);
  };

  // From Review modal: Confirm -> open Product Comparison modal
  const handleConfirmReview = () => {
    setIsReviewOpen(false);
    setIsProductModalOpen(true);
  };

  // In Product Comparison modal: Generate/Continue -> build preview payload, open Final Preview modal
  // receives the already padded payload
  const handleContinueFromProductModal = (payload: FinancialData & { products: Product[] }) => {
    setPreviewPayload(payload);
    setIsProductModalOpen(false);
    setIsPreviewOpen(true);
  };

  // Extract DOCX generation logic into a separate function
  const proceedToDocxExport = async (payload: FundingPayload, bidSummary?: string) => {
    setIsExportingDocx(true);
    try {
      const buffer = await generateFinancialReportDocx(payload, 'FUNDING_POSITION', bidSummary);
      const today = new Date().toISOString().slice(0, 10);
      downloadDocx(buffer, `funding-position-${today}.docx`);
      
      // Close modals in correct order: RecommendationPreview first, then FinalPreview
      setShowRecommendationPreview(false);
      setIsPreviewOpen(false);
    } catch (e: any) {
      console.error('Export failed', e);
      toast.error(`Export failed: ${e?.message ?? 'Unknown error'}`);
    } finally {
      setIsExportingDocx(false);
    }
  };

  // In Final Preview modal: Confirm -> export
  const handleConfirmExport = async () => {
    if (!previewPayload) return;
    
    // Create a working copy of the payload
    let payloadForExport: FundingPayload = { ...previewPayload };
    
    // Generate BID summary first
    let bidSummary: string | undefined;
    const bidEnabled = import.meta.env.VITE_BID_ENABLED === 'true';
    
    if (bidEnabled) {
      try {
        console.log('[BID] Generating BID summary...');
        console.log('[BID] Generating BID summary...');
        const bidResult = await generateBidSummary(payloadForExport, {
          v: import.meta.env.VITE_APP_VERSION || "1.0.0",
          sid: sessionId
        });
        bidSummary = bidResult.bidSummary;
        console.log('[BID] BID summary generated successfully');
      } catch (e: any) {
        console.warn('[BID] BID generation failed, proceeding without BID:', e?.message || e);
        toast.error('BID generation failed, proceeding with export');
        // Continue with export even if BID generation fails
      }
    }
    
    // Debug environment variables
    console.log('[ENV] Environment variables check:');
    console.log('[ENV] VITE_RECO_ENABLED:', import.meta.env.VITE_RECO_ENABLED);
    console.log('[ENV] VITE_RECO_PAYLOAD_MODE:', import.meta.env.VITE_RECO_PAYLOAD_MODE);
    console.log('[ENV] VITE_RECO_DRYRUN:', import.meta.env.VITE_RECO_DRYRUN);
    console.log('[ENV] VITE_APP_VERSION:', import.meta.env.VITE_APP_VERSION);
    console.log('[ENV] VITE_RECO_EDGE_URL:', import.meta.env.VITE_RECO_EDGE_URL);
    console.log('[ENV] VITE_BID_ENABLED:', import.meta.env.VITE_BID_ENABLED);
    
    console.log('[ENV] Environment variables check:');
    console.log('[ENV] VITE_RECO_ENABLED:', import.meta.env.VITE_RECO_ENABLED);
    console.log('[ENV] VITE_RECO_PAYLOAD_MODE:', import.meta.env.VITE_RECO_PAYLOAD_MODE);
    console.log('[ENV] VITE_RECO_DRYRUN:', import.meta.env.VITE_RECO_DRYRUN);
    console.log('[ENV] VITE_APP_VERSION:', import.meta.env.VITE_APP_VERSION);
    console.log('[ENV] VITE_RECO_EDGE_URL:', import.meta.env.VITE_RECO_EDGE_URL);
    console.log('[ENV] VITE_BID_ENABLED:', import.meta.env.VITE_BID_ENABLED);
    
    // Recommendation API integration (Alpha 1.5 - plumbing only)
    const recoEnabled = import.meta.env.VITE_RECO_ENABLED === 'true';
    const mode = (import.meta.env.VITE_RECO_PAYLOAD_MODE === "compact_best1") 
      ? "compact_best1" : "compact_rank3";
    const dryrun = import.meta.env.VITE_RECO_DRYRUN === "true";
    const appVersion = import.meta.env.VITE_APP_VERSION || "1.5.0";
    
    console.log('[RECO] Parsed values:');
    console.log('[RECO] recoEnabled:', recoEnabled);
    console.log('[RECO] mode:', mode);
    console.log('[RECO] dryrun:', dryrun);
    console.log('[RECO] appVersion:', appVersion);
    
    if (recoEnabled) {
      try {
        console.log(`[RECO] mode=${mode}, enabled=${recoEnabled}, dryrun=${dryrun}`);
        
        const started = performance.now();
        const reco = await generateRecommendation(payloadForExport, {
          v: appVersion,
          sid: sessionId
        }, mode);
        const elapsed = Math.round(performance.now() - started);
        
        // Store recommendation and show preview modal
        const recoWithMeta = {
          ...reco,
          meta: { ...reco.meta, mode, elapsed_ms: reco.meta?.elapsed_ms ?? elapsed }
        };
        
        setCurrentRecommendation(recoWithMeta);
        setShowRecommendationPreview(true);
        
        // Telemetry (non-blocking)
        console.log(`[RECO] success idx=${reco.idx} conf=${reco.confidence ?? "-"} (${elapsed}ms)`);
        console.debug('[RECO] meta:', { 
          sid: sessionId, 
          elapsed_ms: elapsed, 
          model: reco.meta?.model,
          mode: reco.meta?.mode,
          confidence: reco.confidence
        });
        
        // Return early - user will decide from the preview modal
        return;
      } catch (e: any) {
        console.warn("[RECO] non-blocking exception:", e?.message || e);
        toast.error('Recommendation failed, proceeding with export');
        // Fail-safe: proceed with export even if recommendation fails
        await proceedToDocxExport(payloadForExport, bidSummary);
        return;
      }
    }
    
    // Proceed with export (either reco disabled or failed)
    await proceedToDocxExport(payloadForExport, bidSummary);
  };

  // Handle using recommendation in report
  const handleUseRecommendationInReport = async (reco: RecommendationResult) => {
    // Prevent double export
    if (isExportingDocx) return;
    
    // Generate BID summary first
    let bidSummary: string | undefined;
    const bidEnabled = import.meta.env.VITE_BID_ENABLED === 'true';
    
    if (bidEnabled && previewPayload) {
      try {
        console.log('[BID] Generating BID summary for recommendation export...');
        console.log('[BID] Generating BID summary for recommendation export...');
        const bidResult = await generateBidSummary(previewPayload, {
          v: import.meta.env.VITE_APP_VERSION || "1.0.0",
          sid: sessionId
        });
        bidSummary = bidResult.bidSummary;
        console.log('[BID] BID summary generated successfully');
        console.log('[BID] BID summary generated successfully');
        console.log('[BID] BID summary generated successfully');
      } catch (e: any) {
        console.warn('[BID] BID generation failed, proceeding without BID:', e?.message || e);
        console.warn('[BID] BID generation failed, proceeding without BID:', e?.message || e);
        console.warn('[BID] BID generation failed, proceeding without BID:', e?.message || e);
        toast.error('BID generation failed, proceeding with export');
        // Continue with export even if BID generation fails
      }
    }
    
    // Defensive checks
    if (!previewPayload) {
      console.warn('[EXPORT] previewPayload is null, using fallback');
      await proceedToDocxExport({
        targetPropertyPrice: 0,
        clientContributions: 0,
        estimatedLoanAmount: 0,
        loanToValueRatio: 0,
        estimatedCosts: 0,
        estimatedSurplusShortfall: 0,
        products: []
      }, bidSummary);
      return;
    }
    
    if (!reco) {
      console.warn('[EXPORT] reco is null, proceeding without recommendation');
      await proceedToDocxExport(previewPayload, bidSummary);
      return;
    }
    
    // Create payload with recommendation attached
    const payloadForExport: FundingPayload = {
      ...previewPayload,
      recommendation: reco,
      recommendedProductIndex: Number.isFinite(reco.idx) ? reco.idx : -1
    };
    
    await proceedToDocxExport(payloadForExport, bidSummary);
  };

  // Handle regenerating recommendation
  const handleRegenerateRecommendation = async () => {
    if (!previewPayload) return;
    
    const mode = (import.meta.env.VITE_RECO_PAYLOAD_MODE === "compact_best1") 
      ? "compact_best1" : "compact_rank3";
    const appVersion = import.meta.env.VITE_APP_VERSION || "1.5.0";
    
    try {
      const started = performance.now();
      const reco = await generateRecommendation(previewPayload, {
        v: appVersion,
        sid: sessionId
      }, mode);
      const elapsed = Math.round(performance.now() - started);
      
      const recoWithMeta = {
        ...reco,
        meta: { ...reco.meta, mode, elapsed_ms: reco.meta?.elapsed_ms ?? elapsed }
      };
      
      setCurrentRecommendation(recoWithMeta);
      
      // Telemetry for regeneration
      console.log(`[RECO] regenerated idx=${reco.idx} conf=${reco.confidence ?? "-"} (${elapsed}ms)`);
      console.debug('[RECO] regen meta:', { 
        sid: sessionId, 
        elapsed_ms: elapsed, 
        model: reco.meta?.model,
        mode: reco.meta?.mode,
        confidence: reco.confidence
      });
      
      toast.success('Recommendation regenerated');
    } catch (e: any) {
      console.warn("[RECO] regeneration failed:", e?.message || e);
      toast.error('Failed to regenerate recommendation');
      // Keep the old recommendation in currentRecommendation
    }
  };

  // Handle canceling recommendation preview
  const handleCancelRecommendationPreview = () => {
    setShowRecommendationPreview(false);
  };

  // Unified loading state
  const isGeneratingReport = isGeneratingRecommendation || isGeneratingBid || isExportingDocx;

  const handleEditReview = () => {
    console.log('Edit financial details');
    setIsReviewOpen(false);
    // Add your edit logic here
  };

  const handleReviewDataChange = (updatedData: FinancialData) => {
    setReviewFinancialData(updatedData);
  };
  // Modal navigation handlers
  const handleBackToReview = () => {
    setIsProductModalOpen(false);
    setIsReviewOpen(true);
  };

  const handleBackToProducts = () => {
    setIsPreviewOpen(false);
    setIsProductModalOpen(true);
  };

  const handleGenerateReport = async () => {
    try {
      // Generate report using the Test template to verify functionality
      console.log('Generating Test Report...');
      
      // Create comprehensive test data to isolate the failure
      const testData = {
        targetPropertyPrice: 500000,
        clientContributions: 100000,
        estimatedLoanAmount: 400000,
        loanToValueRatio: 80,
        estimatedCosts: 15000,
        estimatedSurplusShortfall: 5000
      };
      
      console.log('Test data being used:', testData);
      
      const reportBuffer = await generateFinancialReportDocx(testData, 'FUNDING_POSITION');
      
      // Create filename with template name and timestamp
      const timestamp = new Date().toISOString().split('T')[0];
      const templateName = AVAILABLE_TEMPLATES.FUNDING_POSITION.name.toLowerCase().replace(/\s+/g, '-');
      const filename = `${templateName}-${timestamp}.docx`;
      
      console.log(`Downloading report as: ${filename}`);
      downloadDocx(reportBuffer, filename);
    } catch (error) {
      console.error('Failed to generate report:', error);
      alert(`Failed to generate report: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const handleDownloadOriginalTemplate = async () => {
    setIsDownloadingTemplate(true);
    try {
      console.log('Downloading original template...');
      const templateUrl = '/Funding_Position_Export_template.docx';
      const response = await fetch(templateUrl);
      
      if (!response.ok) {
        throw new Error(`Failed to fetch template: ${response.status} ${response.statusText}`);
      }
      
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      
      const link = document.createElement('a');
      link.href = url;
      link.download = 'Funding_Position_Export_template.docx';
      document.body.appendChild(link);
      link.click();
      
      // Clean up
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      console.log('Template downloaded successfully');
    } catch (error) {
      console.error('Failed to download template:', error);
      alert(`Failed to download template: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsDownloadingTemplate(false);
    }
  };

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
      console.log('User logged out successfully');
    } catch (error) {
      console.error('Error logging out:', error);
    }
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header 
        className="w-full border-b shadow-sm"
        style={{ 
          borderColor: '#e2e8f0',
          backgroundColor: 'white',
          color: COLORS.navy 
        }}
      >
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-5 py-4 sm:px-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              {/* Logo */}
              <div className="flex items-center gap-3">
                <img
                  src={LOGO_SRC}
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).style.display = "none";
                  }}
                  alt="Castle Finance Solutions"
                  className="h-8 w-auto"
                />
                <div className="bg-white p-2 rounded-lg border" style={{ borderColor: COLORS.offWhite }}>
                  <FileText className="w-6 h-6" style={{ color: COLORS.navy }} />
                </div>
              </div>
              <div>
                <h1 className="text-2xl font-semibold" style={{ color: COLORS.navy }}>
                  Funding Position
                </h1>
                <p className="text-sm mt-1" style={{ color: COLORS.slate }}>
                  Provide client a deal summary
                </p>
              </div>
            </div>
          </div>
          <div className="ml-auto flex items-center gap-6">
            <button
              onClick={handleLogout}
              className="flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors hover:bg-gray-50"
              style={{ color: COLORS.slate }}
              title="Logout"
            >
              <LogOut className="w-5 h-5" />
              <span className="text-sm font-medium">Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main 
        className="mx-auto px-5 py-8 sm:px-8"
        style={{ backgroundColor: COLORS.navy, minHeight: 'calc(100vh - 120px)' }}
      >
        <FileUpload 
          onFilesUploaded={handleFilesUploaded}
          isProcessing={isProcessing}
        />
        
        {/* Review Financial Data Button */}
        {documents.filter(d => d.status === 'completed').length > 0 && (
          <div className="mb-8 text-center space-y-4">
            <div className="flex flex-wrap justify-center gap-6">
              <button
                onClick={handleOpenReviewModal}
                className="inline-flex items-center space-x-3 px-8 py-4 text-white rounded-xl transition-all font-medium shadow-sm hover:-translate-y-[1px] hover:shadow-md active:translate-y-0"
                style={{ 
                  backgroundColor: COLORS.gold,
                  fontSize: '16px'
                }}
              >
                <Eye className="w-5 h-5" />
                <span>Review Financial Details</span>
              </button>
              
              <button
                onClick={handleDownloadOriginalTemplate}
                disabled={isDownloadingTemplate}
                className="inline-flex items-center space-x-3 px-8 py-4 text-white rounded-xl transition-all font-medium shadow-sm disabled:opacity-50 disabled:cursor-not-allowed hover:-translate-y-[1px] hover:shadow-md active:translate-y-0"
                style={{ 
                  backgroundColor: COLORS.slate,
                  fontSize: '16px'
                }}
              >
                {isDownloadingTemplate ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                    <span>Downloading...</span>
                  </>
                ) : (
                  <>
                    <FileDown className="w-5 h-5" />
                    <span>Download Template</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
        
        <DocumentTable
          documents={documents}
          onRemoveDocument={handleRemoveDocument}
          onExportData={handleExportData}
          onBackToHome={handleBackToLanding}
        />

        {/* Review Modal */}
        <ReviewModal
          isOpen={isReviewOpen}
          onClose={handleCloseReviewModal}
          onConfirm={handleConfirmReview}
          onEdit={handleEditReview}
          onDataChange={handleReviewDataChange}
          originalData={originalFinancialData || undefined}
          data={reviewFinancialData || {
            targetPropertyPrice: 0,
            clientContributions: 0,
            estimatedLoanAmount: 0,
            loanToValueRatio: 0,
            estimatedCosts: 0,
            estimatedSurplusShortfall: 0
          }}
          isGeneratingReport={isGeneratingReport}
        />
        
        {/* Product Comparison Modal */}
        <ProductComparisonModal
          isOpen={isProductModalOpen}
          onClose={() => setIsProductModalOpen(false)}
          onBack={handleBackToReview}
          onContinue={handleContinueFromProductModal}
          fundingData={reviewFinancialData || {
            targetPropertyPrice: 0,
            clientContributions: 0,
            estimatedLoanAmount: 0,
            loanToValueRatio: 0,
            estimatedCosts: 0,
            estimatedSurplusShortfall: 0
          }}
        />
        
        {/* Final Preview Modal */}
        <FinalPreviewModal
          isOpen={isPreviewOpen}
          onClose={() => setIsPreviewOpen(false)}
          onBack={handleBackToProducts}
          onConfirm={handleConfirmExport}
          payload={previewPayload}
          isGenerating={isGeneratingReport}
        />
      </main>

      {/* Recommendation Preview Modal */}
      <RecommendationPreview
        open={showRecommendationPreview}
        reco={currentRecommendation}
        products={previewPayload?.products}
        isGenerating={isGeneratingRecommendation}
        onClose={handleCancelRecommendationPreview}
        onConfirm={handleUseRecommendationInReport}
        onRegenerate={handleRegenerateRecommendation}
      />

      <Toaster position="top-right" />

      {/* Footer */}
      <footer 
        className="bg-white border-t"
        style={{ borderColor: '#e2e8f0' }}
      >
        <div className="mx-auto px-6 py-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
            <div className="text-sm" style={{ color: COLORS.slate }}>
              <span>Powered by Mammoth.js for DOCX parsing</span>
            </div>
            <div className="text-sm" style={{ color: COLORS.slate }}>
              <span>© {new Date().getFullYear()} Steel City AI</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;