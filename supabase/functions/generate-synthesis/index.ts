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

    // 2. Buscar chave da API
    const { data: apiKeyData, error: apiKeyError } = await supabaseClient
        .from('api_keys_config')
        .select('api_key')
        .eq('servico', 'openrouter')
        .eq('ativo', true)
        .single();

    if (apiKeyError) throw new Error(`Erro ao buscar API key: ${apiKeyError.message}`);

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

    // 5. Chamar LLM com parâmetros do banco
    const parametros = promptData.parametros || {};
    const llmResponse = await fetch(OPENROUTER_API_URL, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${apiKeyData.api_key}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': 'https://tutor1000.com.br',
            'X-Title': 'Tutor1000 Synthesis'
        },
        body: JSON.stringify({
            model: promptData.modelo_recomendado,
            messages: [{ role: 'user', content: prompt }],
            temperature: parametros.temperatura || 0.7,
            max_tokens: parametros.max_tokens || 3000,
            top_p: parametros.top_p || 0.9,
            frequency_penalty: parametros.frequency_penalty || 0.0,
            presence_penalty: parametros.presence_penalty || 0.0
        })
    });

    if (!llmResponse.ok) {
        const errorBody = await llmResponse.text();
        throw new Error(`Erro na chamada da LLM: ${llmResponse.status} ${errorBody}`);
    }

    const llmResult = await llmResponse.json();
    const executionTimeMs = Date.now() - startTime;

    // 6. Salvar resultado em pipeline_steps
    await supabaseClient.from('pipeline_steps').insert({
        pipeline_execution_id,
        step_name: 'generate_synthesis',
        model_used: promptData.modelo_recomendado,
        input_text: prompt,
        output_result: llmResult,
        execution_time_ms: executionTimeMs,
    });

    // 6. Atualizar a tabela principal de redações com o feedback final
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
