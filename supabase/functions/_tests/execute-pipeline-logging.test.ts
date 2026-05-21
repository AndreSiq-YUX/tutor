import { assertEquals, assertExists, assertStringIncludes } from "https://deno.land/std@0.177.0/testing/asserts.ts"

// Mock do console.log para capturar logs
let capturedLogs: string[] = []
const originalConsoleLog = console.log
const originalConsoleError = console.error

function mockConsole() {
  capturedLogs = []
  console.log = (...args: any[]) => {
    capturedLogs.push(args.join(' '))
    originalConsoleLog(...args)
  }
  console.error = (...args: any[]) => {
    capturedLogs.push(`ERROR: ${args.join(' ')}`)
    originalConsoleError(...args)
  }
}

function restoreConsole() {
  console.log = originalConsoleLog
  console.error = originalConsoleError
}

// Mock do Supabase client
const mockSupabaseClient = {
  from: (table: string) => ({
    select: (columns: string) => ({
      eq: (column: string, value: any) => {
        // Suportar encadeamento de múltiplos .eq() antes de single()
        const chained = {
          eq: (column2: string, value2: any) => ({
            single: () => {
              if (table === 'essays') {
                return {
                  data: {
                    id: 'test-essay-id',
                    tema: 'Tema de teste para logging',
                    texto: 'Texto da redação de teste com conteúdo suficiente para análise',
                    user_id: 'test-user-id',
                    status: 'pendente'
                  },
                  error: null
                }
              }
              if (table === 'llm_prompts') {
                return {
                  data: {
                    id: 'test-prompt-id',
                    task_id: value, // manter compatível com primeiro filtro
                    prompt_template: 'Analise a redação: {redacao} com tema: {tema}',
                    parametros: {
                      temperatura: 0.3,
                      max_tokens: 1000
                    },
                    status: 'ativo'
                  },
                  error: null
                }
              }
              return { data: null, error: null }
            }
          }),
          single: () => {
            if (table === 'essays') {
              return {
                data: {
                  id: 'test-essay-id',
                  tema: 'Tema de teste para logging',
                  texto: 'Texto da redação de teste com conteúdo suficiente para análise',
                  user_id: 'test-user-id',
                  status: 'pendente'
                },
                error: null
              }
            }
            if (table === 'llm_prompts') {
              return {
                data: {
                  id: 'test-prompt-id',
                  task_id: value,
                  prompt_template: 'Analise a redação: {redacao} com tema: {tema}',
                  parametros: {
                    temperatura: 0.3,
                    max_tokens: 1000
                  },
                  status: 'ativo'
                },
                error: null
              }
            }
            return { data: null, error: null }
          }
        }
        return chained
      }
    }),
    insert: (data: any) => ({ data, error: null }),
    update: (data: any) => ({
      eq: (column: string, value: any) => ({ data, error: null })
    })
  }),
  rpc: (functionName: string, params: any) => {
    if (functionName === 'get_task_routing') {
      return {
        data: [{
          task_id: params.p_task_id,
          api_key_name: 'OpenRouter Test',
          api_key: 'sk-or-test-key',
          api_endpoint: 'https://openrouter.ai/api/v1/chat/completions',
          nome_modelo: 'DeepSeek R1 Test',
          model_slug: 'deepseek/deepseek-r1-test'
        }],
        error: null
      }
    }
    return { data: null, error: null }
  }
}

// Mock do fetch para simular chamadas de API
const originalFetch = globalThis.fetch
function mockFetch() {
  globalThis.fetch = async (url: string | URL | Request, options?: RequestInit) => {
    // Simular resposta da API de LLM
    return new Response(JSON.stringify({
      choices: [{
        message: {
          content: 'Nota: 180/200\nFeedback: Excelente análise da competência testada.'
        }
      }]
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    })
  }
}

function restoreFetch() {
  globalThis.fetch = originalFetch
}

// Simulação da função execute-pipeline com logging
async function simulateExecutePipeline(req: Request): Promise<Response> {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Content-Type': 'application/json'
  }

  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    console.log('🚀 [MULTI-LLM-V2] Iniciando pipeline corrigido...')
    
    const { redacao_id } = await req.json()

    if (!redacao_id) {
      throw new Error('redacao_id é obrigatório')
    }

    // Buscar dados da redação
    const { data: redacao, error: redacaoError } = await mockSupabaseClient
      .from('essays')
      .select('*')
      .eq('id', redacao_id)
      .single()

    if (redacaoError || !redacao) {
      throw new Error(`Erro ao buscar redação: ${redacaoError?.message}`)
    }

    console.log(`📝 [MULTI-LLM-V2] Redação: ${redacao.tema}`)

    // Configurações das competências
    const competenciasConfig = [
      { competencia: 'C1', taskId: 'correcao_c1' },
      { competencia: 'C2', taskId: 'correcao_c2' },
      { competencia: 'C3', taskId: 'correcao_c3' }
    ]

    const resultados: any[] = []

    // Processar cada competência
    for (const { competencia, taskId } of competenciasConfig) {
      try {
        console.log(`🔍 [${competencia}] Processando...`)

        // Buscar configuração de roteamento
        const { data: routingConfig, error: routingError } = await mockSupabaseClient
          .rpc('get_task_routing', { p_task_id: taskId })

        if (routingError || !routingConfig || routingConfig.length === 0) {
          throw new Error(`Configuração não encontrada para ${taskId}`)
        }

        const config = routingConfig[0]
        console.log(`⚙️ [${competencia}] Modelo: ${config.nome_modelo}`)

        // Buscar prompt da tabela llm_prompts
        const { data: promptData, error: promptError } = await mockSupabaseClient
          .from('llm_prompts')
          .select('*')
          .eq('task_id', taskId)
          .eq('status', 'ativo')
          .single()

        let prompt = ''
        if (promptError || !promptData) {
          console.log(`⚠️ [${competencia}] Prompt não encontrado, usando padrão`)
          prompt = `Analise a competência ${competencia} da redação: ${redacao.texto}`
        } else {
          console.log(`📋 [${competencia}] Usando prompt da tabela`)
          prompt = promptData.prompt_template
            .replace('{redacao}', redacao.texto || '')
            .replace('{tema}', redacao.tema || '')
            .replace('{contexto_rag}', '')
        }

        // Chamar API - LOGS ADICIONADOS AQUI
        console.log(`🌐 [${competencia}] Chamando API: ${config.api_endpoint}`)
        console.log(`🔑 [${competencia}] Usando API Key: ${config.api_key_name}`)
        console.log(`🤖 [${competencia}] Modelo: ${config.nome_modelo} (${config.model_slug})`)
        
        const response = await fetch(config.api_endpoint, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${config.api_key}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': 'https://tutor1000.com',
            'X-Title': 'Tutor1000'
          },
          body: JSON.stringify({
            model: config.model_slug,
            messages: [
              {
                role: 'system',
                content: 'Você é um especialista em correção de redações ENEM.'
              },
              {
                role: 'user',
                content: prompt
              }
            ],
            temperature: 0.3,
            max_tokens: 1000
          })
        })

        if (!response.ok) {
          throw new Error(`API Error: ${response.status}`)
        }

        const data = await response.json()
        const content = data.choices?.[0]?.message?.content

        if (!content) {
          throw new Error('Resposta vazia da API')
        }

        // Extrair nota
        const notaMatch = content.match(/(\d{1,3})/);
        const nota = notaMatch ? parseInt(notaMatch[1]) : 150;
        
        resultados.push({
          competencia,
          nota,
          feedback: content,
          modelo_usado: config.nome_modelo
        })

        console.log(`✅ [${competencia}] Concluído: ${nota}/200`)

      } catch (error: any) {
        console.error(`❌ [${competencia}] Erro:`, error.message)
        
        resultados.push({
          competencia,
          nota: 100,
          feedback: `Erro na análise: ${error.message}`,
          modelo_usado: 'erro-fallback'
        })
      }
    }

    console.log('🎉 [MULTI-LLM-V2] Pipeline concluído com sucesso!')

    return new Response(
      JSON.stringify({ 
        success: true,
        resultados,
        message: 'Pipeline Multi-LLM V2 executado com sucesso!'
      }),
      { 
        headers: corsHeaders,
        status: 200 
      }
    )

  } catch (error: any) {
    console.error('❌ [MULTI-LLM-V2] Erro geral:', error)
    
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error.message
      }),
      { 
        headers: corsHeaders,
        status: 500 
      }
    )
  }
}

Deno.test("execute-pipeline: deve registrar logs de debug detalhados", async () => {
  mockConsole()
  mockFetch()

  try {
    const request = new Request("http://localhost:8000", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        redacao_id: "test-essay-id"
      })
    })

    const response = await simulateExecutePipeline(request)
    const result = await response.json()

    // Verificar se a resposta foi bem-sucedida
    assertEquals(response.status, 200)
    assertEquals(result.success, true)

    // Verificar se os logs de inicialização foram registrados
    const hasInitLog = capturedLogs.some(log => 
      log.includes('🚀 [MULTI-LLM-V2] Iniciando pipeline corrigido...')
    )
    assertEquals(hasInitLog, true, "Log de inicialização não encontrado")

    // Verificar se os logs de redação foram registrados
    const hasEssayLog = capturedLogs.some(log => 
      log.includes('📝 [MULTI-LLM-V2] Redação: Tema de teste para logging')
    )
    assertEquals(hasEssayLog, true, "Log de redação não encontrado")

    // Verificar se os logs de processamento por competência foram registrados
    const hasC1ProcessingLog = capturedLogs.some(log => 
      log.includes('🔍 [C1] Processando...')
    )
    assertEquals(hasC1ProcessingLog, true, "Log de processamento C1 não encontrado")

    // Verificar se os logs de modelo foram registrados
    const hasModelLog = capturedLogs.some(log => 
      log.includes('⚙️ [C1] Modelo: DeepSeek R1 Test')
    )
    assertEquals(hasModelLog, true, "Log de modelo não encontrado")

    // Verificar se os NOVOS logs de API foram registrados
    const hasApiEndpointLog = capturedLogs.some(log => 
      log.includes('🌐 [C1] Chamando API: https://openrouter.ai/api/v1/chat/completions')
    )
    assertEquals(hasApiEndpointLog, true, "Log de endpoint da API não encontrado")

    const hasApiKeyLog = capturedLogs.some(log => 
      log.includes('🔑 [C1] Usando API Key: OpenRouter Test')
    )
    assertEquals(hasApiKeyLog, true, "Log de API Key não encontrado")

    const hasModelDetailsLog = capturedLogs.some(log => 
      log.includes('🤖 [C1] Modelo: DeepSeek R1 Test (deepseek/deepseek-r1-test)')
    )
    assertEquals(hasModelDetailsLog, true, "Log de detalhes do modelo não encontrado")

    // Verificar se os logs de conclusão foram registrados
    const hasCompletionLog = capturedLogs.some(log => 
      log.includes('✅ [C1] Concluído:')
    )
    assertEquals(hasCompletionLog, true, "Log de conclusão não encontrado")

    const hasFinalLog = capturedLogs.some(log => 
      log.includes('🎉 [MULTI-LLM-V2] Pipeline concluído com sucesso!')
    )
    assertEquals(hasFinalLog, true, "Log final não encontrado")

  } finally {
    restoreConsole()
    restoreFetch()
  }
})

Deno.test("execute-pipeline: deve registrar logs de erro adequadamente", async () => {
  mockConsole()
  
  // Mock fetch que falha
  globalThis.fetch = async () => {
    throw new Error("Falha na API simulada")
  }

  try {
    const request = new Request("http://localhost:8000", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        redacao_id: "test-essay-id"
      })
    })

    const response = await simulateExecutePipeline(request)
    const result = await response.json()

    // Verificar se ainda retorna sucesso (devido ao fallback)
    assertEquals(response.status, 200)
    assertEquals(result.success, true)

    // Verificar se os logs de erro foram registrados
    const hasErrorLog = capturedLogs.some(log => 
      log.includes('ERROR: ❌ [C1] Erro: Falha na API simulada')
    )
    assertEquals(hasErrorLog, true, "Log de erro não encontrado")

    // Verificar se o resultado contém fallback
    assertExists(result.resultados)
    const c1Result = result.resultados.find((r: any) => r.competencia === 'C1')
    assertEquals(c1Result.modelo_usado, 'erro-fallback')

  } finally {
    restoreConsole()
    restoreFetch()
  }
})

Deno.test("execute-pipeline: deve validar estrutura dos logs", async () => {
  mockConsole()
  mockFetch()

  try {
    const request = new Request("http://localhost:8000", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        redacao_id: "test-essay-id"
      })
    })

    await simulateExecutePipeline(request)

    // Verificar padrões específicos dos logs adicionados
    const apiLogs = capturedLogs.filter(log => 
      log.includes('🌐') || log.includes('🔑') || log.includes('🤖')
    )

    // Deve ter pelo menos 6 logs de API (3 tipos x 2 competências)
    assertEquals(apiLogs.length >= 6, true, `Esperado pelo menos 6 logs de API, encontrado ${apiLogs.length}`)

    // Verificar formato dos logs
    const endpointLogs = capturedLogs.filter(log => log.includes('🌐') && log.includes('Chamando API:'))
    const keyLogs = capturedLogs.filter(log => log.includes('🔑') && log.includes('Usando API Key:'))
    const modelLogs = capturedLogs.filter(log => log.includes('🤖') && log.includes('Modelo:'))

    assertEquals(endpointLogs.length >= 2, true, "Logs de endpoint insuficientes")
    assertEquals(keyLogs.length >= 2, true, "Logs de API key insuficientes")
    assertEquals(modelLogs.length >= 2, true, "Logs de modelo insuficientes")

    // Verificar se os logs contêm informações esperadas
    const hasValidEndpointLog = endpointLogs.some(log => 
      log.includes('https://openrouter.ai/api/v1/chat/completions')
    )
    assertEquals(hasValidEndpointLog, true, "Log de endpoint não contém URL válida")

  } finally {
    restoreConsole()
    restoreFetch()
  }
})

Deno.test("execute-pipeline: deve lidar com CORS adequadamente", async () => {
  const request = new Request("http://localhost:8000", {
    method: "OPTIONS"
  })

  const response = await simulateExecutePipeline(request)

  assertEquals(response.status, 200)
  assertEquals(response.headers.get('Access-Control-Allow-Origin'), '*')
})

Deno.test("execute-pipeline: deve validar parâmetros obrigatórios", async () => {
  mockConsole()

  try {
    const request = new Request("http://localhost:8000", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        // Faltando redacao_id propositalmente
      })
    })

    const response = await simulateExecutePipeline(request)
    const result = await response.json()

    assertEquals(response.status, 500)
    assertEquals(result.success, false)
    assertEquals(result.error, 'redacao_id é obrigatório')

    // Verificar se o log de erro foi registrado
    const hasErrorLog = capturedLogs.some(log => 
      log.includes('ERROR: ❌ [MULTI-LLM-V2] Erro geral:')
    )
    assertEquals(hasErrorLog, true, "Log de erro geral não encontrado")

  } finally {
    restoreConsole()
  }
})