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

    // 1. Buscar prompt e configuração do banco de dados
    const { data: promptData, error: promptError } = await supabaseClient
      .from('llm_prompts')
      .select('prompt_template, modelo_recomendado, parametros')
      .eq('task_id', 'correcao_c1')
      .eq('status', 'ativo')
      .single();
    
    if (promptError) throw new Error(`Erro ao buscar prompt: ${promptError.message}`);

    // 2. Usar roteamento (get_task_routing) como fonte de verdade para modelo e chave.
    // Se o RPC não retornar dados, caímos no comportamento anterior baseado em promptData.
    let modelSlug = (promptData.modelo_recomendado || '').toString()
    let apiKey: string | null = null
    let apiEndpoint = 'https://openrouter.ai/api/v1/chat/completions'
    try {
      const { data: routingData, error: routingError } = await supabaseClient
        .rpc('get_task_routing', { p_task_id: 'correcao_c1' }) as unknown as { data: any[]; error: any }

      if (!routingError && routingData && routingData.length > 0) {
        const route = routingData[0]
        if (route.model_slug) modelSlug = String(route.model_slug)
        // If RPC provides an api_key_id or api_key_name resolve it
        if (route.api_key_id) {
          const { data: ak, error: akError } = await supabaseClient
            .from('api_keys_config')
            .select('api_key, servico')
            .eq('id', route.api_key_id)
            .maybeSingle()
          if (!akError && ak?.api_key) apiKey = ak.api_key
          if (!apiEndpoint && ak?.servico === 'openai') apiEndpoint = 'https://api.openai.com/v1/chat/completions'
        } else if (route.api_key_name) {
          const { data: ak2, error: ak2Error } = await supabaseClient
            .from('api_keys_config')
            .select('api_key, servico')
            .eq('nome', route.api_key_name)
            .eq('ativo', true)
            .maybeSingle()
          if (!ak2Error && ak2?.api_key) apiKey = ak2.api_key
          if (!apiEndpoint && ak2?.servico === 'openai') apiEndpoint = 'https://api.openai.com/v1/chat/completions'
        }
        // If route specifies an api_endpoint explicitly, respect it
        if (route.api_endpoint) {
          apiEndpoint = String(route.api_endpoint)
        } else if (route.provider) {
          // infer by provider if provided by RPC
          if (String(route.provider).toLowerCase().includes('openai')) apiEndpoint = 'https://api.openai.com/v1/chat/completions'
          if (String(route.provider).toLowerCase().includes('google')) apiEndpoint = 'https://generativelanguage.googleapis.com/v1beta/models'
          if (String(route.provider).toLowerCase().includes('openrouter')) apiEndpoint = 'https://openrouter.ai/api/v1/chat/completions'
        }
      }
    } catch (e) {
      console.warn('[analyze-c1] Erro ao obter roteamento via RPC, usando modelo do prompt:', e.message)
    }

    // Se ainda não resolvemos apiKey, buscar por provedor inferido a partir do modelSlug
    if (!apiKey) {
      const modelLower = modelSlug.toLowerCase()
      const provider = (modelLower.startsWith('openai/') || modelLower.startsWith('gpt-') || modelLower.includes('gpt-5')) ? 'openai' : 'openrouter'
      {
        const { data, error } = await supabaseClient
          .from('api_keys_config')
          .select('api_key')
          .eq('servico', provider)
          .eq('ativo', true)
          .maybeSingle();
        if (!error && data?.api_key) apiKey = data.api_key
      }
      if (!apiKey) {
        const { data, error } = await supabaseClient
          .from('api_keys_config')
          .select('api_key')
          .eq('servico', 'openrouter')
          .eq('ativo', true)
          .maybeSingle();
        if (data?.api_key) apiKey = data.api_key
      }
    }

    if (!apiKey) throw new Error('Erro ao buscar API key: nenhuma chave ativa encontrada')

    // --- LÓGICA DE CACHE ---
    const content_hash = await createHash(redacao);
    const { data: cacheHit } = await supabaseClient
      .from('pipeline_cache')
      .select('cached_result')
      .eq('content_hash', content_hash)
      .eq('step_name', 'analyze_c1')
      .eq('model_used', promptData.modelo_recomendado)
      .maybeSingle();

    if (cacheHit) {
      console.log(`Cache HIT para analyze_c1 com hash: ${content_hash}`);
      const executionTimeMs = Date.now() - startTime;
      await supabaseClient.from('pipeline_steps').insert({
        pipeline_execution_id,
        step_name: 'analyze_c1',
        model_used: promptData.modelo_recomendado,
        output_result: cacheHit.cached_result,
        cache_used: true,
        execution_time_ms: executionTimeMs,
      });
      return new Response(JSON.stringify(cacheHit.cached_result), { headers: { 'Content-Type': 'application/json' } });
    }
    console.log(`Cache MISS para analyze_c1 com hash: ${content_hash}`);
    // --- FIM DA LÓGICA DE CACHE ---

    // 3. Buscar contexto RAG se habilitado
    let ragContext = '';
    if (promptData.context_enabled) {
      const ragQuery = "regras competência 1 enem norma culta desvios gramaticais";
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

    // Determinar provider/model baseado em modelSlug (obtido via roteamento)
    const modelLower = String(modelSlug || '').toLowerCase();
    const provider = (modelLower.startsWith('openai/') || modelLower.startsWith('gpt-') || modelLower.includes('gpt-5')) ? 'openai' : 'openrouter';

    // Normalizar qual modelo enviar ao provedor:
    // - Para chamadas diretas à OpenAI enviamos apenas o slug (sem prefixo 'openai/'), ex: 'gpt-4o-3'
    // - Para gateways (OpenRouter) mantemos o modelSlug como está (ex: 'openai/gpt-4o-3' ou 'deepseek/...').
    const modelToSend = (String(apiEndpoint || '').includes('openai') && String(modelSlug || '').startsWith('openai/'))
      ? String(modelSlug).split('/').pop()
      : modelSlug;

    const useMaxCompletion = provider === 'openai' || modelLower.includes('gpt-5');

    const bodyPayload: any = {
      model: modelToSend,
      messages: [{ role: 'user', content: prompt }],
      top_p: parametros.top_p || 0.9,
      frequency_penalty: parametros.frequency_penalty || 0.1,
      presence_penalty: parametros.presence_penalty || 0.1
    }

    // Alguns modelos não aceitam temperature personalizado (mantemos heurística simples)
    if (!(modelLower.includes('o1') || modelLower.includes('o3') || modelLower.includes('o4') || modelLower.includes('gpt-5'))) {
      bodyPayload.temperature = parametros.temperatura || 0.3
    }
    if (useMaxCompletion) {
      bodyPayload.max_completion_tokens = parametros.max_tokens || 1500
    } else {
      bodyPayload.max_tokens = parametros.max_tokens || 1500
    }

    // DEBUG: logar endpoint, modelo e payload parcial antes da chamada para ajudar a diagnosticar erros de integração
    try {
      console.log(`[DEBUG][analyze-c1] apiEndpoint=${apiEndpoint} model=${bodyPayload.model} apiKeyPresent=${!!apiKey}`)
      // evitar vazar chave completa nos logs — apenas mostrar primeiro/últimos 6 chars se disponível
      if (apiKey) {
        console.log(`[DEBUG][analyze-c1] apiKeyPreview=${apiKey.slice(0,6)}...${apiKey.slice(-6)}`)
      }
      console.log(`[DEBUG][analyze-c1] bodyPayload(sample)=${JSON.stringify(bodyPayload).slice(0,800)}`)
    } catch (e) {
      console.warn('[DEBUG][analyze-c1] Falha ao serializar payload para log:', String(e))
    }

    const llmResponse = await fetch(apiEndpoint, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://tutor1000.com.br',
        'X-Title': 'Tutor1000 C1 Analysis'
      },
      body: JSON.stringify(bodyPayload)
    })

    if (!llmResponse.ok) {
      const errorBody = await llmResponse.text();
      console.error('[DEBUG][analyze-c1] response-not-ok status=', llmResponse.status, 'body=', errorBody)
      throw new Error(`Erro na chamada da LLM: ${llmResponse.status} ${errorBody}`);
    }

    const llmResult = await llmResponse.json();
    const executionTimeMs = Date.now() - startTime;

    await supabaseClient.from('pipeline_steps').insert({
        pipeline_execution_id,
        step_name: 'analyze_c1',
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
        step_name: 'analyze_c1',
        model_used: promptData.modelo_recomendado,
        cached_result: llmResult
    });

    return new Response(JSON.stringify(llmResult), { headers: { 'Content-Type': 'application/json' } });

  } catch (error) {
    console.error(error.message);
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }
})
