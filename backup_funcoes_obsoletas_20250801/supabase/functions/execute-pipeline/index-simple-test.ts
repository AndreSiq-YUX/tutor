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
    console.log('🚀 [SIMPLE-TEST] Iniciando teste simples...')
    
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

    console.log(`📝 [SIMPLE-TEST] Redação encontrada: ${redacao.tema}`)

    // Testar apenas C1
    const { data: routingConfig, error: routingError } = await supabase
      .rpc('get_task_routing', { p_task_id: 'correcao_c1' })

    if (routingError || !routingConfig || routingConfig.length === 0) {
      throw new Error(`Configuração não encontrada para correcao_c1`)
    }

    const config = routingConfig[0]
    console.log(`⚙️ [SIMPLE-TEST] Config: ${config.nome_modelo}`)

    // Testar chamada da API
    const prompt = `Analise a COMPETÊNCIA 1 desta redação ENEM:
TEMA: ${redacao.tema}
REDAÇÃO: ${redacao.texto}

Responda com uma nota de 0-200 e um feedback breve.`

    console.log(`🤖 [SIMPLE-TEST] Chamando API: ${config.api_endpoint}`)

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
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.3,
        max_tokens: 500
      })
    })

    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`API Error: ${response.status} - ${errorText}`)
    }

    const data = await response.json()
    const content = data.choices?.[0]?.message?.content

    console.log(`✅ [SIMPLE-TEST] Resposta da API recebida`)

    return new Response(
      JSON.stringify({ 
        success: true,
        teste: {
          redacao_tema: redacao.tema,
          modelo_usado: config.nome_modelo,
          resposta_api: content?.substring(0, 200) + '...',
          status_api: response.status
        },
        message: 'Teste simples concluído com sucesso'
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200 
      }
    )

  } catch (error) {
    console.error('❌ [SIMPLE-TEST] Erro:', error)
    
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error.message,
        stack: error.stack
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500 
      }
    )
  }
})