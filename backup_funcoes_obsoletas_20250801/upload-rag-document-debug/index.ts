// Edge Function: upload-rag-document-debug
// Versão de debug para identificar onde está falhando

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Credentials': 'true',
  'Access-Control-Max-Age': '86400'
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    console.log('🚀 [DEBUG] Iniciando função upload-rag-document-debug');

    // 1. Verificar variáveis de ambiente
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    console.log('🔑 [DEBUG] Variáveis de ambiente:', {
      hasUrl: !!SUPABASE_URL,
      hasKey: !!SUPABASE_SERVICE_ROLE_KEY
    });

    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error('Supabase URL or Service Role Key not set');
    }

    // 2. Criar cliente Supabase
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    console.log('✅ [DEBUG] Cliente Supabase criado');

    // 3. Ler dados da requisição
    let requestData;
    try {
      requestData = await req.json();
      console.log('📥 [DEBUG] Dados recebidos:', {
        hasTitle: !!requestData.title,
        hasContent: !!requestData.content,
        hasContentType: !!requestData.content_type,
        contentLength: requestData.content?.length || 0
      });
    } catch (error) {
      console.error('❌ [DEBUG] Erro ao ler JSON:', error);
      throw new Error('Erro ao ler dados da requisição');
    }

    // 4. Validar dados básicos
    const { title, content, content_type } = requestData;

    if (!title || !content || !content_type) {
      console.error('❌ [DEBUG] Campos obrigatórios faltando:', { title: !!title, content: !!content, content_type: !!content_type });
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: 'Campos obrigatórios: title, content, content_type',
          debug: { title: !!title, content: !!content, content_type: !!content_type }
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('✅ [DEBUG] Validação básica passou');

    // 5. Testar inserção simples na rag_knowledge_base
    try {
      console.log('🧪 [DEBUG] Testando inserção simples...');
      
      const { data: testInsert, error: testError } = await supabase
        .from('rag_knowledge_base')
        .insert({
          titulo: title,
          texto: content.substring(0, 500), // Limitar para teste
          content_type: content_type,
          competencia: 'geral',
          uploaded_by: '9c53efb7-cbb6-4ada-a199-53e9b6a884a7',
          processing_status: 'active',
          upload_date: new Date().toISOString(),
          access_count: 0,
          is_active: true
        })
        .select('id')
        .single();

      if (testError) {
        console.error('❌ [DEBUG] Erro na inserção:', testError);
        throw new Error(`Erro ao inserir na base: ${testError.message}`);
      }

      console.log('✅ [DEBUG] Inserção simples funcionou, ID:', testInsert.id);

      return new Response(
        JSON.stringify({
          success: true,
          debug: true,
          message: 'Teste de inserção simples funcionou',
          document_id: testInsert.id,
          steps_completed: [
            'Variáveis de ambiente OK',
            'Cliente Supabase OK', 
            'Leitura de dados OK',
            'Validação básica OK',
            'Inserção na base OK'
          ]
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );

    } catch (insertError) {
      console.error('❌ [DEBUG] Erro na inserção:', insertError);
      return new Response(
        JSON.stringify({
          success: false,
          debug: true,
          error: insertError.message,
          step_failed: 'Inserção na base de dados'
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

  } catch (error) {
    console.error('❌ [DEBUG] Erro geral:', error);
    return new Response(
      JSON.stringify({
        success: false,
        debug: true,
        error: error.message || 'Erro interno',
        stack: error.stack
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});