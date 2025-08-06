// Edge Function: test-jina-direct
// Teste direto da API Jina sem dependências

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    console.log('🧪 [TEST-JINA-DIRECT] Iniciando teste direto da API Jina');

    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    // Buscar API key
    const { data: apiKeyData, error: apiKeyError } = await supabase
      .from('api_keys_config')
      .select('api_key')
      .eq('servico', 'jina')
      .eq('ativo', true)
      .single();

    if (apiKeyError || !apiKeyData) {
      throw new Error(`API key não encontrada: ${apiKeyError?.message}`);
    }

    const JINA_API_KEY = apiKeyData.api_key;
    console.log('🔑 [TEST-JINA-DIRECT] API Key encontrada:', JINA_API_KEY.substring(0, 20) + '...');

    // Teste com texto simples
    const testText = "Este é um teste simples.";
    
    console.log('📤 [TEST-JINA-DIRECT] Enviando para Jina API...');

    const response = await fetch('https://api.jina.ai/v1/embeddings', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${JINA_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'jina-embeddings-v3',
        input: [testText]
      })
    });

    console.log('📡 [TEST-JINA-DIRECT] Status da resposta:', response.status);

    const responseText = await response.text();
    console.log('📄 [TEST-JINA-DIRECT] Resposta completa:', responseText);

    if (!response.ok) {
      return new Response(
        JSON.stringify({
          success: false,
          error: `Jina API error: ${response.status}`,
          response_body: responseText,
          api_key_preview: JINA_API_KEY.substring(0, 20) + '...'
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const result = JSON.parse(responseText);

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Jina API funcionou!',
        embeddings_count: result.data?.length || 0,
        embedding_dimensions: result.data?.[0]?.embedding?.length || 0
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('❌ [TEST-JINA-DIRECT] Erro:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message,
        stack: error.stack
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});