import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders } from '../_shared/cors.ts'
import { createAICostTracker, CostCalculator } from '../_shared/ai-cost-tracker.ts'

const supabaseUrl = Deno.env.get('SUPABASE_URL')!
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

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
      { competencia: 'C2', taskId: 'correcao_c2_c3' },
      { competencia: 'C3', taskId: 'correcao_c2_c3' },
      { competencia: 'C4', taskId: 'correcao_c4' },
      { competencia: 'C5', taskId: 'correcao_c5' }
    ]

    const resultados = []
    let totalCost = 0 // ← NOVO: Tracking de custo total
    let totalTokens = 0 // ← NOVO: Tracking de tokens total

    // Processar cada competência
    for (const { competencia, taskId } of competenciasConfig) {
      let config = null
      try {
        console.log(`🔍 [${competencia}] Processando...`)

        // Buscar configuração de roteamento
        const { data: routingConfig, error: routingError } = await supabase
          .rpc('get_task_routing', { p_task_id: taskId })

        if (routingError || !routingConfig || routingConfig.length === 0) {
          throw new Error(`Configuração não encontrada para ${taskId}`)
        }

        config = routingConfig[0]
        console.log(`⚙️ [${competencia}] Modelo: ${config.nome_modelo}`)

        // Buscar prompt da tabela llm_prompts
        const { data: promptData, error: promptError } = await supabase
          .from('llm_prompts')
          .select('*')
          .eq('task_id', taskId)
          .eq('status', 'ativo')
          .single()

        let prompt = ''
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
                content: 'Você é um especialista em correção de redações ENEM. Siga exatamente as instruções do prompt.'
              },
              {
                role: 'user',
                content: prompt
              }
            ],
            // Modelos o1/o3/o4 só aceitam temperature padrão (1)
            ...(config.model_slug.includes('o1') || config.model_slug.includes('o3') || config.model_slug.includes('o4') ? {} : {
              temperature: promptData?.parametros?.temperatura || 0.3
            }),
            // Usar max_completion_tokens para modelos o1/o3/o4, max_tokens para outros
            ...(config.model_slug.includes('o1') || config.model_slug.includes('o3') || config.model_slug.includes('o4') ? {
              max_completion_tokens: promptData?.parametros?.max_tokens || 1000
            } : {
              max_tokens: promptData?.parametros?.max_tokens || 1000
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

        const data = await response.json()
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
        const usage = data.usage || {}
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
          model_used: config.nome_modelo,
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
        
        resultados.push({
          competencia,
          nota,
          feedback: content,
          modelo_usado: config.nome_modelo
        })

        console.log(`✅ [${competencia}] Concluído: ${nota}/200`)

      } catch (error) {
        console.error(`❌ [${competencia}] Erro no modelo principal:`, error.message)

        // Tentar fallback se disponível
        if (config?.fallback_nome_modelo && config?.fallback_model_slug) {
          try {
            console.log(`🔄 [${competencia}] Tentando fallback: ${config.fallback_nome_modelo} (${config.fallback_model_slug})`)
            
            // ← NOVO: Tracking para fallback
            const fallbackRequestId = `${pipelineExecutionId}-${competencia}-fallback-${Date.now()}`
            const fallbackStartTime = Date.now()
            
            const fallbackResponse = await fetch(config.fallback_api_endpoint, {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${config.fallback_api_key}`,
                'Content-Type': 'application/json',
                'HTTP-Referer': 'https://tutor1000.com',
                'X-Title': 'Tutor1000'
              },
              body: JSON.stringify({
                model: config.fallback_model_slug,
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
                // Modelos o1/o3/o4 só aceitam temperature padrão (1)
                ...(config.fallback_model_slug.includes('o1') || config.fallback_model_slug.includes('o3') || config.fallback_model_slug.includes('o4') ? {} : {
                  temperature: promptData?.parametros?.temperatura || 0.3
                }),
                // Usar max_completion_tokens para modelos o1/o3/o4, max_tokens para outros
                ...(config.fallback_model_slug.includes('o1') || config.fallback_model_slug.includes('o3') || config.fallback_model_slug.includes('o4') ? {
                  max_completion_tokens: promptData?.parametros?.max_tokens || 1000
                } : {
                  max_tokens: promptData?.parametros?.max_tokens || 1000
                })
              })
            })

            const fallbackResponseTime = Date.now() - fallbackStartTime

            if (fallbackResponse.ok) {
              const fallbackData = await fallbackResponse.json()
              const fallbackContent = fallbackData.choices?.[0]?.message?.content

              if (fallbackContent) {
                // ← NOVO: Registrar uso do fallback
                const fallbackUsage = fallbackData.usage || {}
                const fallbackInputTokens = fallbackUsage.prompt_tokens || 0
                const fallbackOutputTokens = fallbackUsage.completion_tokens || 0
                const fallbackCost = CostCalculator.calculateCost(fallbackInputTokens, fallbackOutputTokens, config.fallback_model_slug)
                
                totalCost += fallbackCost
                totalTokens += (fallbackInputTokens + fallbackOutputTokens)

                await tracker.logAPIUsage({
                  user_id: redacao.user_id,
                  service_type: 'correction_pipeline',
                  function_name: 'execute-pipeline',
                  model_used: config.fallback_nome_modelo,
                  input_tokens: fallbackInputTokens,
                  output_tokens: fallbackOutputTokens,
                  cost_usd: fallbackCost,
                  request_id: fallbackRequestId,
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
                  }
                })

                console.log(`💰 [${competencia}] Fallback - Custo: $${fallbackCost} (${fallbackInputTokens}+${fallbackOutputTokens} tokens)`)

                const fallbackNota = extrairNota(fallbackContent)
                resultados.push({
                  competencia,
                  nota: fallbackNota,
                  feedback: fallbackContent,
                  modelo_usado: config.fallback_nome_modelo
                })

                console.log(`✅ [${competencia}] Fallback concluído: ${fallbackNota}/200`)
                continue
              }
            }
          } catch (fallbackError) {
            console.error(`❌ [${competencia}] Fallback também falhou:`, fallbackError.message)
          }
        }

        // Se chegou aqui, tanto o modelo principal quanto o fallback falharam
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
        .rpc('get_task_routing', { p_task_id: 'sintese_final' })

      if (routingError || !routingConfig || routingConfig.length === 0) {
        throw new Error('Configuração não encontrada para síntese final')
      }

      const config = routingConfig[0]
      console.log(`⚙️ [SINTESE] Modelo: ${config.nome_modelo}`)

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
      
      const sintesResponse = await fetch(config.api_endpoint, {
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
              content: 'Você é um especialista em redação ENEM. Crie uma síntese clara e motivadora.'
            },
            {
              role: 'user',
              content: promptSintese
            }
          ],
          // Modelos o1/o3/o4 só aceitam temperature padrão (1)
          ...(config.model_slug.includes('o1') || config.model_slug.includes('o3') || config.model_slug.includes('o4') ? {} : {
            temperature: 0.5
          }),
          // Usar max_completion_tokens para modelos o1/o3/o4, max_tokens para outros
          ...(config.model_slug.includes('o1') || config.model_slug.includes('o3') || config.model_slug.includes('o4') ? {
            max_completion_tokens: 1500
          } : {
            max_tokens: 1500
          })
        })
      })

      const sinteseResponseTime = Date.now() - sinteseStartTime

      if (sintesResponse.ok) {
        const sintesData = await sintesResponse.json()
        sinteseFinal = sintesData.choices?.[0]?.message?.content || ''
        console.log('✅ [SINTESE] Síntese final gerada com sucesso!')

        // ← NOVO: Registrar uso da síntese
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
          model_used: config.nome_modelo,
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

      } else {
        console.error('❌ [SINTESE] Erro na API:', sintesResponse.status)
        
        // Tentar fallback para síntese
        if (config.fallback_nome_modelo && config.fallback_model_slug) {
          console.log('🔄 [SINTESE] Tentando fallback...')
          
          try {
            const fallbackSintesResponse = await fetch(config.fallback_api_endpoint, {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${config.fallback_api_key}`,
                'Content-Type': 'application/json',
                'HTTP-Referer': 'https://tutor1000.com',
                'X-Title': 'Tutor1000'
              },
              body: JSON.stringify({
                model: config.fallback_model_slug,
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
                // Modelos o1/o3/o4 só aceitam temperature padrão (1)
                ...(config.fallback_model_slug.includes('o1') || config.fallback_model_slug.includes('o3') || config.fallback_model_slug.includes('o4') ? {} : {
                  temperature: 0.5
                }),
                // Usar max_completion_tokens para modelos o1/o3/o4, max_tokens para outros
                ...(config.fallback_model_slug.includes('o1') || config.fallback_model_slug.includes('o3') || config.fallback_model_slug.includes('o4') ? {
                  max_completion_tokens: 1500
                } : {
                  max_tokens: 1500
                })
              })
            })

            if (fallbackSintesResponse.ok) {
              const fallbackSintesData = await fallbackSintesResponse.json()
              sinteseFinal = fallbackSintesData.choices?.[0]?.message?.content || ''
              console.log('✅ Síntese final gerada via fallback:', sinteseFinal.substring(0, 100) + '...')

              // ← NOVO: Registrar fallback da síntese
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
                request_id: `${sinteseRequestId}-fallback`,
                essay_id: redacao_id,
                pipeline_execution_id: pipelineExecutionId,
                response_time_ms: Date.now() - sinteseStartTime,
                success: true,
                api_provider: 'openrouter',
                model_config: {
                  task_id: 'sintese_final',
                  model_slug: config.fallback_model_slug,
                  is_fallback: true
                }
              })

              console.log(`💰 [SINTESE-FALLBACK] Custo: $${fallbackSinteseCost} (${fallbackSinteseInputTokens}+${fallbackSinteseOutputTokens} tokens)`)
            }
          } catch (fallbackError) {
            console.error('❌ [SINTESE] Fallback também falhou:', fallbackError.message)
          }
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