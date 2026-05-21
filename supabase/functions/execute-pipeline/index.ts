import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders } from '../_shared/cors.ts'
import { createAICostTracker, CostCalculator } from '../_shared/ai-cost-tracker.ts'

const supabaseUrl = Deno.env.get('SUPABASE_URL')!
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

// Tipos auxiliares para evitar erros de TS no ambiente de edição
type SupabaseClientLike = {
  from: (table: string) => any
  rpc: (fn: string, args: Record<string, any>) => Promise<{ data: any; error: any }>
}

type RoutingConfig = {
  task_id?: string
  api_key_name?: string
  api_key_id?: string
  api_key?: string
  api_endpoint?: string
  nome_modelo?: string
  model_slug?: string
  // fallback (um único fallback materializado pelo RPC)
  fallback_provider?: string
  fallback_api_key_name?: string
  fallback_api_key_id?: string
  fallback_api_key?: string
  fallback_api_endpoint?: string
  fallback_nome_modelo?: string
  fallback_model_slug?: string
  // flags internas de normalização
  _primary_ready?: boolean
  _fallback_ready?: boolean
} | null

type PromptRow = {
  prompt_template: string
  parametros?: { temperatura?: number; max_tokens?: number }
} | null

type ResultadoItem = {
  competencia: 'C1'|'C2'|'C3'|'C4'|'C5'
  nota: number
  feedback: string
  modelo_usado: string
}

// Helper: infere endpoint pelo provedor/model_slug
function inferEndpointByModelSlugOrProvider(modelSlug?: string, providerHint?: string): string | null {
  const lower = (modelSlug || "").toLowerCase()
  const provider = (providerHint || "").toLowerCase()
  // Heurística simples: prioriza hint, senão inferir por prefixos comuns
  if (provider.includes('openai')) return 'https://api.openai.com/v1/chat/completions'
  if (provider.includes('google')) return 'https://generativelanguage.googleapis.com/v1beta/models'
  if (provider.includes('anthropic')) return 'https://api.anthropic.com/v1/messages'
  if (provider.includes('openrouter')) return 'https://openrouter.ai/api/v1/chat/completions'
  if (lower.startsWith('openai/') || lower.startsWith('gpt-')) return 'https://api.openai.com/v1/chat/completions'
  // default para nosso stack é OpenRouter
  return 'https://openrouter.ai/api/v1/chat/completions'
}

// Helper: busca API key por id ou nome amigável (quando RPC retornar referência)
async function resolveApiKey(supabase: SupabaseClientLike, keyId?: string, keyName?: string): Promise<string | null> {
  try {
    if (keyId) {
      const { data, error } = await supabase
        .from('api_keys_config')
        .select('api_key, ativo')
        .eq('id', keyId)
        .single()
      if (!error && data?.ativo && data?.api_key) return data.api_key
    }
    if (keyName) {
      const { data, error } = await supabase
        .from('api_keys_config')
        .select('api_key, ativo')
        .eq('nome', keyName)
        .eq('ativo', true)
        .single()
      if (!error && data?.api_key) return data.api_key
    }
  } catch(_e) {}
  return null
}

// Helper: normaliza configuração principal e de fallback vinda de get_task_routing
async function normalizeRoutingConfig(supabase: SupabaseClientLike, raw: any, taskId: string, competencia?: string): Promise<RoutingConfig> {
  const cfg: RoutingConfig = { ...(raw || {}) }

  // Coalescer campos vindos de diferentes versões da RPC (primary_* -> base)
  try {
    const anyCfg: any = cfg || {}
    if (anyCfg && typeof anyCfg === 'object') {
      if (anyCfg.task_name && !anyCfg.task_id) anyCfg.task_id = anyCfg.task_name
      if (anyCfg.model_id && !anyCfg.model_slug) anyCfg.model_slug = anyCfg.model_id
      if (anyCfg.primary_model_slug && !anyCfg.model_slug) anyCfg.model_slug = anyCfg.primary_model_slug
      if (anyCfg.primary_nome_modelo && !anyCfg.nome_modelo) anyCfg.nome_modelo = anyCfg.primary_nome_modelo
      if (anyCfg.primary_api_key_id && !anyCfg.api_key_id) anyCfg.api_key_id = anyCfg.primary_api_key_id
      if (anyCfg.primary_api_key_name && !anyCfg.api_key_name) anyCfg.api_key_name = anyCfg.primary_api_key_name
      if (anyCfg.primary_api_endpoint && !anyCfg.api_endpoint) anyCfg.api_endpoint = anyCfg.primary_api_endpoint
      if (anyCfg.primary_provider && !anyCfg.provider) anyCfg.provider = anyCfg.primary_provider
    }
  } catch (_e) {
    console.warn(`⚠️ [${competencia || taskId}] Falha ao coalescer campos da configuração de roteamento`)
  }

  // Normalização principal
  if (!cfg?.api_endpoint) {
    const endpoint = inferEndpointByModelSlugOrProvider(cfg?.model_slug, (cfg as any)?.provider)
    if (cfg) cfg.api_endpoint = endpoint || undefined
    console.warn(`⚠️ [${competencia || taskId}] api_endpoint ausente; inferido: ${cfg?.api_endpoint}`)
  }
  if (cfg && !cfg.api_key && (cfg.api_key_id || cfg.api_key_name)) {
    const resolved = await resolveApiKey(supabase, cfg.api_key_id, cfg.api_key_name)
    if (resolved) {
      cfg.api_key = resolved
      console.log(`🔑 [${competencia || taskId}] api_key resolvida via referência`)
    } else {
      console.warn(`⚠️ [${competencia || taskId}] api_key não resolvida`)
    }
  }

  // Normalização fallback
  if (cfg?.fallback_model_slug && !cfg.fallback_api_endpoint) {
    const ep = inferEndpointByModelSlugOrProvider(cfg.fallback_model_slug, (cfg as any)?.fallback_provider || '')
    if (cfg) cfg.fallback_api_endpoint = ep || undefined
    console.warn(`⚠️ [${competencia || taskId}] fallback_api_endpoint ausente; inferido: ${cfg?.fallback_api_endpoint}`)
  }
  if (cfg && !cfg.fallback_api_key && ((cfg as any).fallback_api_key_id || (cfg as any).fallback_api_key_name)) {
    const resolvedFallback = await resolveApiKey(supabase, (cfg as any).fallback_api_key_id, (cfg as any).fallback_api_key_name)
    if (resolvedFallback) {
      cfg.fallback_api_key = resolvedFallback
      console.log(`🔑 [${competencia || taskId}] fallback_api_key resolvida via referência`)
    } else {
      console.warn(`⚠️ [${competencia || taskId}] fallback_api_key não resolvida`)
    }
  }

  // Sinalização de configuração incompleta
  if (cfg) {
    cfg._primary_ready = !!(cfg.api_endpoint && cfg.api_key && cfg.model_slug)
    cfg._fallback_ready = !!(cfg.fallback_api_endpoint && cfg.fallback_api_key && cfg.fallback_model_slug && cfg.fallback_nome_modelo)
  }

  return cfg
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    console.log('🚀 [MULTI-LLM-V3-TRACKING] Iniciando pipeline com tracking de custos...')
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey)
    const tracker = createAICostTracker() // ← NOVO: Criar tracker
    const { redacao_id } = await req.json()

    if (!redacao_id) {
      throw new Error('redacao_id é obrigatório')
    }

    // Buscar dados da redação
    const { data: redacao, error: redacaoError } = await supabase
      .from('essays')
      .select('*')
      .eq('id', redacao_id)
      .single()

    if (redacaoError || !redacao) {
      throw new Error(`Erro ao buscar redação: ${redacaoError?.message}`)
    }

    console.log(`📝 [TRACKING] Redação: ${redacao.tema} (User: ${redacao.user_id})`)

    // ← NOVO: Verificar limites do usuário antes de processar
    if (redacao.user_id) {
      const limits = await tracker.checkUserLimits(redacao.user_id)
      if (limits && !limits.within_limits) {
        console.log(`🚫 [TRACKING] Limite de correções excedido para usuário ${redacao.user_id}`)
        return new Response(
          JSON.stringify({ 
            error: 'Limite de correções excedido para seu plano',
            limits: limits,
            upgrade_required: true
          }),
          { 
            status: 429, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
          }
        )
      }
      console.log(`✅ [TRACKING] Usuário dentro dos limites: ${limits.corrections_used}/${limits.corrections_limit}`)
    }

    // ← NOVO: Criar registro de pipeline execution para tracking
    const { data: pipelineExecution, error: pipelineError } = await supabase
      .from('pipeline_executions')
      .insert({
        user_id: redacao.user_id,
        essay_id: redacao_id,
        modelo_principal: 'multi-llm-v3' // Será atualizado com o modelo real
      })
      .select('id')
      .single()

    if (pipelineError) {
      console.error('❌ [TRACKING] Erro ao criar pipeline execution:', pipelineError)
      throw new Error(`Erro ao inicializar tracking: ${pipelineError.message}`)
    }

    const pipelineExecutionId = pipelineExecution.id
    console.log(`📊 [TRACKING] Pipeline execution criado: ${pipelineExecutionId}`)

    // Configurações das competências com prompts da tabela
    const competenciasConfig = [
      { competencia: 'C1', taskId: 'correcao_c1' },
      { competencia: 'C2', taskId: 'correcao_c2' },
      { competencia: 'C3', taskId: 'correcao_c3' },
      { competencia: 'C4', taskId: 'correcao_c4' },
      { competencia: 'C5', taskId: 'correcao_c5' }
    ]

    const resultados: ResultadoItem[] = []
    let totalCost = 0 // ← NOVO: Tracking de custo total
    let totalTokens = 0 // ← NOVO: Tracking de tokens total

    // Processar cada competência
    for (const { competencia, taskId } of competenciasConfig as { competencia: 'C1'|'C2'|'C3'|'C4'|'C5'; taskId: string }[]) {
      let config: RoutingConfig = null
      try {
        console.log(`🔍 [${competencia}] Processando...`)

        // Buscar configuração de roteamento
        const { data: routingConfig, error: routingError } = await supabase
          .rpc('get_task_routing', { p_task_id: taskId }) as unknown as { data: any[]; error: any }

        if (routingError || !routingConfig || routingConfig.length === 0) {
          throw new Error(`Configuração não encontrada para ${taskId}`)
        }

        config = await normalizeRoutingConfig(supabase, routingConfig[0], taskId, competencia)
        console.log(`⚙️ [${competencia}] Modelo: ${config.nome_modelo}`)
        if (!config._primary_ready) {
          console.warn(`⚠️ [${competencia}] Config principal incompleta para ${taskId}. api_endpoint/api_key/model_slug podem estar ausentes.`)
        }

        // Buscar prompt da tabela llm_prompts
        const { data: promptData, error: promptError } = await supabase
          .from('llm_prompts')
          .select('*')
          .eq('task_id', taskId)
          .eq('status', 'ativo')
          .single() as unknown as { data: PromptRow; error: any }

        let prompt = ''
        // Narrow types para TS
        const parametros = (promptData as any)?.parametros || {}
        const temperatura = typeof parametros?.temperatura === 'number' ? parametros.temperatura : 0.3
        const maxTokens = typeof parametros?.max_tokens === 'number' ? parametros.max_tokens : 1000

        if (promptError || !promptData) {
          console.log(`⚠️ [${competencia}] Prompt não encontrado, usando padrão`)
          prompt = gerarPromptPadrao(redacao, competencia)
        } else {
          console.log(`📋 [${competencia}] Usando prompt da tabela`)
          prompt = promptData.prompt_template
            .replace('{redacao}', redacao.texto || '')
            .replace('{tema}', redacao.tema || '')
            .replace('{contexto_rag}', '')
        }

        // ← NOVO: Preparar dados para tracking
        const requestStartTime = Date.now()
        const requestId = `${pipelineExecutionId}-${competencia}-${Date.now()}`

        // Chamar API
        console.log(`🌐 [${competencia}] Chamando API: ${config.api_endpoint}`)
        console.log(`🔑 [${competencia}] Usando API Key: ${config.api_key_name || (config.api_key ? 'resolved-key' : 'missing')}`)
        console.log(`🤖 [${competencia}] Modelo: ${config.nome_modelo} (${config.model_slug})`)
        
        if (!config._primary_ready) {
          throw new Error('Configuração do modelo principal incompleta (endpoint/key/model_slug ausentes)')
        }

        // Normalizar model enviado ao provedor:
        // - Se o endpoint for OpenAI (api.openai.com) e o model_slug estiver gravado com prefixo 'openai/<slug>',
        //   devemos enviar apenas o '<slug>' para a API direta da OpenAI (ela não aceita o prefixo).
        // - Se o endpoint for OpenRouter ou outro gateway que espera o slug com prefixo, enviar como está.
        const requestModel = (String(config.api_endpoint || '').includes('openai') && String(config.model_slug || '').startsWith('openai/'))
          ? String(config.model_slug).split('/').pop()
          : config.model_slug

        // DEBUG: log minimal info about request payload to help diagnose invalid model IDs or empty responses
        try {
          console.log(`[DEBUG][execute-pipeline] endpoint=${config.api_endpoint} model=${config.model_slug} modelName=${config.nome_modelo} apiKeyPresent=${!!config.api_key}`)
          if (config.api_key) {
            console.log(`[DEBUG][execute-pipeline] apiKeyPreview=${String(config.api_key).slice(0,6)}...${String(config.api_key).slice(-6)}`)
          }
          const sampleBody = {
            model: requestModel,
            messages: [
              { role: 'system', content: 'Você é um especialista em correção de redações ENEM.' },
              { role: 'user', content: prompt.substring(0,400) }
            ]
          }
          console.log(`[DEBUG][execute-pipeline] sampleBody=${JSON.stringify(sampleBody).slice(0,800)}`)
        } catch (e) {
          console.warn('[DEBUG][execute-pipeline] Falha ao serializar request sample:', String(e))
        }

        const response = await fetch(config.api_endpoint as string, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${String(config.api_key)}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': 'https://tutor1000.com',
            'X-Title': 'Tutor1000'
          },
          body: JSON.stringify({
            model: requestModel,
            messages: [
              {
                role: 'system',
                content: 'Você é um especialista em correção de redações ENEM. Siga exatamente as instruções do prompt.'
              },
              {
                role: 'user',
                content: prompt
              }
            ],
            // Modelos o1/o3/o4/gpt-5 só aceitam temperature padrão (1)
            ...((String(requestModel || '').includes('o1') || String(requestModel || '').includes('o3') || String(requestModel || '').includes('o4') || String(requestModel || '').toLowerCase().includes('gpt-5')) ? {} : {
              temperature: temperatura
            }),
            // Usar max_completion_tokens para modelos o1/o3/o4/gpt-5, max_tokens para outros
            ...((String(requestModel || '').includes('o1') || String(requestModel || '').includes('o3') || String(requestModel || '').includes('o4') || String(requestModel || '').toLowerCase().includes('gpt-5')) ? {
              max_completion_tokens: maxTokens
            } : {
              max_tokens: maxTokens
            })
          })
        })

        const responseTime = Date.now() - requestStartTime

        if (!response.ok) {
          const errorText = await response.text()
          console.error(`❌ [${competencia}] API Error ${response.status}:`, errorText)
          
          // ← NOVO: Registrar erro no tracking
          await tracker.logAPIUsage({
            user_id: redacao.user_id,
            service_type: 'correction_pipeline',
            function_name: 'execute-pipeline',
            model_used: config.nome_modelo,
            input_tokens: 0,
            output_tokens: 0,
            cost_usd: 0,
            request_id: requestId,
            essay_id: redacao_id,
            pipeline_execution_id: pipelineExecutionId,
            response_time_ms: responseTime,
            success: false,
            error_message: `API Error: ${response.status} - ${errorText}`,
            api_provider: 'openrouter',
            model_config: {
              task_id: taskId,
              competencia: competencia,
              model_slug: config.model_slug
            },
            request_metadata: {
              prompt_length: prompt.length,
              essay_length: redacao.texto?.length || 0
            }
          })
          
          throw new Error(`API Error: ${response.status} - ${errorText}`)
        }

        const data: any = await response.json()
        console.log(`✅ [${competencia}] API respondeu com sucesso`)
        const content = data.choices?.[0]?.message?.content

        if (!content) {
          console.error(`❌ [${competencia}] Resposta vazia da API`)
          
          // ← NOVO: Registrar erro de resposta vazia
          await tracker.logAPIUsage({
            user_id: redacao.user_id,
            service_type: 'correction_pipeline',
            function_name: 'execute-pipeline',
            model_used: config.nome_modelo,
            input_tokens: data.usage?.prompt_tokens || 0,
            output_tokens: data.usage?.completion_tokens || 0,
            cost_usd: 0,
            request_id: requestId,
            essay_id: redacao_id,
            pipeline_execution_id: pipelineExecutionId,
            response_time_ms: responseTime,
            success: false,
            error_message: 'Resposta vazia da API',
            api_provider: 'openrouter',
            model_config: {
              task_id: taskId,
              competencia: competencia,
              model_slug: config.model_slug
            }
          })
          
          throw new Error('Resposta vazia da API')
        }

        // ← NOVO: Extrair dados de usage e calcular custo
        const usage = (data && data.usage) || {}
        const inputTokens = usage.prompt_tokens || 0
        const outputTokens = usage.completion_tokens || 0
        const cost = CostCalculator.calculateCost(inputTokens, outputTokens, config.model_slug)
        
        totalCost += cost
        totalTokens += (inputTokens + outputTokens)

        // ← NOVO: Registrar uso bem-sucedido
        await tracker.logAPIUsage({
          user_id: redacao.user_id,
          service_type: 'correction_pipeline',
          function_name: 'execute-pipeline',
          model_used: String(config.nome_modelo || config.model_slug || 'desconhecido'),
          input_tokens: inputTokens,
          output_tokens: outputTokens,
          cost_usd: cost,
          request_id: requestId,
          essay_id: redacao_id,
          pipeline_execution_id: pipelineExecutionId,
          response_time_ms: responseTime,
          success: true,
          api_provider: 'openrouter',
          model_config: {
            task_id: taskId,
            competencia: competencia,
            model_slug: config.model_slug,
            temperature: promptData?.parametros?.temperatura || 0.3,
            max_tokens: promptData?.parametros?.max_tokens || 1000
          },
          request_metadata: {
            prompt_length: prompt.length,
            essay_length: redacao.texto?.length || 0,
            response_length: content.length
          }
        })

        console.log(`💰 [${competencia}] Custo registrado: $${cost} (${inputTokens}+${outputTokens} tokens)`)

        // Extrair nota com múltiplos padrões
        const nota = extrairNota(content)

        // Validação funcional básica da resposta (ex.: conteúdo vazio ou sem pistas de nota)
        let usedContent = String(content)
        let usedNota = nota
        let usedModelo = String(config.nome_modelo || config.model_slug || 'desconhecido')
        const contentLower = usedContent.toLowerCase()
        const isFunctionalInvalid = (usedContent.trim().length === 0) || (usedNota === 0 && !(/nota|pontuação|score|\/200|pontos?/.test(contentLower)))

        if (isFunctionalInvalid && config?._fallback_ready) {
          console.log(`🔄 [${competencia}] Conteúdo/nota inválidos. Tentando fallback...`)

          try {
            // Inferir endpoint/chave de fallback caso não tenham sido resolvidos
            if (!config.fallback_api_endpoint) {
              config.fallback_api_endpoint = inferEndpointByModelSlugOrProvider(config.fallback_model_slug, config.fallback_provider || '')
            }
            if (!config.fallback_api_key && (config.fallback_api_key_id || config.fallback_api_key_name)) {
              const resolved = await resolveApiKey(supabase as unknown as SupabaseClientLike, config.fallback_api_key_id, config.fallback_api_key_name)
              if (resolved) config.fallback_api_key = resolved
            }
            if (!config.fallback_api_endpoint || !config.fallback_api_key) {
              console.warn(`⚠️ [${competencia}] Fallback não pode ser executado: endpoint/key ausentes após normalização.`)
              throw new Error('Fallback não executado por ausência de endpoint/key')
            }

            const fallbackModelName = String(config.fallback_model_slug || '')
            const fallbackModelShort = fallbackModelName.includes('/') ? fallbackModelName.split('/').pop() || fallbackModelName : fallbackModelName
            const isOpenAIEndpoint = String(config.fallback_api_endpoint || '').toLowerCase().includes('openai')
            const isOFamily = String(fallbackModelShort || '').toLowerCase().match(/\bo1|\bo3|\bo4|gpt-5/)
            const isRestrictedTemp = Boolean(isOpenAIEndpoint && isOFamily)

            const fallbackRequestModel = (isOpenAIEndpoint && String(config.fallback_model_slug || '').includes('/'))
              ? String(config.fallback_model_slug).split('/').pop()
              : String(config.fallback_model_slug)

            const fallbackStartTime = Date.now()
            const fallbackResponse = await fetch(String(config.fallback_api_endpoint), {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${String(config.fallback_api_key)}`,
                'Content-Type': 'application/json',
                'HTTP-Referer': 'https://tutor1000.com',
                'X-Title': 'Tutor1000'
              },
              body: JSON.stringify({
                model: fallbackRequestModel,
                messages: [
                  { role: 'system', content: 'Você é um especialista em correção de redações ENEM. Siga exatamente as instruções do prompt.' },
                  { role: 'user', content: prompt }
                ],
                ...(isRestrictedTemp ? {} : { temperature: temperatura }),
                ...(isRestrictedTemp ? { max_completion_tokens: maxTokens } : { max_tokens: maxTokens })
              })
            })

            const fallbackResponseTime = Date.now() - fallbackStartTime

            if (fallbackResponse.ok) {
              const fallbackData: any = await fallbackResponse.json()
              const fbContent = fallbackData.choices?.[0]?.message?.content || ''

              if (!fbContent || !fbContent.trim()) {
                throw new Error('Resposta vazia do fallback')
              }

              const fbUsage = fallbackData.usage || {}
              const fbInput = fbUsage.prompt_tokens || 0
              const fbOutput = fbUsage.completion_tokens || 0
              const fbCost = CostCalculator.calculateCost(fbInput, fbOutput, config.fallback_model_slug)
              totalCost += fbCost
              totalTokens += (fbInput + fbOutput)

              await tracker.logAPIUsage({
                user_id: redacao.user_id,
                service_type: 'correction_pipeline',
                function_name: 'execute-pipeline',
                model_used: String(config.fallback_nome_modelo || config.fallback_model_slug || 'fallback-desconhecido'),
                input_tokens: fbInput,
                output_tokens: fbOutput,
                cost_usd: fbCost,
                request_id: `${requestId}-fallback`,
                essay_id: redacao_id,
                pipeline_execution_id: pipelineExecutionId,
                response_time_ms: fallbackResponseTime,
                success: true,
                api_provider: 'openrouter',
                model_config: {
                  task_id: taskId,
                  competencia: competencia,
                  model_slug: config.fallback_model_slug,
                  is_fallback: true
                },
                request_metadata: {
                  prompt_length: prompt.length,
                  essay_length: redacao.texto?.length || 0,
                  response_length: fbContent.length
                }
              })

              usedContent = String(fbContent)
              usedNota = extrairNota(usedContent)
              usedModelo = String(config.fallback_nome_modelo || config.fallback_model_slug || 'fallback-desconhecido')
              console.log(`✅ [${competencia}] Concluído via fallback: ${usedNota}/200`)
            } else {
              const errText = await fallbackResponse.text()
              await tracker.logAPIUsage({
                user_id: redacao.user_id,
                service_type: 'correction_pipeline',
                function_name: 'execute-pipeline',
                model_used: String(config.fallback_nome_modelo || config.fallback_model_slug || 'fallback-desconhecido'),
                input_tokens: 0,
                output_tokens: 0,
                cost_usd: 0,
                request_id: `${requestId}-fallback`,
                essay_id: redacao_id,
                pipeline_execution_id: pipelineExecutionId,
                response_time_ms: fallbackResponseTime,
                success: false,
                error_message: `API Error: ${fallbackResponse.status} - ${errText}`,
                api_provider: 'openrouter',
                model_config: { task_id: taskId, competencia: competencia, model_slug: config.fallback_model_slug, is_fallback: true }
              })
              console.warn(`❌ [${competencia}] Fallback retornou erro ${fallbackResponse.status}: ${errText}`)
            }
          } catch (fbErr) {
            console.error(`❌ [${competencia}] Falha ao executar fallback:`, String(fbErr?.message || fbErr))
          }
        }

        resultados.push({
          competencia: competencia as ResultadoItem['competencia'],
          nota: usedNota,
          feedback: usedContent,
          modelo_usado: usedModelo
        })

        console.log(`✅ [${competencia}] Concluído: ${usedNota}/200`)

      } catch (error) {
        console.error(`❌ [${competencia}] Erro no modelo principal:`, error.message)

        if (config?._fallback_ready) {
          console.log(`🔄 [${competencia}] Tentando fallback devido a erro técnico...`)
          try {
            if (!config.fallback_api_endpoint) {
              config.fallback_api_endpoint = inferEndpointByModelSlugOrProvider(config.fallback_model_slug, config.fallback_provider || '')
            }
            if (!config.fallback_api_key && (config.fallback_api_key_id || config.fallback_api_key_name)) {
              const resolved = await resolveApiKey(supabase as unknown as SupabaseClientLike, config.fallback_api_key_id, config.fallback_api_key_name)
              if (resolved) config.fallback_api_key = resolved
            }
            if (!config.fallback_api_endpoint || !config.fallback_api_key) {
              console.warn(`⚠️ [${competencia}] Fallback não pode ser executado: endpoint/key ausentes após normalização.`)
              throw new Error('Fallback não executado por ausência de endpoint/key')
            }

            const fallbackModelName = String(config.fallback_model_slug || '')
            const fallbackModelShort = fallbackModelName.includes('/') ? fallbackModelName.split('/').pop() || fallbackModelName : fallbackModelName
            const isOpenAIEndpoint = String(config.fallback_api_endpoint || '').toLowerCase().includes('openai')
            const isOFamily = String(fallbackModelShort || '').toLowerCase().match(/\bo1|\bo3|\bo4|gpt-5/)
            const isRestrictedTemp = Boolean(isOpenAIEndpoint && isOFamily)
            const fallbackRequestModel = (isOpenAIEndpoint && String(config.fallback_model_slug || '').includes('/'))
              ? String(config.fallback_model_slug).split('/').pop()
              : String(config.fallback_model_slug)

            const fallbackStartTime = Date.now()
            const fallbackResponse = await fetch(String(config.fallback_api_endpoint), {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${String(config.fallback_api_key)}`,
                'Content-Type': 'application/json',
                'HTTP-Referer': 'https://tutor1000.com',
                'X-Title': 'Tutor1000'
              },
              body: JSON.stringify({
                model: fallbackRequestModel,
                messages: [
                  { role: 'system', content: 'Você é um especialista em correção de redações ENEM. Siga exatamente as instruções do prompt.' },
                  { role: 'user', content: prompt }
                ],
                ...(isRestrictedTemp ? {} : { temperature: temperatura }),
                ...(isRestrictedTemp ? { max_completion_tokens: maxTokens } : { max_tokens: maxTokens })
              })
            })

            const fallbackResponseTime = Date.now() - fallbackStartTime

            if (fallbackResponse.ok) {
              const fallbackData: any = await fallbackResponse.json()
              const fbContent = fallbackData.choices?.[0]?.message?.content || ''
              if (!fbContent || !fbContent.trim()) {
                throw new Error('Resposta vazia do fallback')
              }

              const fbUsage = fallbackData.usage || {}
              const fbInput = fbUsage.prompt_tokens || 0
              const fbOutput = fbUsage.completion_tokens || 0
              const fbCost = CostCalculator.calculateCost(fbInput, fbOutput, config.fallback_model_slug)
              totalCost += fbCost
              totalTokens += (fbInput + fbOutput)

              await tracker.logAPIUsage({
                user_id: redacao.user_id,
                service_type: 'correction_pipeline',
                function_name: 'execute-pipeline',
                model_used: String(config.fallback_nome_modelo || config.fallback_model_slug || 'fallback-desconhecido'),
                input_tokens: fbInput,
                output_tokens: fbOutput,
                cost_usd: fbCost,
                request_id: `${requestId}-fallback`,
                essay_id: redacao_id,
                pipeline_execution_id: pipelineExecutionId,
                response_time_ms: fallbackResponseTime,
                success: true,
                api_provider: 'openrouter',
                model_config: {
                  task_id: taskId,
                  competencia: competencia,
                  model_slug: config.fallback_model_slug,
                  is_fallback: true
                },
                request_metadata: {
                  prompt_length: prompt.length,
                  essay_length: redacao.texto?.length || 0,
                }
              })

              const usedNota = extrairNota(fbContent)
              resultados.push({
                competencia,
                nota: usedNota,
                feedback: String(fbContent),
                modelo_usado: String(config.fallback_nome_modelo || config.fallback_model_slug || 'fallback-desconhecido')
              })
              console.log(`✅ [${competencia}] Concluído via fallback: ${usedNota}/200`)
              continue
            } else {
              const errText = await fallbackResponse.text()
              await tracker.logAPIUsage({
                user_id: redacao.user_id,
                service_type: 'correction_pipeline',
                function_name: 'execute-pipeline',
                model_used: String(config.fallback_nome_modelo || config.fallback_model_slug || 'fallback-desconhecido'),
                input_tokens: 0,
                output_tokens: 0,
                cost_usd: 0,
                request_id: `${requestId}-fallback`,
                essay_id: redacao_id,
                pipeline_execution_id: pipelineExecutionId,
                response_time_ms: fallbackResponseTime,
                success: false,
                error_message: `API Error: ${fallbackResponse.status} - ${errText}`,
                api_provider: 'openrouter',
                model_config: { task_id: taskId, competencia: competencia, model_slug: config.fallback_model_slug, is_fallback: true }
              })
              console.warn(`❌ [${competencia}] Fallback retornou erro ${fallbackResponse.status}: ${errText}`)
            }
          } catch (fbErr) {
            console.error(`❌ [${competencia}] Falha ao executar fallback:`, String(fbErr?.message || fbErr))
          }
        }

        // Erro na correção para esta competência (sem fallback ou fallback falhou)
        resultados.push({
          competencia,
          nota: 0,
          feedback: `Erro na correção da ${competencia}: ${error.message}`,
          modelo_usado: config?.nome_modelo || 'desconhecido'
        })
      }

    }

    // Gerar síntese final
    console.log('📝 [SINTESE] Gerando síntese final...')
    let sinteseFinal = ''
    
    try {
      // Buscar configuração para síntese
      const { data: routingConfig, error: routingError } = await supabase
        .rpc('get_task_routing', { p_task_id: 'sintese_final' }) as unknown as { data: any[]; error: any }

      if (routingError || !routingConfig || routingConfig.length === 0) {
        throw new Error('Configuração não encontrada para síntese final')
      }

      const config = await normalizeRoutingConfig(supabase, routingConfig[0], 'sintese_final', 'SINTESE')
      console.log(`⚙️ [SINTESE] Modelo: ${config?.nome_modelo}`)
      if (!config?._primary_ready) {
        console.warn(`⚠️ [SINTESE] Config principal incompleta para síntese.`)
        throw new Error('Config principal de síntese incompleta (endpoint/key/model_slug ausentes)')
      }

      // Buscar prompt da síntese
      const { data: promptData, error: promptError } = await supabase
        .from('llm_prompts')
        .select('*')
        .eq('task_id', 'sintese_final')
        .eq('status', 'ativo')
        .single()

      let promptSintese = ''
      if (promptError || !promptData) {
        console.log('⚠️ [SINTESE] Prompt não encontrado, usando padrão')
        promptSintese = gerarPromptSintesePadrao(redacao, resultados)
      } else {
        console.log('📋 [SINTESE] Usando prompt da tabela')
        const feedbacks = resultados.map(r => `${r.competencia}: ${r.feedback}`).join('\n\n')
        promptSintese = promptData.prompt_template
          .replace('{redacao}', redacao.texto || '')
          .replace('{tema}', redacao.tema || '')
          .replace('{feedbacks}', feedbacks)
      }

      console.log('📝 [SINTESE] Prompt processado:', promptSintese.substring(0, 200) + '...')
      
      // ← NOVO: Tracking para síntese
      const sinteseRequestId = `${pipelineExecutionId}-sintese-${Date.now()}`
      const sinteseStartTime = Date.now()
      
      const sinteseParams = (promptData as any)?.parametros || {}
      const temperaturaSintese = typeof sinteseParams?.temperatura === 'number' ? sinteseParams.temperatura : 0.5
      const maxTokensSintese = typeof sinteseParams?.max_tokens === 'number' ? sinteseParams.max_tokens : 1500

      const requestModelSintese = (String(config.api_endpoint || '').includes('openai') && String(config.model_slug || '').startsWith('openai/'))
        ? String(config.model_slug).split('/').pop()
        : String(config.model_slug)
      
      const sintesResponse = await fetch(String(config.api_endpoint), {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${String(config.api_key)}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'https://tutor1000.com',
          'X-Title': 'Tutor1000'
        },
        body: JSON.stringify({
          model: requestModelSintese,
          messages: [
            {
              role: 'system',
              content: 'Você é um especialista em redação ENEM. Crie uma síntese clara e motivadora.'
            },
            {
              role: 'user',
              content: promptSintese
            }
          ],
          // Modelos o1/o3/o4/gpt-5 só aceitam temperature padrão (1)
          ...((String(requestModelSintese || '').includes('o1') || String(requestModelSintese || '').includes('o3') || String(requestModelSintese || '').includes('o4') || String(requestModelSintese || '').toLowerCase().includes('gpt-5')) ? {} : { temperature: temperaturaSintese }),
          // Usar max_completion_tokens para modelos o1/o3/o4/gpt-5, max_tokens para outros
          ...((String(requestModelSintese || '').includes('o1') || String(requestModelSintese || '').includes('o3') || String(requestModelSintese || '').includes('o4') || String(requestModelSintese || '').toLowerCase().includes('gpt-5')) ? { max_completion_tokens: maxTokensSintese } : { max_tokens: maxTokensSintese })
        })
      })

      const sinteseResponseTime = Date.now() - sinteseStartTime

      if (sintesResponse.ok) {
        const sintesData: any = await sintesResponse.json()
        let isSinteseFallback = false
        sinteseFinal = sintesData.choices?.[0]?.message?.content || ''
        console.log('✅ [SINTESE] Síntese final gerada com sucesso!')

        // Se a síntese estiver vazia/ inválida, tentar fallback funcional
        if ((!sinteseFinal || !sinteseFinal.trim()) && config?._fallback_ready) {
          console.log('🔄 [SINTESE] Conteúdo vazio/inválido. Tentando fallback...')
          try {
            if (!config.fallback_api_endpoint) {
              config.fallback_api_endpoint = inferEndpointByModelSlugOrProvider(config.fallback_model_slug, config.fallback_provider || '')
            }
            if (!config.fallback_api_key && (config.fallback_api_key_id || config.fallback_api_key_name)) {
              const resolved = await resolveApiKey(supabase as unknown as SupabaseClientLike, config.fallback_api_key_id, config.fallback_api_key_name)
              if (resolved) config.fallback_api_key = resolved
            }
            if (!config.fallback_api_endpoint || !config.fallback_api_key) {
              console.warn('⚠️ [SINTESE] Fallback não pode ser executado: endpoint/key ausentes após tentativa de normalização.')
              throw new Error('Fallback não executado por ausência de endpoint/key')
            }

            const fallbackModelName = String(config.fallback_model_slug || '')
            const fallbackModelShort = fallbackModelName.includes('/') ? fallbackModelName.split('/').pop() || fallbackModelName : fallbackModelName
            const isOpenAIEndpoint = String(config.fallback_api_endpoint || '').toLowerCase().includes('openai')
            const isOFamily = String(fallbackModelShort || '').toLowerCase().match(/\bo1|\bo3|\bo4|gpt-5/)
            const isRestrictedTemp = Boolean(isOpenAIEndpoint && isOFamily)

            const fallbackSintesResponse = await fetch(String(config.fallback_api_endpoint), {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${String(config.fallback_api_key)}`,
                'Content-Type': 'application/json',
                'HTTP-Referer': 'https://tutor1000.com',
                'X-Title': 'Tutor1000'
              },
              body: JSON.stringify({
                model: String(config.fallback_model_slug),
                messages: [
                  { role: 'system', content: 'Você é um especialista em redação ENEM. Crie uma síntese clara e motivadora.' },
                  { role: 'user', content: promptSintese }
                ],
                ...(isRestrictedTemp ? {} : { temperature: 0.5 }),
                ...(isRestrictedTemp ? { max_completion_tokens: 1500 } : { max_tokens: 1500 })
              })
            })

            if (fallbackSintesResponse.ok) {
              const fallbackSintesData: any = await fallbackSintesResponse.json()
              const fbContent = fallbackSintesData.choices?.[0]?.message?.content || ''
              if (fbContent && fbContent.trim()) {
                sinteseFinal = fbContent
                isSinteseFallback = true

                const fallbackSinteseUsage = fallbackSintesData.usage || {}
                const fallbackSinteseInputTokens = fallbackSinteseUsage.prompt_tokens || 0
                const fallbackSinteseOutputTokens = fallbackSinteseUsage.completion_tokens || 0
                const fallbackSinteseCost = CostCalculator.calculateCost(fallbackSinteseInputTokens, fallbackSinteseOutputTokens, config.fallback_model_slug)
                totalCost += fallbackSinteseCost
                totalTokens += (fallbackSinteseInputTokens + fallbackSinteseOutputTokens)

                await tracker.logAPIUsage({
                  user_id: redacao.user_id,
                  service_type: 'correction_pipeline',
                  function_name: 'execute-pipeline',
                  model_used: config.fallback_nome_modelo,
                  input_tokens: fallbackSinteseInputTokens,
                  output_tokens: fallbackSinteseOutputTokens,
                  cost_usd: fallbackSinteseCost,
                  request_id: `${sinteseRequestId}-fallback-functional`,
                  essay_id: redacao_id,
                  pipeline_execution_id: pipelineExecutionId,
                  response_time_ms: Date.now() - sinteseStartTime,
                  success: true,
                  api_provider: 'openrouter',
                  model_config: { task_id: 'sintese_final', model_slug: config.fallback_model_slug, is_fallback: true },
                  request_metadata: { prompt_length: promptSintese.length, feedbacks_count: resultados.length }
                })

                console.log('✅ [SINTESE] Síntese final gerada via fallback funcional')
              }
            } else {
              const errTxt = await fallbackSintesResponse.text()
              console.warn('❌ [SINTESE] Fallback funcional retornou erro:', errTxt)
            }
          } catch (fbErr) {
            console.error('❌ [SINTESE] Erro ao executar fallback funcional:', String(fbErr?.message || fbErr))
          }
        }

        // Registrar uso da síntese (principal) somente se não houve fallback funcional
        if (!isSinteseFallback) {
          const sinteseUsage = sintesData.usage || {}
          const sinteseInputTokens = sinteseUsage.prompt_tokens || 0
          const sinteseOutputTokens = sinteseUsage.completion_tokens || 0
          const sinteseCost = CostCalculator.calculateCost(sinteseInputTokens, sinteseOutputTokens, config.model_slug)
          
          totalCost += sinteseCost
          totalTokens += (sinteseInputTokens + sinteseOutputTokens)

          await tracker.logAPIUsage({
            user_id: redacao.user_id,
            service_type: 'correction_pipeline',
            function_name: 'execute-pipeline',
            model_used: String(config.nome_modelo || config.model_slug || 'desconhecido'),
            input_tokens: sinteseInputTokens,
            output_tokens: sinteseOutputTokens,
            cost_usd: sinteseCost,
            request_id: sinteseRequestId,
            essay_id: redacao_id,
            pipeline_execution_id: pipelineExecutionId,
            response_time_ms: sinteseResponseTime,
            success: true,
            api_provider: 'openrouter',
            model_config: {
              task_id: 'sintese_final',
              model_slug: config.model_slug
            },
            request_metadata: {
              prompt_length: promptSintese.length,
              feedbacks_count: resultados.length
            }
          })

          console.log(`💰 [SINTESE] Custo registrado: $${sinteseCost} (${sinteseInputTokens}+${sinteseOutputTokens} tokens)`)
        }
      }
    } catch (error) {
      console.error('❌ [SINTESE] Erro ao gerar síntese:', error.message)
      sinteseFinal = 'Não foi possível gerar a síntese final devido a um erro técnico.'
    }

    // Salvar resultados no banco
    console.log('💾 [SAVE] Salvando resultados...')
    const agora = new Date().toISOString()
    const { error: saveError } = await supabase
      .from('essay_corrections')
      .insert({
        essay_id: redacao_id,
        user_id: redacao.user_id,
        c1: resultados.find(r => r.competencia === 'C1')?.nota || 0,
        c2: resultados.find(r => r.competencia === 'C2')?.nota || 0,
        c3: resultados.find(r => r.competencia === 'C3')?.nota || 0,
        c4: resultados.find(r => r.competencia === 'C4')?.nota || 0,
        c5: resultados.find(r => r.competencia === 'C5')?.nota || 0,
        feedback_c1: resultados.find(r => r.competencia === 'C1')?.feedback || '',
        feedback_c2: resultados.find(r => r.competencia === 'C2')?.feedback || '',
        feedback_c3: resultados.find(r => r.competencia === 'C3')?.feedback || '',
        feedback_c4: resultados.find(r => r.competencia === 'C4')?.feedback || '',
        feedback_c5: resultados.find(r => r.competencia === 'C5')?.feedback || '',
        feedback_geral: sinteseFinal,
        modelo_usado: 'multi-llm-v3-tracking',
        custo_correcao: totalCost, // ← NOVO: Salvar custo total
        versao_pipeline: '3.0-tracking',
        corrigido_em: agora
      })

    if (saveError) {
      console.error('❌ [SAVE] Erro ao salvar:', saveError)
      throw new Error(`Erro ao salvar resultados: ${saveError.message}`)
    }

    // Atualizar status da redação
    await supabase
      .from('essays')
      .update({ status: 'concluido' })
      .eq('id', redacao_id)

    console.log('✅ [SAVE] Resultados salvos com sucesso!')

    // ← NOVO: Log final do tracking
    console.log(`💰 [TRACKING] Resumo final:`)
    console.log(`   - Total de chamadas: ${resultados.length + 1} (5 competências + 1 síntese)`)
    console.log(`   - Total de tokens: ${totalTokens}`)
    console.log(`   - Custo total: $${totalCost.toFixed(6)}`)
    console.log(`   - Pipeline execution: ${pipelineExecutionId}`)

    // Resposta final com informações de tracking
    return new Response(
      JSON.stringify({
        success: true,
        resultados,
        sintese_final: sinteseFinal,
        tracking_info: { // ← NOVO: Informações de tracking na resposta
          pipeline_execution_id: pipelineExecutionId,
          total_cost_usd: totalCost,
          total_tokens: totalTokens,
          api_calls_made: resultados.length + 1,
          models_used: [...new Set(resultados.map(r => r.modelo_usado))]
        }
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('❌ [PIPELINE] Erro geral:', error)
    return new Response(
      JSON.stringify({ 
        error: error.message,
        details: 'Erro no pipeline de correção'
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})

// Função para extrair nota do feedback
function extrairNota(feedback: string): number {
  const patterns = [
    /(?:nota|pontuação|score)[\s:]*(\d+)(?:\/200|\/20)?/i,
    /(\d+)(?:\/200|\/20)/,
    /(\d+)\s*pontos?/i,
    /^(\d+)/
  ]

  for (const pattern of patterns) {
    const match = feedback.match(pattern)
    if (match) {
      let nota = parseInt(match[1])
      // Se a nota parece estar em escala de 20, converter para 200
      if (nota <= 20 && !feedback.includes('/200')) {
        nota = nota * 10
      }
      // Garantir que está no range correto
      return Math.min(Math.max(nota, 0), 200)
    }
  }

  return 0
}

// Função para gerar prompt padrão (mantida da versão original)
function gerarPromptPadrao(redacao: any, competencia: string): string {
  const prompts = {
    'C1': `Analise a redação abaixo quanto à Competência 1 (domínio da modalidade escrita formal da língua portuguesa):

TEMA: ${redacao.tema}

REDAÇÃO:
${redacao.texto}

Avalie de 0 a 200 pontos considerando:
- Sintaxe, morfologia, semântica
- Convenções da escrita
- Registro formal

Forneça uma nota de 0 a 200 e justificativa detalhada.`,

    'C2': `Analise a redação abaixo quanto à Competência 2 (compreender a proposta de redação e aplicar conceitos das várias áreas de conhecimento):

TEMA: ${redacao.tema}

REDAÇÃO:
${redacao.texto}

Avalie de 0 a 200 pontos considerando:
- Compreensão do tema
- Aplicação de conhecimentos
- Desenvolvimento do assunto

Forneça uma nota de 0 a 200 e justificativa detalhada.`,

    'C3': `Analise a redação abaixo quanto à Competência 3 (selecionar, relacionar, organizar e interpretar informações, fatos, opiniões e argumentos):

TEMA: ${redacao.tema}

REDAÇÃO:
${redacao.texto}

Avalie de 0 a 200 pontos considerando:
- Seleção de informações
- Organização de ideias
- Coerência argumentativa

Forneça uma nota de 0 a 200 e justificativa detalhada.`,

    'C4': `Analise a redação abaixo quanto à Competência 4 (demonstrar conhecimento dos mecanismos linguísticos necessários para a construção da argumentação):

TEMA: ${redacao.tema}

REDAÇÃO:
${redacao.texto}

Avalie de 0 a 200 pontos considerando:
- Articulação de argumentos
- Coesão textual
- Progressão temática

Forneça uma nota de 0 a 200 e justificativa detalhada.`,

    'C5': `Analise a redação abaixo quanto à Competência 5 (elaborar proposta de intervenção para o problema abordado):

TEMA: ${redacao.tema}

REDAÇÃO:
${redacao.texto}

Avalie de 0 a 200 pontos considerando:
- Proposta de intervenção
- Detalhamento da proposta
- Respeito aos direitos humanos

Forneça uma nota de 0 a 200 e justificativa detalhada.`
  }

  return prompts[competencia] || prompts['C1']
}

// Função para gerar prompt de síntese padrão
function gerarPromptSintesePadrao(redacao: any, resultados: any[]): string {
  const feedbacks = resultados.map(r => `${r.competencia}: ${r.feedback}`).join('\n\n')
  
  return `Com base nas análises das 5 competências abaixo, crie uma síntese final motivadora e construtiva para o estudante:

TEMA: ${redacao.tema}

FEEDBACKS POR COMPETÊNCIA:
${feedbacks}

Crie uma síntese que:
1. Destaque os pontos fortes
2. Indique áreas de melhoria
3. Dê dicas práticas
4. Seja motivadora e encorajadora
5. Tenha no máximo 300 palavras`
}
