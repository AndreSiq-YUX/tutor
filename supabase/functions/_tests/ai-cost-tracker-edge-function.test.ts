import { assertEquals, assertExists } from "https://deno.land/std@0.177.0/testing/asserts.ts"

/**
 * Testes para validar a integração do AI Cost Tracker em Edge Functions
 * Simula como o tracker seria usado em funções reais do sistema
 */

// Simular uma Edge Function que usa o AI Cost Tracker
async function simulateExecutePipelineWithTracking(req: Request): Promise<Response> {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Content-Type': 'application/json'
  }

  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Simular importação do tracker (em função real seria import)
    const { createAICostTracker, CostCalculator } = await import('../_shared/ai-cost-tracker.ts')
    const tracker = createAICostTracker()
    
    // Mock do Supabase para este teste
    ;(tracker as any).supabase = {
      rpc: async (functionName: string, params: any) => ({
        data: `mock_${functionName}_${Date.now()}`,
        error: null
      })
    }

    const { essay_id, user_id } = await req.json()

    if (!essay_id || !user_id) {
      throw new Error('essay_id e user_id são obrigatórios')
    }

    // Simular pipeline de correção com tracking
    const competencias = [
      { name: 'C1', model: 'deepseek-chat', inputTokens: 120, outputTokens: 180 },
      { name: 'C2', model: 'gpt-4', inputTokens: 150, outputTokens: 220 },
      { name: 'C3', model: 'claude-3-sonnet', inputTokens: 140, outputTokens: 200 },
      { name: 'C4', model: 'gpt-4', inputTokens: 130, outputTokens: 190 },
      { name: 'C5', model: 'deepseek-chat', inputTokens: 110, outputTokens: 170 }
    ]

    const resultados = []
    let totalCost = 0

    for (const comp of competencias) {
      // Calcular custo
      const cost = CostCalculator.calculateCost(comp.inputTokens, comp.outputTokens, comp.model)
      totalCost += cost

      // Registrar uso
      await tracker.logCorrectionUsage(
        user_id,
        comp.model,
        comp.inputTokens,
        comp.outputTokens,
        essay_id,
        `pipeline_${Date.now()}`,
        true
      )

      resultados.push({
        competencia: comp.name,
        nota: Math.floor(Math.random() * 50) + 150, // 150-200
        feedback: `Feedback simulado para ${comp.name}`,
        modelo_usado: comp.model,
        custo: cost
      })
    }

    return new Response(
      JSON.stringify({
        success: true,
        resultados,
        custo_total: totalCost,
        message: 'Pipeline executado com tracking de custos'
      }),
      { headers: corsHeaders }
    )

  } catch (error) {
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message
      }),
      { 
        status: 500,
        headers: corsHeaders
      }
    )
  }
}

// Simular Edge Function de chat com tracking
async function simulateChatTutorWithTracking(req: Request): Promise<Response> {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Content-Type': 'application/json'
  }

  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { createAICostTracker, CostCalculator } = await import('../_shared/ai-cost-tracker.ts')
    const tracker = createAICostTracker()
    
    ;(tracker as any).supabase = {
      rpc: async (functionName: string, params: any) => ({
        data: `mock_${functionName}_${Date.now()}`,
        error: null
      })
    }

    const { user_id, session_id, message, use_rag, use_memory } = await req.json()

    if (!user_id || !session_id || !message) {
      throw new Error('Parâmetros obrigatórios ausentes')
    }

    // Simular processamento do chat
    const inputTokens = Math.floor(message.length / 4) + (use_rag ? 200 : 0) + (use_memory ? 100 : 0)
    const outputTokens = Math.floor(Math.random() * 300) + 100
    const model = 'gpt-4'
    
    const cost = CostCalculator.calculateCost(inputTokens, outputTokens, model)
    const response = `Resposta simulada do tutor para: ${message}`

    // Registrar uso do chat
    await tracker.logTutorChatUsage(
      user_id,
      session_id,
      model,
      inputTokens,
      outputTokens,
      response.length,
      use_rag || false,
      use_memory || false,
      [], // function calls
      `msg_${Date.now()}`,
      true
    )

    return new Response(
      JSON.stringify({
        success: true,
        response,
        tokens_used: { input: inputTokens, output: outputTokens },
        cost,
        rag_used: use_rag || false,
        memory_used: use_memory || false
      }),
      { headers: corsHeaders }
    )

  } catch (error) {
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message
      }),
      { 
        status: 500,
        headers: corsHeaders
      }
    )
  }
}

// Simular Edge Function de RAG com tracking
async function simulateRAGSearchWithTracking(req: Request): Promise<Response> {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Content-Type': 'application/json'
  }

  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { createAICostTracker } = await import('../_shared/ai-cost-tracker.ts')
    const tracker = createAICostTracker()
    
    ;(tracker as any).supabase = {
      rpc: async (functionName: string, params: any) => ({
        data: `mock_${functionName}_${Date.now()}`,
        error: null
      })
    }

    const { query, user_id } = await req.json()

    if (!query) {
      throw new Error('Query é obrigatória')
    }

    // Registrar embedding da query
    await tracker.logEmbeddingsUsage({
      user_id: user_id || null,
      operation_type: 'query_embedding',
      text_length: query.length,
      function_name: 'rag-search',
      success: true
    })

    // Simular busca e resultados
    const results = [
      { content: 'Resultado 1 da busca RAG', score: 0.95 },
      { content: 'Resultado 2 da busca RAG', score: 0.87 },
      { content: 'Resultado 3 da busca RAG', score: 0.82 }
    ]

    return new Response(
      JSON.stringify({
        success: true,
        query,
        results,
        total_results: results.length
      }),
      { headers: corsHeaders }
    )

  } catch (error) {
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message
      }),
      { 
        status: 500,
        headers: corsHeaders
      }
    )
  }
}

Deno.test("Edge Function: execute-pipeline com tracking", async () => {
  const request = new Request("http://localhost:8000", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      essay_id: "test-essay-123",
      user_id: "test-user-456"
    })
  })

  const response = await simulateExecutePipelineWithTracking(request)
  const result = await response.json()

  assertEquals(response.status, 200)
  assertEquals(result.success, true)
  assertExists(result.resultados)
  assertEquals(result.resultados.length, 5)
  assertEquals(typeof result.custo_total, 'number')
  assertEquals(result.custo_total > 0, true)

  // Verificar se cada competência tem os dados esperados
  result.resultados.forEach((comp: any) => {
    assertExists(comp.competencia)
    assertExists(comp.nota)
    assertExists(comp.feedback)
    assertExists(comp.modelo_usado)
    assertExists(comp.custo)
    assertEquals(typeof comp.custo, 'number')
  })
})

Deno.test("Edge Function: chat-tutor com tracking", async () => {
  const request = new Request("http://localhost:8000", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      user_id: "test-user-789",
      session_id: "session-abc",
      message: "Como posso melhorar minha redação?",
      use_rag: true,
      use_memory: true
    })
  })

  const response = await simulateChatTutorWithTracking(request)
  const result = await response.json()

  assertEquals(response.status, 200)
  assertEquals(result.success, true)
  assertExists(result.response)
  assertExists(result.tokens_used)
  assertEquals(typeof result.cost, 'number')
  assertEquals(result.rag_used, true)
  assertEquals(result.memory_used, true)
  assertEquals(result.tokens_used.input > 0, true)
  assertEquals(result.tokens_used.output > 0, true)
})

Deno.test("Edge Function: rag-search com tracking", async () => {
  const request = new Request("http://localhost:8000", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      query: "Como escrever uma boa introdução de redação?",
      user_id: "test-user-999"
    })
  })

  const response = await simulateRAGSearchWithTracking(request)
  const result = await response.json()

  assertEquals(response.status, 200)
  assertEquals(result.success, true)
  assertExists(result.query)
  assertExists(result.results)
  assertEquals(result.results.length, 3)
  assertEquals(result.total_results, 3)

  // Verificar estrutura dos resultados
  result.results.forEach((res: any) => {
    assertExists(res.content)
    assertExists(res.score)
    assertEquals(typeof res.score, 'number')
  })
})

Deno.test("Edge Function: tratamento de erros com tracking", async () => {
  const request = new Request("http://localhost:8000", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      // Faltando parâmetros obrigatórios
    })
  })

  const response = await simulateExecutePipelineWithTracking(request)
  const result = await response.json()

  assertEquals(response.status, 500)
  assertEquals(result.success, false)
  assertExists(result.error)
  assertEquals(result.error, 'essay_id e user_id são obrigatórios')
})

Deno.test("Edge Function: CORS handling", async () => {
  const request = new Request("http://localhost:8000", {
    method: "OPTIONS"
  })

  const response = await simulateExecutePipelineWithTracking(request)

  assertEquals(response.status, 200)
  assertEquals(response.headers.get('Access-Control-Allow-Origin'), '*')
  assertEquals(response.headers.get('Access-Control-Allow-Headers'), 'authorization, x-client-info, apikey, content-type')
})

Deno.test("Edge Function: performance com tracking", async () => {
  const startTime = Date.now()

  const request = new Request("http://localhost:8000", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      essay_id: "perf-test-essay",
      user_id: "perf-test-user"
    })
  })

  const response = await simulateExecutePipelineWithTracking(request)
  const result = await response.json()
  
  const endTime = Date.now()
  const duration = endTime - startTime

  assertEquals(response.status, 200)
  assertEquals(result.success, true)
  
  // O tracking não deve adicionar latência significativa (< 100ms para mocks)
  assertEquals(duration < 100, true)
  
  console.log(`Pipeline com tracking executado em ${duration}ms`)
})

Deno.test("Edge Function: múltiplas requisições simultâneas", async () => {
  const promises = []

  // Simular 5 requisições simultâneas
  for (let i = 0; i < 5; i++) {
    const request = new Request("http://localhost:8000", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        essay_id: `essay-${i}`,
        user_id: `user-${i}`
      })
    })

    promises.push(simulateExecutePipelineWithTracking(request))
  }

  const responses = await Promise.all(promises)
  const results = await Promise.all(responses.map(r => r.json()))

  // Todas as requisições devem ter sucesso
  responses.forEach(response => {
    assertEquals(response.status, 200)
  })

  results.forEach(result => {
    assertEquals(result.success, true)
    assertEquals(result.resultados.length, 5)
    assertEquals(typeof result.custo_total, 'number')
  })

  console.log(`${promises.length} requisições simultâneas processadas com sucesso`)
})

Deno.test("Edge Function: validação de tipos de entrada", async () => {
  // Testar com diferentes tipos de dados inválidos
  const invalidInputs = [
    { essay_id: null, user_id: "valid-user" },
    { essay_id: "valid-essay", user_id: null },
    { essay_id: "", user_id: "valid-user" },
    { essay_id: "valid-essay", user_id: "" },
    { essay_id: 123, user_id: "valid-user" }, // Tipo incorreto
    { essay_id: "valid-essay", user_id: 456 }  // Tipo incorreto
  ]

  for (const input of invalidInputs) {
    const request = new Request("http://localhost:8000", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input)
    })

    const response = await simulateExecutePipelineWithTracking(request)
    const result = await response.json()

    assertEquals(response.status, 500)
    assertEquals(result.success, false)
    assertExists(result.error)
  }

  console.log('Validação de tipos de entrada: ✅ Todos os casos inválidos foram rejeitados')
})