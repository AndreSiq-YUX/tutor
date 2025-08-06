// Edge Function: upload-rag-integrated
// Upload com Jina embeddings integrado (sem chamadas para outras Edge Functions)

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Credentials': 'true',
  'Access-Control-Max-Age': '86400'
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

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  const startTime = Date.now();

  try {
    console.log('🚀 [UPLOAD-INTEGRATED] Iniciando upload com Jina integrado');

    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error('Supabase URL or Service Role Key not set');
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    const requestData: DocumentUploadRequest = await req.json();

    // 1. Validação dos dados de entrada
    const { title, content, content_type, competencia, source_url, tags = [], uploaded_by, file_hash, metadata } = requestData;

    if (!title || !content || !content_type) {
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: 'Campos obrigatórios: title, content, content_type' 
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const finalUploadedBy = uploaded_by || '9c53efb7-cbb6-4ada-a199-53e9b6a884a7';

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

    if (content.length > 500000) {
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: 'Conteúdo muito grande. Máximo 500KB permitido.' 
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`📄 [UPLOAD-INTEGRATED] Processando documento: ${title} (${content_type})`);

    // 2. Registrar início do processamento
    const { data: processingRecord, error: processingError } = await supabase
      .from('rag_file_processing')
      .insert({
        file_name: metadata?.original_filename || title,
        file_path: `integrated/${Date.now()}-${title.replace(/[^a-zA-Z0-9]/g, '_')}`,
        file_size: metadata?.file_size || content.length,
        mime_type: metadata?.mime_type || 'text/plain',
        uploaded_by: finalUploadedBy,
        status: 'processing',
        started_at: new Date().toISOString(),
        document_metadata: {
          content_type,
          competencia,
          source_url,
          tags,
          file_hash,
          ...metadata
        },
        content_type,
        competencia: competencia || 'geral',
        tags: tags || []
      })
      .select('id')
      .single();

    if (processingError) {
      throw new Error(`Erro ao registrar processamento: ${processingError.message}`);
    }

    const processingId = processingRecord.id;
    console.log(`✅ [UPLOAD-INTEGRATED] Processamento registrado: ${processingId}`);

    try {
      // 3. Chunking inteligente do conteúdo
      const chunks = performIntelligentChunking(content, {
        maxTokens: 500,
        overlapWords: 50,
        contentType: content_type
      });

      console.log(`📝 [UPLOAD-INTEGRATED] Criados ${chunks.length} chunks para o documento`);

      // 4. Buscar API key do Jina
      const { data: apiKeyData, error: apiKeyError } = await supabase
        .from('api_keys_config')
        .select('api_key')
        .eq('servico', 'jina')
        .eq('ativo', true)
        .single();

      if (apiKeyError || !apiKeyData) {
        throw new Error(`API key do Jina não encontrada: ${apiKeyError?.message}`);
      }

      const JINA_API_KEY = apiKeyData.api_key;
      console.log('🔑 [UPLOAD-INTEGRATED] API key do Jina encontrada');

      // 5. Processar cada chunk
      const documentIds: string[] = [];
      
      for (let i = 0; i < chunks.length; i++) {
        const chunk = chunks[i];
        
        console.log(`📝 [UPLOAD-INTEGRATED] Processando chunk ${i + 1}/${chunks.length}`);
        
        // 5.1. Gerar embedding usando Jina API diretamente
        const embedding = await generateJinaEmbedding(chunk.content, JINA_API_KEY);
        console.log(`✅ [UPLOAD-INTEGRATED] Embedding gerado para chunk ${i + 1}: ${embedding.length} dimensões`);

        // 5.2. Salvar chunk na rag_knowledge_base
        const { data: documentData, error: documentError } = await supabase
          .from('rag_knowledge_base')
          .insert({
            titulo: chunks.length > 1 ? `${title} - Parte ${i + 1}` : title,
            texto: chunk.content,
            content_type,
            competencia: competencia || 'geral',
            tags: tags || [],
            embedding: `[${embedding.join(',')}]`,
            uploaded_by: finalUploadedBy,
            processing_status: 'active',
            upload_date: new Date().toISOString(),
            access_count: 0,
            quality_score: calculateQualityScore(chunk.content, metadata),
            file_size: metadata?.file_size,
            is_active: true
          })
          .select('id')
          .single();

        if (documentError) {
          console.error(`❌ [UPLOAD-INTEGRATED] Erro ao salvar chunk ${i}:`, documentError);
          throw new Error(`Erro ao salvar chunk ${i}: ${documentError.message}`);
        }

        documentIds.push(documentData.id);
        console.log(`✅ [UPLOAD-INTEGRATED] Chunk ${i + 1} salvo: ${documentData.id}`);
      }

      // 6. Atualizar status de processamento para sucesso
      const processingTime = Date.now() - startTime;
      
      await supabase
        .from('rag_file_processing')
        .update({
          status: 'completed',
          chunks_created: chunks.length,
          processing_time_ms: processingTime,
          rag_document_ids: documentIds,
          completed_at: new Date().toISOString()
        })
        .eq('id', processingId);

      console.log(`🎉 [UPLOAD-INTEGRATED] Documento processado com sucesso: ${chunks.length} chunks em ${processingTime}ms`);

      return new Response(
        JSON.stringify({
          success: true,
          document_id: processingId,
          chunks_created: chunks.length,
          processing_time_ms: processingTime,
          message: 'Documento processado com embeddings Jina v3'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );

    } catch (processingError) {
      // Atualizar status para falha
      await supabase
        .from('rag_file_processing')
        .update({
          status: 'failed',
          error_details: { 
            message: processingError.message,
            timestamp: new Date().toISOString()
          },
          completed_at: new Date().toISOString()
        })
        .eq('id', processingId);

      throw processingError;
    }

  } catch (error) {
    console.error('❌ [UPLOAD-INTEGRATED] Erro geral:', error);
    
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message || 'Erro interno no processamento'
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

// Função para gerar embedding usando Jina API diretamente
async function generateJinaEmbedding(text: string, apiKey: string): Promise<number[]> {
  console.log('🧠 [JINA-DIRECT] Gerando embedding...');
  
  const response = await fetch('https://api.jina.ai/v1/embeddings', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    },
    body: JSON.stringify({
      model: 'jina-embeddings-v3',
      input: [text],
      task: 'retrieval.passage',
      dimensions: 1024
    })
  });

  if (!response.ok) {
    const errorData = await response.text();
    console.error('❌ [JINA-DIRECT] Erro da API Jina:', errorData);
    throw new Error(`Jina API error: ${response.status} - ${errorData}`);
  }

  const result = await response.json();
  
  if (!result.data || !result.data[0] || !result.data[0].embedding) {
    throw new Error('Resposta inválida da API Jina');
  }

  return result.data[0].embedding;
}

// Função para chunking inteligente (copiada da função original)
interface ChunkingOptions {
  maxTokens: number;
  overlapWords: number;
  contentType: string;
}

interface Chunk {
  content: string;
  startIndex: number;
  endIndex: number;
  metadata: any;
}

function performIntelligentChunking(content: string, options: ChunkingOptions): Chunk[] {
  const { maxTokens, overlapWords, contentType } = options;
  const chunks: Chunk[] = [];
  
  // Estimativa: 1 token ≈ 4 caracteres em português
  const maxChars = maxTokens * 4;
  const overlapChars = overlapWords * 6;
  
  // Estratégias específicas por tipo de conteúdo
  let splitStrategy: RegExp;
  
  switch (contentType) {
    case 'redacao_modelo':
      splitStrategy = /\n\s*\n/;
      break;
    case 'guia_gramatical':
      splitStrategy = /(?:\n\s*\n|\d+\.|[A-Z][^.]*:)/;
      break;
    default:
      splitStrategy = /\n\s*\n/;
  }
  
  // Dividir conteúdo em seções
  const sections = content.split(splitStrategy).filter(section => section.trim().length > 0);
  
  let currentChunk = '';
  let chunkStartIndex = 0;
  
  for (let i = 0; i < sections.length; i++) {
    const section = sections[i].trim();
    const potentialChunk = currentChunk + (currentChunk ? '\n\n' : '') + section;
    
    if (potentialChunk.length <= maxChars) {
      currentChunk = potentialChunk;
    } else {
      if (currentChunk) {
        chunks.push({
          content: currentChunk,
          startIndex: chunkStartIndex,
          endIndex: chunkStartIndex + currentChunk.length,
          metadata: {
            chunkIndex: chunks.length,
            contentType,
            sectionCount: currentChunk.split(/\n\s*\n/).length
          }
        });
        
        const overlapText = getOverlapText(currentChunk, overlapChars);
        chunkStartIndex += currentChunk.length - overlapText.length;
        currentChunk = overlapText + (overlapText ? '\n\n' : '') + section;
      } else {
        const largeSectionChunks = splitLargeSection(section, maxChars, overlapChars);
        largeSectionChunks.forEach(chunk => {
          chunks.push({
            content: chunk,
            startIndex: chunkStartIndex,
            endIndex: chunkStartIndex + chunk.length,
            metadata: {
              chunkIndex: chunks.length,
              contentType,
              isLargeSectionSplit: true
            }
          });
          chunkStartIndex += chunk.length;
        });
        currentChunk = '';
      }
    }
  }
  
  if (currentChunk) {
    chunks.push({
      content: currentChunk,
      startIndex: chunkStartIndex,
      endIndex: chunkStartIndex + currentChunk.length,
      metadata: {
        chunkIndex: chunks.length,
        contentType,
        sectionCount: currentChunk.split(/\n\s*\n/).length
      }
    });
  }
  
  return chunks;
}

function getOverlapText(text: string, maxOverlapChars: number): string {
  if (text.length <= maxOverlapChars) return text;
  
  const overlapText = text.slice(-maxOverlapChars);
  const sentenceEnd = overlapText.lastIndexOf('.');
  if (sentenceEnd > maxOverlapChars * 0.5) {
    return overlapText.slice(sentenceEnd + 1).trim();
  }
  
  const wordBreak = overlapText.lastIndexOf(' ');
  if (wordBreak > maxOverlapChars * 0.3) {
    return overlapText.slice(wordBreak + 1).trim();
  }
  
  return overlapText;
}

function splitLargeSection(section: string, maxChars: number, overlapChars: number): string[] {
  const chunks: string[] = [];
  let currentPos = 0;
  
  while (currentPos < section.length) {
    const endPos = Math.min(currentPos + maxChars, section.length);
    let chunkText = section.slice(currentPos, endPos);
    
    if (endPos < section.length) {
      const lastPeriod = chunkText.lastIndexOf('.');
      const lastSpace = chunkText.lastIndexOf(' ');
      
      if (lastPeriod > chunkText.length * 0.7) {
        chunkText = chunkText.slice(0, lastPeriod + 1);
      } else if (lastSpace > chunkText.length * 0.5) {
        chunkText = chunkText.slice(0, lastSpace);
      }
    }
    
    chunks.push(chunkText.trim());
    currentPos += chunkText.length - Math.min(overlapChars, chunkText.length * 0.2);
  }
  
  return chunks;
}

function calculateQualityScore(content: string, metadata?: any): number {
  let score = 0.5;
  
  const length = content.length;
  if (length >= 200 && length <= 2000) {
    score += 0.2;
  } else if (length > 100 && length < 200) {
    score += 0.1;
  } else if (length > 2000 && length < 5000) {
    score += 0.1;
  }
  
  const paragraphs = content.split(/\n\s*\n/).filter(p => p.trim().length > 0);
  const sentences = content.split(/[.!?]+/).filter(s => s.trim().length > 0);
  
  if (paragraphs.length >= 2) score += 0.1;
  if (sentences.length >= 3) score += 0.1;
  
  if (metadata?.readability_score) {
    const readability = metadata.readability_score;
    if (readability >= 70) score += 0.2;
    else if (readability >= 50) score += 0.1;
  }
  
  const words = content.toLowerCase().split(/\s+/).filter(w => w.length > 3);
  const uniqueWords = new Set(words);
  const vocabularyDiversity = uniqueWords.size / Math.max(words.length, 1);
  
  if (vocabularyDiversity > 0.7) score += 0.1;
  else if (vocabularyDiversity > 0.5) score += 0.05;
  
  const connectiveWords = ['portanto', 'assim', 'dessa forma', 'além disso', 'por outro lado', 'contudo', 'entretanto'];
  const connectiveCount = connectiveWords.reduce((count, word) => {
    return count + (content.toLowerCase().includes(word) ? 1 : 0);
  }, 0);
  
  if (connectiveCount >= 3) score += 0.1;
  else if (connectiveCount >= 1) score += 0.05;
  
  return Math.max(0, Math.min(1, score));
}