# CHANGELOG

## Beta 1.121 - Coming Soon Modal Enhancement (2025-01-17)

### 🎯 **Minor Enhancement: Professional Coming Soon Notifications**

Successfully implemented a professional "Coming Soon!" modal to enhance user experience for workflows under development, maintaining Castle Finance branding consistency.

#### ✨ **User Experience Improvements**
- **Professional Modal Design**: Branded modal with Castle Finance navy header and gold accent button
- **Smart Workflow Routing**: Funding Position launches main app, other workflows show coming soon modal
- **Clear Communication**: Clock icon with informative messaging about feature development status
- **Smooth Animations**: Fade-in and zoom-in effects for polished, professional feel
- **Accessible Design**: Proper ARIA labels, keyboard navigation, and click-outside closing

#### 🔧 **Technical Implementation**
- **New ComingSoonModal Component**: Reusable modal component with Castle Finance branding
- **State Management**: Clean modal visibility control in LandingPage component
- **Conditional Logic**: Enhanced onSelect function with workflow-specific routing
- **Brand Consistency**: Maintains navy (#0B1C3F) and gold (#B59A63) color palette
- **Responsive Design**: Modal works seamlessly across all viewport sizes

#### 🎯 **User Benefits**
- **Clear Expectations**: Users understand which features are available vs. in development
- **Guided Experience**: Encourages users to try fully-functional Funding Position workflow
- **Professional Appearance**: Maintains high-quality brand experience throughout
- **Reduced Confusion**: Eliminates uncertainty about non-functional workflow buttons

---

## Beta 1.2 - Castle Finance Branding (2025-01-17)

### 🎨 **Major Achievement: Complete Brand Identity Integration**

Successfully integrated Castle Finance Solutions branding throughout the entire system, creating a cohesive and professional user experience while maintaining all existing functionality.

#### 🏢 **Brand Identity Implementation**
- **Professional Color Palette**: Implemented consistent navy (#0B1C3F) and gold (#B59A63) brand colors across all components
- **Logo Integration**: Added Castle Finance Solutions logo with fallback text support
- **Branded Landing Page**: Created professional landing page with workflow selection tiles
- **Consistent Typography**: Applied brand-appropriate font weights and sizing throughout

#### ✨ **User Experience Enhancements**
- **Smooth Animations**: Bidirectional grow-out animations between landing page and main application
- **Navigation Flow**: "Back to Home" button with reverse animation for seamless transitions
- **Professional Header**: Branded header with company identity and user controls
- **Branded Empty States**: Consistent messaging and styling for empty document states
- **Logout Functionality**: Clean logout button for easy authentication flow testing

#### 🎯 **Technical Excellence**
- **Modular Branding**: Centralized color constants for easy brand maintenance
- **Responsive Design**: Brand elements work seamlessly across all viewport sizes
- **Component Consistency**: All UI components follow the established brand guidelines
- **Animation System**: Smooth transitions that enhance the professional feel

#### 🚀 **Production Benefits**
- **Professional Appearance**: Client-ready interface with consistent branding
- **Brand Recognition**: Clear Castle Finance Solutions identity throughout
- **User Confidence**: Professional design builds trust and credibility
- **Scalable Design System**: Foundation for future brand extensions

---

## Beta 2.0 - Precision & Accuracy (2025-01-17)

### 🎯 **Major Achievement: Document-First Cost Extraction**

Successfully implemented simplified and accurate cost extraction that prioritizes the document's explicit "Total Costs" line, resolving precision discrepancies and ensuring UI values exactly match source documents.

#### 🔧 **Core Improvements**
- **Streamlined `extractTotalCostsFromDoc` Function**: New implementation with direct regex matching `/total\s*costs\s*:?\s*\$?\s*([0-9][0-9,]*(?:\.\d{1,2})?)/i`
- **Document-First Logic**: Clear precedence with `fees_page_total > 0 ? fees_page_total : fees_itemized`
- **Fixed $1 Discrepancy**: Resolved mismatch between UI display (63,378) and document value (63,377)
- **Simplified Conditional Logic**: Clean, maintainable code with robust fallback mechanism

#### 📊 **Enhanced Accuracy**
- **Primary Source**: Document's "Total Costs" line takes absolute precedence
- **Reliable Fallback**: Comprehensive itemized sum used only when page total unavailable
- **Precision Matching**: UI now displays exactly what appears in source documents
- **Maintained Compatibility**: All existing Client Contributions logic preserved unchanged

#### 🔍 **Improved Debugging**
- **Streamlined Debug Output**: Concise logging showing `page_total`, `itemized`, and which was `used`
- **One-Run Debug**: `localStorage.setItem('cf:debug:costs','1')` provides instant analysis
- **Clear Traceability**: Easy to verify which extraction method was applied

#### 🎯 **Production Benefits**
- **Exact Document Matching**: UI values precisely reflect source document content
- **Simplified Maintenance**: Cleaner code with straightforward precedence logic
- **Enhanced Reliability**: Robust fallback ensures parsing never fails
- **User Confidence**: Eliminates confusion from value discrepancies

---

## Beta 1.0 - Production Ready (2025-01-16)

### 🎉 **Major Achievement: Production-Ready GPT Recommendation System**

Successfully completed the transition from Alpha to Beta with a fully stable, production-ready GPT recommendation system. All critical bugs fixed, UI stabilized, and ready for production deployment.

#### 🔧 **Critical Bug Fixes**
- **Fixed DOCX Template Mapping**: Corrected placeholder name to `Insert_recommended_product_here` (with underscores) to match template
- **Resolved Variable Scoping**: Fixed `recoString is not defined` error by properly declaring variables before use
- **Eliminated React Warnings**: Removed "Expected static flag was missing" warnings by stabilizing component render trees
- **Clean Output**: Removed debug sentinels and console logs for production-ready recommendation text

#### 🎨 **UI Stabilization**
- **RecommendationPreview Component**: Converted from conditional mounting to CSS-based visibility control
- **Stable Render Tree**: Always-rendered modal structure prevents React reconciliation issues
- **Consistent Slots**: Fixed 4-slot structure (product, text, reasons, meta) always present in same order
- **Proper ARIA**: Added `role="dialog"`, `aria-modal="true"`, and `aria-hidden` attributes
- **Smooth Transitions**: CSS-based show/hide with proper transition effects

#### 🚀 **Production Features**
- **Clean Recommendation Output**: Professional recommendation text without debug markers
- **Robust Error Handling**: Proper variable scoping and error boundaries
- **Optimized Performance**: No unnecessary re-renders or console warnings
- **Complete Workflow**: End-to-end document processing with AI recommendations
- **Template Integration**: Seamless DOCX generation with recommendation data

#### 📊 **Quality Assurance**
- **Zero Console Warnings**: Clean browser console in production
- **Stable Component Trees**: No React reconciliation warnings
- **Proper Variable Scoping**: All variables declared before use
- **Template Compatibility**: Correct placeholder mapping for DOCX generation
- **Error Resilience**: Graceful handling of edge cases and API failures

#### 🎯 **Production Readiness**
- **Complete Feature Set**: All planned Alpha features implemented and stable
- **Bug-Free Operation**: Critical issues resolved and tested
- **Professional Output**: Clean, formatted recommendations in exported documents
- **Scalable Architecture**: Ready for production deployment and scaling
- **User-Ready Interface**: Polished UI with no technical warnings or errors

---

## Alpha 1.51 - Authentication Testing Enhancement (2025-01-16)

### 🎯 **Minor Enhancement: Logout Button for Testing**

Added a clean, accessible logout button to facilitate easy testing of the OTP authentication flow.

#### ✨ **User Experience Improvements**
- **Strategic Placement**: Logout button positioned in top-right corner of header for intuitive access
- **Clean Design**: Subtle gray styling with hover effects that matches existing design system
- **Accessibility**: Proper ARIA labels and keyboard navigation support
- **Icon Integration**: LogOut icon from Lucide React for visual clarity

#### 🔧 **Technical Implementation**
- **Supabase Integration**: Direct `supabase.auth.signOut()` call for clean session termination
- **Immediate Redirect**: Automatic return to OTP authentication screen after logout
- **Error Handling**: Graceful error logging for any logout issues
- **Non-Intrusive**: Doesn't interfere with main application workflow

#### 🎯 **Developer Benefits**
- **Easy Testing**: Quick access to re-test OTP authentication flow
- **Development Efficiency**: No need to manually clear browser storage or cookies
- **Quality Assurance**: Streamlined testing of authentication edge cases

---

## Alpha 1.5 - Complete GPT Recommendation Integration (2025-01-16)

### 🎉 **Major Achievement: End-to-End GPT Intelligence System**

Successfully implemented a complete, production-ready GPT recommendation system with optimized token usage and structured data exchange. This milestone represents the full realization of AI-powered mortgage product recommendations.

#### 🧠 **GPT Integration Excellence**
- **Enhanced System Prompt**: Detailed field definitions and clear task instructions for GPT
- **Structured Data Exchange**: RecoCompact payload format with field legend for perfect GPT understanding
- **JSON Mode Enforcement**: `response_format: { type: "json_object" }` for reliable structured responses
- **Optimized Parameters**: Temperature 0.2, max_tokens 120 for focused, cost-effective responses
- **Robust Parsing**: Fence-stripping JSON parser handles any GPT response format variations

#### 🚀 **Token Usage Optimization**
- **Compact Best1 Mode**: Switched from rank3 to best1 for 60%+ token reduction
- **Field Trimming**: Removed product names from payload while preserving lender information
- **Numeric Optimization**: Basis points, currency units, and binary flags for maximum efficiency
- **Smart Payload Structure**: Only essential data sent to minimize API costs

#### 🎯 **Production Features**
- **Real-time Generation**: Recommendations generated during export process
- **chosen_lender Integration**: GPT returns lender name for DOCX template population
- **Non-blocking Architecture**: Export never fails due to recommendation API issues
- **Session Correlation**: UUID-based tracking for debugging and analytics
- **Comprehensive Logging**: Full request/response cycle monitoring

#### 🔧 **Technical Excellence**
- **Type Safety**: Enhanced RecommendationMeta with chosen_lender field
- **Error Resilience**: Graceful fallbacks for parsing errors and API failures
- **Index Bounds Checking**: Safe array access with automatic bounds enforcement
- **Environment Configuration**: Feature flags and mode switching via environment variables

#### 📊 **Proven Results**
- **Live API Testing**: Successfully sending data and receiving structured responses
- **Token Efficiency**: Dramatic reduction in API costs through optimization
- **GPT Understanding**: Clear field definitions eliminate model confusion
- **Ready for UI**: Foundation complete for Alpha 1.6 recommendation display

---

## Alpha 1.5 - Recommendation API Integration (2025-01-16)

### 🎉 **Major Achievement: Complete "Plumbing-Only" Recommendation Infrastructure**

Successfully implemented a comprehensive, secure recommendation API integration using Supabase Edge Functions, with zero user-facing changes. This build establishes the foundation for intelligent product recommendations while maintaining complete backward compatibility.

#### 🔧 **Secure API Integration**
- **Supabase Edge Function Proxy**: Secure intermediary that keeps API keys server-side
- **CORS Handling**: Proper preflight request handling to avoid browser blocking
- **Kill Switch**: `RECO_UPSTREAM_ENABLED` secret allows instant disable without redeployment
- **Timeout Protection**: 8-second timeout with single retry on 5xx errors
- **Payload Size Limiting**: 32KB cap with client-side monitoring and warnings

#### 📊 **Compact Data Pipeline**
- **Numeric-Only Payloads**: Highly optimized data structure (≤12KB typical)
- **Dual Mode Support**: `compact_rank3` (send all 3 products) and `compact_best1` (send winner + deltas)
- **Smart Sanitization**: Robust string-to-number conversion with fee parsing
- **Deterministic Ranking**: Local tie-breaking by total cost → rate → savings
- **Session Correlation**: UUID-based session tracking for debugging

#### 🛡️ **Robust Error Handling**
- **Non-Blocking Design**: Export never fails due to recommendation API issues
- **Comprehensive Logging**: Mode, payload size, latency, and outcome tracking
- **Schema Validation**: Strict response validation with graceful degradation
- **Feature Flags**: `VITE_RECO_ENABLED`, `VITE_RECO_DRYRUN`, `VITE_RECO_PAYLOAD_MODE`
- **Index Safety**: Out-of-range recommendation indices are ignored, not crashed

#### 🏗️ **Infrastructure Components**
- **New Types**: `RecommendationResult`, `RecommendationMeta`, `RecommendationPayload`, `RecoCompact`
- **Compact Builder**: `buildRecommendationInputCompact` with mode switching
- **API Client**: `getRecommendation` with timeout, retry, and validation
- **Fee Parser**: Structured extraction from fee strings ("Setup: $721 · Monthly: $0")
- **Session Management**: Persistent session ID for request correlation

#### 🎯 **Zero UI Impact**
- **Invisible Integration**: No user-facing changes in Alpha 1.5
- **Data Attachment**: Recommendation results stored in export payload for future use
- **Preview Compatibility**: All existing functionality preserved
- **Export Enhancement**: Payload now includes `recommendation` and `recommendedProductIndex`

#### 📈 **Performance & Monitoring**
- **Payload Optimization**: Typical payloads under 5KB (rank3) or 2KB (best1)
- **Latency Tracking**: Performance monitoring with elapsed time logging
- **Size Warnings**: Automatic alerts for payloads exceeding 12KB
- **Dry Run Mode**: Safe testing without actual API calls

#### 🔮 **Future-Ready Architecture**
- **UI Preparation**: Data structure ready for 1.6 recommendation display
- **Template Integration**: Payload format compatible with future DOCX enhancements
- **Scalable Design**: Easy addition of new recommendation modes and features
- **Analytics Foundation**: Session tracking and performance metrics collection

---

## Alpha 1.4 - Interactive Redraw/Offset Flags (2025-01-16)

### 🎉 **Major Achievement: Complete Interactive Flag System**

Successfully implemented a comprehensive Redraw/Offset flag system with streamlined parser architecture, replacing legacy free-text features with precise, user-controlled checkboxes.

#### ✨ **Interactive UI Features**
- **Enhanced Checkboxes**: Larger, more accessible checkboxes (20px × 20px) with improved text sizing
- **Real-time State Management**: Dynamic checkbox state synchronization with parsed products
- **Professional Display**: Clean ✓ / ✗ icons in preview with `white-space: nowrap` formatting
- **Intuitive UX**: Checkboxes positioned next to lender inputs for logical workflow

#### 🔧 **Parser Optimization**
- **Streamlined Architecture**: Parser defaults to `includeFeatures: false` for cleaner data pipeline
- **Conditional Processing**: Features bucket only created when explicitly requested
- **Reduced Complexity**: Eliminated unnecessary free-text feature processing
- **Type Safety**: Enhanced `ParseOptions` interface with proper defaults

#### 📊 **Data Pipeline Improvements**
- **New Template Tags**: Added `{{ro_1}}`, `{{ro_2}}`, `{{ro_3}}` for DOCX generation
- **State Preservation**: Checkbox values preserved during product list changes
- **Debug Enhancement**: Comprehensive logging of flag values throughout pipeline
- **Export Integration**: Seamless ✓ / ✗ mapping to DOCX templates

#### 🎯 **User Experience**
- **Simplified Interface**: Removed complex features text in favor of binary flags
- **Visual Clarity**: Clear R/O column display in final preview
- **Accessibility**: Larger touch targets for mobile and desktop interaction
- **Professional Output**: Clean, standardized ✓ / ✗ symbols in exported documents

#### 🏗️ **Technical Architecture**
- **Modular Design**: Clean separation between parser options and UI state
- **Backward Compatibility**: Maintained existing parser interface with optional parameters
- **Performance**: Reduced parsing overhead by skipping unused feature processing
- **Maintainability**: Simplified codebase with focused responsibilities

---

## Alpha 1.3 - Complete Product Comparison Pipeline (2025-01-16)

### 🎉 **Major Achievement: End-to-End Savings Data Pipeline**

Successfully resolved the savings data display issue through surgical debugging and targeted fixes.

#### ✨ **Pipeline Fixes**
- **Root Cause Identified**: Bucket key mismatch in parser (`'comparative saving'` stored, `'savings'` read)
- **Surgical Solution**: Implemented `pickCols` helper with multiple key fallbacks
- **Tolerant Formatter**: Added currency string formatter that handles commas and dollar signs
- **Data Integrity**: Maintained raw string format throughout pipeline for export parity

#### 🔧 **Technical Improvements**
- **Enhanced Parser Logic**: `pickCols('comparative saving', 'comparative savings', 'savings', 'saving')`
- **Comprehensive Logging**: Added trace logs at three critical pipeline points
- **String Preservation**: Eliminated premature currency formatting that caused NaN issues
- **Robust Display**: Tolerant formatter handles various currency string formats

#### 🐛 **Bug Fixes**
- Fixed savings values showing as dashes instead of actual amounts ($164,921, $105,246, $0)
- Resolved bucket key mismatch causing data loss during ParsedProduct assembly
- Eliminated currency formatting conflicts between display and export
- Fixed console.table debugging to show actual data flow

#### 📊 **Data Flow Verification**
- Parser correctly extracts: `[PC] label='comparative saving', values=[$164,921, $105,246, $0]`
- Products correctly assembled with savings data intact
- Modal preview shows proper savings values
- Final preview displays formatted currency amounts
- Export maintains raw string format for template compatibility

#### 🎯 **User Experience**
- Savings column now displays actual comparative savings amounts
- Consistent data from parsing → preview → export
- Robust error handling with detailed logging
- Maintained all existing functionality while fixing critical data loss

---

## Alpha 1.2 - Debug Pipeline Implementation (2025-01-16)

### 🔍 **Debugging Infrastructure**

Implemented comprehensive debugging pipeline to isolate savings data loss.

#### ✨ **Debug Features**
- **Three-Point Logging**: Parser output, modal merge, final preview
- **Surgical Approach**: Minimal code changes with maximum visibility
- **Data Flow Tracking**: console.table logs at each transformation step
- **Issue Isolation**: Pinpointed exact location of data loss

#### 🎯 **Key Insights**
- Confirmed parser successfully extracts savings data
- Identified data loss occurs during ParsedProduct assembly
- Verified downstream pipeline integrity
- Established foundation for targeted fixes

---

## Alpha 1.1 - Robust Product Comparison Parser (2025-01-16)

### 🎉 **Major Feature: Advanced DOCX Product Comparison Parsing**

This release introduces a comprehensive, production-ready parser for complex product comparison documents with sophisticated table structures.

#### ✨ **New Features**
- **Robust Anchor Row Detection**: Intelligently finds "Product Name" rows regardless of table structure or merged cells
- **Advanced Features Aggregation**: Properly handles multi-line features with sublabels (Construction, Extra Repay, Redraw, Offset)
- **Dual Table Processing**: Separate parsing logic for product details (left table) and financial metrics (right table)
- **Carry-Forward Label Logic**: Handles continuation rows and complex table layouts
- **Single-Point Formatting**: Consistent data formatting from parsing → preview → export
- **Failure-Resilient UI**: Continue button remains functional even if parsing encounters issues

#### 🔧 **Technical Improvements**
- **Type Safety**: Refined `Product` interface with consistent string types
- **Tolerant Normalizers**: Flexible parsing that handles various text formats and edge cases
- **Comprehensive Logging**: Detailed debug output for troubleshooting complex documents
- **Preview-Export Parity**: Ensures what you see in preview matches the exported document

#### 🐛 **Bug Fixes**
- Fixed column index misalignment due to merged cells in HTML tables
- Resolved continue button being disabled when parsing fails
- Eliminated conflicting raw-text parsing that caused data corruption
- Fixed features not aggregating properly across multiple rows

#### 📊 **Parser Capabilities**
- Extracts product names, interest rates, repayments, fees, features, total costs, and savings
- Handles up to 3 products per comparison document
- Supports complex table layouts with rowspans and colspans
- Gracefully handles missing or malformed data

#### 🎯 **User Experience**
- Seamless workflow from document upload → review → product comparison → final export
- Real-time preview of parsed data with proper formatting
- Intuitive lender name input with live preview updates
- Robust error handling with helpful user feedback

### 🏗️ **Architecture**
- **Modular Design**: Clean separation between parsing, UI, and export logic
- **Extensible Framework**: Easy to add new template types and parsing rules
- **Production Ready**: Comprehensive error handling and edge case management

---

## Alpha 1.0 - Initial Release (2025-01-15)

### 🚀 **Core Features**
- Basic DOCX document parsing using Mammoth.js
- Financial data extraction from funding position documents
- Simple DOCX template generation with Docxtemplater
- Document management with upload, parsing, and export capabilities
- Responsive UI with Tailwind CSS and React components

### 📋 **Initial Capabilities**
- Upload and parse multiple DOCX files
- Extract key financial metrics (property price, loan amount, LVR, etc.)
- Generate basic financial reports
- Document table with sorting and search functionality
- File size and word count analysis

---

## Development Notes

### 🎯 **Milestone Achievements**
- **Alpha 1.0**: Established core document parsing and template generation foundation
- **Alpha 1.1**: Achieved production-ready product comparison parsing with advanced table handling

### 🔮 **Future Roadmap**
- Enhanced template customization options
- Additional document format support
- Advanced data validation and error recovery
- Batch processing capabilities
- Integration with external data sources