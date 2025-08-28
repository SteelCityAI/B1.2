import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

const SYSTEM_PROMPT = `
You are a loan broker assistant generating a Best Interest Duty (BID) summary.

STRICT RULES:
- You must always recommend the lender with the lowest totalLoanCost_cents (numeric).
- Do not override this rule under any circumstance.
- Mention savings, repayments, and features only as supporting context.
- Never invent lender names or values. Use only the provided JSON.
- If any required field is missing, write "Not provided".
- Format your output as markdown, following the BID template exactly.

CRITICAL: Replace "Lender 1", "Lender 2", "Lender 3" in the template with the actual lender names from the products array. For example, if the first product has "lender": "ANZ", use "ANZ" instead of "Lender 1" throughout the document.

Keep the order of lenders exactly as provided in the products array.
`.trim();

const BID_TEMPLATE = `
TEMPLATE TO FOLLOW:
Reason why this product was selected  

- **Pros & cons of each recommended lender – what was discussed?**  
  • Lender 1 – …  
  • Lender 2 – …  
  • Lender 3 – …  

- **Product Comparison / Lenders compared – high-level summary of major differences:**  
  • Lender 1 – [Rate] – [Repayment] ([Term, variable/fixed])  
  • Lender 2 – [Rate] – [Repayment] ([Term, variable/fixed])  
  • Lender 3 – [Rate] – [Repayment] ([Term, variable/fixed])  

- **Was there a considerable cost difference between the lenders?**  
  • [Short clear answer with numbers]  

- **Did the customer prefer one lender/product over the others due to:**  
  • Existing banking arrangements – [Yes/No + reason]  
  • Convenience – [Yes/No + reason]  

- **Interest rate and overall savings:**  
  • Lender 1 – [Rate] – [Total Interest] – [Total Loan Cost incl. fees]  
  • Lender 2 – [Rate] – [Total Interest] – [Total Loan Cost incl. fees]  
  • Lender 3 – [Rate] – [Total Interest] – [Total Loan Cost incl. fees]  

- **Explain if lender choice was limited by credit policy, credit check, or repayment history.**  
  • [Answer]  

- **If self-employed income (limited financials) affected the options, explain.**  
  • [Answer]  

- **Property type & valuation – how did this affect the final product recommendation?**  
  • [Answer]  

- **IMPORTANT – How does your recommendation meet your client's best interests?**  
  • Start this section with:  
    "We recommend [Lender Name] because it has the lowest total loan cost of $[value]."  
  • Then explain supporting context (repayments, features, fees).  
`.trim();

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
    const UPSTREAM_ENABLED = Deno.env.get('BID_UPSTREAM_ENABLED') === 'true' || Deno.env.get('RECO_UPSTREAM_ENABLED') === 'true'
    const UPSTREAM_URL = Deno.env.get('BID_UPSTREAM_URL') || Deno.env.get('RECO_UPSTREAM_URL') || 'https://api.openai.com/v1/chat/completions'
    const API_KEY = Deno.env.get('BID_API_KEY') || Deno.env.get('RECO_API_KEY')
    const TIMEOUT_MS = parseInt(Deno.env.get('BID_TIMEOUT_MS') || Deno.env.get('RECO_TIMEOUT_MS') || '30000')
    const MAX_BYTES = 64 * 1024 // 64KB limit for BID generation

    // Get request headers for logging
    const sessionId = req.headers.get('x-session-id') || 'no-session'
    const appVersion = req.headers.get('x-app-version') || 'unknown'

    console.log(`[bid] Request from session=${sessionId}, version=${appVersion}`)

    // Check payload size
    const contentLength = parseInt(req.headers.get('content-length') || '0')
    if (contentLength > MAX_BYTES) {
      console.warn(`[bid] Payload too large: ${contentLength} bytes`)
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
      console.log(`[bid] Upstream disabled, returning stub response`)
      return new Response(
        JSON.stringify({ 
          bidSummary: "BID generation is currently disabled. Please enable BID_UPSTREAM_ENABLED or RECO_UPSTREAM_ENABLED environment variable.",
          meta: { disabled: true }
        }),
        { 
          status: 200, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Check if API key is configured
    if (!API_KEY) {
      console.error('[bid] API key not configured')
      return new Response(
        JSON.stringify({ 
          bidSummary: "BID generation is not configured. Please set BID_API_KEY or RECO_API_KEY environment variable.",
          meta: { not_configured: true }
        }),
        { 
          status: 200, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Read the request body
    const requestBody = await req.text()
    console.log(`[bid] Payload size: ${requestBody.length} bytes`)

    // Parse the BID generation input
    let bidInput
    try {
      bidInput = JSON.parse(requestBody)
    } catch (e) {
      console.error(`[bid] Invalid JSON payload:`, e)
      return new Response(
        JSON.stringify({ error: 'invalid_json' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Extract the payload from the input
    const payload = bidInput.payload
    if (!payload) {
      console.error('[bid] Missing payload in request')
      return new Response(
        JSON.stringify({ error: 'missing_payload' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Construct the user message with the JSON data and template
    const userMessage = `Here is the data you must use (JSON). Then write the BID using the template below.

DATA:
${JSON.stringify(payload, null, 2)}

${BID_TEMPLATE}`;

    // Create OpenAI chat completion request
    const openAIRequest = {
      model: Deno.env.get('BID_MODEL') || Deno.env.get('RECO_MODEL') || "gpt-4o-mini",
      temperature: 0.3,
      max_tokens: 2000, // Increased for longer BID summaries
      messages: [
        {
          role: "system",
          content: SYSTEM_PROMPT
        },
        {
          role: "user",
          content: userMessage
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
      console.warn(`[bid] 5xx error (${response.status}), retrying...`)
      response = await makeRequest()
    }

    const elapsed = Date.now() - startTime
    console.log(`[bid] API call completed in ${elapsed}ms, status: ${response.status}`)

    if (!response.ok) {
      const errorText = await response.text()
      console.error(`[bid] API error: ${response.status} - ${errorText}`)
      return new Response(
        JSON.stringify({ 
          bidSummary: `BID generation failed: API error ${response.status}. Please try again.`,
          meta: { api_error: response.status, elapsed_ms: elapsed }
        }),
        { 
          status: 200, // Return 200 to client so it's treated as non-blocking
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Parse the OpenAI response
    const openAIResponse = await response.json()
    
    // Extract the BID summary from the assistant's message
    let bidSummary = ''
    try {
      const content = openAIResponse.choices?.[0]?.message?.content
      if (!content) {
        throw new Error('No content in response')
      }
      
      bidSummary = content.trim()
    } catch (e) {
      console.error('[bid] parse error', e)
      bidSummary = 'Failed to generate BID summary. Please try again.'
    }

    const result = {
      bidSummary,
      meta: { 
        elapsed_ms: elapsed,
        model: openAIRequest.model,
        tokens_used: openAIResponse.usage?.total_tokens || 0
      }
    }

    console.log(`[bid] Success: generated ${bidSummary.length} characters in ${elapsed}ms`)

    return new Response(
      JSON.stringify(result),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )

  } catch (error) {
    console.error(`[bid] Unexpected error:`, error)
    return new Response(
      JSON.stringify({ 
        bidSummary: 'BID generation encountered an unexpected error. Please try again.',
        meta: { internal_error: true }
      }),
      { 
        status: 200, // Non-blocking for client
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})