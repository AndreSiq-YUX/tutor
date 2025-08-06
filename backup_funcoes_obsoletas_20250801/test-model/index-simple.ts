import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { corsHeaders } from "../_shared/cors.ts"

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { 
      status: 200,
      headers: corsHeaders 
    })
  }

  try {
    console.log('Test-model function called')
    
    const body = await req.json()
    console.log('Request body:', body)

    // Resposta simples para teste
    const response = {
      success: true,
      latencia: 100,
      tokens_usados: 50,
      custo_estimado: 0.001,
      resposta_preview: "Teste de conectividade OK",
      modelo_usado: "test-model-simple"
    }

    return new Response(
      JSON.stringify(response),
      { 
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )

  } catch (error) {
    console.error('Error in test-model:', error)
    
    return new Response(
      JSON.stringify({
        success: false,
        latencia: 0,
        tokens_usados: 0,
        custo_estimado: 0,
        erro: error.message || 'Erro interno',
        modelo_usado: 'test-model-simple'
      }),
      { 
        status: 200, // Sempre retornar 200 para evitar CORS
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})