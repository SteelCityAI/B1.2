# Version Information

## Current Version: Beta 1.121

**Release Date**: January 17, 2025  
**Build Status**: Stable  
**Major Features**: Castle Finance Branding with Coming Soon Modal

---

## Version History

### Beta 1.121 (2025-01-17)
- **Codename**: "Coming Soon Modal"
- **Key Achievement**: Enhanced user experience with professional coming soon notifications
- **Major Features**: 
  - Professional "Coming Soon!" modal for workflows under development
  - Smart workflow routing: Funding Position launches app, others show modal
  - Branded modal design matching Castle Finance color scheme with navy header and gold button
  - Clock icon and clear messaging explaining feature development status
  - Smooth fade-in and zoom-in animations for polished user experience
  - Accessible design with proper ARIA labels and keyboard/click-outside closing
  - Encourages users to try fully-functional Funding Position workflow
  - Maintains professional brand consistency throughout user journey

### Beta 1.2 (2025-01-17)
- **Codename**: "Castle Finance Branding"
- **Key Achievement**: Successfully integrated Castle Finance Solutions branding throughout the system
- **Major Features**: 
  - Complete brand identity integration with navy (#0B1C3F) and gold (#B59A63) color palette
  - Professional landing page with Castle Finance Solutions logo and branding
  - Consistent brand colors applied across all components and UI elements
  - Smooth bidirectional animations between landing page and main application
  - "Back to Home" button with reverse animation for seamless navigation
  - Professional header with Castle Finance Solutions branding and logout functionality
  - Cohesive user experience with branded empty states and messaging
  - Production-ready branding that maintains all existing functionality

### Beta 2.0 (2025-01-17)
- **Codename**: "Precision & Accuracy"
- **Key Achievement**: Simplified and accurate cost extraction that prioritizes document values
- **Major Features**: 
  - Streamlined `extractTotalCostsFromDoc()` function with direct regex matching
  - Document-first approach: prioritizes "Total Costs" line over itemized calculations
  - Fixed $1 discrepancy between UI display (63,378) and document value (63,377)
  - Simplified conditional logic: `fees_page_total > 0 ? fees_page_total : fees_itemized`
  - Enhanced debug output showing page_total, itemized, and which value was used
  - Maintained all existing Client Contributions logic untouched
  - Clean, maintainable code with robust fallback mechanism
  - Production-ready precision ensuring UI exactly matches source documents
  - One-run debug capability via `localStorage.setItem('cf:debug:costs','1')`

### Beta 1.0 (2025-01-16)
- **Codename**: "Production Ready"
- **Key Achievement**: Complete, stable GPT recommendation system ready for production use
- **Major Features**: 
  - Fixed DOCX template placeholder mapping (`Insert_recommended_product_here`)
  - Eliminated React "Expected static flag was missing" warnings
  - Stabilized RecommendationPreview component with CSS-based visibility
  - Clean recommendation text output without debug markers
  - Robust error handling and proper variable scoping
  - Production-ready UI with no console warnings or errors
  - Complete end-to-end workflow: document parsing → product comparison → AI recommendations → DOCX export
  - Fully functional authentication system with OTP support
  - Comprehensive recommendation API integration with Supabase Edge Functions

### Alpha 1.51 (2025-01-16)
- **Codename**: "Authentication Testing Enhancement"
- **Key Achievement**: Added logout functionality for easy authentication flow testing
- **Major Features**: 
  - Clean logout button in application header with LogOut icon
  - Proper Supabase auth.signOut() integration
  - Subtle styling that matches existing design system
  - Hover effects and accessibility features
  - Enables easy re-testing of OTP authentication flow
  - Strategic placement in top-right corner for intuitive UX
  - Non-intrusive design that doesn't interfere with main workflow

### Alpha 1.5 (2025-01-16)
- **Codename**: "GPT Intelligence Complete"
- **Key Achievement**: Full end-to-end GPT recommendation system with optimized token usage
- **Major Features**: 
  - Complete GPT integration with structured RecoCompact payload format
  - Optimized system prompt with detailed field definitions for GPT understanding
  - Switched to compact_best1 mode for 60%+ token reduction
  - Removed product names from payload to minimize token usage
  - Added chosen_lender field for DOCX template integration
  - Implemented robust JSON parsing with fence-stripping safety
  - Enhanced OpenAI request parameters (JSON mode, temperature 0.2, max_tokens 120)
  - Real-time recommendation generation during export process
  - Non-blocking architecture ensures export never fails due to API issues
  - Session correlation and comprehensive logging for debugging
  - Successfully tested with live API calls and structured responses
  - Ready for UI integration in Alpha 1.6

### Alpha 1.41 (2025-01-16)
- **Codename**: "Authentication Milestone"
- **Key Achievement**: Complete user authentication system with OTP and Magic Link support
- **Major Features**: 
  - OTP (One-Time Password) email authentication with 6-digit codes
  - Magic Link authentication (available via config toggle)
  - Supabase session management with automatic JWT handling
  - Real-time authentication state management with useSupabaseSession hook
  - Auth mode configuration toggle (OTP/Magic Link) via src/config/auth.ts
  - Secure environment variable handling (no hardcoded keys)
  - 45-second resend lockout for OTP to prevent spam
  - Non-blocking authentication UI with proper error handling
  - RLS-ready JWT authentication for secure database access
  - Clean Supabase client initialization reading from .env only
  - Session persistence and automatic Edge Function JWT inclusion

### Alpha 1.5 (2025-01-16)
- **Codename**: "Plumbing Only"
- **Key Achievement**: Complete recommendation API integration infrastructure
- **Major Features**: 
  - Supabase Edge Function integration for secure API proxy
  - Compact payload builder with numeric-only data (≤12KB)
  - Non-blocking recommendation calls with robust error handling
  - Session ID correlation for debugging and analytics
  - Support for both `compact_rank3` and `compact_best1` modes
  - Deterministic local ranking with tie-breaking logic
  - Feature flags for safe rollout (`VITE_RECO_ENABLED`, `VITE_RECO_DRYRUN`)
  - Comprehensive logging and payload size monitoring
  - Zero UI changes - pure infrastructure build
  - Recommendation data attached to export payload for future use

### Alpha 1.4 (2025-01-16)
- **Codename**: "Interactive Flags"
- **Key Achievement**: Complete Redraw/Offset flag system with streamlined parser
- **Major Features**: 
  - Interactive Redraw/Offset checkboxes in Product Comparison Modal
  - Enhanced UI with larger, more accessible checkboxes and text
  - Streamlined parser that skips free-text features by default (includeFeatures: false)
  - Clean ✓ / ✗ display in preview and DOCX export
  - New template tags: {{ro_1}}, {{ro_2}}, {{ro_3}} for DOCX generation
  - Removed legacy features text processing for cleaner data pipeline
  - State synchronization between parsed products and checkbox flags
  - Compact, professional display with white-space: nowrap for R/O column

### Alpha 1.3 (2025-01-16)
- **Codename**: "Pipeline Complete"
- **Key Achievement**: Fixed savings data pipeline from parsing to display
- **Major Features**: 
  - Resolved savings value extraction from "Comparative Saving" rows
  - Implemented tolerant currency formatter for display
  - Added comprehensive debugging pipeline with console.table logs
  - Fixed bucket key mismatch in parser (comparative saving vs savings)
  - Ensured preview-export parity for all product data

### Alpha 1.2 (2025-01-16)
- **Codename**: "Debug Pipeline"
- **Key Achievement**: Identified savings data loss location in pipeline
- **Major Features**:
  - Added trace logging throughout data pipeline
  - Implemented surgical debugging approach
  - Enhanced error isolation capabilities

### Alpha 1.1 (2025-01-16)
- **Codename**: "Robust Parser"
- **Key Achievement**: Production-ready product comparison document parsing
- **Major Features**: 
  - Anchor row detection for complex tables
  - Features aggregation with sublabel support
  - Dual table processing (products + financial metrics)
  - Single-point formatting architecture
  - Failure-resilient UI design

### Alpha 1.0 (2025-01-15)
- **Codename**: "Foundation"
- **Key Achievement**: Core document parsing and template generation
- **Major Features**:
  - Basic DOCX parsing with Mammoth.js
  - Financial data extraction
  - Template generation with Docxtemplater
  - Document management interface

---

## Build Information

- **Framework**: React 18.3.1 + TypeScript 5.5.3
- **Build Tool**: Vite 5.4.2
- **UI Framework**: Tailwind CSS 3.4.1
- **Key Dependencies**: 
  - mammoth@1.10.0 (DOCX parsing)
  - docxtemplater@3.65.2 (Template generation)
  - pizzip@3.2.0 (ZIP handling)
  - react-dropzone@14.3.8 (File uploads)

---

## Deployment Status

- **Environment**: Development
- **Last Updated**: 2025-01-16
- **Status**: ✅ Stable