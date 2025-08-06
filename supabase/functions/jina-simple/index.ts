// Edge Function: jina-simple
// Versão simplificada do jina-embeddings sem tracking

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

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
    console.log('🔥 [JINA-SIMPLE] Iniciando função simplificada');

    const body = await req.json();
    console.log('📥 [JINA-SIMPLE] Dados recebidos:', { hasInput: !!body.input });

    if (!body.input) {
      throw new Error('Campo "input" é obrigatório');
    }

    // Buscar API key da base de dados
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error('Supabase não configurado');
    }

    const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2');
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    const { data: apiKeyData, error: apiKeyError } = await supabase
      .from('api_keys_config')
      .select('api_key')
      .eq('servico', 'jina')
      .eq('ativo', true)
      .single();

    if (apiKeyError || !apiKeyData) {
      console.error('❌ [JINA-SIMPLE] Erro ao buscar API key:', apiKeyError);
      throw new Error('API key do Jina não encontrada na base de dados');
    }

    const JINA_API_KEY = apiKeyData.api_key;
    console.log('🔑 [JINA-SIMPLE] API Key encontrada na base:', !!JINA_API_KEY);

    const inputArray = Array.isArray(body.input) ? body.input : [body.input];
    console.log('📝 [JINA-SIMPLE] Processando textos:', inputArray.length);

    // Chamar API do Jina
    console.log('📡 [JINA-SIMPLE] Chamando API Jina com modelo jina-embeddings-v3');
    
    const requestBody = {
      model: 'jina-embeddings-v3',
      input: inputArray,
      task: 'retrieval.passage',
      dimensions: 1024
    };
    
    console.log('📤 [JINA-SIMPLE] Request body:', JSON.stringify(requestBody, null, 2));
    
    const response = await fetch('https://api.jina.ai/v1/embeddings', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${JINA_API_KEY}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(requestBody)
    });

    console.log('📡 [JINA-SIMPLE] Resposta da API Jina:', {
      status: response.status,
      statusText: response.statusText,
      headers: Object.fromEntries(response.headers.entries())
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error('❌ [JINA-SIMPLE] Erro da API Jina:', errorData);
      throw new Error(`Jina API error: ${response.status} - ${errorData}`);
    }

    const result = await response.json();
    console.log('✅ [JINA-SIMPLE] Embeddings gerados:', result.data?.length || 0);

    return new Response(
      JSON.stringify({
        data: result.data,
        usage: result.usage
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('❌ [JINA-SIMPLE] Erro:', error);
    return new Response(
      JSON.stringify({
        error: error.message,
        stack: error.stack
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});