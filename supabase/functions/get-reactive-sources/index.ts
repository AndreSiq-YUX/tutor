import { serve } from 'https://deno.land/std@0.177.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const PERPLEXITY_API_URL = 'https://api.perplexity.ai/chat/completions';

serve(async (req) => {
  try {
    const { tema, c2_score, pipeline_execution_id } = await req.json();

    // A lógica condicional (if c2_score < 120) já está no orquestrador.
    // Esta função só é chamada se a condição for atendida.

    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // 1. Buscar a API Key da Perplexity
    const { data: apiKeyData, error: apiKeyError } = await supabaseClient
        .from('secure_api_keys')
        .select('api_key')
        .eq('provider_name', 'perplexity')
        .single();

    if (apiKeyError) throw new Error(`Erro ao buscar API key da Perplexity: ${apiKeyError.message}`);
    const perplexityApiKey = apiKeyData.api_key;

    // 2. Construir o prompt para a busca reativa
    const prompt = `O aluno demonstrou dificuldade com repertório (Competência 2) no tema "${tema}". Forneça 3 fontes complementares (com URLs) que poderiam ter sido usadas para fortalecer a argumentação.`;

    // 3. Chamar a API da Perplexity
    const response = await fetch(PERPLEXITY_API_URL, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${perplexityApiKey}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            model: 'sonar-small-chat',
            messages: [{ role: 'user', content: prompt }]
        })
    });

    if (!response.ok) {
        const errorBody = await response.text();
        throw new Error(`Erro na chamada da Perplexity API: ${response.status} ${errorBody}`);
    }

    const result = await response.json();

    // 4. Salvar o resultado no passo da pipeline
    await supabaseClient.from('pipeline_steps').insert({
        pipeline_execution_id,
        step_name: 'get_reactive_sources',
        model_used: 'perplexity-sonar-small-chat',
        input_text: prompt,
        output_result: result,
    });

    return new Response(
      JSON.stringify(result),
      { headers: { 'Content-Type': 'application/json' } },
    );

  } catch (error) {
    console.error(error.message);
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }
})
