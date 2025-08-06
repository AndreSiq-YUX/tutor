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
    console.log('🚀 [DEBUG] Iniciando pipeline debug...')
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey)
    const { redacao_id } = await req.json()

    if (!redacao_id) {
      throw new Error('redacao_id é obrigatório')
    }

    console.log(`📝 [DEBUG] Buscando redação: ${redacao_id}`)

    // Buscar dados da redação
    const { data: redacao, error: redacaoError } = await supabase
      .from('essays')
      .select('*')
      .eq('id', redacao_id)
      .single()

    if (redacaoError || !redacao) {
      console.error('❌ [DEBUG] Erro ao buscar redação:', redacaoError)
      throw new Error(`Erro ao buscar redação: ${redacaoError?.message}`)
    }

    console.log(`✅ [DEBUG] Redação encontrada: ${redacao.tema}`)

    // Testar uma configuração de roteamento
    console.log('🔧 [DEBUG] Testando configuração de roteamento...')
    
    const { data: routingTest, error: routingTestError } = await supabase
      .rpc('get_task_routing', { p_task_id: 'correcao_c1' })

    if (routingTestError) {
      console.error('❌ [DEBUG] Erro no roteamento:', routingTestError)
      throw new Error(`Erro de roteamento: ${routingTestError.message}`)
    }

    console.log('✅ [DEBUG] Configuração de roteamento OK:', routingTest)

    // Retornar sucesso com dados de debug
    return new Response(
      JSON.stringify({ 
        success: true,
        debug: {
          redacao_encontrada: true,
          tema: redacao.tema,
          tamanho_texto: redacao.texto?.length || 0,
          configuracao_roteamento: routingTest?.length || 0,
          primeira_config: routingTest?.[0] || null
        },
        message: 'Debug concluído com sucesso'
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200 
      }
    )

  } catch (error) {
    console.error('❌ [DEBUG] Erro:', error)
    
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