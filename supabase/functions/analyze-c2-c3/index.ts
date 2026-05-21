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

    // 1. Buscar prompts C2 e C3 do banco de dados
    const { data: promptC2Data, error: promptC2Error } = await supabaseClient
      .from('llm_prompts')
      .select('prompt_template, modelo_recomendado, parametros')
      .eq('task_id', 'correcao_c2')
      .eq('status', 'ativo')
      .single();
    
    if (promptC2Error) throw new Error(`Erro ao buscar prompt C2: ${promptC2Error.message}`);

    const { data: promptC3Data, error: promptC3Error } = await supabaseClient
      .from('llm_prompts')
      .select('prompt_template, modelo_recomendado, parametros')
      .eq('task_id', 'correcao_c3')
      .eq('status', 'ativo')
      .single();
    
    if (promptC3Error) throw new Error(`Erro ao buscar prompt C3: ${promptC3Error.message}`);

    // 2. Preferir o roteamento (get_task_routing) como fonte de verdade para modelo e chave.
    // Usar rota correcao_c2_c3 (modelo principal para C2 e C3); se RPC falhar, caímos para modelo do prompt.
    let modelSlug = (promptC2Data.modelo_recomendado || '').toString()
    let apiKey: string | null = null
    let apiEndpoint = 'https://openrouter.ai/api/v1/chat/completions'
    let modeloUsado = promptC2Data.modelo_recomendado

    try {
      const { data: routingData, error: routingError } = await supabaseClient
        .rpc('get_task_routing', { p_task_id: 'correcao_c2_c3' }) as unknown as { data: any[]; error: any }

      if (!routingError && routingData && routingData.length > 0) {
        const route = routingData[0]
        if (route.model_slug) {
          modelSlug = String(route.model_slug)
          modeloUsado = modelSlug
        }
        // resolver chave por id ou nome se fornecido pelo RPC
        if (route.api_key_id) {
          const { data: ak, error: akError } = await supabaseClient
            .from('api_keys_config')
            .select('api_key, servico')
            .eq('id', route.api_key_id)
            .maybeSingle()
          if (!akError && ak?.api_key) apiKey = ak.api_key
          if (ak?.servico === 'openai') apiEndpoint = 'https://api.openai.com/v1/chat/completions'
        } else if (route.api_key_name) {
          const { data: ak2, error: ak2Error } = await supabaseClient
            .from('api_keys_config')
            .select('api_key, servico')
            .eq('nome', route.api_key_name)
            .eq('ativo', true)
            .maybeSingle()
          if (!ak2Error && ak2?.api_key) apiKey = ak2.api_key
          if (ak2?.servico === 'openai') apiEndpoint = 'https://api.openai.com/v1/chat/completions'
        }
        // respeitar api_endpoint explicitamente fornecido pelo route
        if (route.api_endpoint) apiEndpoint = String(route.api_endpoint)
        else if (route.provider) {
          const p = String(route.provider).toLowerCase()
          if (p.includes('openai')) apiEndpoint = 'https://api.openai.com/v1/chat/completions'
          if (p.includes('google')) apiEndpoint = 'https://generativelanguage.googleapis.com/v1beta/models'
          if (p.includes('openrouter')) apiEndpoint = 'https://openrouter.ai/api/v1/chat/completions'
        }
      }
    } catch (e) {
      console.warn('[analyze-c2-c3] Erro ao obter roteamento via RPC, usando modelo do prompt:', String(e))
    }

    // Se ainda não resolvemos apiKey, buscar por provedor inferido a partir do modelSlug
    if (!apiKey) {
      const modelLower = String(modelSlug || '').toLowerCase()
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
      .eq('step_name', 'analyze_c2_c3')
      .eq('model_used', modeloUsado)
      .maybeSingle();

    if (cacheHit) {
      console.log(`Cache HIT para analyze_c2_c3 com hash: ${content_hash}`);
      const executionTimeMs = Date.now() - startTime;
      await supabaseClient.from('pipeline_steps').insert({
        pipeline_execution_id,
        step_name: 'analyze_c2_c3',
        model_used: modeloUsado,
        output_result: cacheHit.cached_result,
        cache_used: true,
        execution_time_ms: executionTimeMs,
      });
      return new Response(JSON.stringify(cacheHit.cached_result), { headers: { 'Content-Type': 'application/json' } });
    }
    console.log(`Cache MISS para analyze_c2_c3 com hash: ${content_hash}`);
    // --- FIM DA LÓGICA DE CACHE ---

    // 3. Buscar contexto RAG se habilitado
    let ragContext = '';
    if (promptC2Data.context_enabled || promptC3Data.context_enabled) {
      const ragQuery = "competência 2 e 3 enem tese argumentação repertório sociocultural";
      const { data: ragResult, error: ragError } = await supabaseClient.functions.invoke('rag-search', { body: { query: ragQuery } });
      if (!ragError && ragResult) {
        ragContext = JSON.stringify(ragResult);
      }
    }

    // 4. Construir prompts combinados para C2 e C3
    const promptC2 = promptC2Data.prompt_template
      .replace('{redacao}', redacao)
      .replace('{tema}', 'Tema não especificado') // TODO: Passar tema real da redação
      .replace('{contexto_rag}', ragContext);

    const promptC3 = promptC3Data.prompt_template
      .replace('{redacao}', redacao)
      .replace('{contexto_rag}', ragContext);

    const promptCombinado = `ANÁLISE COMPETÊNCIA 2:\n${promptC2}\n\n---\n\nANÁLISE COMPETÊNCIA 3:\n${promptC3}`;

    // 5. Chamar LLM com parâmetros do banco
    const parametros = promptC2Data.parametros || {};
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
      messages: [{ role: 'user', content: promptCombinado }],
      top_p: parametros.top_p || 0.9,
      frequency_penalty: parametros.frequency_penalty || 0.0,
      presence_penalty: parametros.presence_penalty || 0.0
    }

    // Alguns modelos (o1/o3/o4/gpt-5) não aceitam temperature personalizado
    if (!(modelLower.includes('o1') || modelLower.includes('o3') || modelLower.includes('o4') || modelLower.includes('gpt-5'))) {
      bodyPayload.temperature = parametros.temperatura || 0.5
    }
    if (useMaxCompletion) {
      bodyPayload.max_completion_tokens = parametros.max_tokens || 2000
    } else {
      bodyPayload.max_tokens = parametros.max_tokens || 2000
    }

    // DEBUG: logar endpoint, modelo e payload parcial antes da chamada para ajudar a diagnosticar erros de integração
    try {
      console.log(`[DEBUG][analyze-c2-c3] apiEndpoint=${apiEndpoint} model=${bodyPayload.model} apiKeyPresent=${!!apiKey}`)
      if (apiKey) {
        console.log(`[DEBUG][analyze-c2-c3] apiKeyPreview=${apiKey.slice(0,6)}...${apiKey.slice(-6)}`)
      }
      console.log(`[DEBUG][analyze-c2-c3] bodyPayload(sample)=${JSON.stringify(bodyPayload).slice(0,800)}`)
    } catch (e) {
      console.warn('[DEBUG][analyze-c2-c3] Falha ao serializar payload para log:', String(e))
    }

    const llmResponse = await fetch(apiEndpoint, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://tutor1000.com.br',
        'X-Title': 'Tutor1000 C2/C3 Analysis'
      },
      body: JSON.stringify(bodyPayload)
    })

    if (!llmResponse.ok) {
      const errorBody = await llmResponse.text();
      console.error('[DEBUG][analyze-c2-c3] response-not-ok status=', llmResponse.status, 'body=', errorBody)
      throw new Error(`Erro na chamada da LLM: ${llmResponse.status} ${errorBody}`);
    }

    const llmResult = await llmResponse.json();
    const executionTimeMs = Date.now() - startTime;

    await supabaseClient.from('pipeline_steps').insert({
        pipeline_execution_id,
        step_name: 'analyze_c2_c3',
        model_used: modeloUsado,
        rag_context: ragContext,
        input_text: redacao,
        output_result: llmResult,
        execution_time_ms: executionTimeMs,
        cache_used: false
    });

    // Salvar o novo resultado no cache
    await supabaseClient.from('pipeline_cache').insert({
        content_hash,
        step_name: 'analyze_c2_c3',
        model_used: modeloUsado,
        cached_result: llmResult
    });

    return new Response(JSON.stringify(llmResult), { headers: { 'Content-Type': 'application/json' } });

  } catch (error) {
    console.error(error.message);
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }
})
