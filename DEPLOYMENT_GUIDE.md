# Supabase Edge Function Deployment Guide

## Prerequisites Setup

### 1. Install Supabase CLI
```bash
npm install -g supabase
```

### 2. Login to Supabase
```bash
supabase login
```

### 3. Initialize Supabase (if not done)
If you haven't connected to Supabase yet:
```bash
# Initialize Supabase in your project
supabase init

# Link to your remote project (replace with your project ref)
supabase link --project-ref YOUR_PROJECT_REF
```

## Quick Deployment Steps

### Deploy All Functions
```bash
# Deploy the recommendation function
supabase functions deploy recommend

# Deploy the BID generation function  
supabase functions deploy generate-bid-summary

# Deploy the save recommendation function
supabase functions deploy save-recommendation

# Or deploy all functions at once
supabase functions deploy
```

### Legacy Deploy (if you have an existing project reference)
```bash
# Link to your project (run once) - replace with your actual project ref
supabase link --project-ref YOUR_PROJECT_REF

# Deploy individual functions
supabase functions deploy recommend
supabase functions deploy generate-bid-summary
supabase functions deploy save-recommendation
```

## Environment Variables Setup

### Set in Supabase Dashboard
Go to: **Project Settings → Edge Functions → Environment Variables**

Add these variables:

#### Core API Configuration
```
RECO_UPSTREAM_ENABLED=true
RECO_API_KEY=your-openai-api-key-here
RECO_TIMEOUT_MS=8000
RECO_MODEL=gpt-4o-mini
```

#### BID Generation (can reuse RECO_ variables or use dedicated ones)
```
BID_UPSTREAM_ENABLED=true
BID_API_KEY=your-openai-api-key-here  
BID_TIMEOUT_MS=30000
BID_MODEL=gpt-4o-mini
```

#### Alternative: Use shared variables
If you want to use the same API key and settings for both features:
```
RECO_UPSTREAM_ENABLED=true
RECO_API_KEY=your-openai-api-key-here
RECO_TIMEOUT_MS=8000
RECO_MODEL=gpt-4o-mini

# BID will automatically fall back to RECO_ variables if BID_ are not set
```

### Set in Your Local .env File
Create a `.env` file in your project root:
```
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here

# Feature flags
VITE_RECO_ENABLED=true
VITE_BID_ENABLED=true
VITE_RECO_PAYLOAD_MODE=compact_best1
VITE_APP_VERSION=1.5.0
```

## Getting Your Supabase Credentials

1. Go to [supabase.com](https://supabase.com) and create a new project
2. Once created, go to **Project Settings → API**
3. Copy your:
   - **Project URL** (for `VITE_SUPABASE_URL`)
   - **anon/public key** (for `VITE_SUPABASE_ANON_KEY`)
   - **Project Reference ID** (for linking with CLI)

### Alternative: Manual Deployment via Dashboard

1. Go to your Supabase Dashboard → Edge Functions
2. Click "New Function"
3. Create these functions:
   - Name: `recommend` - Copy code from `supabase/functions/recommend/index.ts`
   - Name: `generate-bid-summary` - Copy code from `supabase/functions/generate-bid-summary/index.ts`
   - Name: `save-recommendation` - Copy code from `supabase/functions/save-recommendation/index.ts`
4. Deploy each function

### Test the Function

After deployment, test with:
```bash
# Test recommendation function
curl -X POST https://YOUR_PROJECT_REF.supabase.co/functions/v1/recommend \
  -H "Content-Type: application/json" \
  -d '{"test": true}'

# Test BID generation function  
curl -X POST https://YOUR_PROJECT_REF.supabase.co/functions/v1/generate-bid-summary \
  -H "Content-Type: application/json" \
  -d '{"test": true}'
```

Replace `YOUR_PROJECT_REF` with your actual project reference ID.

## Troubleshooting

### Common Issues

1. **"Project not linked"**: Run `supabase link --project-ref YOUR_PROJECT_REF`
2. **"Function not found"**: Make sure you deployed the functions successfully
3. **"API key not configured"**: Check environment variables in Supabase Dashboard
4. **"CORS errors"**: Functions include proper CORS headers, but check your project URL

### Check Function Logs
```bash
# View logs for a specific function
supabase functions logs recommend
supabase functions logs generate-bid-summary
```

## Verification

Once everything is deployed and configured:
1. Your application should show successful API calls instead of 404 errors
2. Recommendation generation should work in the final preview
3. BID generation should work during export
4. Check the browser console for any remaining errors

## Database Setup (if needed)

If you need to set up the recommendations table:
```sql
-- Run this in your Supabase SQL Editor
CREATE TABLE IF NOT EXISTS recommendations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  case_ref text,
  name text,
  price numeric,
  features jsonb,
  recommended boolean,
  offset_flag boolean,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE recommendations ENABLE ROW LEVEL SECURITY;

-- Add policies
CREATE POLICY "Users can manage their own recommendations" ON recommendations
  FOR ALL USING (auth.uid() = user_id);
```