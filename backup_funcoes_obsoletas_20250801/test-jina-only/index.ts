// Edge Function: test-jina-only
// Teste isolado da função jina-embeddings

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    console.log('🧪 [TEST-JINA] Testando função jina-embeddings');

    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error('Variáveis de ambiente não configuradas');
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    // Teste simples com texto pequeno
    const testText = "Este é um teste simples para verificar se os embeddings funcionam.";
    
    console.log('📝 [TEST-JINA] Testando com texto:', testText);

    const embeddingResponse = await supabase.functions.invoke('jina-simple', {
      body: { 
        input: testText
      }
    });

    console.log('📥 [TEST-JINA] Resposta recebida:', {
      hasError: !!embeddingResponse.error,
      hasData: !!embeddingResponse.data,
      errorMessage: embeddingResponse.error?.message
    });

    if (embeddingResponse.error) {
      console.error('❌ [TEST-JINA] Erro na função jina-embeddings:', embeddingResponse.error);
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Erro na função jina-embeddings',
          details: embeddingResponse.error
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!embeddingResponse.data) {
      console.error('❌ [TEST-JINA] Resposta sem dados');
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Resposta sem dados da função jina-embeddings',
          response: embeddingResponse
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('✅ [TEST-JINA] Função jina-embeddings funcionou!');
    console.log('📊 [TEST-JINA] Estrutura da resposta:', Object.keys(embeddingResponse.data));

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Função jina-embeddings funcionou!',
        response_structure: Object.keys(embeddingResponse.data),
        has_data_array: !!embeddingResponse.data.data,
        data_length: embeddingResponse.data.data?.length || 0
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('❌ [TEST-JINA] Erro geral:', error);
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