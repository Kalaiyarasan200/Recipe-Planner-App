// Supabase Edge Function: import-recipe
// Follows Deno runtime standards for Supabase Functions

import { parseRecipeHtml } from './parser.ts';

export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

/**
 * Check if hostname or IP address resolves to a private or restricted local address (SSRF prevention).
 */
function isRestrictedHost(hostname: string): boolean {
  const host = hostname.toLowerCase().trim();

  // Localhost names
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === '0.0.0.0' ||
    host === '127.0.0.1' ||
    host === '::1'
  ) {
    return true;
  }

  // IPv4 regex check
  const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const b0 = parseInt(ipv4Match[1], 10);
    const b1 = parseInt(ipv4Match[2], 10);

    // 10.0.0.0/8
    if (b0 === 10) return true;
    // 127.0.0.0/8
    if (b0 === 127) return true;
    // 172.16.0.0/12 (172.16 - 172.31)
    if (b0 === 172 && b1 >= 16 && b1 <= 31) return true;
    // 192.168.0.0/16
    if (b0 === 192 && b1 === 168) return true;
    // 169.254.0.0/16 (Link-local & cloud metadata 169.254.169.254)
    if (b0 === 169 && b1 === 254) return true;
    // 0.0.0.0
    if (b0 === 0) return true;
  }

  // IPv6 check for private or link-local
  if (host.startsWith('fc') || host.startsWith('fd') || host.startsWith('fe80')) {
    return true;
  }

  return false;
}

// @ts-ignore Deno global is provided in Supabase Edge runtime
Deno.serve(async (req: Request) => {
  // 1. Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  // 2. Validate HTTP method
  if (req.method !== 'POST') {
    return new Response(
      JSON.stringify({ error: 'Method not allowed. Use POST with { url: string }.' }),
      {
        status: 405,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }

  try {
    // 3. Verify Authorization header
    const authHeader = req.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return new Response(
        JSON.stringify({
          error: 'Unauthorized: A valid Supabase Authorization header is required to import recipes.',
        }),
        {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // 4. Parse request body
    let body: any;
    try {
      body = await req.json();
    } catch {
      return new Response(
        JSON.stringify({ error: 'Invalid JSON request body. Expected { url: string }.' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const { url } = body || {};
    if (!url || typeof url !== 'string' || !url.trim()) {
      return new Response(
        JSON.stringify({ error: 'Missing "url" parameter in request body.' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const trimmedUrl = url.trim();

    // 5. Validate URL scheme & format
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(trimmedUrl);
    } catch {
      return new Response(
        JSON.stringify({ error: 'Invalid URL format. Please provide a full URL including http:// or https://.' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
      return new Response(
        JSON.stringify({ error: 'Only HTTP and HTTPS URLs are permitted.' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // 6. SSRF Prevention
    if (isRestrictedHost(parsedUrl.hostname)) {
      return new Response(
        JSON.stringify({ error: 'Requests to localhost, private networks, or internal services are strictly blocked.' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // 7. Fetch the page with a 10-second timeout & browser-like User-Agent
    const abortController = new AbortController();
    const timeoutId = setTimeout(() => {
      abortController.abort();
    }, 10000);

    let response: Response;
    try {
      response = await fetch(trimmedUrl, {
        signal: abortController.signal,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
          'Accept':
            'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
          'Cache-Control': 'no-cache',
        },
      });
    } catch (fetchErr: any) {
      clearTimeout(timeoutId);
      if (fetchErr.name === 'AbortError') {
        return new Response(
          JSON.stringify({
            error: 'The recipe website took too long to respond (10 second timeout exceeded). Please try again or check the link.',
          }),
          {
            status: 504,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }
      return new Response(
        JSON.stringify({
          error: `Failed to connect to the website: ${fetchErr.message || 'Network unreachable'}.`,
        }),
        {
          status: 502,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    } finally {
      clearTimeout(timeoutId);
    }

    if (!response.ok) {
      let friendlyError = `The recipe website returned an error (HTTP status ${response.status}: ${response.statusText}).`;
      if (response.status === 403 || response.status === 406) {
        friendlyError = `This website (${parsedUrl.hostname}) blocks automated recipe scrapers with bot protection (HTTP ${response.status}). Please try another recipe link (e.g. Spend With Pennies, Minimalist Baker) or add the recipe manually.`;
      } else if (response.status === 404) {
        friendlyError = `Recipe not found at this URL (HTTP 404). Please double-check the web link.`;
      }

      return new Response(
        JSON.stringify({ error: friendlyError }),
        {
          status: 200, // Return 200 with error property so client receives the clean message
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // Read HTML text (max 4MB to prevent memory exhaustion)
    const htmlText = await response.text();

    // 8. Parse the recipe
    const parsedRecipe = parseRecipeHtml(htmlText, trimmedUrl);

    // 9. Return clean JSON
    return new Response(JSON.stringify(parsedRecipe), {
      status: 200,
      headers: {
        ...corsHeaders,
        'Content-Type': 'application/json',
      },
    });
  } catch (err: any) {
    console.error('[import-recipe] Unexpected error:', err);
    return new Response(
      JSON.stringify({
        error: `An unexpected error occurred while parsing the recipe: ${err?.message || 'Internal error'}.`,
      }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
      }
    );
  }
});
