import { serve } from 'https://deno.land/std@0.177.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const PERPLEXITY_API_URL = 'https://api.perplexity.ai/chat/completions';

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
    const { tema } = await req.json();

    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // --- LÓGICA DE CACHE ---
    const tema_hash = await createHash(tema);
    const { data: cacheHit } = await supabaseClient
      .from('proactive_repertoire')
      .select('sources')
      .eq('embedding', tema_hash) // Usando o hash como um identificador único para o tema
      .gte('expires_at', new Date().toISOString())
      .maybeSingle();

    if (cacheHit) {
      console.log(`Cache HIT para repertório proativo do tema: ${tema}`);
      return new Response(JSON.stringify(cacheHit.sources), { headers: { 'Content-Type': 'application/json' } });
    }
    console.log(`Cache MISS para repertório proativo do tema: ${tema}`);
    // --- FIM DA LÓGICA DE CACHE ---

    const { data: apiKeyData, error: apiKeyError } = await supabaseClient
        .from('secure_api_keys')
        .select('api_key')
        .eq('provider_name', 'perplexity')
        .single();

    if (apiKeyError) throw new Error(`Erro ao buscar API key da Perplexity: ${apiKeyError.message}`);
    const perplexityApiKey = apiKeyData.api_key;

    const prompt = `Forneça um resumo e 3 a 5 fontes (com URLs) de repertório sociocultural relevante para o tema de redação: "${tema}"`;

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

    // Salvar o novo resultado no cache
    await supabaseClient.from('proactive_repertoire').insert({
        tema,
        sources: result, // Assumindo que 'result' contém as fontes
        embedding: tema_hash, // Usando o hash como o embedding para busca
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
