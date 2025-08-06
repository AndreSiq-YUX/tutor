// Edge Function: upload-rag-simple
// Versão simplificada sem embeddings para funcionar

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

  const startTime = Date.now();

  try {
    console.log('🚀 [SIMPLE] Iniciando upload simplificado');

    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error('Supabase URL or Service Role Key not set');
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    const requestData = await req.json();

    // Validação básica
    const { title, content, content_type, competencia, tags = [], metadata } = requestData;

    if (!title || !content || !content_type) {
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: 'Campos obrigatórios: title, content, content_type' 
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validações de conteúdo
    if (content.trim().length < 50) {
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: `Conteúdo muito pequeno. Encontrados ${content.trim().length} caracteres, mínimo 50 caracteres.` 
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`📄 [SIMPLE] Processando: ${title} (${content.length} chars)`);

    // Registrar processamento
    const { data: processingRecord, error: processingError } = await supabase
      .from('rag_file_processing')
      .insert({
        file_name: metadata?.original_filename || title,
        file_path: `simple/${Date.now()}-${title.replace(/[^a-zA-Z0-9]/g, '_')}`,
        file_size: metadata?.file_size || content.length,
        mime_type: metadata?.mime_type || 'text/plain',
        uploaded_by: '9c53efb7-cbb6-4ada-a199-53e9b6a884a7',
        status: 'processing',
        started_at: new Date().toISOString(),
        content_type,
        competencia: competencia || 'geral',
        tags: tags || []
      })
      .select('id')
      .single();

    if (processingError) {
      console.error('❌ [SIMPLE] Erro no processamento:', processingError);
      throw new Error(`Erro ao registrar processamento: ${processingError.message}`);
    }

    console.log('✅ [SIMPLE] Processamento registrado:', processingRecord.id);

    // Inserir documento SEM embedding (temporariamente)
    const { data: documentData, error: documentError } = await supabase
      .from('rag_knowledge_base')
      .insert({
        titulo: title,
        texto: content,
        content_type,
        competencia: competencia || 'geral',
        tags: tags || [],
        // embedding: null, // Sem embedding por enquanto
        uploaded_by: '9c53efb7-cbb6-4ada-a199-53e9b6a884a7',
        processing_status: 'active',
        upload_date: new Date().toISOString(),
        access_count: 0,
        quality_score: calculateQualityScore(content),
        file_size: metadata?.file_size || content.length,
        is_active: true
      })
      .select('id')
      .single();

    if (documentError) {
      console.error('❌ [SIMPLE] Erro na inserção:', documentError);
      
      // Atualizar status para falha
      await supabase
        .from('rag_file_processing')
        .update({
          status: 'failed',
          error_details: { message: documentError.message },
          completed_at: new Date().toISOString()
        })
        .eq('id', processingRecord.id);

      throw new Error(`Erro ao salvar documento: ${documentError.message}`);
    }

    // Atualizar status para sucesso
    const processingTime = Date.now() - startTime;
    await supabase
      .from('rag_file_processing')
      .update({
        status: 'completed',
        chunks_created: 1,
        processing_time_ms: processingTime,
        rag_document_ids: [documentData.id],
        completed_at: new Date().toISOString()
      })
      .eq('id', processingRecord.id);

    console.log(`✅ [SIMPLE] Documento salvo: ${documentData.id} em ${processingTime}ms`);

    return new Response(
      JSON.stringify({
        success: true,
        document_id: documentData.id,
        chunks_created: 1,
        processing_time_ms: processingTime,
        message: 'Documento processado com sucesso (sem embedding)'
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('❌ [SIMPLE] Erro geral:', error);
    
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message || 'Erro interno no processamento'
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

// Função simples para calcular qualidade
function calculateQualityScore(content: string): number {
  let score = 0.5;
  
  const length = content.length;
  if (length >= 200 && length <= 2000) {
    score += 0.2;
  } else if (length > 100 && length < 200) {
    score += 0.1;
  }
  
  const paragraphs = content.split(/\n\s*\n/).filter(p => p.trim().length > 0);
  if (paragraphs.length >= 2) score += 0.1;
  
  const words = content.toLowerCase().split(/\s+/).filter(w => w.length > 3);
  const uniqueWords = new Set(words);
  const vocabularyDiversity = uniqueWords.size / Math.max(words.length, 1);
  
  if (vocabularyDiversity > 0.7) score += 0.1;
  else if (vocabularyDiversity > 0.5) score += 0.05;
  
  return Math.max(0, Math.min(1, score));
}