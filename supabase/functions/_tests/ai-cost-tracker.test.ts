import { assertEquals, assertExists, assertNotEquals } from "https://deno.land/std@0.177.0/testing/asserts.ts"
import { AICostTracker, CostCalculator, createAICostTracker } from '../_shared/ai-cost-tracker.ts'

// Mock do Supabase client para testes
const mockSupabaseClient = {
  rpc: (functionName: string, params: any) => {
    // Simular diferentes respostas baseadas na função chamada
    switch (functionName) {
      case 'log_ai_api_usage':
        return {
          data: 'mock-usage-id-' + Date.now(),
          error: null
        }
      case 'log_chat_ai_usage':
        return {
          data: 'mock-chat-id-' + Date.now(),
          error: null
        }
      case 'log_embeddings_usage':
        return {
          data: 'mock-embeddings-id-' + Date.now(),
          error: null
        }
      case 'check_user_ai_limits':
        return {
          data: [{
            user_id: params.p_user_id,
            daily_limit: 100,
            daily_used: 25,
            monthly_limit: 1000,
            monthly_used: 250,
            within_limits: true
          }],
          error: null
        }
      case 'get_user_ai_metrics':
        return {
          data: [{
            user_id: params.p_user_id,
            total_requests: 150,
            total_cost: 12.50,
            avg_cost_per_request: 0.083,
            most_used_model: 'gpt-4'
          }],
          error: null
        }
      default:
        return { data: null, error: { message: 'Function not found' } }
    }
  }
}

// Mock do Deno.env para testes
const originalEnv = Deno.env.get
Deno.env.get = (key: string) => {
  const mockEnv: Record<string, string> = {
    'SUPABASE_URL': 'https://test.supabase.co',
    'SUPABASE_SERVICE_ROLE_KEY': 'test-service-role-key'
  }
  return mockEnv[key] || originalEnv(key)
}

Deno.test("CostCalculator: deve calcular custos corretamente para GPT-4", () => {
  const cost = CostCalculator.calculateCost(1000, 500, 'gpt-4')
  
  // GPT-4: input $0.03/1K, output $0.06/1K
  // 1000 tokens input = $0.03, 500 tokens output = $0.03
  // Total = $0.06
  assertEquals(cost, 0.06)
})

Deno.test("CostCalculator: deve calcular custos para Claude 3 Sonnet", () => {
  const cost = CostCalculator.calculateCost(2000, 1000, 'claude-3-sonnet')
  
  // Claude 3 Sonnet: input $0.003/1K, output $0.015/1K
  // 2000 tokens input = $0.006, 1000 tokens output = $0.015
  // Total = $0.021
  assertEquals(cost, 0.021)
})

Deno.test("CostCalculator: deve usar preço padrão para modelo desconhecido", () => {
  const cost = CostCalculator.calculateCost(1000, 500, 'modelo-inexistente')
  
  // Deve usar preços do GPT-4 como padrão
  assertEquals(cost, 0.06)
})

Deno.test("CostCalculator: deve calcular custo do Jina corretamente", () => {
  const textLength = 4000 // 4000 caracteres
  const cost = CostCalculator.calculateJinaCost(textLength)
  
  // 4000 chars / 4 = 1000 tokens estimados
  // Jina: $0.00002/1K tokens
  // 1000 tokens = $0.00002
  assertEquals(cost, 0.00002)
})

Deno.test("AICostTracker: deve ser criado com configurações corretas", () => {
  const tracker = new AICostTracker('https://test.supabase.co', 'test-key')
  
  assertExists(tracker)
  assertEquals(typeof tracker.logAPIUsage, 'function')
  assertEquals(typeof tracker.logChatUsage, 'function')
  assertEquals(typeof tracker.logEmbeddingsUsage, 'function')
})

Deno.test("AICostTracker: deve registrar uso de API corretamente", async () => {
  const tracker = new AICostTracker('https://test.supabase.co', 'test-key')
  // Substituir o cliente Supabase pelo mock
  ;(tracker as any).supabase = mockSupabaseClient
  
  const result = await tracker.logAPIUsage({
    user_id: 'test-user-123',
    service_type: 'correction_pipeline',
    function_name: 'execute-pipeline',
    model_used: 'gpt-4',
    input_tokens: 150,
    output_tokens: 300,
    cost_usd: 0.027,
    essay_id: 'essay-123',
    success: true
  })
  
  assertExists(result)
  assertEquals(typeof result, 'string')
  assertEquals(result.startsWith('mock-usage-id-'), true)
})

Deno.test("AICostTracker: deve registrar uso de chat corretamente", async () => {
  const tracker = new AICostTracker('https://test.supabase.co', 'test-key')
  ;(tracker as any).supabase = mockSupabaseClient
  
  const result = await tracker.logChatUsage({
    user_id: 'test-user-123',
    session_id: 'session-456',
    message_role: 'assistant',
    message_length: 250,
    model_used: 'gpt-4',
    input_tokens: 100,
    output_tokens: 200,
    cost_usd: 0.015,
    rag_context_used: true,
    memory_context_used: true,
    success: true
  })
  
  assertExists(result)
  assertEquals(typeof result, 'string')
  assertEquals(result.startsWith('mock-chat-id-'), true)
})

Deno.test("AICostTracker: deve registrar uso de embeddings corretamente", async () => {
  const tracker = new AICostTracker('https://test.supabase.co', 'test-key')
  ;(tracker as any).supabase = mockSupabaseClient
  
  const result = await tracker.logEmbeddingsUsage({
    user_id: 'test-user-123',
    operation_type: 'query_embedding',
    text_length: 1000,
    tokens_used: 250,
    cost_usd: 0.000005,
    success: true
  })
  
  assertExists(result)
  assertEquals(typeof result, 'string')
  assertEquals(result.startsWith('mock-embeddings-id-'), true)
})

Deno.test("AICostTracker: deve verificar limites do usuário", async () => {
  const tracker = new AICostTracker('https://test.supabase.co', 'test-key')
  ;(tracker as any).supabase = mockSupabaseClient
  
  const limits = await tracker.checkUserLimits('test-user-123')
  
  assertExists(limits)
  assertEquals(limits.user_id, 'test-user-123')
  assertEquals(limits.daily_limit, 100)
  assertEquals(limits.daily_used, 25)
  assertEquals(limits.within_limits, true)
})

Deno.test("AICostTracker: deve obter métricas do usuário", async () => {
  const tracker = new AICostTracker('https://test.supabase.co', 'test-key')
  ;(tracker as any).supabase = mockSupabaseClient
  
  const metrics = await tracker.getUserMetrics('test-user-123')
  
  assertExists(metrics)
  assertEquals(metrics.user_id, 'test-user-123')
  assertEquals(metrics.total_requests, 150)
  assertEquals(metrics.total_cost, 12.50)
  assertEquals(metrics.most_used_model, 'gpt-4')
})

Deno.test("AICostTracker: método de conveniência para correções", async () => {
  const tracker = new AICostTracker('https://test.supabase.co', 'test-key')
  ;(tracker as any).supabase = mockSupabaseClient
  
  const result = await tracker.logCorrectionUsage(
    'test-user-123',
    'gpt-4',
    150,
    300,
    'essay-123',
    'pipeline-456',
    true
  )
  
  assertExists(result)
  assertEquals(typeof result, 'string')
})

Deno.test("AICostTracker: método de conveniência para chat do tutor", async () => {
  const tracker = new AICostTracker('https://test.supabase.co', 'test-key')
  ;(tracker as any).supabase = mockSupabaseClient
  
  const result = await tracker.logTutorChatUsage(
    'test-user-123',
    'session-456',
    'gpt-4',
    100,
    200,
    250,
    true,
    true,
    [],
    'message-789',
    true
  )
  
  assertExists(result)
  assertEquals(typeof result, 'string')
})

Deno.test("AICostTracker: deve gerenciar timer corretamente", () => {
  const tracker = new AICostTracker('https://test.supabase.co', 'test-key')
  
  const initialTime = tracker.getElapsedTime()
  assertEquals(initialTime >= 0, true)
  
  // Simular passagem de tempo
  setTimeout(() => {
    const elapsedTime = tracker.getElapsedTime()
    assertEquals(elapsedTime > initialTime, true)
    
    // Reset do timer
    tracker.resetTimer()
    const resetTime = tracker.getElapsedTime()
    assertEquals(resetTime < elapsedTime, true)
  }, 10)
})

Deno.test("createAICostTracker: deve criar instância com variáveis de ambiente", () => {
  const tracker = createAICostTracker()
  
  assertExists(tracker)
  assertEquals(tracker instanceof AICostTracker, true)
})

Deno.test("AICostTracker: deve lidar com erros de API graciosamente", async () => {
  const tracker = new AICostTracker('https://test.supabase.co', 'test-key')
  
  // Mock que simula erro
  ;(tracker as any).supabase = {
    rpc: () => ({
      data: null,
      error: { message: 'Database connection failed' }
    })
  }
  
  const result = await tracker.logAPIUsage({
    user_id: 'test-user-123',
    service_type: 'correction_pipeline',
    function_name: 'execute-pipeline',
    model_used: 'gpt-4',
    input_tokens: 150,
    output_tokens: 300,
    success: true
  })
  
  // Deve retornar null em caso de erro
  assertEquals(result, null)
})

Deno.test("CostCalculator: deve arredondar custos corretamente", () => {
  // Teste com números que podem gerar imprecisão de ponto flutuante
  const cost = CostCalculator.calculateCost(333, 666, 'gpt-4')
  
  // Verificar se o resultado tem no máximo 6 casas decimais
  const decimalPlaces = (cost.toString().split('.')[1] || '').length
  assertEquals(decimalPlaces <= 6, true)
})

Deno.test("AICostTracker: deve validar tipos de serviço", async () => {
  const tracker = new AICostTracker('https://test.supabase.co', 'test-key')
  ;(tracker as any).supabase = mockSupabaseClient
  
  // Testar todos os tipos de serviço válidos
  const serviceTypes = [
    'correction_pipeline',
    'chat_tutor',
    'chat_summary',
    'embeddings',
    'rag_search',
    'ocr',
    'proactive_repertoire',
    'other'
  ]
  
  for (const serviceType of serviceTypes) {
    const result = await tracker.logAPIUsage({
      user_id: 'test-user-123',
      service_type: serviceType as any,
      function_name: 'test-function',
      model_used: 'gpt-4',
      success: true
    })
    
    assertExists(result)
  }
})

Deno.test("AICostTracker: deve validar tipos de operação de embeddings", async () => {
  const tracker = new AICostTracker('https://test.supabase.co', 'test-key')
  ;(tracker as any).supabase = mockSupabaseClient
  
  const operationTypes = [
    'document_embedding',
    'query_embedding',
    'chat_embedding',
    'similarity_search'
  ]
  
  for (const operationType of operationTypes) {
    const result = await tracker.logEmbeddingsUsage({
      user_id: 'test-user-123',
      operation_type: operationType as any,
      text_length: 1000,
      success: true
    })
    
    assertExists(result)
  }
})

// Restaurar Deno.env após os testes
Deno.test("Cleanup: restaurar Deno.env", () => {
  Deno.env.get = originalEnv
  assertEquals(typeof Deno.env.get, 'function')
})