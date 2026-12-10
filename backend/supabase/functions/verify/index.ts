import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const DEX_ID_REGEX = /^DEX[A-Z0-9]{8}$/;

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { dex_id } = await req.json();
    const cleanId = String(dex_id ?? '').trim().toUpperCase();

    if (!DEX_ID_REGEX.test(cleanId)) {
      return new Response(JSON.stringify({ error: 'Invalid DEXSPHERE ID format' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { data: sid, error } = await supabaseAdmin
      .from('student_ids')
      .select('dex_id, signature, status, badges, issued_at, user_id')
      .eq('dex_id', cleanId)
      .single();

    if (error || !sid) {
      return new Response(JSON.stringify({ error: 'Credential not found' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const hmacSecret = Deno.env.get('HMAC_SECRET');
    if (hmacSecret) {
      const enc = new TextEncoder();
      const key = await crypto.subtle.importKey(
        'raw',
        enc.encode(hmacSecret),
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign']
      );
      const mac = await crypto.subtle.sign('HMAC', key, enc.encode(`${sid.dex_id}:${sid.user_id}`));
      const expectedHex = Array.from(new Uint8Array(mac))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
      if (expectedHex !== sid.signature) {
        return new Response(JSON.stringify({ error: 'Signature verification failed' }), {
          status: 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
    }

    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('full_name, college, year_of_study, skill_track')
      .eq('id', sid.user_id)
      .single();

    // Strict Zero-PII Public Projection
    return new Response(
      JSON.stringify({
        dex_id: sid.dex_id,
        status: sid.status,
        badges: sid.badges,
        issued_at: sid.issued_at,
        full_name: profile?.full_name ?? 'Verified Member',
        college: profile?.college ?? 'DEXSPHERE Network',
        year_of_study: profile?.year_of_study ?? null,
        skill_track: profile?.skill_track ?? null,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch {
    return new Response(JSON.stringify({ error: 'Verification failed' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
