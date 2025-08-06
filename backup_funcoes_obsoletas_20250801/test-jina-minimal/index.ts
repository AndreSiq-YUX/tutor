// Edge Function: test-jina-minimal
// Teste mínimo da API Jina integrada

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
    console.log('🧪 [TEST-JINA-MINIMAL] Iniciando teste mínimo');

    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    // Buscar API key
    console.log('🔑 [TEST-JINA-MINIMAL] Buscando API key...');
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
    console.log('✅ [TEST-JINA-MINIMAL] API key encontrada');

    // Chamar API Jina diretamente
    console.log('📡 [TEST-JINA-MINIMAL] Chamando API Jina...');
    
    const testText = "Este é um teste mínimo.";
    
    const response = await fetch('https://api.jina.ai/v1/embeddings', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${JINA_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'jina-embeddings-v3',
        input: [testText],
        dimensions: 1024
      })
    });

    console.log('📊 [TEST-JINA-MINIMAL] Status da resposta:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Jina API error: ${response.status} - ${errorText}`);
    }

    const result = await response.json();
    const embedding = result.data[0].embedding;

    console.log('✅ [TEST-JINA-MINIMAL] Embedding gerado:', embedding.length, 'dimensões');

    return new Response(
      JSON.stringify({
        success: true,
        message: 'API Jina integrada funcionou!',
        embedding_dimensions: embedding.length,
        first_values: embedding.slice(0, 5)
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('❌ [TEST-JINA-MINIMAL] Erro:', error);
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