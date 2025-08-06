import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0"
import { corsHeaders } from "../_shared/cors.ts"
import { createAICostTracker, CostCalculator } from '../_shared/ai-cost-tracker.ts'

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
    const tracker = createAICostTracker() // ← NOVO: Criar tracker
    const userId = body.user_id || null // ← NOVO: Capturar user_id se fornecido

    // Rota 1: Gerar embedding para uma query (usado pelo RAG do chat)
    if (body.input && !body.content) {
      console.log('🔍 [JINA-TRACKING] Gerando embedding para query...')
      const inputArray = Array.isArray(body.input) ? body.input : [body.input]
      
      const startTime = Date.now()
      const embeddings = await generateJinaEmbeddings(
        inputArray,
        {
          model: 'jina-embeddings-v2-base-pt', // Modelo otimizado para português
          task: 'retrieval.query',
          dimensions: 1024,
          late_chunking: false,
          normalized: true,
          truncate: true
        },
        tracker, // ← NOVO: Passar tracker
        userId,  // ← NOVO: Passar userId
        'query_embedding', // ← NOVO: Tipo de operação
        Date.now() - startTime // ← NOVO: Tempo de resposta
      )

      return new Response(
        JSON.stringify({
          data: embeddings.data,
          usage_info: { // ← NOVO: Informações de uso
            total_tokens: embeddings.usage?.total_tokens || 0,
            cost_usd: embeddings.cost_usd || 0,
            operation_type: 'query_embedding'
          }
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Rota 2: Processar documento completo para RAG
    if (body.content) {
      console.log('📄 [JINA-TRACKING] Processando documento para RAG...')
      const request: EmbeddingRequest = body
      
      // Criar chunks do conteúdo
      const chunkSize = request.options?.chunk_size || 500
      const chunks = createChunks(request.content, chunkSize)
      console.log(`📝 Criados ${chunks.length} chunks de ~${chunkSize} caracteres`)
    
      // Gerar embeddings com Jina v4
      const startTime = Date.now()
      const embeddings = await generateJinaEmbeddings(
        chunks.map(chunk => chunk.content),
        {
          model: 'jina-embeddings-v2-base-pt',
          task: 'retrieval.passage',
          dimensions: request.options?.dimensions || 1024,
          late_chunking: request.options?.use_late_chunking || false,
          normalized: true,
          truncate: true
        },
        tracker, // ← NOVO: Passar tracker
        userId,  // ← NOVO: Passar userId
        'document_embedding', // ← NOVO: Tipo de operação
        Date.now() - startTime // ← NOVO: Tempo de resposta
      )

      // Salvar no banco de dados
      const documentsToInsert = chunks.map((chunk, index) => ({
        titulo: request.metadata.title,
        texto: chunk.content,
        competencia: request.metadata.competencia || 'geral',
        tema: request.metadata.tema || null,
        tipo: request.metadata.content_type,
        fonte: request.metadata.source_url || 'upload',
        ativo: true,
        embedding: JSON.stringify(embeddings.data[index].embedding),
        uploaded_by: userId
      }))

      const { data: insertedDocs, error: insertError } = await supabase
        .from('rag_knowledge_base')
        .insert(documentsToInsert)
        .select('id')

      if (insertError) {
        console.error('❌ Erro ao salvar no banco:', insertError)
        throw new Error(`Erro ao salvar documentos: ${insertError.message}`)
      }

      console.log(`✅ [JINA-TRACKING] ${insertedDocs.length} documentos salvos com sucesso`)

      return new Response(
        JSON.stringify({
          success: true,
          documents_created: insertedDocs.length,
          chunks_processed: chunks.length,
          usage_info: { // ← NOVO: Informações de uso
            total_tokens: embeddings.usage?.total_tokens || 0,
            cost_usd: embeddings.cost_usd || 0,
            operation_type: 'document_embedding',
            documents_created: insertedDocs.length
          }
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Rota 3: Busca por similaridade
    if (body.query && body.similarity_search) {
      console.log('🔍 [JINA-TRACKING] Realizando busca por similaridade...')
      
      // Gerar embedding da query
      const startTime = Date.now()
      const queryEmbedding = await generateJinaEmbeddings(
        [body.query],
        {
          model: 'jina-embeddings-v2-base-pt',
          task: 'retrieval.query',
          dimensions: 1024,
          late_chunking: false,
          normalized: true,
          truncate: true
        },
        tracker, // ← NOVO: Passar tracker
        userId,  // ← NOVO: Passar userId
        'similarity_search', // ← NOVO: Tipo de operação
        Date.now() - startTime // ← NOVO: Tempo de resposta
      )

      // Buscar documentos similares
      const { data: similarDocs, error: searchError } = await supabase.rpc('rag_search', {
        query_text: body.query,
        match_threshold: body.threshold || 0.7,
        match_count: body.limit || 5
      })

      if (searchError) {
        console.error('❌ Erro na busca:', searchError)
        throw new Error(`Erro na busca: ${searchError.message}`)
      }

      return new Response(
        JSON.stringify({
          results: similarDocs || [],
          query_embedding: queryEmbedding.data[0].embedding,
          usage_info: { // ← NOVO: Informações de uso
            total_tokens: queryEmbedding.usage?.total_tokens || 0,
            cost_usd: queryEmbedding.cost_usd || 0,
            operation_type: 'similarity_search',
            results_found: similarDocs?.length || 0
          }
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    return new Response(
      JSON.stringify({ error: 'Parâmetros inválidos. Use "input" para query, "content" para documento, ou "query" + "similarity_search" para busca.' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('❌ [JINA-TRACKING] Erro:', error)
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})

// 🧠 FUNÇÕES AUXILIARES - COM TRACKING
async function generateJinaEmbeddings(
  input: string[],
  options: {
    model: string
    task: string
    dimensions: number
    late_chunking: boolean
    normalized: boolean
    truncate: boolean
  },
  tracker: any, // ← NOVO
  userId: string | null, // ← NOVO
  operationType: 'query_embedding' | 'document_embedding' | 'similarity_search', // ← NOVO
  responseTime?: number // ← NOVO
): Promise<JinaEmbeddingResponse & { cost_usd?: number }> {
  const startTime = Date.now()
  
  try {
    const response = await fetch('https://api.jina.ai/v1/embeddings', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${Deno.env.get('JINA_API_KEY')}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({
        model: options.model,
        input: input,
        task: options.task,
        dimensions: options.dimensions,
        late_chunking: options.late_chunking,
        normalized: options.normalized,
        truncate: options.truncate
      })
    })

    const actualResponseTime = responseTime || (Date.now() - startTime)

    if (!response.ok) {
      const errorData = await response.text()
      const error = `Jina API error: ${response.status} ${response.statusText} - ${errorData}`
      
      // ← NOVO: Registrar erro
      await tracker.logEmbeddingsUsage({
        user_id: userId,
        operation_type: operationType,
        text_length: input.join(' ').length,
        tokens_used: 0,
        cost_usd: 0,
        function_name: 'jina-embeddings',
        response_time_ms: actualResponseTime,
        success: false,
        error_message: error
      })
      
      throw new Error(error)
    }

    const result = await response.json()
    
    // ← NOVO: Calcular custo e registrar uso
    const totalTextLength = input.join(' ').length
    const estimatedTokens = Math.ceil(totalTextLength / 4) // Aproximação: 4 chars = 1 token
    const cost = CostCalculator.calculateJinaCost(totalTextLength)
    
    // Registrar uso bem-sucedido
    await tracker.logEmbeddingsUsage({
      user_id: userId,
      operation_type: operationType,
      text_length: totalTextLength,
      tokens_used: result.usage?.total_tokens || estimatedTokens,
      cost_usd: cost,
      function_name: 'jina-embeddings',
      response_time_ms: actualResponseTime,
      success: true
    })

    console.log(`💰 [JINA-TRACKING] Custo registrado: $${cost} (${estimatedTokens} tokens, ${totalTextLength} chars)`)

    // Adicionar informações de custo ao resultado
    return {
      ...result,
      cost_usd: cost
    }

  } catch (error) {
    // Se o erro não foi registrado ainda, registrar aqui
    if (!error.message.includes('Jina API error')) {
      await tracker.logEmbeddingsUsage({
        user_id: userId,
        operation_type: operationType,
        text_length: input.join(' ').length,
        tokens_used: 0,
        cost_usd: 0,
        function_name: 'jina-embeddings',
        response_time_ms: responseTime || (Date.now() - startTime),
        success: false,
        error_message: error.message
      })
    }
    
    throw error
  }
}

function createChunks(text: string, chunkSize: number): Array<{ content: string; start: number; end: number }> {
  const chunks: Array<{ content: string; start: number; end: number }> = []
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0)
  
  let currentChunk = ''
  let currentStart = 0
  
  for (let i = 0; i < sentences.length; i++) {
    const sentence = sentences[i].trim() + '.'
    
    if (currentChunk.length + sentence.length > chunkSize && currentChunk.length > 0) {
      chunks.push({
        content: currentChunk.trim(),
        start: currentStart,
        end: currentStart + currentChunk.length
      })
      currentChunk = sentence
      currentStart = currentStart + currentChunk.length
    } else {
      currentChunk += (currentChunk.length > 0 ? ' ' : '') + sentence
    }
  }
  
  // Adicionar o último chunk se não estiver vazio
  if (currentChunk.trim().length > 0) {
    chunks.push({
      content: currentChunk.trim(),
      start: currentStart,
      end: currentStart + currentChunk.length
    })
  }
  
  return chunks
}

function categorizeContent(content: string): {
  competencia: string
  tema: string
  content_type: string
} {
  const competenciaKeywords = {
    'C1': ['norma culta', 'gramática', 'ortografia', 'sintaxe', 'morfologia'],
    'C2': ['conhecimento', 'repertório', 'área de conhecimento', 'interdisciplinar'],
    'C3': ['argumentação', 'informações', 'fatos', 'opiniões', 'seleção'],
    'C4': ['coesão', 'coerência', 'articulação', 'conectivos', 'progressão'],
    'C5': ['proposta', 'intervenção', 'solução', 'direitos humanos', 'cidadania']
  }

  const contentLower = content.toLowerCase()
  
  // Detectar competência
  let competencia = 'geral'
  let maxMatches = 0
  
  for (const [comp, keywords] of Object.entries(competenciaKeywords)) {
    const matches = keywords.filter(keyword => contentLower.includes(keyword)).length
    if (matches > maxMatches) {
      maxMatches = matches
      competencia = comp
    }
  }

  // Detectar tema (simplificado)
  let tema = 'geral'
  const temaKeywords = {
    'tecnologia': ['tecnologia', 'digital', 'internet', 'redes sociais'],
    'educacao': ['educação', 'escola', 'ensino', 'aprendizagem'],
    'meio_ambiente': ['meio ambiente', 'sustentabilidade', 'ecologia', 'natureza'],
    'saude': ['saúde', 'medicina', 'doença', 'tratamento'],
    'sociedade': ['sociedade', 'social', 'comunidade', 'cidadão']
  }

  for (const [temaKey, keywords] of Object.entries(temaKeywords)) {
    if (keywords.some(keyword => contentLower.includes(keyword))) {
      tema = temaKey
      break
    }
  }

  // Detectar tipo de conteúdo
  let content_type = 'extra'
  if (contentLower.includes('cartilha') || contentLower.includes('manual')) {
    content_type = 'cartilha'
  } else if (contentLower.includes('redação') && contentLower.includes('1000')) {
    content_type = 'redacao_modelo'
  } else if (contentLower.includes('gramática') || contentLower.includes('língua')) {
    content_type = 'guia_gramatical'
  } else if (contentLower.includes('repertório') || contentLower.includes('conhecimento')) {
    content_type = 'repertorio'
  }

  return { competencia, tema, content_type }
}