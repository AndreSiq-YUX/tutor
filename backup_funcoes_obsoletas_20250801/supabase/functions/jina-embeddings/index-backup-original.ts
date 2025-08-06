import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0"
import { corsHeaders } from "../_shared/cors.ts"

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
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const body = await req.json()

    // Rota 1: Gerar embedding para uma query (usado pelo RAG do chat)
    if (body.input && !body.content) {
      const inputArray = Array.isArray(body.input) ? body.input : [body.input]
      
      const embeddings = await generateJinaEmbeddings(
        inputArray,
        {
          model: 'jina-embeddings-v2-base-pt', // Modelo otimizado para português
          task: 'retrieval.query',
          dimensions: 1024,
          late_chunking: false,
          normalized: true,
          truncate: true
        }
      )
      
      return new Response(
        JSON.stringify(embeddings), 
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Rota 2: Processar e armazenar documento na base de conhecimento
    const { content, metadata, options = {} }: EmbeddingRequest = body

    // Validações
    if (!content || !metadata.title || !metadata.content_type) {
      return new Response(
        JSON.stringify({ error: 'Content, title e content_type são obrigatórios' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Processar conteúdo em chunks
    const chunks = createChunks(content, options.chunk_size || 1000)
    
    // Gerar embeddings com Jina v4
    const embeddings = await generateJinaEmbeddings(
      chunks.map(chunk => chunk.content),
      {
        model: 'jina-embeddings-v2-base-pt', // Modelo otimizado para português
        task: 'retrieval.passage',
        dimensions: options.dimensions || 1024,
        late_chunking: options.use_late_chunking !== false,
        normalized: false,
        truncate: true
      }
    )

    // Enriquecer metadata se solicitado
    let enhancedMetadata = { ...metadata }
    if (options.auto_categorize && metadata.content_type === 'tema') {
      enhancedMetadata = {
        ...enhancedMetadata,
        categoria: categorizarTema(metadata.title),
        dificuldade: estimarDificuldade(content),
        estatisticas: calcularEstatisticas(content)
      }
    }

    // Inserir no banco de dados
    const documentsToInsert = chunks.map((chunk, index) => ({
      title: metadata.title,
      content: chunk.content,
      content_type: metadata.content_type,
      competencia: metadata.competencia,
      tema: metadata.tema,
      source_url: metadata.source_url,
      embedding: embeddings.data[index].embedding,
      chunk_index: index,
      chunk_count: chunks.length,
      metadata: enhancedMetadata,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }))

    const { data: insertedDocs, error: insertError } = await supabase
      .from('rag_knowledge_base')
      .insert(documentsToInsert)
      .select()

    if (insertError) {
      console.error('Erro ao inserir documentos:', insertError)
      throw new Error('Falha ao salvar documentos no banco')
    }

    // Retornar resultado
    return new Response(
      JSON.stringify({
        success: true,
        documents_created: insertedDocs?.length || 0,
        chunks_processed: chunks.length,
        embeddings_generated: embeddings.data.length,
        metadata: enhancedMetadata,
        processing_details: {
          chunk_size: options.chunk_size || 1000,
          late_chunking: options.use_late_chunking !== false,
          dimensions: options.dimensions || 1024,
          auto_categorize: options.auto_categorize || false
        }
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('Erro na função jina-embeddings:', error)
    return new Response(
      JSON.stringify({ 
        error: error.message || 'Erro interno do servidor',
        details: error.stack 
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})

// 🧠 FUNÇÕES AUXILIARES
async function generateJinaEmbeddings(
  input: string[],
  options: {
    model: string
    task: string
    dimensions: number
    late_chunking: boolean
    normalized: boolean
    truncate: boolean
  }
): Promise<JinaEmbeddingResponse> {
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

  if (!response.ok) {
    const errorData = await response.text()
    throw new Error(`Jina API error: ${response.status} ${response.statusText} - ${errorData}`)
  }

  return await response.json()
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
  
  if (currentChunk.trim().length > 0) {
    chunks.push({
      content: currentChunk.trim(),
      start: currentStart,
      end: currentStart + currentChunk.length
    })
  }
  
  return chunks
}

function categorizarTema(tema: string): string {
  const palavrasChave = {
    sociedade: ['sociedade', 'social', 'violência', 'família', 'juventude', 'idoso', 'mulher', 'criança'],
    tecnologia: ['tecnologia', 'internet', 'digital', 'rede', 'artificial', 'inteligência', 'robô', 'automação'],
    educacao: ['educação', 'ensino', 'escola', 'universidade', 'professor', 'aluno', 'aprendizagem'],
    saude: ['saúde', 'doença', 'medicina', 'hospital', 'mental', 'física', 'bem-estar', 'sus'],
    'meio-ambiente': ['ambiente', 'sustentabilidade', 'natureza', 'poluição', 'clima', 'verde', 'energia'],
    politica: ['política', 'governo', 'democracia', 'eleição', 'público', 'estado', 'lei', 'direito']
  }

  const temaLower = tema.toLowerCase()
  
  for (const [categoria, palavras] of Object.entries(palavrasChave)) {
    if (palavras.some(palavra => temaLower.includes(palavra))) {
      return categoria
    }
  }
  
  return 'sociedade'
}

function estimarDificuldade(content: string): string {
  const palavrasComplexas = (content.match(/\b\w{10,}\b/g) || []).length
  const totalPalavras = content.split(/\s+/).length
  const complexidadeRatio = palavrasComplexas / totalPalavras
  
  if (complexidadeRatio < 0.1) return 'fácil'
  if (complexidadeRatio < 0.2) return 'médio'
  return 'difícil'
}

function calcularEstatisticas(content: string): any {
  const palavras = content.split(/\s+/).length
  const complexidade = estimarDificuldade(content)
  
  let mediaNotas = 750
  let aproveitamento = 70
  
  if (complexidade === 'fácil') {
    mediaNotas = 820
    aproveitamento = 85
  } else if (complexidade === 'difícil') {
    mediaNotas = 680
    aproveitamento = 55
  }
  
  return {
    mediaNotas,
    totalRedacoes: Math.floor(palavras / 10) + 50,
    aproveitamento
  }
} 