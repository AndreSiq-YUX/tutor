// Edge Function: manage-rag-documents
// Parte do Sprint 1: Infraestrutura Backend
// Requisitos: 4.5, 5.4

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Credentials': 'true',
  'Access-Control-Max-Age': '86400'
};

interface ListDocumentsRequest {
  action: 'list';
  filters?: {
    content_type?: string;
    competencia?: string;
    uploaded_by?: string;
    status?: string;
    quality_range?: 'excellent' | 'good' | 'average' | 'poor' | 'unscored';
    date_range?: 'today' | 'week' | 'month' | 'quarter' | 'year';
    access_range?: 'never' | 'low' | 'medium' | 'high';
    tags?: string[];
  };
  search?: string;
  page?: number;
  limit?: number;
  sort_by?: 'upload_date' | 'access_count' | 'quality_score' | 'titulo' | 'file_size';
  sort_order?: 'asc' | 'desc';
}

interface UpdateDocumentRequest {
  action: 'update';
  document_id: string;
  updates: {
    title?: string;
    content_type?: string;
    competencia?: string;
    tags?: string[];
    processing_status?: string;
  };
}

interface DeleteDocumentRequest {
  action: 'delete';
  document_id: string;
}

interface ReprocessDocumentRequest {
  action: 'reprocess';
  document_id: string;
}

interface GetAnalyticsRequest {
  action: 'analytics';
  days_back?: number;
}

interface GetProcessingStatusRequest {
  action: 'get_processing_status';
  document_id: string;
}

interface BulkOperationRequest {
  action: 'bulk_operation';
  operation: 'reprocess' | 'delete' | 'activate' | 'deactivate';
  document_ids: string[];
}

type ManageRequest = ListDocumentsRequest | UpdateDocumentRequest | DeleteDocumentRequest | ReprocessDocumentRequest | GetAnalyticsRequest | GetProcessingStatusRequest | BulkOperationRequest;

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    console.log('Iniciando função manage-rag-documents');

    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error('Supabase URL or Service Role Key not set');
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    const requestData: ManageRequest = await req.json();

    console.log('Ação solicitada:', requestData.action);

    switch (requestData.action) {
      case 'list':
        return await handleListDocuments(supabase, requestData);
      
      case 'update':
        return await handleUpdateDocument(supabase, requestData);
      
      case 'delete':
        return await handleDeleteDocument(supabase, requestData);
      
      case 'reprocess':
        return await handleReprocessDocument(supabase, requestData);
      
      case 'analytics':
        return await handleGetAnalytics(supabase, requestData);
      
      case 'get_processing_status':
        return await handleGetProcessingStatus(supabase, requestData);
      
      case 'bulk_operation':
        return await handleBulkOperation(supabase, requestData);
      
      default:
        return new Response(
          JSON.stringify({ error: 'Ação não reconhecida' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
    }

  } catch (error) {
    console.error('Erro na função manage-rag-documents:', error);
    return new Response(
      JSON.stringify({ error: error.message || 'Erro interno' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

async function handleListDocuments(supabase: any, request: ListDocumentsRequest) {
  const { 
    filters = {}, 
    search, 
    page = 1, 
    limit = 20, 
    sort_by = 'upload_date', 
    sort_order = 'desc' 
  } = request;

  let query = supabase
    .from('rag_knowledge_base')
    .select(`
      id,
      titulo,
      texto,
      content_type,
      competencia,
      tags,
      processing_status,
      upload_date,
      uploaded_by,
      access_count,
      quality_score,
      file_size,
      last_accessed
    `);

  // Aplicar filtros básicos
  if (filters.content_type) {
    query = query.eq('content_type', filters.content_type);
  }
  
  if (filters.competencia) {
    query = query.eq('competencia', filters.competencia);
  }
  
  if (filters.uploaded_by) {
    query = query.eq('uploaded_by', filters.uploaded_by);
  }
  
  if (filters.status) {
    query = query.eq('processing_status', filters.status);
  }

  // Filtros avançados
  if (filters.quality_range) {
    switch (filters.quality_range) {
      case 'excellent':
        query = query.gte('quality_score', 0.8);
        break;
      case 'good':
        query = query.gte('quality_score', 0.6).lt('quality_score', 0.8);
        break;
      case 'average':
        query = query.gte('quality_score', 0.4).lt('quality_score', 0.6);
        break;
      case 'poor':
        query = query.lt('quality_score', 0.4);
        break;
      case 'unscored':
        query = query.is('quality_score', null);
        break;
    }
  }

  if (filters.date_range) {
    const now = new Date();
    let startDate: Date;
    
    switch (filters.date_range) {
      case 'today':
        startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        break;
      case 'week':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case 'month':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case 'quarter':
        startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        break;
      case 'year':
        startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
        break;
      default:
        startDate = new Date(0);
    }
    
    query = query.gte('upload_date', startDate.toISOString());
  }

  if (filters.access_range) {
    switch (filters.access_range) {
      case 'never':
        query = query.eq('access_count', 0);
        break;
      case 'low':
        query = query.gte('access_count', 1).lte('access_count', 5);
        break;
      case 'medium':
        query = query.gte('access_count', 6).lte('access_count', 20);
        break;
      case 'high':
        query = query.gte('access_count', 21);
        break;
    }
  }

  if (filters.tags && filters.tags.length > 0) {
    // Buscar documentos que contenham pelo menos uma das tags
    const tagConditions = filters.tags.map(tag => `tags.cs.{${tag}}`).join(',');
    query = query.or(tagConditions);
  }

  // Aplicar busca textual (full-text search)
  if (search) {
    query = query.or(`titulo.ilike.%${search}%,texto.ilike.%${search}%`);
  }

  // Aplicar ordenação
  const ascending = sort_order === 'asc';
  query = query.order(sort_by, { ascending });

  // Aplicar paginação
  const offset = (page - 1) * limit;
  query = query.range(offset, offset + limit - 1);

  const { data: documents, error: documentsError } = await query;

  if (documentsError) {
    throw new Error(`Erro ao buscar documentos: ${documentsError.message}`);
  }

  // Contar total de documentos para paginação
  let countQuery = supabase
    .from('rag_knowledge_base')
    .select('*', { count: 'exact', head: true });

  // Aplicar os mesmos filtros para contagem
  if (filters.content_type) {
    countQuery = countQuery.eq('content_type', filters.content_type);
  }
  if (filters.competencia) {
    countQuery = countQuery.eq('competencia', filters.competencia);
  }
  if (filters.uploaded_by) {
    countQuery = countQuery.eq('uploaded_by', filters.uploaded_by);
  }
  if (filters.status) {
    countQuery = countQuery.eq('processing_status', filters.status);
  }
  if (search) {
    countQuery = countQuery.or(`titulo.ilike.%${search}%,texto.ilike.%${search}%`);
  }

  const { count: totalCount, error: countError } = await countQuery;

  if (countError) {
    console.error('Erro ao contar documentos:', countError);
  }

  return new Response(
    JSON.stringify({
      success: true,
      documents,
      pagination: {
        page,
        limit,
        total: totalCount || 0,
        total_pages: Math.ceil((totalCount || 0) / limit)
      }
    }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

async function handleUpdateDocument(supabase: any, request: UpdateDocumentRequest) {
  const { document_id, updates } = request;

  if (!document_id) {
    throw new Error('document_id é obrigatório');
  }

  // Verificar se o documento existe
  const { data: existingDoc, error: checkError } = await supabase
    .from('rag_knowledge_base')
    .select('id, titulo')
    .eq('id', document_id)
    .single();

  if (checkError || !existingDoc) {
    throw new Error('Documento não encontrado');
  }

  // Atualizar documento
  const { data: updatedDoc, error: updateError } = await supabase
    .from('rag_knowledge_base')
    .update(updates)
    .eq('id', document_id)
    .select()
    .single();

  if (updateError) {
    throw new Error(`Erro ao atualizar documento: ${updateError.message}`);
  }

  return new Response(
    JSON.stringify({
      success: true,
      document: updatedDoc,
      message: 'Documento atualizado com sucesso'
    }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

async function handleDeleteDocument(supabase: any, request: DeleteDocumentRequest) {
  const { document_id } = request;

  if (!document_id) {
    throw new Error('document_id é obrigatório');
  }

  // Verificar se o documento existe
  const { data: existingDoc, error: checkError } = await supabase
    .from('rag_knowledge_base')
    .select('id, titulo')
    .eq('id', document_id)
    .single();

  if (checkError || !existingDoc) {
    throw new Error('Documento não encontrado');
  }

  // Deletar documento
  const { error: deleteError } = await supabase
    .from('rag_knowledge_base')
    .delete()
    .eq('id', document_id);

  if (deleteError) {
    throw new Error(`Erro ao deletar documento: ${deleteError.message}`);
  }

  return new Response(
    JSON.stringify({
      success: true,
      message: `Documento "${existingDoc.titulo}" deletado com sucesso`
    }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

async function handleReprocessDocument(supabase: any, request: ReprocessDocumentRequest) {
  const { document_id } = request;

  if (!document_id) {
    throw new Error('document_id é obrigatório');
  }

  // Buscar documento original
  const { data: document, error: docError } = await supabase
    .from('rag_knowledge_base')
    .select('*')
    .eq('id', document_id)
    .single();

  if (docError || !document) {
    throw new Error('Documento não encontrado');
  }

  // Marcar como reprocessando
  await supabase
    .from('rag_knowledge_base')
    .update({ processing_status: 'reprocessing' })
    .eq('id', document_id);

  try {
    // Regenerar embedding
    const embeddingResponse = await supabase.functions.invoke('jina-embeddings', {
      body: { 
        text: document.texto,
        model: 'jina-embeddings-v3',
        dimensions: 1536
      }
    });

    if (embeddingResponse.error) {
      throw new Error('Erro ao gerar novo embedding');
    }

    const newEmbedding = embeddingResponse.data.embedding;

    // Atualizar documento com novo embedding
    const { error: updateError } = await supabase
      .from('rag_knowledge_base')
      .update({
        embedding: newEmbedding,
        processing_status: 'active'
      })
      .eq('id', document_id);

    if (updateError) {
      throw new Error(`Erro ao atualizar documento: ${updateError.message}`);
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Documento reprocessado com sucesso'
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    // Marcar como erro se falhar
    await supabase
      .from('rag_knowledge_base')
      .update({ processing_status: 'error' })
      .eq('id', document_id);

    throw error;
  }
}

async function handleGetAnalytics(supabase: any, request: GetAnalyticsRequest) {
  const { days_back = 30 } = request;

  // Usar a função SQL criada na migração
  const { data: stats, error: statsError } = await supabase
    .rpc('get_rag_statistics');

  if (statsError) {
    console.error('Erro ao buscar estatísticas:', statsError);
    throw new Error('Erro ao buscar estatísticas da base RAG');
  }

  // Buscar estatísticas de processamento
  const { data: processingStats, error: procError } = await supabase
    .rpc('get_processing_stats', { p_days_back: days_back });

  if (procError) {
    console.error('Erro ao buscar estatísticas de processamento:', procError);
  }

  // Buscar documentos mais acessados recentemente
  const { data: recentlyAccessed, error: recentError } = await supabase
    .from('rag_knowledge_base')
    .select('id, titulo, access_count, last_accessed, content_type')
    .not('last_accessed', 'is', null)
    .gte('last_accessed', new Date(Date.now() - days_back * 24 * 60 * 60 * 1000).toISOString())
    .order('access_count', { ascending: false })
    .limit(10);

  if (recentError) {
    console.error('Erro ao buscar documentos recentes:', recentError);
  }

  return new Response(
    JSON.stringify({
      success: true,
      analytics: {
        overview: stats?.[0] || {},
        processing: processingStats?.[0] || {},
        recently_accessed: recentlyAccessed || [],
        period_days: days_back
      }
    }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

async function handleGetProcessingStatus(supabase: any, request: GetProcessingStatusRequest) {
  const { document_id } = request;

  if (!document_id) {
    throw new Error('document_id é obrigatório');
  }

  // Buscar status do processamento
  const { data: processingData, error: procError } = await supabase
    .from('rag_file_processing')
    .select('*')
    .eq('id', document_id)
    .single();

  if (procError) {
    // Se não encontrar na tabela de processamento, buscar na base principal
    const { data: docData, error: docError } = await supabase
      .from('rag_knowledge_base')
      .select('processing_status, upload_date')
      .eq('id', document_id)
      .single();

    if (docError) {
      throw new Error('Documento não encontrado');
    }

    return new Response(
      JSON.stringify({
        success: true,
        status: {
          status: docData.processing_status || 'completed',
          progress: 100,
          current_step: 'Processamento concluído',
          processing_time_ms: null,
          chunks_created: null
        }
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  // Calcular progresso baseado no status
  let progress = 0;
  let currentStep = 'Iniciando...';

  switch (processingData.status) {
    case 'uploading':
      progress = 10;
      currentStep = 'Fazendo upload...';
      break;
    case 'processing':
      progress = 50;
      currentStep = 'Processando conteúdo...';
      break;
    case 'completed':
      progress = 100;
      currentStep = 'Processamento concluído';
      break;
    case 'failed':
      progress = 0;
      currentStep = 'Erro no processamento';
      break;
    default:
      progress = 25;
      currentStep = 'Em processamento...';
  }

  return new Response(
    JSON.stringify({
      success: true,
      status: {
        status: processingData.status,
        progress,
        current_step: currentStep,
        processing_time_ms: processingData.processing_time_ms,
        chunks_created: processingData.chunks_created,
        error_details: processingData.error_details
      }
    }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

async function handleBulkOperation(supabase: any, request: BulkOperationRequest) {
  const { operation, document_ids } = request;

  if (!document_ids || document_ids.length === 0) {
    throw new Error('document_ids é obrigatório e deve conter pelo menos um ID');
  }

  const results = [];
  const errors = [];

  for (const documentId of document_ids) {
    try {
      switch (operation) {
        case 'delete':
          await supabase
            .from('rag_knowledge_base')
            .delete()
            .eq('id', documentId);
          results.push({ id: documentId, success: true, action: 'deleted' });
          break;

        case 'activate':
          await supabase
            .from('rag_knowledge_base')
            .update({ processing_status: 'active' })
            .eq('id', documentId);
          results.push({ id: documentId, success: true, action: 'activated' });
          break;

        case 'deactivate':
          await supabase
            .from('rag_knowledge_base')
            .update({ processing_status: 'inactive' })
            .eq('id', documentId);
          results.push({ id: documentId, success: true, action: 'deactivated' });
          break;

        case 'reprocess':
          // Marcar como reprocessando
          await supabase
            .from('rag_knowledge_base')
            .update({ processing_status: 'reprocessing' })
            .eq('id', documentId);

          // Buscar documento para reprocessar
          const { data: doc } = await supabase
            .from('rag_knowledge_base')
            .select('texto')
            .eq('id', documentId)
            .single();

          if (doc) {
            // Regenerar embedding
            const embeddingResponse = await supabase.functions.invoke('jina-embeddings', {
              body: { 
                text: doc.texto,
                model: 'jina-embeddings-v3',
                dimensions: 1536
              }
            });

            if (!embeddingResponse.error) {
              await supabase
                .from('rag_knowledge_base')
                .update({
                  embedding: embeddingResponse.data.embedding,
                  processing_status: 'active'
                })
                .eq('id', documentId);
            }
          }

          results.push({ id: documentId, success: true, action: 'reprocessed' });
          break;

        default:
          throw new Error(`Operação não suportada: ${operation}`);
      }
    } catch (error) {
      errors.push({ 
        id: documentId, 
        error: error.message || 'Erro desconhecido' 
      });
    }
  }

  return new Response(
    JSON.stringify({
      success: true,
      results,
      errors,
      summary: {
        total: document_ids.length,
        successful: results.length,
        failed: errors.length
      }
    }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}