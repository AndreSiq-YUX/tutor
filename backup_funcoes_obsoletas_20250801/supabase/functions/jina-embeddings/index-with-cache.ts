import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0"
import { corsHeaders } from "../_shared/cors.ts"
import { createAICostTracker, CostCalculator } from '../_shared/ai-cost-tracker.ts'
import { createIntelligentCache } from '../_shared/intelligent-cache.ts'

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
)

interface EmbeddingRequest {
  content: string
  metadata: {
    title: string
    content_type: 'cartilha' | 'redacao_modelo' | 'guia_gramatical' | 'repertorio' | 'tema'
    competencia?: string
    tema?: string
    source_url?: string
  }
  options?: {
    chunk_size?: number
    use_late_chunking?: boolean
    auto_categorize?: boolean
    dimensions?: number
  }
}

interface JinaEmbeddingResponse {
  data: Array<{
    embedding: number[]
    index: number
  }>
  usage?: {
    total_tokens: number
    prompt_tokens: number
  }
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const body = await req.json()
    const tracker = createAICostTracker()
    const cache = createIntelligentCache() // ← NOVO: Criar cache
    const userId = body.user_id || null
    const startTime = Date.now()

    // Rota 1: Gerar embedding para uma query (usado pelo RAG do chat)
    if (body.input && !body.content) {
      const input = body.input
      const operationType = body.operation_type || 'query_embedding'
      
      console.log(`🔍 Processando embedding para query: "${input.substring(0, 50)}..."`)

      // ← NOVO: Verificar cache primeiro
      const cachedEmbedding = await cache.getEmbedding(input)
      if (cachedEmbedding) {
        console.log('✅ Cache hit! Retornando embedding do cache')
        
        // Log do uso do cache (sem custo)
        await tracker.logEmbeddingsUsage({
          user_id: userId,
          operation_type: operationType,
          text_length: input.length,
          tokens_used: 0, // Cache não usa tokens
          cost_usd: 0, // Cache não tem custo
          function_name: 'jina-embeddings',
          response_time_ms: Date.now() - startTime,
          success: true,
          cached: true // ← NOVO: Indicar que veio do cache
        })

        return new Response(
          JSON.stringify({
            data: [{ embedding: cachedEmbedding, index: 0 }],
            usage: { total_tokens: 0, prompt_tokens: 0 },
            cached: true,
            cache_hit: true,
            usage_info: {
              tokens_used: 0,
              cost_usd: 0,
              cached: true,
              response_time_ms: Date.now() - startTime
            }
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Se não está no cache, fazer chamada para API
      console.log('❌ Cache miss, fazendo chamada para API Jina')

      const jinaResponse = await fetch('https://api.jina.ai/v1/embeddings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${Deno.env.get('JINA_API_KEY')}`
        },
        body: JSON.stringify({
          input: [input],
          model: 'jina-embeddings-v3',
          dimensions: body.dimensions || 1024,
          late_chunking: body.use_late_chunking || false,
          embedding_type: 'float'
        })
      })

      if (!jinaResponse.ok) {
        const errorText = await jinaResponse.text()
        console.error('❌ Erro na API Jina:', errorText)
        
        // Log do erro
        await tracker.logEmbeddingsUsage({
          user_id: userId,
          operation_type: operationType,
          text_length: input.length,
          tokens_used: 0,
          cost_usd: 0,
          function_name: 'jina-embeddings',
          response_time_ms: Date.now() - startTime,
          success: false,
          error_message: `Jina API error: ${jinaResponse.status}`
        })

        throw new Error(`Jina API error: ${jinaResponse.status} - ${errorText}`)
      }

      const jinaData: JinaEmbeddingResponse = await jinaResponse.json()
      const embedding = jinaData.data[0].embedding
      const tokensUsed = jinaData.usage?.total_tokens || Math.ceil(input.length / 4)
      const cost = CostCalculator.calculateJinaCost(tokensUsed)

      // ← NOVO: Salvar no cache
      await cache.cacheEmbedding(input, embedding, userId)
      console.log('💾 Embedding salvo no cache')

      // Log do uso da API
      await tracker.logEmbeddingsUsage({
        user_id: userId,
        operation_type: operationType,
        text_length: input.length,
        tokens_used: tokensUsed,
        cost_usd: cost,
        function_name: 'jina-embeddings',
        response_time_ms: Date.now() - startTime,
        success: true,
        cached: false
      })

      return new Response(
        JSON.stringify({
          data: jinaData.data,
          usage: jinaData.usage || { total_tokens: tokensUsed, prompt_tokens: tokensUsed },
          cached: false,
          cache_hit: false,
          usage_info: {
            tokens_used: tokensUsed,
            cost_usd: cost,
            cached: false,
            response_time_ms: Date.now() - startTime
          }
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Rota 2: Processar documento completo para RAG
    if (body.content && body.metadata) {
      const { content, metadata, options = {} } = body as EmbeddingRequest
      
      console.log(`📄 Processando documento: ${metadata.title}`)

      // ← NOVO: Verificar cache para documento completo
      const documentKey = `${metadata.title}_${content.substring(0, 100)}`
      const cachedResult = await cache.getCachedRAGResult(documentKey)
      
      if (cachedResult) {
        console.log('✅ Cache hit para documento completo!')
        
        await tracker.logEmbeddingsUsage({
          user_id: userId,
          operation_type: 'document_embedding',
          text_length: content.length,
          tokens_used: 0,
          cost_usd: 0,
          function_name: 'jina-embeddings',
          response_time_ms: Date.now() - startTime,
          success: true,
          cached: true
        })

        return new Response(
          JSON.stringify({
            ...cachedResult,
            cached: true,
            cache_hit: true
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Processar documento (lógica original)
      const chunkSize = options.chunk_size || 1000
      const chunks = chunkText(content, chunkSize)
      
      console.log(`📝 Dividido em ${chunks.length} chunks`)

      const embeddings = []
      let totalTokens = 0
      let totalCost = 0

      // Processar cada chunk
      for (let i = 0; i < chunks.length; i++) {
        const chunk = chunks[i]
        
        // ← NOVO: Verificar cache para cada chunk
        const cachedChunkEmbedding = await cache.getEmbedding(chunk)
        
        if (cachedChunkEmbedding) {
          console.log(`✅ Cache hit para chunk ${i + 1}`)
          embeddings.push({
            chunk_index: i,
            chunk_text: chunk,
            embedding: cachedChunkEmbedding,
            cached: true
          })
          continue
        }

        // Se não está no cache, fazer chamada para API
        console.log(`🔄 Processando chunk ${i + 1}/${chunks.length}`)

        const jinaResponse = await fetch('https://api.jina.ai/v1/embeddings', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${Deno.env.get('JINA_API_KEY')}`
          },
          body: JSON.stringify({
            input: [chunk],
            model: 'jina-embeddings-v3',
            dimensions: options.dimensions || 1024,
            late_chunking: options.use_late_chunking || false,
            embedding_type: 'float'
          })
        })

        if (!jinaResponse.ok) {
          const errorText = await jinaResponse.text()
          console.error(`❌ Erro no chunk ${i + 1}:`, errorText)
          continue
        }

        const jinaData: JinaEmbeddingResponse = await jinaResponse.json()
        const embedding = jinaData.data[0].embedding
        const tokensUsed = jinaData.usage?.total_tokens || Math.ceil(chunk.length / 4)
        const cost = CostCalculator.calculateJinaCost(tokensUsed)

        totalTokens += tokensUsed
        totalCost += cost

        // ← NOVO: Salvar chunk no cache
        await cache.cacheEmbedding(chunk, embedding, userId)

        embeddings.push({
          chunk_index: i,
          chunk_text: chunk,
          embedding: embedding,
          cached: false
        })

        // Pequena pausa para não sobrecarregar a API
        if (i < chunks.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 100))
        }
      }

      // Preparar resultado final
      const result = {
        document_id: crypto.randomUUID(),
        metadata: metadata,
        chunks: embeddings,
        total_chunks: chunks.length,
        processing_stats: {
          total_tokens: totalTokens,
          total_cost_usd: totalCost,
          cached_chunks: embeddings.filter(e => e.cached).length,
          api_calls: embeddings.filter(e => !e.cached).length,
          processing_time_ms: Date.now() - startTime
        }
      }

      // ← NOVO: Salvar resultado completo no cache
      await cache.cacheRAGResult(documentKey, result)

      // Log do processamento completo
      await tracker.logEmbeddingsUsage({
        user_id: userId,
        operation_type: 'document_embedding',
        text_length: content.length,
        tokens_used: totalTokens,
        cost_usd: totalCost,
        document_id: result.document_id,
        function_name: 'jina-embeddings',
        response_time_ms: Date.now() - startTime,
        success: true,
        cached: false
      })

      console.log(`✅ Documento processado: ${embeddings.length} embeddings gerados`)
      console.log(`💰 Custo total: $${totalCost.toFixed(6)}`)
      console.log(`📊 Cache hits: ${embeddings.filter(e => e.cached).length}/${embeddings.length}`)

      return new Response(
        JSON.stringify({
          ...result,
          cached: false,
          cache_hit: false
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Rota 3: Busca por similaridade
    if (body.query && body.collection) {
      const { query, collection, limit = 5, threshold = 0.7 } = body
      
      console.log(`🔍 Busca por similaridade: "${query.substring(0, 50)}..."`)

      // ← NOVO: Verificar cache para busca
      const searchKey = `search_${query}_${collection}_${limit}_${threshold}`
      const cachedSearch = await cache.getCachedRAGResult(searchKey, 0.95) // Threshold alto para buscas
      
      if (cachedSearch) {
        console.log('✅ Cache hit para busca!')
        
        await tracker.logEmbeddingsUsage({
          user_id: userId,
          operation_type: 'similarity_search',
          text_length: query.length,
          tokens_used: 0,
          cost_usd: 0,
          function_name: 'jina-embeddings',
          response_time_ms: Date.now() - startTime,
          success: true,
          cached: true
        })

        return new Response(
          JSON.stringify({
            ...cachedSearch,
            cached: true,
            cache_hit: true
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Gerar embedding da query (pode usar cache)
      const queryEmbedding = await cache.getEmbedding(query)
      let tokensUsed = 0
      let cost = 0

      let finalQueryEmbedding = queryEmbedding

      if (!queryEmbedding) {
        // Fazer chamada para API se não estiver no cache
        const jinaResponse = await fetch('https://api.jina.ai/v1/embeddings', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${Deno.env.get('JINA_API_KEY')}`
          },
          body: JSON.stringify({
            input: [query],
            model: 'jina-embeddings-v3',
            dimensions: 1024,
            embedding_type: 'float'
          })
        })

        if (!jinaResponse.ok) {
          throw new Error(`Jina API error: ${jinaResponse.status}`)
        }

        const jinaData: JinaEmbeddingResponse = await jinaResponse.json()
        finalQueryEmbedding = jinaData.data[0].embedding
        tokensUsed = jinaData.usage?.total_tokens || Math.ceil(query.length / 4)
        cost = CostCalculator.calculateJinaCost(tokensUsed)

        // Salvar no cache
        await cache.cacheEmbedding(query, finalQueryEmbedding, userId)
      }

      // Buscar documentos similares
      const { data: documents, error } = await supabase
        .from('rag_knowledge_base')
        .select('*')
        .eq('collection', collection)
        .not('embedding', 'is', null)

      if (error) {
        throw new Error(`Database error: ${error.message}`)
      }

      // Calcular similaridades
      const similarities = documents.map(doc => ({
        ...doc,
        similarity: cosineSimilarity(finalQueryEmbedding, doc.embedding)
      }))
      .filter(doc => doc.similarity >= threshold)
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, limit)

      const searchResult = {
        query,
        collection,
        results: similarities,
        total_found: similarities.length,
        search_params: { limit, threshold },
        processing_stats: {
          tokens_used: tokensUsed,
          cost_usd: cost,
          cached_query: !!queryEmbedding,
          response_time_ms: Date.now() - startTime
        }
      }

      // ← NOVO: Salvar busca no cache
      await cache.cacheRAGResult(searchKey, searchResult)

      // Log da busca
      await tracker.logEmbeddingsUsage({
        user_id: userId,
        operation_type: 'similarity_search',
        text_length: query.length,
        tokens_used: tokensUsed,
        cost_usd: cost,
        function_name: 'jina-embeddings',
        response_time_ms: Date.now() - startTime,
        success: true,
        cached: false
      })

      console.log(`🎯 Encontrados ${similarities.length} documentos similares`)

      return new Response(
        JSON.stringify({
          ...searchResult,
          cached: false,
          cache_hit: false
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    return new Response(
      JSON.stringify({ error: 'Invalid request format' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('❌ Erro na função jina-embeddings:', error)
    
    return new Response(
      JSON.stringify({ 
        error: 'Internal server error',
        details: error.message 
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})

// Funções utilitárias (mantidas da versão original)
function chunkText(text: string, chunkSize: number): string[] {
  const chunks = []
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0)
  
  let currentChunk = ''
  
  for (const sentence of sentences) {
    const trimmedSentence = sentence.trim()
    if (currentChunk.length + trimmedSentence.length + 1 <= chunkSize) {
      currentChunk += (currentChunk ? '. ' : '') + trimmedSentence
    } else {
      if (currentChunk) {
        chunks.push(currentChunk + '.')
      }
      currentChunk = trimmedSentence
    }
  }
  
  if (currentChunk) {
    chunks.push(currentChunk + '.')
  }
  
  return chunks.length > 0 ? chunks : [text]
}

function cosineSimilarity(vecA: number[], vecB: number[]): number {
  if (vecA.length !== vecB.length) {
    throw new Error('Vectors must have the same length')
  }
  
  let dotProduct = 0
  let normA = 0
  let normB = 0
  
  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i]
    normA += vecA[i] * vecA[i]
    normB += vecB[i] * vecB[i]
  }
  
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB))
}