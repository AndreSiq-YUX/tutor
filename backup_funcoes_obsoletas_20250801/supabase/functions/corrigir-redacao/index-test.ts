import { serve } from 'https://deno.land/std@0.177.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    console.log('🧪 TESTE: corrigir-redacao iniciada')
    
    const requestBody = await req.json()
    console.log('📋 TESTE: Body recebido:', JSON.stringify(requestBody))
    
    const { essay_id, texto, tema, user_id } = requestBody

    // Validate required parameters
    if (!essay_id || !user_id) {
      console.log('❌ TESTE: Parâmetros obrigatórios ausentes')
      return new Response(
        JSON.stringify({ error: 'essay_id and user_id are required' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    console.log(`✅ TESTE: Parâmetros válidos - essay_id: ${essay_id}, user_id: ${user_id}`)

    // Create Supabase client with service role key
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    console.log('✅ TESTE: Cliente Supabase criado')

    // Update essay status to 'processando'
    console.log('📝 TESTE: Atualizando status para processando...')
    const { error: updateError } = await supabaseClient
      .from('essays')
      .update({ 
        status: 'processando',
        updated_at: new Date().toISOString()
      })
      .eq('id', essay_id)

    if (updateError) {
      console.error('❌ TESTE: Erro ao atualizar status:', updateError)
      throw new Error(`Failed to update essay status: ${updateError.message}`)
    }

    console.log('✅ TESTE: Status atualizado para processando')

    // Call the execute-pipeline function
    console.log('🚀 TESTE: Chamando execute-pipeline...')
    const { data: pipelineResult, error: pipelineError } = await supabaseClient.functions.invoke('execute-pipeline', {
      body: { 
        essay_id: essay_id,
        user_id: user_id
      }
    })

    if (pipelineError) {
      console.error('❌ TESTE: Erro na pipeline:', pipelineError)
      
      // Update essay status to 'erro'
      await supabaseClient
        .from('essays')
        .update({ 
          status: 'erro',
          erro_detalhes: pipelineError.message || 'Pipeline execution failed',
          updated_at: new Date().toISOString()
        })
        .eq('id', essay_id)

      throw new Error(`Pipeline execution failed: ${pipelineError.message}`)
    }

    console.log('✅ TESTE: Pipeline executada com sucesso:', JSON.stringify(pipelineResult))

    // Update essay status to 'concluido'
    console.log('📝 TESTE: Atualizando status para concluído...')
    const { error: finalUpdateError } = await supabaseClient
      .from('essays')
      .update({ 
        status: 'concluido',
        updated_at: new Date().toISOString()
      })
      .eq('id', essay_id)

    if (finalUpdateError) {
      console.error('⚠️ TESTE: Erro ao atualizar status final:', finalUpdateError)
      // Don't throw here as the correction was successful
    }

    console.log('🎉 TESTE: Correção concluída com sucesso!')

    return new Response(
      JSON.stringify({ 
        success: true,
        message: 'Essay correction completed successfully (TEST MODE)',
        essay_id: essay_id,
        pipeline_result: pipelineResult
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )

  } catch (error) {
    console.error('💥 TESTE: Erro em corrigir-redacao:', error)
    
    return new Response(
      JSON.stringify({ 
        error: error.message || 'Internal server error',
        success: false,
        test_mode: true
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})