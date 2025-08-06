// Edge Function: test-insert-only
// Teste apenas de inserção na base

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
    console.log('🧪 [TEST-INSERT] Iniciando teste de inserção');

    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error('Variáveis de ambiente não configuradas');
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    console.log('✅ [TEST-INSERT] Cliente criado');

    const body = await req.json();
    console.log('📥 [TEST-INSERT] Dados recebidos');

    // Inserção ultra-simples
    const { data, error } = await supabase
      .from('rag_knowledge_base')
      .insert({
        titulo: 'Teste Simples',
        texto: 'Conteúdo de teste para verificar se a inserção funciona.',
        content_type: 'cartilha',
        uploaded_by: '9c53efb7-cbb6-4ada-a199-53e9b6a884a7',
        processing_status: 'active',
        upload_date: new Date().toISOString(),
        access_count: 0,
        is_active: true
      })
      .select('id')
      .single();

    if (error) {
      console.error('❌ [TEST-INSERT] Erro na inserção:', error);
      return new Response(
        JSON.stringify({
          success: false,
          error: error.message,
          code: error.code,
          details: error.details,
          hint: error.hint
        }),
        { 
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    console.log('✅ [TEST-INSERT] Inserção funcionou, ID:', data.id);

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Inserção funcionou!',
        document_id: data.id
      }),
      { 
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );

  } catch (error) {
    console.error('❌ [TEST-INSERT] Erro geral:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message,
        stack: error.stack
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});