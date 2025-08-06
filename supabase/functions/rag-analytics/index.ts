// Edge Function: rag-analytics
// Parte do Sprint 1: Infraestrutura Backend
// Requisitos: 8.1, 8.2, 8.4

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Credentials': 'true',
  'Access-Control-Max-Age': '86400'
};

interface AnalyticsRequest {
  type: 'overview' | 'performance' | 'usage' | 'quality' | 'trends' | 'export';
  days_back?: number;
  content_type?: string;
  competencia?: string;
  format?: 'json' | 'csv';
}

interface AnalyticsResponse {
  success: boolean;
  data: any;
  period: {
    days_back: number;
    start_date: string;
    end_date: string;
  };
  cached?: boolean;
  generated_at?: string;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  try {
    console.log('Iniciando função rag-analytics');

    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error('Supabase URL or Service Role Key not set');
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    const { type = 'overview', days_back = 30, content_type, competencia, format = 'json' }: AnalyticsRequest = await req.json();

    console.log(`Gerando analytics: ${type} para ${days_back} dias`);

    // Gerar chave de cache
    const cacheKey = `rag_analytics_${type}_${days_back}_${content_type || 'all'}_${competencia || 'all'}`;
    
    // Tentar buscar no cache primeiro
    const { data: cachedData } = await supabase
      .from('rag_analytics_cache')
      .select('data, created_at')
      .eq('cache_key', cacheKey)
      .gt('expires_at', new Date().toISOString())
      .single();

    if (cachedData) {
      console.log('Retornando dados do cache');
      const response: AnalyticsResponse = {
        success: true,
        data: cachedData.data,
        period: {
          days_back,
          start_date: new Date(Date.now() - days_back * 24 * 60 * 60 * 1000).toISOString(),
          end_date: new Date().toISOString()
        },
        cached: true,
        generated_at: cachedData.created_at
      };

      return new Response(
        JSON.stringify(response),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const endDate = new Date();
    const startDate = new Date(Date.now() - days_back * 24 * 60 * 60 * 1000);

    let analyticsData: any = {};

    switch (type) {
      case 'overview':
        analyticsData = await getOverviewAnalytics(supabase, days_back);
        break;
      
      case 'performance':
        analyticsData = await getPerformanceAnalytics(supabase, days_back);
        break;
      
      case 'usage':
        analyticsData = await getUsageAnalytics(supabase, days_back, content_type, competencia);
        break;
      
      case 'quality':
        analyticsData = await getQualityAnalytics(supabase, days_back);
        break;
      
      case 'trends':
        analyticsData = await getTrendsAnalytics(supabase, days_back);
        break;
      
      case 'export':
        return await handleExport(supabase, format, days_back, content_type, competencia);
      
      default:
        throw new Error('Tipo de analytics não reconhecido');
    }

    // Salvar no cache (expira em 6 horas)
    const expiresAt = new Date(Date.now() + 6 * 60 * 60 * 1000);
    await supabase
      .from('rag_analytics_cache')
      .upsert({
        cache_key: cacheKey,
        analytics_type: type,
        data: analyticsData,
        expires_at: expiresAt.toISOString()
      });

    const response: AnalyticsResponse = {
      success: true,
      data: analyticsData,
      period: {
        days_back,
        start_date: startDate.toISOString(),
        end_date: endDate.toISOString()
      },
      cached: false,
      generated_at: new Date().toISOString()
    };

    return new Response(
      JSON.stringify(response),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Erro na função rag-analytics:', error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error.message || 'Erro interno' 
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

// Analytics de visão geral
async function getOverviewAnalytics(supabase: any, daysBack: number) {
  // Estatísticas gerais da base RAG
  const { data: ragStats } = await supabase.rpc('get_rag_statistics');
  
  // Estatísticas de processamento
  const { data: processingStats } = await supabase.rpc('get_processing_stats', { 
    p_days_back: daysBack 
  });

  // Consultas recentes
  const { data: recentQueries, error: queriesError } = await supabase
    .from('rag_queries')
    .select('query_text, results_count, response_time_ms, created_at')
    .gte('created_at', new Date(Date.now() - daysBack * 24 * 60 * 60 * 1000).toISOString())
    .order('created_at', { ascending: false })
    .limit(100);

  if (queriesError) {
    console.error('Erro ao buscar consultas recentes:', queriesError);
  }

  // Métricas de busca
  const avgResponseTime = recentQueries?.reduce((sum, q) => sum + (q.response_time_ms || 0), 0) / (recentQueries?.length || 1);
  const avgResultsCount = recentQueries?.reduce((sum, q) => sum + (q.results_count || 0), 0) / (recentQueries?.length || 1);

  return {
    overview: ragStats?.[0] || {},
    processing: processingStats?.[0] || {},
    search_metrics: {
      total_queries: recentQueries?.length || 0,
      avg_response_time_ms: Math.round(avgResponseTime || 0),
      avg_results_count: Math.round(avgResultsCount || 0)
    },
    recent_queries: recentQueries?.slice(0, 10) || []
  };
}

// Analytics de performance
async function getPerformanceAnalytics(supabase: any, daysBack: number) {
  const startDate = new Date(Date.now() - daysBack * 24 * 60 * 60 * 1000).toISOString();

  // Performance de busca por dia
  const { data: dailyPerformance } = await supabase
    .from('rag_queries')
    .select('created_at, response_time_ms, results_count')
    .gte('created_at', startDate)
    .order('created_at', { ascending: true });

  // Agrupar por dia
  const performanceByDay = groupByDay(dailyPerformance || [], 'created_at', (items) => ({
    queries_count: items.length,
    avg_response_time: Math.round(items.reduce((sum, item) => sum + (item.response_time_ms || 0), 0) / items.length),
    avg_results: Math.round(items.reduce((sum, item) => sum + (item.results_count || 0), 0) / items.length)
  }));

  // Performance de processamento
  const { data: processingPerformance } = await supabase
    .from('rag_file_processing')
    .select('created_at, processing_time_ms, chunks_created, status')
    .gte('created_at', startDate)
    .order('created_at', { ascending: true });

  const processingByDay = groupByDay(processingPerformance || [], 'created_at', (items) => ({
    files_processed: items.filter(item => item.status === 'completed').length,
    files_failed: items.filter(item => item.status === 'failed').length,
    avg_processing_time: Math.round(
      items
        .filter(item => item.processing_time_ms)
        .reduce((sum, item) => sum + item.processing_time_ms, 0) / 
      Math.max(1, items.filter(item => item.processing_time_ms).length)
    ),
    total_chunks: items.reduce((sum, item) => sum + (item.chunks_created || 0), 0)
  }));

  return {
    search_performance: performanceByDay,
    processing_performance: processingByDay,
    summary: {
      total_search_queries: dailyPerformance?.length || 0,
      avg_search_time: Math.round(
        (dailyPerformance?.reduce((sum, q) => sum + (q.response_time_ms || 0), 0) || 0) / 
        Math.max(1, dailyPerformance?.length || 1)
      ),
      total_files_processed: processingPerformance?.filter(p => p.status === 'completed').length || 0,
      processing_success_rate: Math.round(
        ((processingPerformance?.filter(p => p.status === 'completed').length || 0) / 
         Math.max(1, processingPerformance?.length || 1)) * 100
      )
    }
  };
}

// Analytics de uso
async function getUsageAnalytics(supabase: any, daysBack: number, contentType?: string, competencia?: string) {
  const startDate = new Date(Date.now() - daysBack * 24 * 60 * 60 * 1000).toISOString();

  // Consultas por tipo de conteúdo
  let queryBuilder = supabase
    .from('rag_queries')
    .select('query_text, content_type_filter, competencia_filter, results_count, created_at')
    .gte('created_at', startDate);

  if (contentType) {
    queryBuilder = queryBuilder.eq('content_type_filter', contentType);
  }

  if (competencia) {
    queryBuilder = queryBuilder.eq('competencia_filter', competencia);
  }

  const { data: queries } = await queryBuilder.order('created_at', { ascending: false });

  // Agrupar por tipo de conteúdo
  const usageByContentType = groupBy(queries || [], 'content_type_filter', (items) => ({
    query_count: items.length,
    avg_results: Math.round(items.reduce((sum, item) => sum + (item.results_count || 0), 0) / items.length)
  }));

  // Agrupar por competência
  const usageByCompetencia = groupBy(queries || [], 'competencia_filter', (items) => ({
    query_count: items.length,
    avg_results: Math.round(items.reduce((sum, item) => sum + (item.results_count || 0), 0) / items.length)
  }));

  // Documentos mais acessados
  const { data: topDocuments } = await supabase
    .from('rag_knowledge_base')
    .select('id, title, content_type, competencia, access_count, last_accessed')
    .not('last_accessed', 'is', null)
    .gte('last_accessed', startDate)
    .order('access_count', { ascending: false })
    .limit(20);

  // Padrões de busca mais comuns
  const queryPatterns = extractQueryPatterns(queries || []);

  return {
    usage_by_content_type: usageByContentType,
    usage_by_competencia: usageByCompetencia,
    top_accessed_documents: topDocuments || [],
    query_patterns: queryPatterns,
    total_queries: queries?.length || 0,
    unique_query_terms: [...new Set(
      (queries || [])
        .map(q => q.query_text?.toLowerCase().split(' '))
        .flat()
        .filter(term => term && term.length > 3)
    )].length
  };
}

// Analytics de qualidade
async function getQualityAnalytics(supabase: any, daysBack: number) {
  // Documentos por score de qualidade
  const { data: qualityDistribution } = await supabase
    .from('rag_knowledge_base')
    .select('quality_score, content_type, competencia, access_count')
    .not('quality_score', 'is', null)
    .eq('processing_status', 'active');

  // Agrupar por faixas de qualidade
  const qualityRanges = {
    'excellent': qualityDistribution?.filter(d => d.quality_score >= 0.8).length || 0,
    'good': qualityDistribution?.filter(d => d.quality_score >= 0.6 && d.quality_score < 0.8).length || 0,
    'average': qualityDistribution?.filter(d => d.quality_score >= 0.4 && d.quality_score < 0.6).length || 0,
    'poor': qualityDistribution?.filter(d => d.quality_score < 0.4).length || 0
  };

  // Documentos que precisam de atenção (baixa qualidade ou sem acesso)
  const { data: documentsNeedingAttention } = await supabase
    .from('rag_knowledge_base')
    .select('id, title, content_type, quality_score, access_count, upload_date')
    .or('quality_score.lt.0.4,access_count.eq.0')
    .eq('processing_status', 'active')
    .order('quality_score', { ascending: true })
    .limit(20);

  // Qualidade média por tipo de conteúdo
  const qualityByType = groupBy(qualityDistribution || [], 'content_type', (items) => ({
    avg_quality: Math.round(items.reduce((sum, item) => sum + (item.quality_score || 0), 0) / items.length * 100) / 100,
    document_count: items.length,
    avg_access_count: Math.round(items.reduce((sum, item) => sum + (item.access_count || 0), 0) / items.length)
  }));

  return {
    quality_distribution: qualityRanges,
    quality_by_content_type: qualityByType,
    documents_needing_attention: documentsNeedingAttention || [],
    overall_quality_score: Math.round(
      (qualityDistribution?.reduce((sum, d) => sum + (d.quality_score || 0), 0) || 0) / 
      Math.max(1, qualityDistribution?.length || 1) * 100
    ) / 100
  };
}

// Analytics de tendências
async function getTrendsAnalytics(supabase: any, daysBack: number) {
  const startDate = new Date(Date.now() - daysBack * 24 * 60 * 60 * 1000).toISOString();

  // Tendência de uploads
  const { data: uploads } = await supabase
    .from('rag_file_processing')
    .select('created_at, status, content_type')
    .gte('created_at', startDate)
    .order('created_at', { ascending: true });

  const uploadTrends = groupByDay(uploads || [], 'created_at', (items) => ({
    total_uploads: items.length,
    successful_uploads: items.filter(item => item.status === 'completed').length,
    failed_uploads: items.filter(item => item.status === 'failed').length
  }));

  // Tendência de consultas
  const { data: queries } = await supabase
    .from('rag_queries')
    .select('created_at, results_count')
    .gte('created_at', startDate)
    .order('created_at', { ascending: true });

  const queryTrends = groupByDay(queries || [], 'created_at', (items) => ({
    query_count: items.length,
    avg_results: Math.round(items.reduce((sum, item) => sum + (item.results_count || 0), 0) / items.length)
  }));

  // Crescimento da base de conhecimento
  const { data: knowledgeGrowth } = await supabase
    .from('rag_knowledge_base')
    .select('upload_date, content_type')
    .gte('upload_date', startDate)
    .order('upload_date', { ascending: true });

  const growthTrends = groupByDay(knowledgeGrowth || [], 'upload_date', (items) => ({
    documents_added: items.length,
    content_types: [...new Set(items.map(item => item.content_type))].length
  }));

  return {
    upload_trends: uploadTrends,
    query_trends: queryTrends,
    knowledge_growth: growthTrends,
    summary: {
      total_period_uploads: uploads?.length || 0,
      total_period_queries: queries?.length || 0,
      knowledge_base_growth: knowledgeGrowth?.length || 0,
      avg_daily_activity: Math.round(
        ((uploads?.length || 0) + (queries?.length || 0)) / Math.max(1, daysBack)
      )
    }
  };
}

// Funções auxiliares
function groupByDay(items: any[], dateField: string, aggregator: (items: any[]) => any) {
  const grouped = items.reduce((acc, item) => {
    const date = new Date(item[dateField]).toISOString().split('T')[0];
    if (!acc[date]) acc[date] = [];
    acc[date].push(item);
    return acc;
  }, {} as Record<string, any[]>);

  return Object.entries(grouped).map(([date, items]) => ({
    date,
    ...aggregator(items)
  }));
}

function groupBy(items: any[], field: string, aggregator: (items: any[]) => any) {
  const grouped = items.reduce((acc, item) => {
    const key = item[field] || 'undefined';
    if (!acc[key]) acc[key] = [];
    acc[key].push(item);
    return acc;
  }, {} as Record<string, any[]>);

  return Object.entries(grouped).reduce((acc, [key, items]) => {
    acc[key] = aggregator(items);
    return acc;
  }, {} as Record<string, any>);
}

function extractQueryPatterns(queries: any[]) {
  const patterns: Record<string, number> = {};
  
  queries.forEach(query => {
    if (!query.query_text) return;
    
    const words = query.query_text
      .toLowerCase()
      .replace(/[^\w\s]/g, '')
      .split(' ')
      .filter(word => word.length > 3);
    
    words.forEach(word => {
      patterns[word] = (patterns[word] || 0) + 1;
    });
  });

  return Object.entries(patterns)
    .sort(([,a], [,b]) => b - a)
    .slice(0, 20)
    .map(([term, count]) => ({ term, count }));
}

// Função para exportação de dados
async function handleExport(supabase: any, format: string, daysBack: number, contentType?: string, competencia?: string) {
  const startDate = new Date(Date.now() - daysBack * 24 * 60 * 60 * 1000).toISOString();

  // Buscar todos os documentos com filtros
  let queryBuilder = supabase
    .from('rag_knowledge_base')
    .select(`
      id,
      titulo,
      content_type,
      competencia,
      processing_status,
      upload_date,
      uploaded_by,
      access_count,
      quality_score,
      file_size,
      is_active,
      last_accessed,
      tags
    `)
    .eq('is_active', true);

  if (contentType) {
    queryBuilder = queryBuilder.eq('content_type', contentType);
  }

  if (competencia) {
    queryBuilder = queryBuilder.eq('competencia', competencia);
  }

  const { data: documents } = await queryBuilder.order('upload_date', { ascending: false });

  if (format === 'csv') {
    // Gerar CSV
    const headers = [
      'ID',
      'Título',
      'Tipo de Conteúdo',
      'Competência',
      'Status',
      'Data de Upload',
      'Enviado por',
      'Acessos',
      'Score de Qualidade',
      'Tamanho do Arquivo',
      'Último Acesso',
      'Tags'
    ];

    const csvRows = [headers.join(',')];
    
    documents?.forEach(doc => {
      const row = [
        doc.id || '',
        `"${(doc.titulo || '').replace(/"/g, '""')}"`,
        doc.content_type || '',
        doc.competencia || '',
        doc.processing_status || '',
        doc.upload_date || '',
        doc.uploaded_by || '',
        doc.access_count || 0,
        doc.quality_score || '',
        doc.file_size || '',
        doc.last_accessed || '',
        `"${(doc.tags || []).join(', ').replace(/"/g, '""')}"`
      ];
      csvRows.push(row.join(','));
    });

    const csvContent = csvRows.join('\n');
    const filename = `rag-documents-${new Date().toISOString().split('T')[0]}.csv`;

    return new Response(csvContent, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
      }
    });
  } else {
    // Retornar JSON
    return new Response(
      JSON.stringify({
        success: true,
        data: {
          documents: documents || [],
          export_info: {
            total_documents: documents?.length || 0,
            export_date: new Date().toISOString(),
            period_days: daysBack,
            filters: {
              content_type: contentType,
              competencia: competencia
            }
          }
        }
      }),
      {
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
        }
      }
    );
  }
}