import { serve } from 'https://deno.land/std@0.177.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

serve(async (req) => {
  // Handle CORS
  if (req.method === 'OPTIONS') {
    return new Response('ok', { 
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
        'Access-Control-Allow-Methods': 'POST, OPTIONS'
      } 
    })
  }

  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Content-Type': 'application/json'
  };

  try {
    console.log('🧪 TESTE CORRIGIDO: Pipeline iniciada')
    
    const { essay_id, user_id } = await req.json()
    
    if (!essay_id || !user_id) {
      throw new Error('essay_id e user_id são obrigatórios')
    }

    console.log(`📝 TESTE: Processando essay ${essay_id} para user ${user_id}`)

    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    // 1. Buscar dados da redação
    const { data: essay, error: essayError } = await supabaseClient
      .from('essays')
      .select('*')
      .eq('id', essay_id)
      .single();

    if (essayError) {
      throw new Error(`Erro ao buscar redação: ${essayError.message}`)
    }

    console.log(`✅ TESTE: Redação encontrada: ${essay.tema}`)

    // 2. Buscar chaves de API
    const { data: apiKeys, error: apiKeysError } = await supabaseClient
      .from('api_keys_config')
      .select('servico, api_key')
      .eq('servico', 'openai')
      .eq('ativo', true)
      .single();

    if (apiKeysError || !apiKeys) {
      throw new Error('Chave OpenAI não encontrada')
    }

    console.log('✅ TESTE: Chave OpenAI encontrada')

    // 3. Simular correção (sem chamar API real para teste)
    const notasSimuladas = {
      c1: 160,
      c2: 170,
      c3: 150,
      c4: 180,
      c5: 140
    }

    const notaFinal = Object.values(notasSimuladas).reduce((sum, nota) => sum + nota, 0)

    console.log(`✅ TESTE: Notas simuladas - Total: ${notaFinal}`)

    // 4. Salvar correção (SEM nota_geral - ela é calculada automaticamente)
    const agora = new Date().toISOString()
    const { error: correctionError } = await supabaseClient
      .from('essay_corrections')
      .insert({
        essay_id: essay_id,
        user_id: user_id,
        c1: notasSimuladas.c1,
        c2: notasSimuladas.c2,
        c3: notasSimuladas.c3,
        c4: notasSimuladas.c4,
        c5: notasSimuladas.c5,
        // nota_geral é calculada automaticamente - NÃO incluir aqui
        feedback_c1: 'Feedback simulado C1',
        feedback_c2: 'Feedback simulado C2',
        feedback_c3: 'Feedback simulado C3',
        feedback_c4: 'Feedback simulado C4',
        feedback_c5: 'Feedback simulado C5',
        feedback_geral: 'Correção de teste realizada com sucesso',
        sugestoes_melhoria: ['Sugestão 1', 'Sugestão 2'],
        pontos_fortes: ['Ponto forte 1'],
        pontos_fracos: ['Ponto fraco 1'],
        modelo_usado: 'teste-simulado',
        tempo_correcao_ms: 1000,
        versao_pipeline: '3.0-teste-corrigido',
        corrigido_em: agora,
        created_at: agora,
        updated_at: agora
      });

    if (correctionError) {
      throw new Error(`Erro ao salvar correção: ${correctionError.message}`)
    }

    console.log('✅ TESTE: Correção salva com sucesso')

    // 5. Atualizar status do essay
    await supabaseClient
      .from('essays')
      .update({ 
        status: 'concluido',
        updated_at: new Date().toISOString()
      })
      .eq('id', essay_id);

    console.log('✅ TESTE: Status atualizado')

    return new Response(
      JSON.stringify({ 
        message: 'Teste de correção concluído com sucesso! (CORRIGIDO)',
        notas: notasSimuladas,
        nota_final: notaFinal,
        modo_execucao: 'teste-simulado-corrigido'
      }),
      { headers: corsHeaders }
    )

  } catch (error) {
    console.error('❌ TESTE: Erro na pipeline:', error.message)
    return new Response(
      JSON.stringify({ 
        error: error.message,
        timestamp: new Date().toISOString()
      }), 
      { 
        status: 500,
        headers: corsHeaders
      }
    )
  }
})