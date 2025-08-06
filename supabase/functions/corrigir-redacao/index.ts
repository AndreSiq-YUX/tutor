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
    const { essay_id, texto, tema, user_id } = await req.json()

    // Validate required parameters
    if (!essay_id || !user_id) {
      return new Response(
        JSON.stringify({ error: 'essay_id and user_id are required' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Create Supabase client with service role key
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    console.log(`Starting correction for essay ${essay_id} by user ${user_id}`)

    // Update essay status to 'processando'
    const { error: updateError } = await supabaseClient
      .from('essays')
      .update({ 
        status: 'processando',
        updated_at: new Date().toISOString()
      })
      .eq('id', essay_id)

    if (updateError) {
      console.error('Error updating essay status:', updateError)
      throw new Error(`Failed to update essay status: ${updateError.message}`)
    }

    // Call the execute-pipeline function
    const { data: pipelineResult, error: pipelineError } = await supabaseClient.functions.invoke('execute-pipeline', {
      body: { 
        redacao_id: essay_id,  // execute-pipeline espera redacao_id
        user_id: user_id
      }
    })

    if (pipelineError) {
      console.error('Pipeline execution error:', pipelineError)
      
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

    // Update essay status to 'concluido'
    const { error: finalUpdateError } = await supabaseClient
      .from('essays')
      .update({ 
        status: 'concluido',
        updated_at: new Date().toISOString()
      })
      .eq('id', essay_id)

    if (finalUpdateError) {
      console.error('Error updating final essay status:', finalUpdateError)
      // Don't throw here as the correction was successful
    }

    console.log(`Essay ${essay_id} correction completed successfully`)

    return new Response(
      JSON.stringify({ 
        success: true,
        message: 'Essay correction completed successfully',
        essay_id: essay_id,
        pipeline_result: pipelineResult
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )

  } catch (error) {
    console.error('Error in corrigir-redacao function:', error)
    
    return new Response(
      JSON.stringify({ 
        error: error.message || 'Internal server error',
        success: false
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})