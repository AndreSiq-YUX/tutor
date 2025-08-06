import { assertEquals, assertExists } from "https://deno.land/std@0.177.0/testing/asserts.ts"

// Simulação da função test-simple para testes
async function simulateTestSimple(req: Request): Promise<Response> {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  }

  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    console.log('🧪 Função de teste simples executada')
    
    return new Response(
      JSON.stringify({ 
        success: true,
        message: 'Função de teste funcionando!',
        timestamp: new Date().toISOString()
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )

  } catch (error) {
    console.error('Erro na função de teste:', error)
    
    return new Response(
      JSON.stringify({ 
        error: error.message,
        success: false
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
}

Deno.test("test-simple: deve responder com sucesso", async () => {
  const request = new Request("http://localhost:8000", {
    method: "POST",
    headers: { "Content-Type": "application/json" }
  })

  const response = await simulateTestSimple(request)
  const result = await response.json()

  assertEquals(response.status, 200)
  assertEquals(result.success, true)
  assertEquals(result.message, "Função de teste funcionando!")
  assertExists(result.timestamp)
})

Deno.test("test-simple: deve lidar com CORS preflight", async () => {
  const request = new Request("http://localhost:8000", {
    method: "OPTIONS"
  })

  const response = await simulateTestSimple(request)

  assertEquals(response.status, 200)
  assertEquals(response.headers.get('Access-Control-Allow-Origin'), '*')
})

Deno.test("test-simple: deve retornar timestamp válido", async () => {
  const request = new Request("http://localhost:8000", {
    method: "GET"
  })

  const response = await simulateTestSimple(request)
  const result = await response.json()

  // Verificar se o timestamp é uma data válida
  const timestamp = new Date(result.timestamp)
  assertEquals(timestamp instanceof Date && !isNaN(timestamp.getTime()), true)
})