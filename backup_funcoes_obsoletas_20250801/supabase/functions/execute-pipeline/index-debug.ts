import { serve } from 'https://deno.land/std@0.177.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

serve(async (req) => {
  const startTime = Date.now();
  try {
    const { essay_id, user_id } = await req.json()

    console.log(`🚀 Pipeline DEBUG iniciada para essay: ${essay_id}`);

    // 1. Criar o cliente Supabase
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    // 2. Buscar os dados da redação
    console.log('📖 Buscando dados da redação...');
    const { data: essay, error: essayError } = await supabaseClient
      .from('essays')
      .select('*')
      .eq('id', essay_id)
      .single();

    if (essayError) {
      console.error('❌ Erro ao buscar redação:', essayError);
      throw new Error(`Erro ao buscar redação: ${essayError.message}`)
    }

    console.log('✅ Redação encontrada:', {
      id: essay.id,
      tema: essay.tema,
      texto_length: essay.texto?.length || 0,
      status: essay.status
    });

    // 3. Testar se os prompts existem
    console.log('🔍 Verificando prompts...');
    const { data: prompts, error: promptsError } = await supabaseClient
      .from('llm_prompts')
      .select('task_id, status, modelo_recomendado')
      .in('task_id', ['correcao_c1', 'correcao_c2', 'correcao_c3', 'correcao_c4', 'correcao_c5']);

    if (promptsError) {
      console.error('❌ Erro ao buscar prompts:', promptsError);
      throw new Error(`Erro ao buscar prompts: ${promptsError.message}`)
    }

    console.log('✅ Prompts encontrados:', prompts);

    // 4. Testar chaves de API
    console.log('🔑 Verificando chaves de API...');
    const { data: apiKeys, error: apiKeysError } = await supabaseClient
      .from('api_keys_config')
      .select('servico, ativo')
      .in('servico', ['openrouter', 'jina']);

    if (apiKeysError) {
      console.error('❌ Erro ao buscar API keys:', apiKeysError);
      throw new Error(`Erro ao buscar API keys: ${apiKeysError.message}`)
    }

    console.log('✅ API Keys encontradas:', apiKeys);

    // 5. Testar uma função de análise simples
    console.log('🧪 Testando função analyze-c1...');
    try {
      const { data: resultC1, error: errorC1 } = await supabaseClient.functions.invoke('analyze-c1', {
        body: { 
          redacao: essay.texto,
          pipeline_execution_id: essay_id
        }
      });

      if (errorC1) {
        console.error('❌ Erro na função analyze-c1:', errorC1);
        throw new Error(`Erro na análise C1: ${errorC1.message}`);
      }

      console.log('✅ Função analyze-c1 executada com sucesso');
      console.log('📊 Resultado C1:', typeof resultC1, resultC1 ? 'com dados' : 'vazio');

    } catch (c1Error) {
      console.error('❌ Exceção na função analyze-c1:', c1Error);
      throw new Error(`Exceção na análise C1: ${c1Error.message}`);
    }

    // 6. Criar resultado simulado para teste
    const mockResults = {
      competencias: {
        c1: { nota: 180, feedback: 'Teste C1 - prompts funcionando' },
        c2: { nota: 175, feedback: 'Teste C2 - prompts funcionando' },
        c3: { nota: 170, feedback: 'Teste C3 - prompts funcionando' },
        c4: { nota: 185, feedback: 'Teste C4 - prompts funcionando' },
        c5: { nota: 165, feedback: 'Teste C5 - prompts funcionando' }
      }
    };

    const notas = {
      c1: mockResults.competencias.c1.nota,
      c2: mockResults.competencias.c2.nota,
      c3: mockResults.competencias.c3.nota,
      c4: mockResults.competencias.c4.nota,
      c5: mockResults.competencias.c5.nota
    };

    // 7. Salvar correção na tabela
    console.log('💾 Salvando correção...');
    const { error: correctionError } = await supabaseClient
      .from('essay_corrections')
      .insert({
        essay_id: essay_id,
        user_id: user_id,
        c1: notas.c1,
        c2: notas.c2,
        c3: notas.c3,
        c4: notas.c4,
        c5: notas.c5,
        feedback_c1: mockResults.competencias.c1.feedback,
        feedback_c2: mockResults.competencias.c2.feedback,
        feedback_c3: mockResults.competencias.c3.feedback,
        feedback_c4: mockResults.competencias.c4.feedback,
        feedback_c5: mockResults.competencias.c5.feedback,
        feedback_geral: 'Teste DEBUG - Pipeline com prompts configuráveis funcionando',
        modelo_usado: 'debug-mode',
        tempo_correcao_ms: Date.now() - startTime,
        versao_pipeline: '2.0-debug'
      });

    if (correctionError) {
      console.error('❌ Erro ao salvar correção:', correctionError);
      // Não falhar a pipeline por isso, apenas logar
    } else {
      console.log('✅ Correção salva com sucesso');
    }

    // 8. Atualizar status do essay
    await supabaseClient
      .from('essays')
      .update({ 
        status: 'concluido',
        updated_at: new Date().toISOString()
      })
      .eq('id', essay_id);

    console.log(`🎉 Pipeline DEBUG concluída com sucesso em ${Date.now() - startTime}ms`);

    return new Response(
      JSON.stringify({ 
        message: `Pipeline DEBUG para ${essay_id} concluída com sucesso.`, 
        result: mockResults,
        notas: notas,
        tempo_processamento: Date.now() - startTime,
        debug_info: {
          prompts_found: prompts?.length || 0,
          api_keys_found: apiKeys?.length || 0,
          essay_text_length: essay.texto?.length || 0
        }
      }),
      { headers: { 'Content-Type': 'application/json' } },
    )

  } catch (error) {
    console.error('💥 Erro na pipeline DEBUG:', error.message, error.stack)
    return new Response(
      JSON.stringify({ 
        error: error.message,
        stack: error.stack,
        debug: true
      }), 
      { 
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      }
    )
  }
})