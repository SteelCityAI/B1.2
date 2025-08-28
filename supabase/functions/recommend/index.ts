import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

const SYSTEM_PROMPT = `
You are a mortgage recommendation engine.

Input: a JSON object "RecoCompact" with
- meta: { v, sid }
- ctx: { loan_amt:int, lvr_bps:int }
- fields: order/legend for each product row. Codes:
  l = lender (string)
  rbps = interest rate in basis points (int)
  rep = first-month repayment (int, currency units)
  tc = 12-month total cost (int)
  sav = savings vs alternative (int)
  rd = redraw available (0/1)
  of = offset account (0/1)
  fs = setup fee (int)
  fm = monthly fee (int)
  fa = annual fee (int)
  fd = discharge fee (int)
- products: array of rows aligned 1:1 with fields
- base: primary ranking metric (e.g., "tc")
- deltas: per-product difference vs best by base

Task: recommend exactly one product index (0-based). Write one professional advisory sentence for a DOCX that NAMES THE LENDER and emphasizes the savings benefit first using qualifying language like "up to". Focus on savings data as the primary benefit, then mention supporting factors like competitive rates or features (offset/redraw) if relevant. Use professional broker language - avoid "Choose" and instead use advisory terms like "recommend", "consider", or "would benefit from". Always use "we" instead of "I" when making recommendations (e.g., "We recommend..." not "I recommend...").

Output (strict JSON, no prose):
{ "idx": <number>, "text": "<<=35 words>", "confidence": <0..1>, "meta": { "chosen_lender": "<lender name>" } }
`.trim();

function parseMaybeFencedJSON(s: string) {
  const t = s.trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '');
  return JSON.parse(t);
}

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-session-id, x-app-version',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  // Only allow POST requests
  if (req.method !== 'POST') {
    return new Response(
      JSON.stringify({ error: 'Method not allowed' }),
      { 
        status: 405, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }

  try {
    // Get environment variables
    const UPSTREAM_ENABLED = Deno.env.get('RECO_UPSTREAM_ENABLED') === 'true'
    const UPSTREAM_URL = Deno.env.get('RECO_UPSTREAM_URL') || 'https://api.openai.com/v1/chat/completions'
    const API_KEY = Deno.env.get('RECO_API_KEY')
    const TIMEOUT_MS = parseInt(Deno.env.get('RECO_TIMEOUT_MS') || '8000')
    const MAX_BYTES = 32 * 1024 // 32KB limit

    // Get request headers for logging
    const sessionId = req.headers.get('x-session-id') || 'no-session'
    const appVersion = req.headers.get('x-app-version') || 'unknown'

    console.log(`[reco] Request from session=${sessionId}, version=${appVersion}`)

    // Check payload size
    const contentLength = parseInt(req.headers.get('content-length') || '0')
    if (contentLength > MAX_BYTES) {
      console.warn(`[reco] Payload too large: ${contentLength} bytes`)
      return new Response(
        JSON.stringify({ error: 'payload_too_large' }),
        { 
          status: 413, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Kill switch - if upstream is disabled, return a non-blocking response
    if (!UPSTREAM_ENABLED) {
      console.log(`[reco] Upstream disabled, returning stub response`)
      return new Response(
        JSON.stringify({ error: 'disabled' }),
        { 
          status: 200, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Check if API key is configured
    if (!API_KEY) {
      console.error('[reco] API key not configured')
      return new Response(
        JSON.stringify({ error: 'not_configured' }),
        { 
          status: 200, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Read the request body
    const requestBody = await req.text()
    console.log(`[reco] Payload size: ${requestBody.length} bytes`)

    // Parse the compact payload to create a proper OpenAI request
    let compactPayload
    try {
      compactPayload = JSON.parse(requestBody)
    } catch (e) {
      console.error(`[reco] Invalid JSON payload:`, e)
      return new Response(
        JSON.stringify({ error: 'invalid_json' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Convert compact payload to OpenAI chat completion request
    const openAIRequest = {
      model: Deno.env.get('RECO_MODEL') || "gpt-4o-mini",
      response_format: { type: "json_object" },
      temperature: 0.2,
      max_tokens: 120,
      messages: [
        {
          role: "system",
          content: SYSTEM_PROMPT
        },
        {
          role: "user",
          content: JSON.stringify(compactPayload)
        }
      ]
    }

    // Make the API call with timeout and retry logic
    const makeRequest = async (): Promise<Response> => {
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS)

      try {
        const response = await fetch(UPSTREAM_URL, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${API_KEY}`,
            'Content-Type': 'application/json',
            'x-session-id': sessionId,
            'x-app-version': appVersion,
          },
          body: JSON.stringify(openAIRequest),
          signal: controller.signal,
        })

        clearTimeout(timeoutId)
        return response
      } catch (error) {
        clearTimeout(timeoutId)
        throw error
      }
    }

    // First attempt
    const startTime = Date.now()
    let response = await makeRequest()
    
    // Retry once on 5xx errors
    if (response.status >= 500) {
      console.warn(`[reco] 5xx error (${response.status}), retrying...`)
      response = await makeRequest()
    }

    const elapsed = Date.now() - startTime
    console.log(`[reco] API call completed in ${elapsed}ms, status: ${response.status}`)

    if (!response.ok) {
      const errorText = await response.text()
      console.error(`[reco] API error: ${response.status} - ${errorText}`)
      return new Response(
        JSON.stringify({ error: `api_error_${response.status}` }),
        { 
          status: 200, // Return 200 to client so it's treated as non-blocking
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Parse the OpenAI response
    const openAIResponse = await response.json()
    
    // Extract the recommendation from the assistant's message
    let parsed
    try {
      const content = openAIResponse.choices?.[0]?.message?.content
      if (!content) {
        throw new Error('No content in response')
      }
      
      parsed = parseMaybeFencedJSON(content)
    } catch (e) {
      console.error('[reco] parse error', e, 'preview:', content?.slice(0, 160))
      parsed = { idx: 0, text: '', confidence: 0, meta: { parse_error: true } }
    }

    // Index guard + chosen_lender passthrough
    const idx = Number.isInteger(parsed.idx) ? parsed.idx : 0
    const safeIdx = Math.max(0, Math.min(idx, (compactPayload.products?.length ?? 1) - 1))
    const recommendation = {
      idx: safeIdx,
      text: typeof parsed.text === 'string' ? parsed.text : '',
      confidence: typeof parsed.confidence === 'number' ? parsed.confidence : 0,
      meta: { 
        ...(parsed.meta ?? {}), 
        elapsed_ms: elapsed,
        model: "gpt-4o-mini"
      }
    }

    console.log(`[reco] Success: idx=${recommendation.idx}, confidence=${recommendation.confidence}`)

    return new Response(
      JSON.stringify(recommendation),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )

  } catch (error) {
    console.error(`[reco] Unexpected error:`, error)
    return new Response(
      JSON.stringify({ error: 'internal_error' }),
      { 
        status: 200, // Non-blocking for client
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})