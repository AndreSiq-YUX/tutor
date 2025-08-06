// Edge Function: process-rag-embeddings
// Processa embeddings para documentos RAG em background

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-requested-with',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
};

interface ProcessEmbeddingsRequest {
  job_id?: string;
  document_id?: string;
  batch_size?: number;
  max_documents?: number;
}

interface ProcessEmbeddingsResponse {
  success: boolean;
  processed_count?: number;
  failed_count?: number;
  job_id?: string;
  message?: string;
  error?: string;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    console.log('⚙️ [PROCESS-RAG-EMBEDDINGS] Iniciando processamento de embeddings');

    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error('Supabase URL or Service Role Key not set');
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    const requestData: ProcessEmbeddingsRequest = await req.json();
    const { job_id, document_id, batch_size = 10, max_documents = 50 } = requestData;

    // Se documento específico foi fornecido, processar apenas ele
    if (document_id) {
      console.log(`🎯 [PROCESS-RAG-EMBEDDINGS] Processando documento específico: ${document_id}`);
      const result = await processSingleDocument(supabase, document_id);
      return new Response(
        JSON.stringify(result),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Se job específico foi fornecido, processar documentos desse job
    if (job_id) {
      console.log(`📋 [PROCESS-RAG-EMBEDDINGS] Processando job: ${job_id}`);
      const result = await processJobDocuments(supabase, job_id, batch_size);
      return new Response(
        JSON.stringify(result),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Processar documentos pendentes em lote
    console.log(`🔄 [PROCESS-RAG-EMBEDDINGS] Processando documentos pendentes (max: ${max_documents})`);
    const result = await processPendingDocuments(supabase, max_documents);
    
    return new Response(
      JSON.stringify(result),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('❌ [PROCESS-RAG-EMBEDDINGS] Erro geral:', error);
    
    const response: ProcessEmbeddingsResponse = {
      success: false,
      error: error.message || 'Erro interno no processamento'
    };

    return new Response(
      JSON.stringify(response),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

async function processSingleDocument(supabase: any, documentId: string) {
  let document: any = null;

  try {
    console.log(`📄 [PROCESS-RAG-EMBEDDINGS] Buscando documento: ${documentId}`);

    const { data, error: docError } = await supabase
      .from('rag_knowledge_base')
      .select('*')
      .eq('id', documentId)
      .eq('processing_status', 'pending')
      .single();

    document = data;

    if (docError || !document) {
      throw new Error(`Documento não encontrado ou já processado: ${documentId}`);
    }

    console.log(`🔍 [PROCESS-RAG-EMBEDDINGS] Gerando embedding para documento: ${document.title}`);

    await supabase
      .from('rag_knowledge_base')
      .update({ processing_status: 'processing' })
      .eq('id', documentId);

    const embeddingResult = await generateJinaEmbedding(supabase, document.content);
    
    if (!embeddingResult.success) {
      throw new Error(`Falha ao gerar embedding: ${embeddingResult.error}`);
    }

    const { error: updateError } = await supabase
      .from('rag_knowledge_base')
      .update({
        embedding: embeddingResult.embedding,
        processing_status: 'completed',
        embedding_model: 'jina-embeddings-v4',
        embedding_dimensions: 1536
      })
      .eq('id', documentId);

    if (updateError) {
      throw new Error(`Erro ao atualizar documento: ${updateError.message}`);
    }

    console.log(`✅ [PROCESS-RAG-EMBEDDINGS] Documento processado: ${documentId}`);

    return {
      success: true,
      processed_count: 1,
      failed_count: 0,
      document_id: documentId,
      message: 'Documento processado com sucesso'
    };

  } catch (error) {
    console.error(`❌ [PROCESS-RAG-EMBEDDINGS] Erro ao processar documento ${documentId}:`, error);
    
    await supabase
      .from('rag_knowledge_base')
      .update({ 
        processing_status: 'failed',
        metadata: { ...(document?.metadata || {}), processing_error: error.message }
      })
      .eq('id', documentId);

    return {
      success: false,
      processed_count: 0,
      failed_count: 1,
      document_id: documentId,
      error: error.message
    };
  }
}

async function processJobDocuments(supabase: any, jobId: string, batchSize: number) {
  try {
    console.log(`📋 [PROCESS-RAG-EMBEDDINGS] Processando job: ${jobId}`);

    // Atualizar status do job para processing
    await supabase
      .from('rag_file_processing')
      .update({ 
        status: 'processing',
        started_at: new Date().toISOString()
      })
      .eq('id', jobId);

    const { data: job, error: jobError } = await supabase
      .from('rag_file_processing')
      .select('rag_document_ids')
      .eq('id', jobId)
      .single();

    if (jobError || !job) {
      throw new Error(`Job não encontrado: ${jobId}`);
    }

    const documentIds = job.rag_document_ids || [];
    console.log(`📄 [PROCESS-RAG-EMBEDDINGS] Documentos no job: ${documentIds.length}`);

    let processedCount = 0;
    let failedCount = 0;

    // Processar documentos em batch
    for (let i = 0; i < Math.min(documentIds.length, batchSize); i++) {
      const documentId = documentIds[i];
      const result = await processSingleDocument(supabase, documentId);
      
      if (result.success) {
        processedCount++;
      } else {
        failedCount++;
      }
    }

    // Atualizar status do job
    const finalStatus = failedCount === 0 ? 'completed' : 'completed_with_errors';
    await supabase
      .from('rag_file_processing')
      .update({ 
        status: finalStatus,
        completed_at: new Date().toISOString(),
        chunks_created: processedCount,
        error_details: failedCount > 0 ? { failed_count: failedCount } : null
      })
      .eq('id', jobId);

    return {
      success: true,
      processed_count: processedCount,
      failed_count: failedCount,
      job_id: jobId,
      message: `Job processado: ${processedCount} documentos, ${failedCount} falhas`
    };

  } catch (error) {
    console.error(`❌ [PROCESS-RAG-EMBEDDINGS] Erro ao processar job ${jobId}:`, error);
    
    // Atualizar status do job para failed
    await supabase
      .from('rag_file_processing')
      .update({ 
        status: 'failed',
        completed_at: new Date().toISOString(),
        error_details: { message: error.message }
      })
      .eq('id', jobId);

    return {
      success: false,
      processed_count: 0,
      failed_count: 1,
      job_id: jobId,
      error: error.message
    };
  }
}

async function processPendingDocuments(supabase: any, maxDocuments: number) {
  try {
    console.log(`🔄 [PROCESS-RAG-EMBEDDINGS] Buscando documentos pendentes (max: ${maxDocuments})`);

    // Buscar documentos pendentes
    const { data: pendingDocuments, error: pendingError } = await supabase
      .from('rag_knowledge_base')
      .select('id')
      .eq('processing_status', 'pending')
      .limit(maxDocuments);

    if (pendingError) {
      throw new Error(`Erro ao buscar documentos pendentes: ${pendingError.message}`);
    }

    console.log(`📄 [PROCESS-RAG-EMBEDDINGS] Encontrados ${pendingDocuments.length} documentos pendentes`);

    let processedCount = 0;
    let failedCount = 0;

    // Processar cada documento
    for (const doc of pendingDocuments) {
      const result = await processSingleDocument(supabase, doc.id);
      
      if (result.success) {
        processedCount++;
      } else {
        failedCount++;
      }
    }

    return {
      success: true,
      processed_count: processedCount,
      failed_count: failedCount,
      message: `Processados ${processedCount} documentos, ${failedCount} falhas`
    };

  } catch (error) {
    console.error('❌ [PROCESS-RAG-EMBEDDINGS] Erro ao processar documentos pendentes:', error);
    return {
      success: false,
      processed_count: 0,
      failed_count: 0,
      error: error.message
    };
  }
}

async function generateJinaEmbedding(supabase: any, content: string) {
  try {
    console.log('🧠 [PROCESS-RAG-EMBEDDINGS] Gerando embedding com Jina');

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

    // Limitar conteúdo para evitar problemas de tamanho
    const contentForEmbedding = content.substring(0, 10000);

    // Chamar API do Jina com timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 1900); // Timeout de 1.9s

    const response = await fetch('https://api.jina.ai/v1/embeddings', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${JINA_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'jina-embeddings-v4',
        input: [contentForEmbedding],
        dimensions: 1536
      }),
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Jina API error: ${response.status} - ${errorText}`);
    }

    const result = await response.json();
    const embedding = result.data[0].embedding;

    if (!Array.isArray(embedding) || embedding.length !== 1536) {
      throw new Error(`Erro ao gerar embedding: expected 1536 dimensions, got ${Array.isArray(embedding) ? embedding.length : 0}`);
    }

    console.log(`✅ [PROCESS-RAG-EMBEDDINGS] Embedding gerado: ${embedding.length} dimensões`);

    return {
      success: true,
      embedding: `[${embedding.join(',')}]`
    };

  } catch (error) {
    console.error('❌ [PROCESS-RAG-EMBEDDINGS] Erro ao gerar embedding:', error);
    return {
      success: false,
      error: error.message
    };
  }
}
