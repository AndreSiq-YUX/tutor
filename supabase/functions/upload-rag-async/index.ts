// Edge Function: upload-rag-async
// Upload assíncrono - salva conteúdo imediatamente, processa embeddings em background

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-requested-with',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
};

interface DocumentUploadRequest {
  title: string;
  content: string;
  content_type: 'cartilha' | 'redacao_modelo' | 'guia_gramatical' | 'repertorio' | 'exercicio' | 'exemplo';
  competencia?: 'C1' | 'C2' | 'C3' | 'C4' | 'C5' | 'geral';
  source_url?: string;
  tags?: string[];
  uploaded_by?: string;
  file_hash?: string;
  metadata?: {
    original_filename?: string;
    file_size?: number;
    mime_type?: string;
    word_count?: number;
    estimated_chunks?: number;
    language?: string;
    readability_score?: number;
  };
}

interface DocumentUploadResponse {
  success: boolean;
  document_id?: string;
  processing_job_id?: string;
  message?: string;
  error?: string;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  const startTime = Date.now();

  try {
    console.log('🚀 [UPLOAD-RAG-ASYNC] Iniciando upload assíncrono');
    console.log('📡 [UPLOAD-RAG-ASYNC] Request method:', req.method);
    console.log('-Headers [UPLOAD-RAG-ASYNC] Request headers:', Object.fromEntries(req.headers.entries()));

    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    console.log('🔍 [UPLOAD-RAG-ASYNC] Environment variables check:', {
      hasUrl: !!SUPABASE_URL,
      hasServiceKey: !!SUPABASE_SERVICE_ROLE_KEY,
      urlPreview: SUPABASE_URL ? SUPABASE_URL.substring(0, 20) + '...' : 'MISSING'
    });

    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      const error = 'Supabase URL or Service Role Key not set';
      console.error('❌ [UPLOAD-RAG-ASYNC] Environment error:', error);
      throw new Error(error);
    }

    console.log('🔧 [UPLOAD-RAG-ASYNC] Creating Supabase client...');
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    console.log('✅ [UPLOAD-RAG-ASYNC] Supabase client created');

    console.log('📥 [UPLOAD-RAG-ASYNC] Parsing request JSON...');
    let requestData: DocumentUploadRequest;
    try {
      requestData = await req.json();
      console.log('✅ [UPLOAD-RAG-ASYNC] Request JSON parsed:', {
        hasTitle: !!requestData.title,
        hasContent: !!requestData.content,
        hasContentType: !!requestData.content_type,
        title: requestData.title,
        contentLength: requestData.content?.length || 0,
        contentType: requestData.content_type
      });
    } catch (parseError) {
      console.error('❌ [UPLOAD-RAG-ASYNC] Error parsing request JSON:', parseError);
      throw new Error(`Invalid JSON in request: ${parseError.message}`);
    }

    // 1. Validação dos dados de entrada
    const { title, content, content_type, competencia, source_url, tags = [], uploaded_by, file_hash, metadata } = requestData;

    console.log('📋 [UPLOAD-RAG-ASYNC] Validating input data...');
    
    if (!title) {
      const error = 'Campo obrigatório: title';
      console.error('❌ [UPLOAD-RAG-ASYNC] Missing title:', error);
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: error
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!content) {
      const error = 'Campo obrigatório: content';
      console.error('❌ [UPLOAD-RAG-ASYNC] Missing content:', error);
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: error
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!content_type) {
      const error = 'Campo obrigatório: content_type';
      console.error('❌ [UPLOAD-RAG-ASYNC] Missing content_type:', error);
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: error
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('✅ [UPLOAD-RAG-ASYNC] Input validation passed');

    // Obter user_id do contexto de autenticação se não fornecido (prioriza JWT)
    const { data: authData } = await supabase.auth.getUser();
    const finalUploadedBy = uploaded_by || authData?.user?.id;
    console.log('👤 [UPLOAD-RAG-ASYNC] Using user ID:', finalUploadedBy);

    // Validações de conteúdo
    const contentLength = content.trim().length;
    console.log('📏 [UPLOAD-RAG-ASYNC] Content length check:', contentLength);
    
    if (contentLength < 50) {
      const error = `Conteúdo muito pequeno. Encontrados ${contentLength} caracteres, mínimo 50 caracteres.`;
      console.error('❌ [UPLOAD-RAG-ASYNC] Content too short:', error);
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: error
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (content.length > 500000) {
      const error = 'Conteúdo muito grande. Máximo 500KB permitido.';
      console.error('❌ [UPLOAD-RAG-ASYNC] Content too large:', error);
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: error
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`📄 [UPLOAD-RAG-ASYNC] Processando documento: ${title} (${content_type})`);

    // 2. Salvar documento imediatamente (sem embeddings)
    const { data: documentData, error: documentError } = await supabase
      .from('rag_knowledge_base')
      .insert({
        title: title,
        content: content,
        content_type,
        competencia: competencia || 'geral',
        tags: tags || [],
        uploaded_by: finalUploadedBy,
        processing_status: 'pending', // aguardando processamento de embeddings
        embedding_model: 'jina-embeddings-v4',
        embedding_dimensions: 1536,
        upload_date: new Date().toISOString()
      })
      .select('id')
      .single();

    if (documentError) {
      console.error('❌ [UPLOAD-RAG-ASYNC] Erro ao salvar documento:', documentError);
      throw new Error(`Erro ao salvar documento: ${documentError.message}`);
    }

    const documentId = documentData.id;
    console.log(`✅ [UPLOAD-RAG-ASYNC] Documento salvo: ${documentId}`);

    // 3. Registrar job de processamento assíncrono
    const { data: jobData, error: jobError } = await supabase
      .from('rag_file_processing')
      .insert({
        file_name: metadata?.original_filename || title,
        file_path: `async/${documentId}`,
        file_size: metadata?.file_size || content.length,
        mime_type: metadata?.mime_type || 'text/plain',
        uploaded_by: finalUploadedBy,
        status: 'pending',
        document_metadata: {
          content_type,
          competencia,
          source_url,
          tags,
          file_hash,
          ...metadata
        },
        content_type,
        competencia,
        tags,
        rag_document_ids: [documentId]
      })
      .select('id')
      .single();

    if (jobError) {
      console.error('❌ [UPLOAD-RAG-ASYNC] Erro ao registrar job:', jobError);
      // Não falhar o upload por causa do job - o documento já foi salvo
    } else {
      console.log(`� [UPLOAD-RAG-ASYNC] Job registrado: ${jobData.id}`);
    }

    const processingTime = Date.now() - startTime;

    console.log(`🎉 [UPLOAD-RAG-ASYNC] Upload concluído em ${processingTime}ms`);

    const response: DocumentUploadResponse = {
      success: true,
      document_id: documentId,
      processing_job_id: jobData?.id,
      message: 'Documento salvo com sucesso! O processamento de embeddings será feito em background.'
    };

    console.log('✅ [UPLOAD-RAG-ASYNC] Sending success response:', response);
    return new Response(
      JSON.stringify(response),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('❌ [UPLOAD-RAG-ASYNC] Erro geral:', {
      message: error.message,
      stack: error.stack,
      name: error.name
    });
    
    const response: DocumentUploadResponse = {
      success: false,
      error: error.message || 'Erro interno no processamento'
    };

    console.log('❌ [UPLOAD-RAG-ASYNC] Sending error response:', response);
    return new Response(
      JSON.stringify(response),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

// Função para calcular score de qualidade do documento
function calculateQualityScore(content: string, metadata?: any): number {
  let score = 0.5; // Score base
  
  // Fator 1: Tamanho do conteúdo (ideal entre 200-2000 caracteres)
  const length = content.length;
  if (length >= 200 && length <= 2000) {
    score += 0.2;
  } else if (length > 100 && length < 200) {
    score += 0.1;
  } else if (length > 2000 && length < 5000) {
    score += 0.1;
  }
  
  // Fator 2: Estrutura do texto (parágrafos, pontuação)
  const paragraphs = content.split(/\n\s*\n/).filter(p => p.trim().length > 0);
  const sentences = content.split(/[.!?]+/).filter(s => s.trim().length > 0);
  
  if (paragraphs.length >= 2) score += 0.1;
  if (sentences.length >= 3) score += 0.1;
  
  // Fator 3: Legibilidade (se disponível nos metadados)
  if (metadata?.readability_score) {
    const readability = metadata.readability_score;
    if (readability >= 70) score += 0.2;
    else if (readability >= 50) score += 0.1;
  }
  
  // Fator 4: Diversidade de vocabulário
  const words = content.toLowerCase().split(/\s+/).filter(w => w.length > 3);
  const uniqueWords = new Set(words);
  const vocabularyDiversity = uniqueWords.size / Math.max(words.length, 1);
  
  if (vocabularyDiversity > 0.7) score += 0.1;
  else if (vocabularyDiversity > 0.5) score += 0.05;
  
  // Fator 5: Presença de conectivos e estrutura argumentativa
  const connectiveWords = ['portanto', 'assim', 'dessa forma', 'além disso', 'por outro lado', 'contudo', 'entretanto'];
  const connectiveCount = connectiveWords.reduce((count, word) => {
    return count + (content.toLowerCase().includes(word) ? 1 : 0);
  }, 0);
  
  if (connectiveCount >= 3) score += 0.1;
  else if (connectiveCount >= 1) score += 0.05;
  
  // Normalizar score entre 0 e 1
  return Math.max(0, Math.min(1, score));
}
