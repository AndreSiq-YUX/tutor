import { serve } from 'https://deno.land/std@0.177.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';

// Helper para gerar o hash
async function createHash(text: string): Promise<string> {
    const encoder = new TextEncoder();
    const data = encoder.encode(text);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

serve(async (req) => {
  const startTime = Date.now();
  try {
    const { redacao, pipeline_execution_id } = await req.json();

    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // 1. Buscar prompt C5 do banco de dados
    const { data: promptData, error: promptError } = await supabaseClient
      .from('llm_prompts')
      .select('prompt_template, modelo_recomendado, parametros')
      .eq('task_id', 'correcao_c5')
      .eq('status', 'ativo')
      .single();
    
    if (promptError) throw new Error(`Erro ao buscar prompt C5: ${promptError.message}`);

    // 2. Buscar chave da API
    const { data: apiKeyData, error: apiKeyError } = await supabaseClient
        .from('api_keys_config')
        .select('api_key')
        .eq('servico', 'openrouter')
        .eq('ativo', true)
        .single();
    
    if (apiKeyError) throw new Error(`Erro ao buscar API key: ${apiKeyError.message}`);

    // --- LÓGICA DE CACHE ---
    const content_hash = await createHash(redacao);
    const { data: cacheHit } = await supabaseClient
      .from('pipeline_cache')
      .select('cached_result')
      .eq('content_hash', content_hash)
      .eq('step_name', 'analyze_c5')
      .eq('model_used', promptData.modelo_recomendado)
      .maybeSingle();

    if (cacheHit) {
      console.log(`Cache HIT para analyze_c5 com hash: ${content_hash}`);
      const executionTimeMs = Date.now() - startTime;
      await supabaseClient.from('pipeline_steps').insert({
        pipeline_execution_id,
        step_name: 'analyze_c5',
        model_used: promptData.modelo_recomendado,
        output_result: cacheHit.cached_result,
        cache_used: true,
        execution_time_ms: executionTimeMs,
      });
      return new Response(JSON.stringify(cacheHit.cached_result), { headers: { 'Content-Type': 'application/json' } });
    }
    console.log(`Cache MISS para analyze_c5 com hash: ${content_hash}`);
    // --- FIM DA LÓGICA DE CACHE ---

    // 3. Buscar contexto RAG se habilitado
    let ragContext = '';
    if (promptData.context_enabled) {
      const ragQuery = "competência 5 proposta intervenção enem 5 elementos agente ação meio modo finalidade";
      const { data: ragResult, error: ragError } = await supabaseClient.functions.invoke('rag-search', { body: { query: ragQuery } });
      if (!ragError && ragResult) {
        ragContext = JSON.stringify(ragResult);
      }
    }

    // 4. Construir prompt final substituindo placeholders
    const prompt = promptData.prompt_template
      .replace('{redacao}', redacao)
      .replace('{contexto_rag}', ragContext);

    // 5. Chamar LLM com parâmetros do banco
    const parametros = promptData.parametros || {};
    const llmResponse = await fetch(OPENROUTER_API_URL, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${apiKeyData.api_key}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': 'https://tutor1000.com.br',
            'X-Title': 'Tutor1000 C5 Analysis'
        },
        body: JSON.stringify({ 
          model: promptData.modelo_recomendado, 
          messages: [{ role: 'user', content: prompt }],
          temperature: parametros.temperatura || 0.3,
          max_tokens: parametros.max_tokens || 1500,
          top_p: parametros.top_p || 0.9,
          frequency_penalty: parametros.frequency_penalty || 0.1,
          presence_penalty: parametros.presence_penalty || 0.1
        })
    });

    if (!llmResponse.ok) {
        const errorBody = await llmResponse.text();
        throw new Error(`Erro na chamada da LLM: ${llmResponse.status} ${errorBody}`);
    }

    const llmResult = await llmResponse.json();
    const executionTimeMs = Date.now() - startTime;

    await supabaseClient.from('pipeline_steps').insert({
        pipeline_execution_id,
        step_name: 'analyze_c5',
        model_used: promptData.modelo_recomendado,
        rag_context: ragContext,
        input_text: redacao,
        output_result: llmResult,
        execution_time_ms: executionTimeMs,
        cache_used: false
    });

    // Salvar o novo resultado no cache
    await supabaseClient.from('pipeline_cache').insert({
        content_hash,
        step_name: 'analyze_c5',
        model_used: promptData.modelo_recomendado,
        cached_result: llmResult
    });

    return new Response(JSON.stringify(llmResult), { headers: { 'Content-Type': 'application/json' } });

  } catch (error) {
    console.error(error.message);
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }
})
