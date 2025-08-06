import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders } from '../_shared/cors.ts'

const supabaseUrl = Deno.env.get('SUPABASE_URL')!
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    console.log('🚀 [MULTI-LLM-V2] Iniciando pipeline corrigido...')
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey)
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

    console.log(`📝 [MULTI-LLM-V2] Redação: ${redacao.tema}`)

    // Configurações das competências com prompts da tabela
    const competenciasConfig = [
      { competencia: 'C1', taskId: 'correcao_c1' },
      { competencia: 'C2', taskId: 'correcao_c2_c3' },
      { competencia: 'C3', taskId: 'correcao_c2_c3' },
      { competencia: 'C4', taskId: 'correcao_c4' },
      { competencia: 'C5', taskId: 'correcao_c5' }
    ]

    const resultados = []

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

        if (!response.ok) {
          const errorText = await response.text()
          console.error(`❌ [${competencia}] API Error ${response.status}:`, errorText)
          throw new Error(`API Error: ${response.status} - ${errorText}`)
        }

        const data = await response.json()
        console.log(`✅ [${competencia}] API respondeu com sucesso`)
        const content = data.choices?.[0]?.message?.content

        if (!content) {
          console.error(`❌ [${competencia}] Resposta vazia da API`)
          throw new Error('Resposta vazia da API')
        }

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
        
        // Tentar fallback configurado
        try {
          if (config && config.fallback_model_slug && config.fallback_api_key) {
            console.log(`🔄 [${competencia}] Tentando fallback: ${config.fallback_nome_modelo} (${config.fallback_model_slug})`)
            
            const fallbackResponse = await fetch(config.fallback_api_endpoint, {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${config.fallback_api_key}`,
                'Content-Type': 'application/json',
                'HTTP-Referer': 'https://tutor1000.com',
                'X-Title': 'Tutor1000 Fallback'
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

            if (fallbackResponse.ok) {
              const fallbackData = await fallbackResponse.json()
              const fallbackContent = fallbackData.choices?.[0]?.message?.content

              if (fallbackContent) {
                const nota = extrairNota(fallbackContent)
                console.log(`✅ [${competencia}] Fallback funcionou: ${config.fallback_nome_modelo}`)
                
                resultados.push({
                  competencia,
                  nota,
                  feedback: fallbackContent,
                  modelo_usado: `${config.fallback_nome_modelo} (fallback)`
                })
                continue
              }
            }
          }
          
          // Se fallback também falhou ou não está configurado
          console.error(`❌ [${competencia}] Fallback também falhou ou não configurado`)
          resultados.push({
            competencia,
            nota: 100,
            feedback: `Erro na análise: ${error.message}. Fallback não disponível.`,
            modelo_usado: 'erro-sem-fallback'
          })
          
        } catch (fallbackError) {
          console.error(`❌ [${competencia}] Erro no fallback:`, fallbackError.message)
          resultados.push({
            competencia,
            nota: 100,
            feedback: `Erro na análise: ${error.message}. Fallback falhou: ${fallbackError.message}`,
            modelo_usado: 'erro-fallback-falhou'
          })
        }
      }
    }

    // Gerar síntese final
    let sinteseFinal = ''
    try {
      console.log('📊 Gerando síntese final...')
      
      const { data: sintesConfig, error: sintesError } = await supabase
        .rpc('get_task_routing', { p_task_id: 'sintese_final' })

      if (!sintesError && sintesConfig && sintesConfig.length > 0) {
        const config = sintesConfig[0]
        
        // Buscar prompt da síntese
        const { data: sintesPrompt, error: sintesPromptError } = await supabase
          .from('llm_prompts')
          .select('*')
          .eq('task_id', 'sintese_final')
          .eq('status', 'ativo')
          .single()

        if (!sintesPromptError && sintesPrompt) {
          console.log('📋 Prompt de síntese encontrado:', sintesPrompt.task_id)
          const notasIndividuais = {
            c1: resultados.find(r => r.competencia === 'C1')?.nota || 0,
            c2: resultados.find(r => r.competencia === 'C2')?.nota || 0,
            c3: resultados.find(r => r.competencia === 'C3')?.nota || 0,
            c4: resultados.find(r => r.competencia === 'C4')?.nota || 0,
            c5: resultados.find(r => r.competencia === 'C5')?.nota || 0
          }
          
          const promptSintese = sintesPrompt.prompt_template
            .replace('{redacao}', redacao.texto || '')
            .replace('{tema}', redacao.tema || '')
            .replace('{nota_c1}', notasIndividuais.c1.toString())
            .replace('{nota_c2}', notasIndividuais.c2.toString())
            .replace('{nota_c3}', notasIndividuais.c3.toString())
            .replace('{nota_c4}', notasIndividuais.c4.toString())
            .replace('{nota_c5}', notasIndividuais.c5.toString())
            .replace('{nota_final}', (notasIndividuais.c1 + notasIndividuais.c2 + notasIndividuais.c3 + notasIndividuais.c4 + notasIndividuais.c5).toString())
            .replace('{feedbacks_individuais}', resultados.map(r => `${r.competencia}: ${r.feedback}`).join('\n\n'))
            .replace('{notas}', JSON.stringify(notasIndividuais))
            .replace('{feedbacks}', resultados.map(r => `${r.competencia}: ${r.feedback}`).join('\n\n'))

          console.log('🤖 [SINTESE] Chamando API para síntese:', config.nome_modelo, config.model_slug)
          console.log('🔑 [SINTESE] Usando API Key:', config.api_key_name)
          console.log('🌐 [SINTESE] Endpoint:', config.api_endpoint)
          console.log('📝 [SINTESE] Prompt processado:', promptSintese.substring(0, 200) + '...')
          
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
                  content: 'Você é um especialista em síntese de correções ENEM. Crie uma síntese clara e construtiva.'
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

          if (sintesResponse.ok) {
            const sintesData = await sintesResponse.json()
            sinteseFinal = sintesData.choices?.[0]?.message?.content || ''
            console.log('✅ [SINTESE] Síntese final gerada com sucesso!')
            console.log('🤖 [SINTESE] Modelo configurado:', config.nome_modelo, '(' + config.model_slug + ')')
            console.log('🔑 [SINTESE] API Key usada:', config.api_key_name)
            console.log('📄 [SINTESE] Conteúdo gerado:', sinteseFinal.substring(0, 200) + '...')
          } else {
            const errorText = await sintesResponse.text()
            console.error('❌ Erro na síntese principal:', sintesResponse.status, errorText)
            
            // Tentar fallback para síntese
            if (config.fallback_model_slug && config.fallback_api_key) {
              console.log('🔄 Tentando fallback para síntese:', config.fallback_nome_modelo)
              
              try {
                const fallbackSintesResponse = await fetch(config.fallback_api_endpoint, {
                  method: 'POST',
                  headers: {
                    'Authorization': `Bearer ${config.fallback_api_key}`,
                    'Content-Type': 'application/json',
                    'HTTP-Referer': 'https://tutor1000.com',
                    'X-Title': 'Tutor1000 Fallback Sintese'
                  },
                  body: JSON.stringify({
                    model: config.fallback_model_slug,
                    messages: [
                      {
                        role: 'system',
                        content: 'Você é um especialista em síntese de correções ENEM. Crie uma síntese clara e construtiva.'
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
                } else {
                  console.error('❌ Fallback da síntese também falhou')
                }
              } catch (fallbackError) {
                console.error('❌ Erro no fallback da síntese:', fallbackError)
              }
            }
          }
        }
      }
    } catch (error) {
      console.error('❌ Erro na síntese:', error)
      sinteseFinal = 'Erro ao gerar síntese final'
    }

    // Preparar dados para salvar
    const notas = {
      c1: resultados.find(r => r.competencia === 'C1')?.nota || 0,
      c2: resultados.find(r => r.competencia === 'C2')?.nota || 0,
      c3: resultados.find(r => r.competencia === 'C3')?.nota || 0,
      c4: resultados.find(r => r.competencia === 'C4')?.nota || 0,
      c5: resultados.find(r => r.competencia === 'C5')?.nota || 0
    }

    const feedbacks = {
      c1: resultados.find(r => r.competencia === 'C1')?.feedback || '',
      c2: resultados.find(r => r.competencia === 'C2')?.feedback || '',
      c3: resultados.find(r => r.competencia === 'C3')?.feedback || '',
      c4: resultados.find(r => r.competencia === 'C4')?.feedback || '',
      c5: resultados.find(r => r.competencia === 'C5')?.feedback || ''
    }

    // Salvar no banco
    const agora = new Date().toISOString()
    const { error: saveError } = await supabase
      .from('essay_corrections')
      .insert({
        essay_id: redacao_id,
        user_id: redacao.user_id,
        c1: notas.c1,
        c2: notas.c2,
        c3: notas.c3,
        c4: notas.c4,
        c5: notas.c5,
        feedback_c1: feedbacks.c1,
        feedback_c2: feedbacks.c2,
        feedback_c3: feedbacks.c3,
        feedback_c4: feedbacks.c4,
        feedback_c5: feedbacks.c5,
        feedback_geral: sinteseFinal || `Correção Multi-LLM concluída. Nota total: ${notas.c1 + notas.c2 + notas.c3 + notas.c4 + notas.c5}/1000. Modelos utilizados: ${resultados.map(r => `${r.competencia}: ${r.modelo_usado}`).join(', ')}.`,
        sugestoes_melhoria: ['Revisar pontos específicos'],
        pontos_fortes: ['Estrutura adequada'],
        pontos_fracos: ['Pontos a melhorar'],
        modelo_usado: 'multi-llm-v2',
        versao_pipeline: '2.0-multi-llm-prompts',
        corrigido_em: agora,
        created_at: agora,
        updated_at: agora
      })

    if (saveError) {
      console.error('❌ Erro ao salvar:', saveError)
      throw new Error(`Erro ao salvar: ${saveError.message}`)
    }

    // Atualizar status
    await supabase
      .from('essays')
      .update({ 
        status: 'concluido',
        updated_at: agora
      })
      .eq('id', redacao_id)

    console.log('🎉 [MULTI-LLM-V2] Pipeline concluído com sucesso!')

    return new Response(
      JSON.stringify({ 
        success: true,
        resultados,
        notas,
        nota_total: notas.c1 + notas.c2 + notas.c3 + notas.c4 + notas.c5,
        sintese_final: sinteseFinal,
        message: 'Pipeline Multi-LLM V2 executado com sucesso!'
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200 
      }
    )

  } catch (error) {
    console.error('❌ [MULTI-LLM-V2] Erro geral:', error)
    
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error.message
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500 
      }
    )
  }
})

// Função melhorada para extrair notas
function extrairNota(content: string): number {
  try {
    // Padrões para extrair nota (em ordem de prioridade)
    const patterns = [
      /(?:nota|score|pontuação)[:\s]*(\d{1,3})(?:\/200)?/i,
      /(\d{1,3})\/200/i,
      /(\d{1,3})\s*pontos/i,
      /(\d{1,3})\s*\/\s*200/i,
      /nota[:\s]*(\d{1,3})/i,
      /(\d{1,3})/  // Último recurso: primeiro número encontrado
    ]

    for (const pattern of patterns) {
      const match = content.match(pattern)
      if (match) {
        const nota = parseInt(match[1])
        if (nota >= 0 && nota <= 200) {
          return nota
        }
      }
    }

    // Se não encontrou nada, retorna nota padrão baseada no tamanho do feedback
    if (content.length > 500) return 140
    if (content.length > 200) return 120
    return 100

  } catch (error) {
    console.error('Erro ao extrair nota:', error)
    return 100
  }
}

function gerarPromptPadrao(redacao: any, competencia: string): string {
  const prompts = {
    'C1': `Analise a COMPETÊNCIA 1 (Norma Culta) desta redação ENEM:
TEMA: ${redacao.tema}
REDAÇÃO: ${redacao.texto}

Dê uma nota de 0-200 e um feedback sobre gramática, ortografia e vocabulário.
Formato: Nota: [0-200]/200
Feedback: [sua análise]`,

    'C2': `Analise a COMPETÊNCIA 2 (Compreensão do Tema) desta redação ENEM:
TEMA: ${redacao.tema}
REDAÇÃO: ${redacao.texto}

Dê uma nota de 0-200 e um feedback sobre compreensão do tema.
Formato: Nota: [0-200]/200
Feedback: [sua análise]`,

    'C3': `Analise a COMPETÊNCIA 3 (Argumentação) desta redação ENEM:
TEMA: ${redacao.tema}
REDAÇÃO: ${redacao.texto}

Dê uma nota de 0-200 e um feedback sobre argumentação.
Formato: Nota: [0-200]/200
Feedback: [sua análise]`,

    'C4': `Analise a COMPETÊNCIA 4 (Coesão) desta redação ENEM:
TEMA: ${redacao.tema}
REDAÇÃO: ${redacao.texto}

Dê uma nota de 0-200 e um feedback sobre coesão textual.
Formato: Nota: [0-200]/200
Feedback: [sua análise]`,

    'C5': `Analise a COMPETÊNCIA 5 (Proposta de Intervenção) desta redação ENEM:
TEMA: ${redacao.tema}
REDAÇÃO: ${redacao.texto}

Dê uma nota de 0-200 e um feedback sobre a proposta de solução.
Formato: Nota: [0-200]/200
Feedback: [sua análise]`
  }

  return prompts[competencia as keyof typeof prompts] || prompts['C1']
}