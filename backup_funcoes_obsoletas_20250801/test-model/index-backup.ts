import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders } from "../_shared/cors.ts"

interface TestModelRequest {
  task_id?: string;
  modelo?: string;
  prompt_teste?: string;
  parametros?: {
    temperature?: number;
    max_tokens?: number;
  };
  // Novos campos para teste de conectividade
  test_type?: 'connectivity' | 'model';
  servico?: string;
  api_key_id?: string;
}

interface TestModelResponse {
  success: boolean;
  latencia: number;
  tokens_usados: number;
  custo_estimado: number;
  resposta_preview?: string;
  erro?: string;
  modelo_usado: string;
}

// Custos estimados por modelo (por 1M tokens) - Atualizados conforme PRD
const MODEL_COSTS: Record<string, { input: number, output: number }> = {
  // OpenRouter
  'openai/gpt-4o': { input: 2.50, output: 10.00 },
  'openai/gpt-4-turbo': { input: 10.00, output: 30.00 },
  'openai/gpt-4': { input: 30.00, output: 60.00 },
  'openai/gpt-3.5-turbo': { input: 0.50, output: 1.50 },
  'deepseek/deepseek-r1': { input: 0.14, output: 0.28 },
  'google/gemini-2.0-flash-exp': { input: 0.075, output: 0.30 },
  'google/gemini-2.0-flash-thinking-exp': { input: 0.15, output: 0.60 },
  'google/gemini-exp-1206': { input: 1.25, output: 5.00 },
  'anthropic/claude-3.5-sonnet': { input: 3.00, output: 15.00 },
  
  // Perplexity 
  'llama-3.1-sonar-large-128k-online': { input: 1.00, output: 1.00 },
  'llama-3.1-sonar-small-128k-online': { input: 0.20, output: 0.20 },
  'llama-3.1-sonar-huge-128k-online': { input: 5.00, output: 5.00 },
  
  // OpenAI direto
  'gpt-4o': { input: 2.50, output: 10.00 },
  'gpt-4-turbo': { input: 10.00, output: 30.00 },
  'gpt-3.5-turbo': { input: 0.50, output: 1.50 },
  
  // Google direto
  'gemini-2.0-flash-exp': { input: 0.075, output: 0.30 },
  'gemini-exp-1206': { input: 1.25, output: 5.00 }
};

// Prompts de teste por task_id
const TEST_PROMPTS: Record<string, string> = {
  'fase1_proativa': 'Busque informações atuais sobre o tema "educação digital no Brasil" para uma redação do ENEM.',
  'correcao_c1': 'Analise a norma culta desta frase: "Os alunos precisa de mais oportunidades educacionais."',
  'correcao_c2': 'Avalie se o seguinte parágrafo desenvolve adequadamente o tema "Desafios da educação no Brasil": "A educação é importante para o país crescer economicamente."',
  'correcao_c3': 'Analise o repertório sociocultural deste trecho: "Segundo Paulo Freire, a educação deve ser libertadora e transformar a sociedade."',
  'correcao_c4': 'Avalie a coesão e coerência deste parágrafo: "A educação é fundamental. Porque ela forma cidadãos. Então o Brasil precisa investir mais."',
  'correcao_c5': 'Analise esta proposta de intervenção: "O governo deve investir em educação para melhorar o país."',
  'sintese_final': 'Faça uma síntese final das competências: C1=160, C2=180, C3=140, C4=160, C5=120.',
  'fase3_reativa': 'Busque fontes complementares sobre repertório em educação para fortalecer uma redação do ENEM.',
  'ia_chat': 'Olá! Sou um estudante do ENEM e tenho dúvidas sobre como estruturar minha redação.',
  'resumo_ia': 'Crie um resumo personalizado para um aluno que escreveu 5 redações com médias: C1=150, C2=170, C3=130, C4=160, C5=140.'
};

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { 
      status: 200,
      headers: corsHeaders 
    })
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
    )

    const body: TestModelRequest = await req.json()
    const { task_id, modelo, prompt_teste, parametros, test_type, servico, api_key_id } = body

    console.log(`Tipo de teste: ${test_type || 'model'}`)

    const startTime = Date.now()

    // Se for teste de conectividade, usar API Key específica
    if (test_type === 'connectivity' && servico && api_key_id) {
      console.log(`Testando conectividade para provedor: ${servico}`)

      const { data: apiKeyData, error: apiKeyError } = await supabaseClient
        .from('api_keys_config')
        .select('api_key')
        .eq('id', api_key_id)
        .eq('ativo', true)
        .single()

      if (apiKeyError || !apiKeyData) {
        return new Response(
          JSON.stringify({
            success: false,
            latencia: 0,
            tokens_usados: 0,
            custo_estimado: 0,
            erro: `API Key não encontrada ou inativa`,
            modelo_usado: 'connectivity-test'
          } as TestModelResponse),
          { 
            status: 200,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
          }
        )
      }

      // Prompt simples para teste de conectividade
      const promptConectividade = prompt_teste || 'Responda apenas "OK" para confirmar que você recebeu esta mensagem.'

      let response: any
      let tokensUsados = 0

      try {
        if (servico === 'perplexity') {
          response = await testPerplexityModel(apiKeyData.api_key, 'llama-3.1-sonar-small-128k-online', promptConectividade, 0.1, 50)
          tokensUsados = response.usage?.total_tokens || 50
        } else if (servico === 'openrouter') {
          response = await testOpenRouterModel(apiKeyData.api_key, 'openai/gpt-3.5-turbo', promptConectividade, 0.1, 50)
          tokensUsados = response.usage?.total_tokens || 50
        } else if (servico === 'openai') {
          response = await testOpenAIModel(apiKeyData.api_key, 'gpt-3.5-turbo', promptConectividade, 0.1, 50)
          tokensUsados = response.usage?.total_tokens || 50
        } else if (servico === 'google') {
          response = await testGoogleModel(apiKeyData.api_key, 'gemini-2.0-flash-exp', promptConectividade, 0.1, 50)
          tokensUsados = 50 // Estimativa para Google
        } else {
          throw new Error(`Provedor não suportado para teste de conectividade: ${servico}`)
        }

        const latencia = Date.now() - startTime
        const respostaTexto = extractTextFromResponse(response, servico)

        return new Response(
          JSON.stringify({
            success: true,
            latencia,
            tokens_usados: tokensUsados,
            custo_estimado: 0.001, // Custo mínimo para teste
            resposta_preview: respostaTexto.substring(0, 100),
            modelo_usado: `${servico}-connectivity-test`
          } as TestModelResponse),
          { 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
          }
        )

      } catch (connectivityError) {
        const latencia = Date.now() - startTime
        console.error('Erro de conectividade:', connectivityError)

        return new Response(
          JSON.stringify({
            success: false,
            latencia,
            tokens_usados: 0,
            custo_estimado: 0,
            erro: `Falha na conectividade: ${connectivityError.message}`,
            modelo_usado: `${servico}-connectivity-test`
          } as TestModelResponse),
          { 
            status: 200,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
          }
        )
      }
    }

    // Teste de modelo original (para compatibilidade)
    if (!modelo || !task_id) {
      return new Response(
        JSON.stringify({
          success: false,
          latencia: 0,
          tokens_usados: 0,
          custo_estimado: 0,
          erro: 'Parâmetros modelo e task_id são obrigatórios para teste de modelo',
          modelo_usado: 'unknown'
        } as TestModelResponse),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    console.log(`Testando modelo: ${modelo} para task: ${task_id}`)

    // Buscar API key para o provedor do modelo
    const provedor = getProviderFromModel(modelo)
    const { data: apiKeyData, error: apiKeyError } = await supabaseClient
      .from('api_keys_config')
      .select('api_key')
      .eq('servico', provedor)
      .eq('ativo', true)
      .single()

    if (apiKeyError || !apiKeyData) {
      return new Response(
        JSON.stringify({
          success: false,
          latencia: 0,
          tokens_usados: 0,
          custo_estimado: 0,
          erro: `API Key não encontrada para o provedor: ${provedor}`,
          modelo_usado: modelo
        } as TestModelResponse),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Prompt de teste
    const promptFinal = prompt_teste || TEST_PROMPTS[task_id] || 'Este é um teste de conectividade do modelo.'

    // Configurar parâmetros
    const temperature = parametros?.temperature ?? 0.7
    const max_tokens = parametros?.max_tokens ?? 150

    let response: any
    let tokensUsados = 0
    
    try {
      if (provedor === 'perplexity') {
        response = await testPerplexityModel(apiKeyData.api_key, modelo, promptFinal, temperature, max_tokens)
        tokensUsados = response.usage?.total_tokens || 100
      } else if (provedor === 'openrouter') {
        response = await testOpenRouterModel(apiKeyData.api_key, modelo, promptFinal, temperature, max_tokens)
        tokensUsados = response.usage?.total_tokens || 100
      } else if (provedor === 'openai') {
        response = await testOpenAIModel(apiKeyData.api_key, modelo, promptFinal, temperature, max_tokens)
        tokensUsados = response.usage?.total_tokens || 100
      } else if (provedor === 'google') {
        response = await testGoogleModel(apiKeyData.api_key, modelo, promptFinal, temperature, max_tokens)
        tokensUsados = 100 // Estimativa para Google
      } else {
        throw new Error(`Provedor não suportado: ${provedor}`)
      }

      const latencia = Date.now() - startTime
      const custoEstimado = calculateCost(modelo, tokensUsados)
      const respostaTexto = extractTextFromResponse(response, provedor)

      return new Response(
        JSON.stringify({
          success: true,
          latencia,
          tokens_usados: tokensUsados,
          custo_estimado: custoEstimado,
          resposta_preview: respostaTexto.substring(0, 200),
          modelo_usado: modelo
        } as TestModelResponse),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )

    } catch (modelError) {
      const latencia = Date.now() - startTime
      console.error('Erro ao testar modelo:', modelError)

      return new Response(
        JSON.stringify({
          success: false,
          latencia,
          tokens_usados: 0,
          custo_estimado: 0,
          erro: `Erro na requisição: ${modelError.message}`,
          modelo_usado: modelo
        } as TestModelResponse),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

  } catch (error) {
    console.error('Erro geral:', error)
    return new Response(
      JSON.stringify({
        success: false,
        latencia: 0,
        tokens_usados: 0,
        custo_estimado: 0,
        erro: `Erro interno: ${error.message}`,
        modelo_usado: 'unknown'
      } as TestModelResponse),
      { 
        status: 200, // Mudando para 200 para evitar problemas de CORS
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})

function getProviderFromModel(modelo: string): string {
  if (modelo.includes('sonar')) return 'perplexity'
  if (modelo.includes('/')) return 'openrouter'
  if (modelo.startsWith('gpt-') || modelo.startsWith('text-embedding')) return 'openai'
  if (modelo.startsWith('gemini')) return 'google'
  return 'openrouter' // fallback
}

function extractTextFromResponse(response: any, provedor: string): string {
  try {
    if (provedor === 'google') {
      return response.candidates?.[0]?.content?.parts?.[0]?.text || 'Resposta recebida com sucesso'
    } else {
      return response.choices?.[0]?.message?.content || 'Resposta recebida com sucesso'
    }
  } catch (error) {
    return 'Resposta recebida mas não foi possível extrair o texto'
  }
}

async function testPerplexityModel(apiKey: string, modelo: string, prompt: string, temperature: number, maxTokens: number) {
  const response = await fetch('https://api.perplexity.ai/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: modelo,
      messages: [{ role: 'user', content: prompt }],
      temperature,
      max_tokens: maxTokens,
    }),
  })

  if (!response.ok) {
    throw new Error(`Perplexity API error: ${response.status} ${await response.text()}`)
  }

  return await response.json()
}

async function testOpenRouterModel(apiKey: string, modelo: string, prompt: string, temperature: number, maxTokens: number) {
  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'https://tutor1000.vercel.app',
      'X-Title': 'Tutor1000 - Sistema de Correção ENEM',
    },
    body: JSON.stringify({
      model: modelo,
      messages: [{ role: 'user', content: prompt }],
      temperature,
      max_tokens: maxTokens,
    }),
  })

  if (!response.ok) {
    throw new Error(`OpenRouter API error: ${response.status} ${await response.text()}`)
  }

  return await response.json()
}

async function testOpenAIModel(apiKey: string, modelo: string, prompt: string, temperature: number, maxTokens: number) {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: modelo,
      messages: [{ role: 'user', content: prompt }],
      temperature,
      max_tokens: maxTokens,
    }),
  })

  if (!response.ok) {
    throw new Error(`OpenAI API error: ${response.status} ${await response.text()}`)
  }

  return await response.json()
}

async function testGoogleModel(apiKey: string, modelo: string, prompt: string, temperature: number, maxTokens: number) {
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent?key=${apiKey}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      contents: [{
        parts: [{ text: prompt }]
      }],
      generationConfig: {
        temperature,
        maxOutputTokens: maxTokens,
      }
    }),
  })

  if (!response.ok) {
    throw new Error(`Google API error: ${response.status} ${await response.text()}`)
  }

  return await response.json()
}

function calculateCost(modelo: string, tokens: number): number {
  const costs = MODEL_COSTS[modelo]
  if (!costs) return 0.001

  const inputCost = (tokens * 0.7 * costs.input) / 1000000
  const outputCost = (tokens * 0.3 * costs.output) / 1000000
  
  return inputCost + outputCost
} 