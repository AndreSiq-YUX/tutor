// Edge Function: upload-text-only
// Upload ultra-simplificado apenas para texto puro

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
    console.log('🚀 [TEXT-ONLY] Iniciando upload texto puro');

    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error('Supabase credentials missing');
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    const requestData = await req.json();

    const { title, content, content_type, competencia } = requestData;

    // Validação ultra-simples
    if (!title || !content || !content_type) {
      throw new Error('Campos obrigatórios: title, content, content_type');
    }

    console.log(`📄 [TEXT-ONLY] Processando: ${title} (${content.length} chars)`);

    // Inserção direta - apenas campos essenciais
    const { data: documentData, error: documentError } = await supabase
      .from('rag_knowledge_base')
      .insert({
        titulo: title,
        texto: content,
        content_type: content_type,
        competencia: competencia || 'geral',
        uploaded_by: '9c53efb7-cbb6-4ada-a199-53e9b6a884a7',
        processing_status: 'pending',
        upload_date: new Date().toISOString(),
        access_count: 0,
        is_active: true
      })
      .select('id')
      .single();

    if (documentError) {
      console.error('❌ [TEXT-ONLY] Erro na inserção:', documentError);
      throw new Error(`Database error: ${documentError.message}`);
    }

    console.log(`✅ [TEXT-ONLY] Documento salvo: ${documentData.id}`);

    return new Response(
      JSON.stringify({
        success: true,
        document_id: documentData.id,
        message: 'Upload de texto puro funcionou!',
        status: 'pending'
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('❌ [TEXT-ONLY] Erro:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message,
        details: error.stack
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});