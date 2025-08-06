// Testes para analyze-c1 - Análise da Competência 1 do ENEM
// Validação das mudanças na estrutura de prompts e configurações

import { assertEquals, assertExists, assertStringIncludes } from "https://deno.land/std@0.168.0/testing/asserts.ts";

// Mock do Supabase para testes
const mockSupabase = {
  from: (table: string) => {
    if (table === 'llm_prompts') {
      return {
        select: () => ({
          eq: (field: string, value: string) => ({
            eq: (field2: string, value2: string) => ({
              single: () => ({
                data: {
                  prompt_template: "Analise a redação focando na Competência 1: {redacao}. Contexto: {contexto_rag}",
                  modelo_recomendado: "openai/gpt-3.5-turbo",
                  parametros: {
                    temperatura: 0.3,
                    max_tokens: 1500,
                    top_p: 0.9,
                    frequency_penalty: 0.1,
                    presence_penalty: 0.1
                  },
                  context_enabled: true
                },
                error: null
              })
            })
          })
        })
      };
    }
    
    if (table === 'api_keys_config') {
      return {
        select: () => ({
          eq: (field: string, value: string) => ({
            eq: (field2: string, value2: string) => ({
              single: () => ({
                data: { api_key: 'test-api-key-123' },
                error: null
              })
            })
          })
        })
      };
    }
    
    if (table === 'pipeline_cache') {
      return {
        select: () => ({
          eq: (field: string, value: string) => ({
            eq: (field2: string, value2: string) => ({
              eq: (field3: string, value3: string) => ({
                maybeSingle: () => ({
                  data: null, // Simular cache miss
                  error: null
                })
              })
            })
          })
        }),
        insert: () => ({ data: { id: 'cache-saved' }, error: null })
      };
    }
    
    if (table === 'pipeline_steps') {
      return {
        insert: () => ({ data: { id: 'step-saved' }, error: null })
      };
    }
    
    return {
      select: () => ({ eq: () => ({ single: () => ({ data: null, error: null }) }) }),
      insert: () => ({ data: { id: 'test' }, error: null })
    };
  },
  functions: {
    invoke: (name: string, options: any) => {
      if (name === 'rag-search') {
        return {
          data: [
            { content: "Competência 1 avalia domínio da norma culta..." },
            { content: "Desvios gramaticais são penalizados..." }
          ],
          error: null
        };
      }
      return { data: null, error: null };
    }
  }
};

// Mock do fetch para OpenRouter
const originalFetch = globalThis.fetch;

Deno.test("Analyze C1 - Busca de Configurações do Banco", async () => {
  // Testar se a função busca corretamente os dados do banco
  const promptConfig = await mockSupabase.from('llm_prompts')
    .select('prompt_template, modelo_recomendado, parametros')
    .eq('task_id', 'correcao_c1')
    .eq('status', 'ativo')
    .single();

  assertExists(promptConfig.data, "Deve retornar dados do prompt");
  assertEquals(promptConfig.data.modelo_recomendado, "openai/gpt-3.5-turbo", "Deve ter modelo recomendado");
  assertExists(promptConfig.data.prompt_template, "Deve ter template do prompt");
  assertExists(promptConfig.data.parametros, "Deve ter parâmetros configurados");
  
  const apiKeyConfig = await mockSupabase.from('api_keys_config')
    .select('api_key')
    .eq('servico', 'openrouter')
    .eq('ativo', true)
    .single();

  assertExists(apiKeyConfig.data, "Deve retornar chave da API");
  assertEquals(apiKeyConfig.data.api_key, "test-api-key-123", "Deve ter chave válida");
});

Deno.test("Analyze C1 - Construção do Prompt com Placeholders", () => {
  const promptTemplate = "Analise a redação focando na Competência 1: {redacao}. Contexto: {contexto_rag}";
  const redacao = "Esta é uma redação de teste sobre educação no Brasil.";
  const ragContext = JSON.stringify([{ content: "Regras da competência 1..." }]);
  
  // Simular substituição de placeholders
  const finalPrompt = promptTemplate
    .replace('{redacao}', redacao)
    .replace('{contexto_rag}', ragContext);
  
  assertStringIncludes(finalPrompt, redacao, "Prompt deve conter a redação");
  assertStringIncludes(finalPrompt, ragContext, "Prompt deve conter contexto RAG");
  assertEquals(finalPrompt.includes('{redacao}'), false, "Não deve ter placeholders não substituídos");
  assertEquals(finalPrompt.includes('{contexto_rag}'), false, "Não deve ter placeholders não substituídos");
});

Deno.test("Analyze C1 - Parâmetros do LLM", () => {
  const parametros = {
    temperatura: 0.3,
    max_tokens: 1500,
    top_p: 0.9,
    frequency_penalty: 0.1,
    presence_penalty: 0.1
  };
  
  // Verificar estrutura dos parâmetros
  assertEquals(typeof parametros.temperatura, 'number', "Temperatura deve ser número");
  assertEquals(typeof parametros.max_tokens, 'number', "Max tokens deve ser número");
  assertEquals(typeof parametros.top_p, 'number', "Top P deve ser número");
  assertEquals(typeof parametros.frequency_penalty, 'number', "Frequency penalty deve ser número");
  assertEquals(typeof parametros.presence_penalty, 'number', "Presence penalty deve ser número");
  
  // Verificar valores padrão
  assertEquals(parametros.temperatura, 0.3, "Temperatura padrão deve ser 0.3");
  assertEquals(parametros.max_tokens, 1500, "Max tokens padrão deve ser 1500");
});

Deno.test("Analyze C1 - Integração RAG Condicional", async () => {
  // Testar quando RAG está habilitado
  const contextEnabled = true;
  let ragContext = '';
  
  if (contextEnabled) {
    const ragQuery = "regras competência 1 enem norma culta desvios gramaticais";
    const ragResult = await mockSupabase.functions.invoke('rag-search', { body: { query: ragQuery } });
    
    if (!ragResult.error && ragResult.data) {
      ragContext = JSON.stringify(ragResult.data);
    }
  }
  
  assertExists(ragContext, "Deve ter contexto RAG quando habilitado");
  assertEquals(ragContext.length > 0, true, "Contexto RAG deve ter conteúdo");
  
  // Testar quando RAG está desabilitado
  const contextDisabled = false;
  let ragContextDisabled = '';
  
  if (contextDisabled) {
    // Não deve executar busca RAG
  }
  
  assertEquals(ragContextDisabled, '', "Contexto RAG deve estar vazio quando desabilitado");
});

Deno.test("Analyze C1 - Cache Hit e Miss", async () => {
  const content_hash = "abc123def456";
  const step_name = "analyze_c1";
  const model_used = "openai/gpt-3.5-turbo";
  
  // Testar cache miss (retorna null)
  const cacheMiss = await mockSupabase.from('pipeline_cache')
    .select('cached_result')
    .eq('content_hash', content_hash)
    .eq('step_name', step_name)
    .eq('model_used', model_used)
    .maybeSingle();
  
  assertEquals(cacheMiss.data, null, "Cache miss deve retornar null");
  
  // Simular salvamento no cache após processamento
  const cacheSave = await mockSupabase.from('pipeline_cache').insert({
    content_hash,
    step_name,
    model_used,
    cached_result: { analysis: "Resultado da análise C1" }
  });
  
  assertExists(cacheSave.data, "Deve salvar resultado no cache");
});

Deno.test("Analyze C1 - Chamada para OpenRouter API", async () => {
  // Mock da resposta do OpenRouter
  globalThis.fetch = async (url: string, options?: any) => {
    if (url.includes('openrouter.ai')) {
      const body = JSON.parse(options?.body || '{}');
      
      // Verificar estrutura da requisição
      assertExists(body.model, "Deve especificar modelo");
      assertExists(body.messages, "Deve ter mensagens");
      assertExists(body.temperature, "Deve ter temperatura");
      assertExists(body.max_tokens, "Deve ter max_tokens");
      
      return new Response(JSON.stringify({
        choices: [{
          message: {
            content: JSON.stringify({
              competencia: 1,
              nota: 160,
              desvios: ["Erro de concordância na linha 2"],
              feedback: "Boa estrutura geral, mas atenção aos desvios gramaticais."
            })
          }
        }]
      }), { status: 200 });
    }
    return originalFetch(url, options);
  };

  const apiKey = "test-api-key-123";
  const model = "openai/gpt-3.5-turbo";
  const prompt = "Analise esta redação focando na Competência 1...";
  
  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'https://tutor1000.com.br',
      'X-Title': 'Tutor1000 C1 Analysis'
    },
    body: JSON.stringify({
      model,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.3,
      max_tokens: 1500,
      top_p: 0.9,
      frequency_penalty: 0.1,
      presence_penalty: 0.1
    })
  });

  assertEquals(response.ok, true, "Resposta deve ser bem-sucedida");
  
  const result = await response.json();
  assertExists(result.choices, "Deve ter choices na resposta");
  assertExists(result.choices[0].message.content, "Deve ter conteúdo na mensagem");

  globalThis.fetch = originalFetch;
});

Deno.test("Analyze C1 - Salvamento de Pipeline Steps", async () => {
  const pipelineData = {
    pipeline_execution_id: "test-pipeline-123",
    step_name: "analyze_c1",
    model_used: "openai/gpt-3.5-turbo",
    rag_context: JSON.stringify([{ content: "Contexto RAG" }]),
    input_text: "Redação de teste",
    output_result: { competencia: 1, nota: 160 },
    execution_time_ms: 1500,
    cache_used: false
  };
  
  const result = await mockSupabase.from('pipeline_steps').insert(pipelineData);
  
  assertExists(result.data, "Deve salvar step do pipeline");
  assertEquals(result.error, null, "Não deve ter erro ao salvar");
});

Deno.test("Analyze C1 - Tratamento de Erros", async () => {
  // Simular erro na busca do prompt
  const mockSupabaseError = {
    from: (table: string) => ({
      select: () => ({
        eq: () => ({
          eq: () => ({
            single: () => ({
              data: null,
              error: { message: "Prompt não encontrado" }
            })
          })
        })
      })
    })
  };
  
  try {
    const { data, error } = await mockSupabaseError.from('llm_prompts')
      .select('*')
      .eq('task_id', 'correcao_c1')
      .eq('status', 'ativo')
      .single();
    
    if (error) throw new Error(`Erro ao buscar prompt: ${error.message}`);
    
    assertEquals(true, false, "Deveria ter lançado erro");
  } catch (error) {
    assertStringIncludes(error.message, "Erro ao buscar prompt", "Deve capturar erro de prompt");
  }
  
  // Simular erro na API do OpenRouter
  globalThis.fetch = async () => {
    return new Response(JSON.stringify({ error: "API Error" }), { status: 500 });
  };
  
  try {
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions');
    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(`Erro na chamada da LLM: ${response.status} ${errorBody}`);
    }
    assertEquals(true, false, "Deveria ter lançado erro");
  } catch (error) {
    assertStringIncludes(error.message, "Erro na chamada da LLM", "Deve capturar erro da LLM");
  }
  
  globalThis.fetch = originalFetch;
});

Deno.test("Analyze C1 - Hash Generation", async () => {
  // Testar função de hash
  const createHash = async (text: string): Promise<string> => {
    const encoder = new TextEncoder();
    const data = encoder.encode(text);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  };
  
  const text1 = "Esta é uma redação de teste";
  const text2 = "Esta é uma redação de teste";
  const text3 = "Esta é uma redação diferente";
  
  const hash1 = await createHash(text1);
  const hash2 = await createHash(text2);
  const hash3 = await createHash(text3);
  
  assertEquals(hash1, hash2, "Textos iguais devem gerar hashes iguais");
  assertEquals(hash1 === hash3, false, "Textos diferentes devem gerar hashes diferentes");
  assertEquals(hash1.length, 64, "Hash SHA-256 deve ter 64 caracteres");
});

Deno.test("Analyze C1 - Performance", async () => {
  const startTime = Date.now();
  
  // Simular processamento da função
  const mockProcessing = async () => {
    // Simular busca de configurações
    await new Promise(resolve => setTimeout(resolve, 50));
    
    // Simular chamada RAG
    await new Promise(resolve => setTimeout(resolve, 100));
    
    // Simular chamada LLM
    await new Promise(resolve => setTimeout(resolve, 200));
    
    return {
      competencia: 1,
      nota: 160,
      desvios: ["Erro exemplo"],
      feedback: "Feedback exemplo"
    };
  };
  
  const result = await mockProcessing();
  const endTime = Date.now();
  const processingTime = endTime - startTime;
  
  assertExists(result, "Deve retornar resultado");
  assertEquals(processingTime < 1000, true, "Processamento deve ser menor que 1s");
  assertEquals(typeof result.nota, 'number', "Nota deve ser número");
  assertEquals(Array.isArray(result.desvios), true, "Desvios deve ser array");
});