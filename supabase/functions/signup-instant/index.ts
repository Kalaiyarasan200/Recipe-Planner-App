// Supabase Edge Function: signup-instant
// Creates and auto-confirms new accounts via Admin API when email confirmation SMTP
// hits Supabase's built-in 2-emails/hour rate limit.

// @ts-ignore Deno URL import resolved in Supabase Edge runtime
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

// @ts-ignore Deno global is provided in Supabase Edge runtime
Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  try {
    const payload = await req.json();
    const email = typeof payload?.email === 'string' ? payload.email.trim().toLowerCase() : '';
    const password = typeof payload?.password === 'string' ? payload.password : '';
    const name = typeof payload?.name === 'string' ? payload.name.trim() : '';

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return jsonResponse({ error: 'Please enter a valid email address.' }, 400);
    }

    if (password.length < 6) {
      return jsonResponse({ error: 'Password must be at least 6 characters long.' }, 400);
    }

    // @ts-ignore Deno env
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    // @ts-ignore Deno env
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';

    if (!supabaseUrl || !serviceRoleKey) {
      return jsonResponse({ error: 'Server auth configuration unavailable.' }, 500);
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data, error } = await adminClient.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: name || email.split('@')[0],
        name: name || email.split('@')[0],
      },
    });

    if (error) {
      const msg = error.message.toLowerCase();
      if (msg.includes('already') || msg.includes('exists') || msg.includes('registered')) {
        return jsonResponse(
          { error: 'An account with this email address already exists. Please log in instead.' },
          409
        );
      }
      return jsonResponse({ error: error.message }, 400);
    }

    return jsonResponse({ success: true, userId: data.user?.id }, 200);
  } catch (err: any) {
    return jsonResponse({ error: err?.message || 'Unable to register account.' }, 500);
  }
});
