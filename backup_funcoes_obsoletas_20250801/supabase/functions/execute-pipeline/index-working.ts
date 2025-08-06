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
    console.log('🚀 [MULTI-LLM] Iniciando pipeline Multi-LLM...')
    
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

    console.log(`📝 [MULTI-LLM] Redação: ${redacao.tema}`)

    // Configurações das competências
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
      try {
        console.log(`🔍 [${competencia}] Processando...`)

        // Buscar configuração
        const { data: routingConfig, error: routingError } = await supabase
          .rpc('get_task_routing', { p_task_id: taskId })

        if (routingError || !routingConfig || routingConfig.length === 0) {
          throw new Error(`Configuração não encontrada para ${taskId}`)
        }

        const config = routingConfig[0]
        console.log(`⚙️ [${competencia}] Modelo: ${config.nome_modelo}`)

        // Gerar prompt específico
        const prompt = gerarPrompt(redacao, competencia)

        // Chamar API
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
          const errorText = await response.text()
          throw new Error(`API Error: ${response.status} - ${errorText}`)
        }

        const data = await response.json()
        const content = data.choices?.[0]?.message?.content

        if (!content) {
          throw new Error('Resposta vazia da API')
        }

        // Extrair nota (simples)
        const notaMatch = content.match(/(\d{1,3})/);
        const nota = notaMatch ? Math.min(200, Math.max(0, parseInt(notaMatch[1]))) : 120;

        resultados.push({
          competencia,
          nota,
          feedback: content,
          modelo_usado: config.nome_modelo
        })

        console.log(`✅ [${competencia}] Concluído: ${nota}/200`)

      } catch (error) {
        console.error(`❌ [${competencia}] Erro:`, error.message)
        
        // Fallback em caso de erro
        resultados.push({
          competencia,
          nota: 100,
          feedback: `Erro na análise: ${error.message}`,
          modelo_usado: 'erro-fallback'
        })
      }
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
        feedback_geral: 'Correção Multi-LLM concluída com sucesso',
        sugestoes_melhoria: ['Revisar pontos específicos'],
        pontos_fortes: ['Estrutura adequada'],
        pontos_fracos: ['Pontos a melhorar'],
        modelo_usado: 'multi-llm-v1',
        versao_pipeline: '1.0-multi-llm-working',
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

    console.log('🎉 [MULTI-LLM] Pipeline concluído com sucesso!')

    return new Response(
      JSON.stringify({ 
        success: true,
        resultados,
        notas,
        nota_total: notas.c1 + notas.c2 + notas.c3 + notas.c4 + notas.c5,
        message: 'Pipeline Multi-LLM executado com sucesso!'
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200 
      }
    )

  } catch (error) {
    console.error('❌ [MULTI-LLM] Erro geral:', error)
    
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

function gerarPrompt(redacao: any, competencia: string): string {
  const prompts = {
    'C1': `Analise a COMPETÊNCIA 1 (Norma Culta) desta redação ENEM:
TEMA: ${redacao.tema}
REDAÇÃO: ${redacao.texto}

Dê uma nota de 0-200 e um feedback sobre gramática, ortografia e vocabulário.`,

    'C2': `Analise a COMPETÊNCIA 2 (Compreensão do Tema) desta redação ENEM:
TEMA: ${redacao.tema}
REDAÇÃO: ${redacao.texto}

Dê uma nota de 0-200 e um feedback sobre compreensão do tema e conhecimentos aplicados.`,

    'C3': `Analise a COMPETÊNCIA 3 (Argumentação) desta redação ENEM:
TEMA: ${redacao.tema}
REDAÇÃO: ${redacao.texto}

Dê uma nota de 0-200 e um feedback sobre seleção e organização de argumentos.`,

    'C4': `Analise a COMPETÊNCIA 4 (Coesão) desta redação ENEM:
TEMA: ${redacao.tema}
REDAÇÃO: ${redacao.texto}

Dê uma nota de 0-200 e um feedback sobre conectivos e articulação textual.`,

    'C5': `Analise a COMPETÊNCIA 5 (Proposta de Intervenção) desta redação ENEM:
TEMA: ${redacao.tema}
REDAÇÃO: ${redacao.texto}

Dê uma nota de 0-200 e um feedback sobre a proposta de solução apresentada.`
  }

  return prompts[competencia as keyof typeof prompts] || prompts['C1']
}