import { assertEquals, assertExists } from "https://deno.land/std@0.192.0/testing/asserts.ts"

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') || 'http://localhost:54321'
const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY') || ''

// Imagem de teste em base64 (pequena imagem com texto "TESTE")
const TEST_IMAGE_BASE64 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='

Deno.test("OCR Function - Processar imagem com texto", async () => {
  const response = await fetch(`${SUPABASE_URL}/functions/v1/ocr`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      image: TEST_IMAGE_BASE64,
      options: {
        language: 'pt',
        enhance_quality: true,
        extract_structure: true
      }
    })
  })

  assertEquals(response.status, 200)
  
  const data = await response.json()
  console.log('OCR Response:', data)
  
  assertExists(data.success)
  assertExists(data.text)
  assertExists(data.confidence)
  assertExists(data.processing_details)
})

Deno.test("OCR Function - Erro com imagem inválida", async () => {
  const response = await fetch(`${SUPABASE_URL}/functions/v1/ocr`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      image: 'invalid-image-data'
    })
  })

  assertEquals(response.status, 400)
  
  const data = await response.json()
  assertExists(data.error)
})

Deno.test("OCR Function - Erro sem imagem", async () => {
  const response = await fetch(`${SUPABASE_URL}/functions/v1/ocr`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({})
  })

  assertEquals(response.status, 400)
  
  const data = await response.json()
  assertExists(data.error)
  assertEquals(data.error, 'Imagem é obrigatória')
})

Deno.test("OCR Function - CORS preflight", async () => {
  const response = await fetch(`${SUPABASE_URL}/functions/v1/ocr`, {
    method: 'OPTIONS',
    headers: {
      'Origin': 'http://localhost:3000',
      'Access-Control-Request-Method': 'POST',
      'Access-Control-Request-Headers': 'content-type',
    }
  })

  assertEquals(response.status, 200)
  assertEquals(response.headers.get('Access-Control-Allow-Origin'), '*')
})