# DOCX Template Creation Guide

## The Problem
Microsoft Word often splits template tags like `{{purchase_price}}` across multiple XML elements internally, even when they appear correct visually. This causes Docxtemplater to see "duplicate" tags.

## Solution: Create Template in Plain Text Editor

### Step 1: Create Base Content
1. Open a **plain text editor** (Notepad, TextEdit in plain text mode, VS Code, etc.)
2. Create the following content:

```
FUNDING POSITION REPORT

Target Property Price: {purchase_price}
Client Contributions: {client_contributions}
Estimated Loan Amount: {loan_amount}
Loan-to-Value Ratio: {lvr}
Estimated Costs: {estimated_costs}
Estimated Surplus/Shortfall: {surplus_or_gap}

PRODUCT COMPARISON

Product Name: {product_name_1} | {product_name_2} | {product_name_3}
Loan Amount: {loan_amount} | {loan_amount} | {loan_amount}
Interest Rate: {rate_1} | {rate_2} | {rate_3}
Repayments: {repayments_1} | {repayments_2} | {repayments_3}
Fees: {fees_1} | {fees_2} | {fees_3}
Features: {features_1} | {features_2} | {features_3}
Total Cost: {total_cost_1} | {total_cost_2} | {total_cost_3}
Savings: {savings_1} | {savings_2} | {savings_3}

RECOMMENDATION
{Insert_recommended_product_here}

DISCLAIMER
This report was generated on {Insert_Date}
```

### Step 2: Convert to DOCX
1. Copy the entire content from the text editor
2. Open Microsoft Word
3. Create a new blank document
4. **Paste as plain text** (use Paste Special > Unformatted Text)
5. Format the document as needed (fonts, spacing, etc.) but **DO NOT EDIT THE TEMPLATE TAGS**
6. Save as `Funding_Position_Export_template.docx`

### Step 3: Critical Rules
- **NEVER** manually type template tags directly in Word
- **NEVER** copy/paste template tags within Word
- **ALWAYS** paste the entire content as unformatted text first
- Only format the document AFTER pasting the plain text content

### Step 4: Verification
The template tags should remain as single, unbroken elements in Word's internal XML structure.