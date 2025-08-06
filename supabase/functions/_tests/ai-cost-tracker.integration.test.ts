import { assertEquals, assertExists } from "https://deno.land/std@0.177.0/testing/asserts.ts"
import { createAICostTracker, CostCalculator } from '../_shared/ai-cost-tracker.ts'

/**
 * Testes de integração para o AI Cost Tracker
 * Estes testes simulam cenários reais de uso do sistema
 */

// Mock mais realista do Supabase para testes de integração
const createMockSupabaseClient = () => ({
  rpc: async (functionName: string, params: any) => {
    // Simular latência de rede
    await new Promise(resolve => setTimeout(resolve, 10))
    
    switch (functionName) {
      case 'log_ai_api_usage':
        return {
          data: `usage_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          error: null
        }
      case 'log_chat_ai_usage':
        return {
          data: `chat_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          error: null
        }
      case 'log_embeddings_usage':
        return {
          data: `embed_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          error: null
        }
      case 'check_user_ai_limits':
        // Simular diferentes cenários de limite
        const dailyUsed = Math.floor(Math.random() * 100)
        const monthlyUsed = Math.floor(Math.random() * 1000)
        return {
          data: [{
            user_id: params.p_user_id,
            daily_limit: 100,
            daily_used: dailyUsed,
            monthly_limit: 1000,
            monthly_used: monthlyUsed,
            within_limits: dailyUsed < 100 && monthlyUsed < 1000,
            cost_today: dailyUsed * 0.05,
            cost_month: monthlyUsed * 0.05
          }],
          error: null
        }
      case 'get_user_ai_metrics':
        return {
          data: [{
            user_id: params.p_user_id,
            total_requests: Math.floor(Math.random() * 1000) + 100,
            total_cost: Math.random() * 100 + 10,
            avg_cost_per_request: Math.random() * 0.1 + 0.01,
            most_used_model: ['gpt-4', 'claude-3-sonnet', 'gpt-3.5-turbo'][Math.floor(Math.random() * 3)],
            requests_today: Math.floor(Math.random() * 50),
            cost_today: Math.random() * 5,
            requests_this_month: Math.floor(Math.random() * 500) + 50,
            cost_this_month: Math.random() * 50 + 5
          }],
          error: null
        }
      default:
        return { 
          data: null, 
          error: { message: `Function ${functionName} not implemented in mock` } 
        }
    }
  }
})

Deno.test("Integração: Pipeline completa de correção de redação", async () => {
  const tracker = createAICostTracker()
  ;(tracker as any).supabase = createMockSupabaseClient()
  
  const userId = 'student_123'
  const essayId = 'essay_456'
  const pipelineId = 'pipeline_789'
  
  // Simular pipeline de correção com múltiplos modelos
  const competencias = [
    { name: 'C1', model: 'deepseek-chat', inputTokens: 120, outputTokens: 180 },
    { name: 'C2', model: 'gpt-4', inputTokens: 150, outputTokens: 220 },
    { name: 'C3', model: 'claude-3-sonnet', inputTokens: 140, outputTokens: 200 },
    { name: 'C4', model: 'gpt-4', inputTokens: 130, outputTokens: 190 },
    { name: 'C5', model: 'deepseek-chat', inputTokens: 110, outputTokens: 170 }
  ]
  
  const results = []
  
  for (const comp of competencias) {
    const result = await tracker.logCorrectionUsage(
      userId,
      comp.model,
      comp.inputTokens,
      comp.outputTokens,
      essayId,
      pipelineId,
      true
    )
    
    assertExists(result)
    results.push(result)
  }
  
  // Verificar se todos os logs foram criados
  assertEquals(results.length, 5)
  results.forEach(result => {
    assertEquals(typeof result, 'string')
    assertEquals(result.startsWith('usage_'), true)
  })
  
  // Calcular custo total esperado
  let totalCost = 0
  for (const comp of competencias) {
    totalCost += CostCalculator.calculateCost(comp.inputTokens, comp.outputTokens, comp.model)
  }
  
  assertEquals(totalCost > 0, true)
  console.log(`Custo total da pipeline: $${totalCost.toFixed(6)}`)
})

Deno.test("Integração: Sessão de chat com tutor virtual", async () => {
  const tracker = createAICostTracker()
  ;(tracker as any).supabase = createMockSupabaseClient()
  
  const userId = 'student_456'
  const sessionId = 'chat_session_789'
  
  // Simular conversa com múltiplas mensagens
  const messages = [
    { content: 'Olá, preciso de ajuda com redação', ragUsed: false, memoryUsed: false },
    { content: 'Como posso melhorar minha argumentação?', ragUsed: true, memoryUsed: true },
    { content: 'Pode me dar exemplos de repertório sociocultural?', ragUsed: true, memoryUsed: true },
    { content: 'Obrigado pela ajuda!', ragUsed: false, memoryUsed: true }
  ]
  
  const results = []
  
  for (let i = 0; i < messages.length; i++) {
    const message = messages[i]
    const inputTokens = Math.floor(message.content.length / 4) + (message.ragUsed ? 200 : 0) + (message.memoryUsed ? 100 : 0)
    const outputTokens = Math.floor(Math.random() * 300) + 100
    
    const result = await tracker.logTutorChatUsage(
      userId,
      sessionId,
      'gpt-4',
      inputTokens,
      outputTokens,
      outputTokens * 4, // Aproximar caracteres
      message.ragUsed,
      message.memoryUsed,
      [], // Sem function calls neste teste
      `message_${i + 1}`,
      true
    )
    
    assertExists(result)
    results.push(result)
  }
  
  assertEquals(results.length, 4)
  console.log(`Sessão de chat registrada com ${results.length} mensagens`)
})

Deno.test("Integração: Processamento de documentos RAG", async () => {
  const tracker = createAICostTracker()
  ;(tracker as any).supabase = createMockSupabaseClient()
  
  const userId = 'admin_123'
  
  // Simular upload e processamento de múltiplos documentos
  const documents = [
    { id: 'doc_1', content: 'A'.repeat(2000), type: 'document_embedding' },
    { id: 'doc_2', content: 'B'.repeat(1500), type: 'document_embedding' },
    { id: 'doc_3', content: 'C'.repeat(3000), type: 'document_embedding' }
  ]
  
  const results = []
  
  for (const doc of documents) {
    const result = await tracker.logEmbeddingsUsage({
      user_id: userId,
      operation_type: doc.type as any,
      text_length: doc.content.length,
      document_id: doc.id,
      function_name: 'upload-rag-document',
      success: true
    })
    
    assertExists(result)
    results.push(result)
  }
  
  // Simular algumas consultas RAG
  const queries = [
    'Como escrever uma boa introdução?',
    'Exemplos de repertório para tema meio ambiente',
    'Estrutura da proposta de intervenção'
  ]
  
  for (const query of queries) {
    const result = await tracker.logEmbeddingsUsage({
      user_id: userId,
      operation_type: 'query_embedding',
      text_length: query.length,
      rag_query_id: `query_${Date.now()}`,
      function_name: 'rag-search',
      success: true
    })
    
    assertExists(result)
    results.push(result)
  }
  
  assertEquals(results.length, 6) // 3 documentos + 3 consultas
  console.log(`Processamento RAG: ${documents.length} documentos, ${queries.length} consultas`)
})

Deno.test("Integração: Verificação de limites e métricas", async () => {
  const tracker = createAICostTracker()
  ;(tracker as any).supabase = createMockSupabaseClient()
  
  const userId = 'student_heavy_user'
  
  // Verificar limites antes de usar
  const limits = await tracker.checkUserLimits(userId)
  assertExists(limits)
  assertEquals(typeof limits.within_limits, 'boolean')
  assertEquals(typeof limits.daily_used, 'number')
  assertEquals(typeof limits.monthly_used, 'number')
  
  console.log(`Usuário ${userId}:`)
  console.log(`- Uso diário: ${limits.daily_used}/${limits.daily_limit}`)
  console.log(`- Uso mensal: ${limits.monthly_used}/${limits.monthly_limit}`)
  console.log(`- Dentro dos limites: ${limits.within_limits}`)
  
  // Obter métricas detalhadas
  const metrics = await tracker.getUserMetrics(userId)
  assertExists(metrics)
  assertEquals(typeof metrics.total_requests, 'number')
  assertEquals(typeof metrics.total_cost, 'number')
  assertEquals(typeof metrics.most_used_model, 'string')
  
  console.log(`Métricas do usuário:`)
  console.log(`- Total de requests: ${metrics.total_requests}`)
  console.log(`- Custo total: $${metrics.total_cost.toFixed(2)}`)
  console.log(`- Modelo mais usado: ${metrics.most_used_model}`)
  console.log(`- Custo médio por request: $${metrics.avg_cost_per_request.toFixed(4)}`)
})

Deno.test("Integração: Cenário de erro e recuperação", async () => {
  const tracker = createAICostTracker()
  
  // Mock que simula falha intermitente
  let callCount = 0
  ;(tracker as any).supabase = {
    rpc: async (functionName: string, params: any) => {
      callCount++
      
      // Simular falha na primeira tentativa
      if (callCount === 1) {
        return {
          data: null,
          error: { message: 'Temporary database connection error' }
        }
      }
      
      // Sucesso nas tentativas subsequentes
      return {
        data: `success_${callCount}_${Date.now()}`,
        error: null
      }
    }
  }
  
  // Primeira tentativa deve falhar
  const failResult = await tracker.logAPIUsage({
    user_id: 'test_user',
    service_type: 'correction_pipeline',
    function_name: 'execute-pipeline',
    model_used: 'gpt-4',
    success: false,
    error_message: 'API timeout'
  })
  
  assertEquals(failResult, null)
  
  // Segunda tentativa deve ter sucesso
  const successResult = await tracker.logAPIUsage({
    user_id: 'test_user',
    service_type: 'correction_pipeline',
    function_name: 'execute-pipeline',
    model_used: 'gpt-4',
    success: true
  })
  
  assertExists(successResult)
  assertEquals(successResult.startsWith('success_'), true)
})

Deno.test("Integração: Performance com múltiplas operações simultâneas", async () => {
  const tracker = createAICostTracker()
  ;(tracker as any).supabase = createMockSupabaseClient()
  
  const startTime = Date.now()
  
  // Simular múltiplas operações simultâneas
  const promises = []
  
  // 10 correções simultâneas
  for (let i = 0; i < 10; i++) {
    promises.push(
      tracker.logCorrectionUsage(
        `user_${i}`,
        'gpt-4',
        150,
        300,
        `essay_${i}`,
        `pipeline_${i}`,
        true
      )
    )
  }
  
  // 5 chats simultâneos
  for (let i = 0; i < 5; i++) {
    promises.push(
      tracker.logTutorChatUsage(
        `user_${i}`,
        `session_${i}`,
        'gpt-4',
        100,
        200,
        800,
        true,
        true,
        [],
        `msg_${i}`,
        true
      )
    )
  }
  
  // 3 embeddings simultâneos
  for (let i = 0; i < 3; i++) {
    promises.push(
      tracker.logEmbeddingsUsage({
        user_id: `user_${i}`,
        operation_type: 'query_embedding',
        text_length: 1000,
        success: true
      })
    )
  }
  
  const results = await Promise.all(promises)
  const endTime = Date.now()
  
  assertEquals(results.length, 18) // 10 + 5 + 3
  
  // Verificar se todas as operações foram bem-sucedidas
  results.forEach(result => {
    assertExists(result)
    assertEquals(typeof result, 'string')
  })
  
  const duration = endTime - startTime
  console.log(`18 operações simultâneas completadas em ${duration}ms`)
  
  // Performance deve ser razoável (menos de 1 segundo para operações mock)
  assertEquals(duration < 1000, true)
})

Deno.test("Integração: Validação de dados de entrada", async () => {
  const tracker = createAICostTracker()
  ;(tracker as any).supabase = createMockSupabaseClient()
  
  // Testar com dados mínimos obrigatórios
  const minimalResult = await tracker.logAPIUsage({
    service_type: 'other',
    function_name: 'test',
    model_used: 'gpt-4',
    success: true
  })
  
  assertExists(minimalResult)
  
  // Testar com todos os campos opcionais
  const completeResult = await tracker.logAPIUsage({
    user_id: 'complete_user',
    service_type: 'correction_pipeline',
    function_name: 'execute-pipeline',
    model_used: 'gpt-4',
    input_tokens: 150,
    output_tokens: 300,
    cost_usd: 0.027,
    request_id: 'req_123',
    session_id: 'session_456',
    essay_id: 'essay_789',
    pipeline_execution_id: 'pipeline_abc',
    response_time_ms: 2500,
    success: true,
    api_provider: 'openrouter',
    model_config: { temperature: 0.7, max_tokens: 2000 },
    request_metadata: { version: '2.0', source: 'web' }
  })
  
  assertExists(completeResult)
  
  console.log('Validação de dados de entrada: ✅ Passou')
})