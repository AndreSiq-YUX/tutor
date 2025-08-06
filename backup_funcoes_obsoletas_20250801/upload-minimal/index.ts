// Edge Function: upload-minimal
// Versão mínima - apenas salva o documento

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
    console.log('🔥 [MINIMAL] Iniciando upload mínimo');

    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error('Variáveis de ambiente não configuradas');
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    
    let requestData;
    try {
      requestData = await req.json();
      console.log('✅ [MINIMAL] JSON lido com sucesso');
    } catch (jsonError) {
      console.error('❌ [MINIMAL] Erro ao ler JSON:', jsonError);
      throw new Error(`Erro ao ler JSON: ${jsonError.message}`);
    }

    console.log('📥 [MINIMAL] Dados recebidos:', {
      hasTitle: !!requestData.title,
      hasContent: !!requestData.content,
      hasContentType: !!requestData.content_type,
      contentLength: requestData.content?.length || 0,
      title: requestData.title,
      content_type: requestData.content_type,
      tags: requestData.tags,
      competencia: requestData.competencia,
      metadata: requestData.metadata
    });

    const { title, content, content_type } = requestData;

    if (!title || !content || !content_type) {
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: 'Campos obrigatórios: title, content, content_type' 
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (content.trim().length < 50) {
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: `Conteúdo muito pequeno: ${content.trim().length} caracteres` 
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('✅ [MINIMAL] Validação passou, inserindo documento...');
    console.log('📝 [MINIMAL] Dados para inserção:', {
      titulo: title,
      texto: content.substring(0, 100) + '...',
      content_type: content_type,
      uploaded_by: '9c53efb7-cbb6-4ada-a199-53e9b6a884a7'
    });

    // Inserção direta - apenas o essencial
    const { data: documentData, error: documentError } = await supabase
      .from('rag_knowledge_base')
      .insert({
        titulo: title,
        texto: content,
        content_type: content_type,
        uploaded_by: '9c53efb7-cbb6-4ada-a199-53e9b6a884a7',
        processing_status: 'active',
        upload_date: new Date().toISOString(),
        access_count: 0,
        is_active: true
      })
      .select('id')
      .single();

    if (documentError) {
      console.error('❌ [MINIMAL] Erro na inserção:', documentError);
      return new Response(
        JSON.stringify({
          success: false,
          error: documentError.message,
          code: documentError.code,
          details: documentError.details
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('✅ [MINIMAL] Documento inserido:', documentData.id);

    return new Response(
      JSON.stringify({
        success: true,
        document_id: documentData.id,
        message: 'Upload mínimo funcionou!'
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('❌ [MINIMAL] Erro geral:', error);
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