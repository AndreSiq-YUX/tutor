import { serve } from 'https://deno.land/std@0.177.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';

serve(async (req) => {
  const startTime = Date.now();
  try {
    const { phase2_results, phase3_result, pipeline_execution_id, essay_id } = await req.json();

    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // 1. Buscar prompt de síntese do banco de dados
    const { data: promptData, error: promptError } = await supabaseClient
      .from('llm_prompts')
      .select('prompt_template, modelo_recomendado, parametros')
      .eq('task_id', 'sintese_final')
      .eq('status', 'ativo')
      .single();
    
    if (promptError) throw new Error(`Erro ao buscar prompt de síntese: ${promptError.message}`);

    // 2. (Removido) Busca de API key fixa do OpenRouter.

    // 3. Consolidar resultados e construir o prompt de síntese
    const synthesisContext = JSON.stringify({ ...phase2_results, reactive_suggestions: phase3_result });
    
    // Extrair notas das competências dos resultados
    const notas = {
      c1: phase2_results?.competencias?.c1?.nota || 0,
      c2: phase2_results?.competencias?.c2?.nota || 0,
      c3: phase2_results?.competencias?.c3?.nota || 0,
      c4: phase2_results?.competencias?.c4?.nota || 0,
      c5: phase2_results?.competencias?.c5?.nota || 0
    };
    const notaFinal = notas.c1 + notas.c2 + notas.c3 + notas.c4 + notas.c5;

    // Consolidar feedbacks individuais
    const feedbacksIndividuais = JSON.stringify({
      c1: phase2_results?.competencias?.c1?.feedback || '',
      c2: phase2_results?.competencias?.c2?.feedback || '',
      c3: phase2_results?.competencias?.c3?.feedback || '',
      c4: phase2_results?.competencias?.c4?.feedback || '',
      c5: phase2_results?.competencias?.c5?.feedback || ''
    });

    // 4. Construir prompt final substituindo placeholders
    const prompt = promptData.prompt_template
      .replace('{nota_c1}', notas.c1.toString())
      .replace('{nota_c2}', notas.c2.toString())
      .replace('{nota_c3}', notas.c3.toString())
      .replace('{nota_c4}', notas.c4.toString())
      .replace('{nota_c5}', notas.c5.toString())
      .replace('{nota_final}', notaFinal.toString())
      .replace('{feedbacks_individuais}', feedbacksIndividuais);

    // 5. Roteamento da síntese via get_task_routing('sintese_final') e resolução dinâmica de endpoint/chave
    let modelSlug = (promptData.modelo_recomendado || '').toString()
    let apiKey: string | null = null
    let apiEndpoint = OPENROUTER_API_URL
    let modeloUsado = modelSlug

    let route: any = null;
    try {
      const { data: routingData, error: routingError } = await supabaseClient
        .rpc('get_task_routing', { p_task_id: 'sintese_final' }) as unknown as { data: any[]; error: any }

      if (!routingError && routingData && routingData.length > 0) {
        route = { ...(routingData[0] || {}) }
        // Coalescer campos vindos de diferentes versões da RPC (primary_* -> base)
        try {
          const anyCfg: any = route
          if (anyCfg.task_name && !anyCfg.task_id) anyCfg.task_id = anyCfg.task_name
          if (anyCfg.model_id && !anyCfg.model_slug) anyCfg.model_slug = anyCfg.model_id
          if (anyCfg.primary_model_slug && !anyCfg.model_slug) anyCfg.model_slug = anyCfg.primary_model_slug
          if (anyCfg.primary_nome_modelo && !anyCfg.nome_modelo) anyCfg.nome_modelo = anyCfg.primary_nome_modelo
          if (anyCfg.primary_api_key_id && !anyCfg.api_key_id) anyCfg.api_key_id = anyCfg.primary_api_key_id
          if (anyCfg.primary_api_key_name && !anyCfg.api_key_name) anyCfg.api_key_name = anyCfg.primary_api_key_name
          if (anyCfg.primary_api_endpoint && !anyCfg.api_endpoint) anyCfg.api_endpoint = anyCfg.primary_api_endpoint
          if (anyCfg.primary_provider && !anyCfg.provider) anyCfg.provider = anyCfg.primary_provider
        } catch (_) {
          console.warn('[generate-synthesis] Falha ao coalescer campos de roteamento; seguindo com valores brutos')
        }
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
          if (p.includes('openrouter')) apiEndpoint = OPENROUTER_API_URL
        }
      }
    } catch (e) {
      console.warn('[generate-synthesis] Erro ao obter roteamento via RPC, usando modelo do prompt:', String(e))
    }

    // Se ainda não resolvemos apiKey, buscar por provedor inferido a partir do modelSlug
    if (!apiKey) {
      const modelLowerInf = String(modelSlug || '').toLowerCase()
      const providerInf = (modelLowerInf.startsWith('openai/') || modelLowerInf.startsWith('gpt-') || modelLowerInf.includes('gpt-5')) ? 'openai' : 'openrouter'
      {
        const { data, error } = await supabaseClient
          .from('api_keys_config')
          .select('api_key')
          .eq('servico', providerInf)
          .eq('ativo', true)
          .maybeSingle();
        if (!error && data?.api_key) apiKey = data.api_key
        if (providerInf === 'openai') apiEndpoint = 'https://api.openai.com/v1/chat/completions'
      }
      if (!apiKey) {
        const { data, error } = await supabaseClient
          .from('api_keys_config')
          .select('api_key')
          .eq('servico', 'openrouter')
          .eq('ativo', true)
          .maybeSingle();
        if (data?.api_key) apiKey = data.api_key
        apiEndpoint = OPENROUTER_API_URL
      }
    }

    if (!apiKey) throw new Error('Erro ao buscar API key: nenhuma chave ativa encontrada')

    // 6. Preparar parâmetros e normalizar modelo para o provedor
    const parametros = promptData.parametros || {};
    const modelLower = String(modelSlug || '').toLowerCase();
    const provider = (modelLower.startsWith('openai/') || modelLower.startsWith('gpt-') || modelLower.includes('gpt-5')) ? 'openai' : 'openrouter';
    const modelToSend = (String(apiEndpoint || '').includes('openai') && String(modelSlug || '').startsWith('openai/'))
      ? String(modelSlug).split('/').pop()
      : modelSlug;
    const useMaxCompletion = provider === 'openai' || modelLower.includes('gpt-5');

    // DEBUG: logar endpoint, modelo e payload parcial antes da chamada
    try {
      console.log(`[DEBUG][generate-synthesis] endpoint=${apiEndpoint} model=${String(modelToSend)} apiKeyPresent=${!!apiKey}`)
      if (apiKey) console.log(`[DEBUG][generate-synthesis] apiKeyPreview=${String(apiKey).slice(0,6)}...${String(apiKey).slice(-6)}`)
      const sample = { model: modelToSend, messages: [{ role: 'user', content: String(prompt).slice(0, 300) }] }
      console.log(`[DEBUG][generate-synthesis] sampleBody=${JSON.stringify(sample).slice(0,800)}`)
    } catch (_) {}

    let llmResponse = await fetch(apiEndpoint, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': 'https://tutor1000.com.br',
            'X-Title': 'Tutor1000 Synthesis'
        },
        body: JSON.stringify({
            model: modelToSend,
            messages: [{ role: 'user', content: prompt }],
            // Alguns modelos (o1/o3/o4/gpt-5) não aceitam temperature personalizado
            ...((modelLower.includes('o1') || modelLower.includes('o3') || modelLower.includes('o4') || modelLower.includes('gpt-5')) ? {} : {
              temperature: parametros.temperatura || 0.7,
            }),
            // Usar max_completion_tokens para modelos o1/o3/o4/gpt-5, max_tokens para outros
            ...((useMaxCompletion) ? { max_completion_tokens: parametros.max_tokens || 3000 } : { max_tokens: parametros.max_tokens || 3000 }),
            top_p: parametros.top_p || 0.9,
            frequency_penalty: parametros.frequency_penalty || 0.0,
            presence_penalty: parametros.presence_penalty || 0.0
        })
    });

    let llmResult: any = null;
    let usedFallback = false;
    let modeloUsadoLocal = modeloUsado;

    if (!llmResponse.ok) {
      // Tentar fallback técnico se configurado via rota
      const fbModel = route?.fallback_model_slug || route?.fallback_model_id;
      if (fbModel) {
        let fbEndpoint = route?.fallback_api_endpoint;
        let fbApiKey: string | null = null;
        // resolver chave de fallback
        if (route?.fallback_api_key_id) {
          const { data: ak, error: akErr } = await supabaseClient
            .from('api_keys_config')
            .select('api_key, servico')
            .eq('id', route.fallback_api_key_id)
            .maybeSingle();
          if (!akErr && ak?.api_key) fbApiKey = ak.api_key;
          if (ak?.servico === 'openai') fbEndpoint = 'https://api.openai.com/v1/chat/completions';
        } else if (route?.fallback_api_key_name) {
          const { data: ak2, error: akErr2 } = await supabaseClient
            .from('api_keys_config')
            .select('api_key, servico')
            .eq('nome', route.fallback_api_key_name)
            .eq('ativo', true)
            .maybeSingle();
          if (!akErr2 && ak2?.api_key) fbApiKey = ak2.api_key;
          if (ak2?.servico === 'openai') fbEndpoint = 'https://api.openai.com/v1/chat/completions';
        }
        if (!fbEndpoint) {
          const m = String(fbModel).toLowerCase();
          fbEndpoint = (m.startsWith('openai/') || m.startsWith('gpt-') || m.includes('gpt-5'))
            ? 'https://api.openai.com/v1/chat/completions'
            : OPENROUTER_API_URL;
        }
        if (!fbApiKey) {
          const provInf = String(fbEndpoint).includes('openai') ? 'openai' : 'openrouter';
          const { data } = await supabaseClient
            .from('api_keys_config')
            .select('api_key')
            .eq('servico', provInf)
            .eq('ativo', true)
            .maybeSingle();
          fbApiKey = data?.api_key || null;
        }
        if (fbApiKey) {
          const fbModelToSend = (String(fbEndpoint).includes('openai') && String(fbModel).includes('/'))
            ? String(fbModel).split('/').pop()
            : String(fbModel);
          const fbResp = await fetch(String(fbEndpoint), {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${fbApiKey}`,
              'Content-Type': 'application/json',
              'HTTP-Referer': 'https://tutor1000.com.br',
              'X-Title': 'Tutor1000 Synthesis Fallback'
            },
            body: JSON.stringify({
              model: fbModelToSend,
              messages: [{ role: 'user', content: prompt }],
              ...((String(fbModel).toLowerCase().includes('o1') || String(fbModel).toLowerCase().includes('o3') || String(fbModel).toLowerCase().includes('o4') || String(fbModel).toLowerCase().includes('gpt-5')) ? {} : {
                temperature: parametros.temperatura || 0.7,
              }),
              ...({ max_tokens: parametros.max_tokens || 3000 }),
              top_p: parametros.top_p || 0.9,
              frequency_penalty: parametros.frequency_penalty || 0.0,
              presence_penalty: parametros.presence_penalty || 0.0
            })
          });
          if (fbResp.ok) {
            llmResult = await fbResp.json();
            usedFallback = true;
            modeloUsadoLocal = route?.fallback_nome_modelo || fbModel;
          } else {
            const errTxt = await fbResp.text();
            throw new Error(`Erro na chamada da LLM (fallback): ${fbResp.status} ${errTxt}`);
          }
        } else {
          const errorBody = await llmResponse.text();
          throw new Error(`Erro na chamada da LLM: ${llmResponse.status} ${errorBody}`);
        }
      } else {
        const errorBody = await llmResponse.text();
        throw new Error(`Erro na chamada da LLM: ${llmResponse.status} ${errorBody}`);
      }
    } else {
      llmResult = await llmResponse.json();
    }

    // Fallback funcional: conteúdo vazio
    const primaryContent = llmResult?.choices?.[0]?.message?.content || '';
    if (!primaryContent && route?.fallback_model_slug && !usedFallback) {
      let fbEndpoint = route?.fallback_api_endpoint;
      let fbApiKey: string | null = null;
      const fbModel = route.fallback_model_slug;
      if (route?.fallback_api_key_id) {
        const { data: ak, error: akErr } = await supabaseClient
          .from('api_keys_config')
          .select('api_key, servico')
          .eq('id', route.fallback_api_key_id)
          .maybeSingle();
        if (!akErr && ak?.api_key) fbApiKey = ak.api_key;
        if (ak?.servico === 'openai') fbEndpoint = 'https://api.openai.com/v1/chat/completions';
      } else if (route?.fallback_api_key_name) {
        const { data: ak2, error: akErr2 } = await supabaseClient
          .from('api_keys_config')
          .select('api_key, servico')
          .eq('nome', route.fallback_api_key_name)
          .eq('ativo', true)
          .maybeSingle();
        if (!akErr2 && ak2?.api_key) fbApiKey = ak2.api_key;
        if (ak2?.servico === 'openai') fbEndpoint = 'https://api.openai.com/v1/chat/completions';
      }
      if (!fbEndpoint) {
        const m = String(fbModel).toLowerCase();
        fbEndpoint = (m.startsWith('openai/') || m.startsWith('gpt-') || m.includes('gpt-5'))
          ? 'https://api.openai.com/v1/chat/completions'
          : OPENROUTER_API_URL;
      }
      if (!fbApiKey) {
        const provInf = String(fbEndpoint).includes('openai') ? 'openai' : 'openrouter';
        const { data } = await supabaseClient
          .from('api_keys_config')
          .select('api_key')
          .eq('servico', provInf)
          .eq('ativo', true)
          .maybeSingle();
        fbApiKey = data?.api_key || null;
      }
      if (fbApiKey) {
        const fbModelToSend = (String(fbEndpoint).includes('openai') && String(fbModel).includes('/'))
          ? String(fbModel).split('/').pop()
          : String(fbModel);
        const fbResp = await fetch(String(fbEndpoint), {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${fbApiKey}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': 'https://tutor1000.com.br',
            'X-Title': 'Tutor1000 Synthesis Fallback Functional'
          },
          body: JSON.stringify({
            model: fbModelToSend,
            messages: [{ role: 'user', content: prompt }],
            ...({ max_tokens: parametros.max_tokens || 3000 }),
            top_p: parametros.top_p || 0.9,
            frequency_penalty: parametros.frequency_penalty || 0.0,
            presence_penalty: parametros.presence_penalty || 0.0
          })
        });
        if (fbResp.ok) {
          llmResult = await fbResp.json();
          usedFallback = true;
          modeloUsadoLocal = route?.fallback_nome_modelo || fbModel;
          console.log('✅ [generate-synthesis] Síntese final gerada via fallback');
        } else {
          console.warn('❌ [generate-synthesis] Fallback funcional falhou');
        }
      }
    }

    const executionTimeMs = Date.now() - startTime;

    // 7. Salvar resultado em pipeline_steps
    await supabaseClient.from('pipeline_steps').insert({
        pipeline_execution_id,
        step_name: 'generate_synthesis',
        model_used: modeloUsadoLocal,
        input_text: prompt,
        output_result: llmResult,
        execution_time_ms: executionTimeMs,
    });

    // 8. Atualizar a tabela principal de redações com o feedback final
    const { error: updateError } = await supabaseClient
      .from('essays')
      .update({ 
        feedback: llmResult, // ou um campo específico como llmResult.choices[0].message.content
        status: 'corrected' // Atualiza o status da redação para corrigida
      })
      .eq('id', essay_id);

    if (updateError) throw new Error(`Erro ao atualizar a redação final: ${updateError.message}`);

    return new Response(
      JSON.stringify(llmResult),
      { headers: { 'Content-Type': 'application/json' } },
    );

  } catch (error) {
    console.error(error.message);
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }
})
