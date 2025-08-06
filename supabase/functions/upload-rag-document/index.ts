// Edge Function: upload-rag-document
// Parte do Sprint 1: Infraestrutura Backend
// Requisitos: 4.1, 4.2, 4.3, 4.4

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

interface DocumentUploadResponse {
  success: boolean;
  document_id?: string;
  chunks_created?: number;
  processing_time_ms?: number;
  error?: string;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  const startTime = Date.now();

  try {
    console.log('Iniciando função upload-rag-document');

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

    // Obter user_id do contexto de autenticação se não fornecido
    // Usar um usuário real existente se não fornecido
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

    // Verificar duplicata por hash se fornecido
    if (file_hash) {
      try {
        const { data: existingDoc } = await supabase
          .from('rag_knowledge_base')
          .select('id, titulo')
          .eq('file_hash', file_hash)
          .single();

        if (existingDoc) {
          return new Response(
            JSON.stringify({ 
              success: false, 
              error: `Documento duplicado encontrado: ${existingDoc.titulo}` 
            }),
            { status: 409, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
      } catch (error) {
        console.log('Erro ao verificar duplicata (campo file_hash pode não existir):', error.message);
      }
    }

    console.log(`Processando documento: ${title} (${content_type})`);

    // 2. Registrar início do processamento
    const { data: processingRecord, error: processingError } = await supabase
      .from('rag_file_processing')
      .insert({
        file_name: metadata?.original_filename || title,
        file_path: `virtual/${Date.now()}-${title.replace(/[^a-zA-Z0-9]/g, '_')}`,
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
        competencia,
        tags
      })
      .select('id')
      .single();

    if (processingError) {
      throw new Error(`Erro ao registrar processamento: ${processingError.message}`);
    }

    const processingId = processingRecord.id;

    try {
      // 3. Chunking inteligente do conteúdo
      const chunks = performIntelligentChunking(content, {
        maxTokens: 500,
        overlapWords: 50,
        contentType: content_type
      });

      console.log(`Criados ${chunks.length} chunks para o documento`);

      // 4. Processar cada chunk
      const documentIds: string[] = [];
      
      for (let i = 0; i < chunks.length; i++) {
        const chunk = chunks[i];
        
        // 4.1. Gerar embedding usando Jina v4
        console.log(`📝 Processando chunk ${i + 1}/${chunks.length}`);
        
        // 4.1. Gerar embedding usando Jina v4
        console.log(`📝 Gerando embedding para chunk ${i + 1}/${chunks.length}`);
        
        const embeddingResponse = await supabase.functions.invoke('jina-simple', {
          body: { 
            input: chunk.content
          }
        });

        if (embeddingResponse.error) {
          console.error(`❌ Erro ao gerar embedding para chunk ${i}:`, embeddingResponse.error);
          throw new Error(`Erro ao gerar embedding para chunk ${i}: ${embeddingResponse.error.message}`);
        }

        if (!embeddingResponse.data || !embeddingResponse.data.data || !embeddingResponse.data.data[0]) {
          console.error(`❌ Resposta inválida do jina-simple:`, embeddingResponse.data);
          throw new Error(`Resposta inválida do jina-simple para chunk ${i}`);
        }

        const embedding = embeddingResponse.data.data[0].embedding;
        console.log(`✅ Embedding Jina gerado para chunk ${i + 1}: ${embedding.length} dimensões`);

        // 4.2. Salvar chunk na rag_knowledge_base
        const { data: documentData, error: documentError } = await supabase
          .from('rag_knowledge_base')
          .insert({
            titulo: chunks.length > 1 ? `${title} - Parte ${i + 1}` : title,
            texto: chunk.content,
            content_type,
            competencia,
            tags,
            embedding: embedding ? `[${embedding.join(',')}]` : null,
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
          console.error(`Erro ao salvar chunk ${i}:`, documentError);
          throw new Error(`Erro ao salvar chunk ${i}: ${documentError.message}`);
        }

        documentIds.push(documentData.id);
      }

      // 5. Atualizar status de processamento para sucesso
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

      console.log(`Documento processado com sucesso: ${chunks.length} chunks em ${processingTime}ms`);

      const response: DocumentUploadResponse = {
        success: true,
        document_id: processingId,
        chunks_created: chunks.length,
        processing_time_ms: processingTime
      };

      return new Response(
        JSON.stringify(response),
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
    console.error('Erro na função upload-rag-document:', error);
    
    const response: DocumentUploadResponse = {
      success: false,
      error: error.message || 'Erro interno no processamento'
    };

    return new Response(
      JSON.stringify(response),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

// Função para chunking inteligente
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
  const overlapChars = overlapWords * 6; // Média de 6 chars por palavra
  
  // Estratégias específicas por tipo de conteúdo
  let splitStrategy: RegExp;
  
  switch (contentType) {
    case 'redacao_modelo':
      // Dividir por parágrafos para redações
      splitStrategy = /\n\s*\n/;
      break;
    case 'guia_gramatical':
      // Dividir por seções ou tópicos
      splitStrategy = /(?:\n\s*\n|\d+\.|[A-Z][^.]*:)/;
      break;
    default:
      // Estratégia padrão: parágrafos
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
      // Salvar chunk atual se não estiver vazio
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
        
        // Preparar próximo chunk com overlap
        const overlapText = getOverlapText(currentChunk, overlapChars);
        chunkStartIndex += currentChunk.length - overlapText.length;
        currentChunk = overlapText + (overlapText ? '\n\n' : '') + section;
      } else {
        // Seção muito grande, dividir por caracteres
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
  
  // Adicionar último chunk se houver conteúdo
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
  
  // Tentar encontrar uma quebra natural (fim de frase)
  const sentenceEnd = overlapText.lastIndexOf('.');
  if (sentenceEnd > maxOverlapChars * 0.5) {
    return overlapText.slice(sentenceEnd + 1).trim();
  }
  
  // Tentar encontrar uma quebra de palavra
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
    
    // Tentar terminar em uma quebra natural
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

// Função para gerar embedding mock baseado no conteúdo
function generateMockEmbedding(content: string): number[] {
  // Gerar embedding determinístico baseado no hash do conteúdo
  const hash = simpleHash(content);
  const embedding = [];
  
  // Usar o hash como seed para gerar 1024 valores consistentes
  let seed = hash;
  for (let i = 0; i < 1024; i++) {
    seed = (seed * 9301 + 49297) % 233280; // Linear congruential generator
    embedding.push((seed / 233280) * 2 - 1); // Normalizar para [-1, 1]
  }
  
  // Normalizar o vetor (importante para similaridade coseno)
  const magnitude = Math.sqrt(embedding.reduce((sum, val) => sum + val * val, 0));
  return embedding.map(val => val / magnitude);
}

// Função auxiliar para hash simples
function simpleHash(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  return Math.abs(hash);
}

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