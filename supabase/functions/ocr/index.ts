import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0"
import { corsHeaders } from "../_shared/cors.ts"

interface OCRRequest {
  image: string // Base64 encoded image
  options?: {
    language?: string
    enhance_quality?: boolean
    extract_structure?: boolean
  }
}

interface JinaVisionResponse {
  data: Array<{
    text: string
    confidence: number
    bounding_boxes?: Array<{
      x: number
      y: number
      width: number
      height: number
      text: string
    }>
  }>
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { image, options = {} }: OCRRequest = await req.json()

    // Validações
    if (!image) {
      return new Response(
        JSON.stringify({ error: 'Imagem é obrigatória' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Verificar se é base64 válido
    if (!image.startsWith('data:image/')) {
      return new Response(
        JSON.stringify({ error: 'Formato de imagem inválido. Use base64 com prefixo data:image/' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log('Iniciando OCR com Jina Vision API...')

    // Usar Jina Vision API para OCR
    const ocrResult = await performJinaOCR(image, options)

    // Processar e limpar o texto extraído
    const cleanedText = cleanExtractedText(ocrResult.data[0]?.text || '')

    // Validar se conseguiu extrair texto
    if (!cleanedText.trim()) {
      return new Response(
        JSON.stringify({ 
          error: 'Não foi possível extrair texto da imagem. Verifique se a imagem está clara e contém texto legível.',
          confidence: ocrResult.data[0]?.confidence || 0
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log(`OCR concluído. Texto extraído: ${cleanedText.length} caracteres`)

    return new Response(
      JSON.stringify({
        success: true,
        text: cleanedText,
        confidence: ocrResult.data[0]?.confidence || 0,
        word_count: cleanedText.split(/\s+/).length,
        character_count: cleanedText.length,
        bounding_boxes: ocrResult.data[0]?.bounding_boxes || [],
        processing_details: {
          language: options.language || 'pt',
          enhance_quality: options.enhance_quality !== false,
          extract_structure: options.extract_structure !== false
        }
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('Erro na função OCR:', error)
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

// 🔍 FUNÇÃO PRINCIPAL DE OCR COM JINA VISION
async function performJinaOCR(
  imageBase64: string,
  options: {
    language?: string
    enhance_quality?: boolean
    extract_structure?: boolean
  }
): Promise<JinaVisionResponse> {
  
  // Usar Jina Reader API para extrair texto de imagens
  const response = await fetch('https://r.jina.ai/', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${Deno.env.get('JINA_API_KEY')}`,
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    },
    body: JSON.stringify({
      url: imageBase64, // Jina Reader aceita data URLs
      options: {
        extract_images: true,
        extract_text: true,
        language: options.language || 'pt',
        format: 'text'
      }
    })
  })

  if (!response.ok) {
    const errorData = await response.text()
    console.error('Jina Reader API error:', errorData)
    
    // Fallback para OCR básico usando análise de imagem
    return await performBasicOCR(imageBase64, options)
  }

  const result = await response.json()
  
  return {
    data: [{
      text: result.data?.content || result.content || '',
      confidence: 0.85, // Estimativa para Jina Reader
      bounding_boxes: []
    }]
  }
}

// 🔄 FUNÇÃO DE FALLBACK PARA OCR BÁSICO
async function performBasicOCR(
  imageBase64: string,
  options: {
    language?: string
    enhance_quality?: boolean
    extract_structure?: boolean
  }
): Promise<JinaVisionResponse> {
  
  console.log('Usando OCR básico como fallback...')
  
  // Buscar chave da API do banco de dados
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  )

  const { data: apiKeyData, error: apiKeyError } = await supabase
    .from('secure_api_keys')
    .select('api_key')
    .eq('provider_name', 'openrouter')
    .single()

  if (apiKeyError) {
    throw new Error(`Erro ao buscar API key: ${apiKeyError.message}`)
  }

  // Usar OpenRouter com modelo de visão para OCR
  const openRouterResponse = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKeyData.api_key}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'https://tutor1000.com.br',
      'X-Title': 'Tutor1000 OCR'
    },
    body: JSON.stringify({
      model: 'google/gemini-pro-vision',
      messages: [{
        role: 'user',
        content: [
          {
            type: 'text',
            text: `Extraia todo o texto desta imagem de redação. Mantenha a formatação original, incluindo parágrafos e quebras de linha. Retorne apenas o texto extraído, sem comentários adicionais. Idioma: ${options.language || 'português'}.`
          },
          {
            type: 'image_url',
            image_url: {
              url: imageBase64
            }
          }
        ]
      }],
      max_tokens: 4000,
      temperature: 0.1
    })
  })

  if (!openRouterResponse.ok) {
    const errorData = await openRouterResponse.text()
    console.error('OpenRouter OCR error:', errorData)
    throw new Error(`OCR fallback failed: ${openRouterResponse.status} ${errorData}`)
  }

  const openRouterResult = await openRouterResponse.json()
  const extractedText = openRouterResult.choices?.[0]?.message?.content || ''

  return {
    data: [{
      text: extractedText,
      confidence: 0.75, // Estimativa para OCR via LLM
      bounding_boxes: []
    }]
  }
}

// 🧹 FUNÇÃO PARA LIMPAR TEXTO EXTRAÍDO
function cleanExtractedText(rawText: string): string {
  if (!rawText) return ''

  let cleaned = rawText
    // Remover caracteres de controle e não imprimíveis
    .replace(/[\x00-\x1F\x7F-\x9F]/g, ' ')
    // Normalizar espaços em branco
    .replace(/\s+/g, ' ')
    // Remover espaços no início e fim
    .trim()
    // Corrigir quebras de linha comuns em OCR
    .replace(/([a-z])\s+([a-z])/g, '$1$2') // Juntar palavras quebradas incorretamente
    // Corrigir pontuação comum
    .replace(/\s+([,.!?;:])/g, '$1') // Remover espaços antes de pontuação
    .replace(/([.!?])\s*([A-Z])/g, '$1 $2') // Garantir espaço após pontuação final
    // Corrigir aspas e parênteses
    .replace(/\s*"\s*/g, '"')
    .replace(/\s*'\s*/g, "'")
    .replace(/\s*\(\s*/g, ' (')
    .replace(/\s*\)\s*/g, ') ')

  // Detectar e corrigir parágrafos
  cleaned = cleaned
    .replace(/([.!?])\s*([A-Z][a-z])/g, '$1\n\n$2') // Quebrar parágrafos
    .replace(/\n\s*\n\s*\n/g, '\n\n') // Normalizar quebras duplas

  return cleaned
}