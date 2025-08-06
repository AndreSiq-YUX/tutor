/**
 * 🤖 AI Cost Tracker - Utilitário para tracking de custos de IA
 * 
 * Este módulo fornece funções utilitárias para registrar o uso de APIs de IA
 * em todas as Edge Functions do sistema Tutor1000.
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

// Tipos para o sistema de tracking
export interface AIUsageLog {
  user_id?: string
  service_type: 'correction_pipeline' | 'chat_tutor' | 'chat_summary' | 'embeddings' | 'rag_search' | 'ocr' | 'proactive_repertoire' | 'other'
  function_name: string
  model_used: string
  input_tokens?: number
  output_tokens?: number
  cost_usd?: number
  request_id?: string
  session_id?: string
  essay_id?: string
  pipeline_execution_id?: string
  response_time_ms?: number
  success?: boolean
  error_message?: string
  api_provider?: string
  model_config?: Record<string, any>
  request_metadata?: Record<string, any>
}

export interface ChatUsageLog {
  user_id: string
  message_id?: string
  session_id: string
  message_role: 'user' | 'assistant' | 'system'
  message_length: number
  model_used: string
  input_tokens?: number
  output_tokens?: number
  cost_usd?: number
  rag_context_used?: boolean
  memory_context_used?: boolean
  function_calls_made?: any[]
  response_time_ms?: number
  success?: boolean
  error_details?: string
}

export interface EmbeddingsUsageLog {
  user_id?: string
  operation_type: 'document_embedding' | 'query_embedding' | 'chat_embedding' | 'similarity_search'
  text_length: number
  tokens_used?: number
  cost_usd?: number
  document_id?: string
  rag_query_id?: string
  function_name?: string
  response_time_ms?: number
  success?: boolean
  error_message?: string
}

/**
 * Calculadora de custos para diferentes modelos
 */
export class CostCalculator {
  // Preços por 1K tokens (input/output) em USD
  private static readonly MODEL_PRICES: Record<string, { input: number; output: number }> = {
    'gpt-4': { input: 0.03, output: 0.06 },
    'gpt-4-turbo': { input: 0.01, output: 0.03 },
    'gpt-3.5-turbo': { input: 0.0015, output: 0.002 },
    'claude-3-opus': { input: 0.015, output: 0.075 },
    'claude-3-sonnet': { input: 0.003, output: 0.015 },
    'claude-3-haiku': { input: 0.00025, output: 0.00125 },
    'gemini-pro': { input: 0.0005, output: 0.0015 },
    'deepseek-chat': { input: 0.00014, output: 0.00028 },
    'jina-embeddings-v4': { input: 0.00002, output: 0 }, // Embeddings só tem input
  }

  static calculateCost(
    inputTokens: number,
    outputTokens: number,
    modelId: string
  ): number {
    const prices = this.MODEL_PRICES[modelId] || this.MODEL_PRICES['gpt-4'] // Default para GPT-4
    
    const inputCost = (inputTokens / 1000) * prices.input
    const outputCost = (outputTokens / 1000) * prices.output
    
    return Math.round((inputCost + outputCost) * 1000000) / 1000000 // 6 casas decimais
  }

  static calculateJinaCost(textLength: number): number {
    // Jina cobra por caractere, aproximadamente 4 chars = 1 token
    const estimatedTokens = Math.ceil(textLength / 4)
    return this.calculateCost(estimatedTokens, 0, 'jina-embeddings-v4')
  }
}

/**
 * Classe principal para tracking de custos de IA
 */
export class AICostTracker {
  private supabase: any
  private startTime: number

  constructor(supabaseUrl: string, supabaseKey: string) {
    this.supabase = createClient(supabaseUrl, supabaseKey)
    this.startTime = Date.now()
  }

  /**
   * Registra uso geral de API de IA
   */
  async logAPIUsage(data: AIUsageLog): Promise<string | null> {
    try {
      const { data: result, error } = await this.supabase.rpc('log_ai_api_usage', {
        p_user_id: data.user_id || null,
        p_service_type: data.service_type,
        p_function_name: data.function_name,
        p_model_used: data.model_used,
        p_input_tokens: data.input_tokens || 0,
        p_output_tokens: data.output_tokens || 0,
        p_cost_usd: data.cost_usd || 0,
        p_request_id: data.request_id || null,
        p_session_id: data.session_id || null,
        p_essay_id: data.essay_id || null,
        p_pipeline_execution_id: data.pipeline_execution_id || null,
        p_response_time_ms: data.response_time_ms || (Date.now() - this.startTime),
        p_success: data.success !== false,
        p_error_message: data.error_message || null,
        p_api_provider: data.api_provider || 'openrouter',
        p_model_config: data.model_config || {},
        p_request_metadata: data.request_metadata || {}
      })

      if (error) {
        console.error('Erro ao registrar uso de IA:', error)
        return null
      }

      return result
    } catch (error) {
      console.error('Erro ao registrar uso de IA:', error)
      return null
    }
  }

  /**
   * Registra uso específico do chat
   */
  async logChatUsage(data: ChatUsageLog): Promise<string | null> {
    try {
      const { data: result, error } = await this.supabase.rpc('log_chat_ai_usage', {
        p_user_id: data.user_id,
        p_message_id: data.message_id || null,
        p_session_id: data.session_id,
        p_message_role: data.message_role,
        p_message_length: data.message_length,
        p_model_used: data.model_used,
        p_input_tokens: data.input_tokens || 0,
        p_output_tokens: data.output_tokens || 0,
        p_cost_usd: data.cost_usd || 0,
        p_rag_context_used: data.rag_context_used || false,
        p_memory_context_used: data.memory_context_used || false,
        p_function_calls_made: data.function_calls_made || [],
        p_response_time_ms: data.response_time_ms || (Date.now() - this.startTime),
        p_success: data.success !== false,
        p_error_details: data.error_details || null
      })

      if (error) {
        console.error('Erro ao registrar uso do chat:', error)
        return null
      }

      return result
    } catch (error) {
      console.error('Erro ao registrar uso do chat:', error)
      return null
    }
  }

  /**
   * Registra uso de embeddings
   */
  async logEmbeddingsUsage(data: EmbeddingsUsageLog): Promise<string | null> {
    try {
      const { data: result, error } = await this.supabase.rpc('log_embeddings_usage', {
        p_user_id: data.user_id || null,
        p_operation_type: data.operation_type,
        p_text_length: data.text_length,
        p_tokens_used: data.tokens_used || Math.ceil(data.text_length / 4),
        p_cost_usd: data.cost_usd || CostCalculator.calculateJinaCost(data.text_length),
        p_document_id: data.document_id || null,
        p_rag_query_id: data.rag_query_id || null,
        p_function_name: data.function_name || 'jina-embeddings',
        p_response_time_ms: data.response_time_ms || (Date.now() - this.startTime),
        p_success: data.success !== false,
        p_error_message: data.error_message || null
      })

      if (error) {
        console.error('Erro ao registrar uso de embeddings:', error)
        return null
      }

      return result
    } catch (error) {
      console.error('Erro ao registrar uso de embeddings:', error)
      return null
    }
  }

  /**
   * Verifica se usuário está dentro dos limites
   */
  async checkUserLimits(userId: string): Promise<any> {
    try {
      const { data, error } = await this.supabase.rpc('check_user_ai_limits', {
        p_user_id: userId
      })

      if (error) {
        console.error('Erro ao verificar limites:', error)
        return null
      }

      return data?.[0] || null
    } catch (error) {
      console.error('Erro ao verificar limites:', error)
      return null
    }
  }

  /**
   * Obtém métricas do usuário
   */
  async getUserMetrics(userId: string): Promise<any> {
    try {
      const { data, error } = await this.supabase.rpc('get_user_ai_metrics', {
        p_user_id: userId
      })

      if (error) {
        console.error('Erro ao obter métricas:', error)
        return null
      }

      return data?.[0] || null
    } catch (error) {
      console.error('Erro ao obter métricas:', error)
      return null
    }
  }

  /**
   * Método de conveniência para tracking de correções
   */
  async logCorrectionUsage(
    userId: string,
    modelUsed: string,
    inputTokens: number,
    outputTokens: number,
    essayId?: string,
    pipelineExecutionId?: string,
    success: boolean = true,
    errorMessage?: string
  ): Promise<string | null> {
    const cost = CostCalculator.calculateCost(inputTokens, outputTokens, modelUsed)
    
    return this.logAPIUsage({
      user_id: userId,
      service_type: 'correction_pipeline',
      function_name: 'execute-pipeline',
      model_used: modelUsed,
      input_tokens: inputTokens,
      output_tokens: outputTokens,
      cost_usd: cost,
      essay_id: essayId,
      pipeline_execution_id: pipelineExecutionId,
      success,
      error_message: errorMessage
    })
  }

  /**
   * Método de conveniência para tracking de chat
   */
  async logTutorChatUsage(
    userId: string,
    sessionId: string,
    modelUsed: string,
    inputTokens: number,
    outputTokens: number,
    messageLength: number,
    ragUsed: boolean = false,
    memoryUsed: boolean = false,
    functionCalls: any[] = [],
    messageId?: string,
    success: boolean = true,
    errorDetails?: string
  ): Promise<string | null> {
    const cost = CostCalculator.calculateCost(inputTokens, outputTokens, modelUsed)
    
    return this.logChatUsage({
      user_id: userId,
      message_id: messageId,
      session_id: sessionId,
      message_role: 'assistant',
      message_length: messageLength,
      model_used: modelUsed,
      input_tokens: inputTokens,
      output_tokens: outputTokens,
      cost_usd: cost,
      rag_context_used: ragUsed,
      memory_context_used: memoryUsed,
      function_calls_made: functionCalls,
      success,
      error_details: errorDetails
    })
  }

  /**
   * Reset do timer para nova operação
   */
  resetTimer(): void {
    this.startTime = Date.now()
  }

  /**
   * Obtém tempo decorrido em ms
   */
  getElapsedTime(): number {
    return Date.now() - this.startTime
  }
}

/**
 * Factory function para criar instância do tracker
 */
export function createAICostTracker(): AICostTracker {
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  
  return new AICostTracker(supabaseUrl, supabaseKey)
}

/**
 * Exemplo de uso em Edge Function:
 * 
 * ```typescript
 * import { createAICostTracker, CostCalculator } from '../_shared/ai-cost-tracker.ts'
 * 
 * const tracker = createAICostTracker()
 * 
 * // Para correções
 * await tracker.logCorrectionUsage(
 *   userId, 'gpt-4', 150, 300, essayId, pipelineId
 * )
 * 
 * // Para chat
 * await tracker.logTutorChatUsage(
 *   userId, sessionId, 'gpt-4', 150, 300, response.length, true, true, []
 * )
 * 
 * // Para embeddings
 * await tracker.logEmbeddingsUsage({
 *   user_id: userId,
 *   operation_type: 'query_embedding',
 *   text_length: query.length
 * })
 * ```
 */