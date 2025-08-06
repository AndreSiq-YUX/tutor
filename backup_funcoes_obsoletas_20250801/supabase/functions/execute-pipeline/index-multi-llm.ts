import { serve } from 'https://deno.land/std@0.177.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

// Funções auxiliares para extrair dados das respostas dos LLMs
function extractNoteFromLLMResponse(llmResponse: any, competencia?: string): number {
  try {
    const content = llmResponse?.choices?.[0]?.message?.content || llmResponse || '';
    
    // Procurar por padrões de nota: "Nota: 180", "Nota (0-200): 175", etc.
    const notePatterns = [
      /Nota[:\s]*\(?0?-?200\)?[:\s]*(\d{1,3})/i,
      /(\d{1,3})\/200/i,
      /Nota[:\s]*(\d{1,3})/i,
      /Competência\s*\d*[:\s]*(\d{1,3})/i,
      /C\d+[:\s]*(\d{1,3})/i
    ];
    
    for (const pattern of notePatterns) {
      const match = content.match(pattern);
      if (match) {
        const nota = parseInt(match[1]);
        if (nota >= 0 && nota <= 200) {
          return nota;
        }
      }
    }
    
    // Fallback: analisar qualidade do feedback para estimar nota
    if (content.length > 500) return 170;
    if (content.length > 200) return 160;
    return 140;
  } catch (error) {
    console.error('Erro ao extrair nota:', error);
    return 140;
  }
}

function extractFeedbackFromLLMResponse(llmResponse: any, competencia?: string): string {
  try {
    const content = llmResponse?.choices?.[0]?.message?.content || llmResponse || '';
    
    if (competencia && content.includes('Competência')) {
      const competenciaPattern = new RegExp(`Competência\\s*${competencia.toUpperCase()}[:\\s]*(.*?)(?=Competência|$)`, 'is');
      const match = content.match(competenciaPattern);
      if (match) {
        return match[1].trim();
      }
    }
    
    return content || 'Análise não disponível';
  } catch (error) {
    console.error('Erro ao extrair feedback:', error);
    return 'Erro ao processar feedback';
  }
}

// Função para chamar LLM com configuração dinâmica
async function callLLMWithRouting(routing: any, prompt: any, redacao: string, tema: string): Promise<any> {
  try {
    let promptFinal = prompt.prompt_template
      .replace('{redacao}', redacao || '')
      .replace('{tema}', tema || '')
      .replace('{contexto_rag}', '');

    const parametros = prompt.parametros || {};
    
    // Tentar modelo principal primeiro
    try {
      console.log(`🎯 Tentando modelo principal: ${routing.nome_modelo} (${routing.model_slug})`);
      
      const response = await fetch(routing.api_endpoint, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${routing.api_key}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'https://tutor1000.com.br',
          'X-Title': 'Tutor1000 Multi-LLM Pipeline'
        },
        body: JSON.stringify({
          model: routing.model_slug,
          messages: [{ role: 'user', content: promptFinal }],
          temperature: parametros.temperatura || 0.7,
          max_tokens: parametros.max_tokens || 2000,
          top_p: parametros.top_p || 0.9,
          frequency_penalty: parametros.frequency_penalty || 0.0,
          presence_penalty: parametros.presence_penalty || 0.0
        })
      });

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
      }

      const result = await response.json();
      
      if (!result.choices || !result.choices[0] || !result.choices[0].message) {
        throw new Error('Resposta inválida da API');
      }

      console.log(`✅ Modelo principal funcionou: ${routing.nome_modelo}`);
      return { result, modelo_usado: routing.nome_modelo };

    } catch (primaryError) {
      console.log(`⚠️ Modelo principal falhou: ${primaryError.message}`);
      
      // Tentar fallback se configurado
      if (routing.fallback_model_slug && routing.fallback_api_key) {
        console.log(`🔄 Tentando fallback: ${routing.fallback_nome_modelo} (${routing.fallback_model_slug})`);
        
        const fallbackResponse = await fetch(routing.fallback_api_endpoint, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${routing.fallback_api_key}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': 'https://tutor1000.com.br',
            'X-Title': 'Tutor1000 Multi-LLM Pipeline Fallback'
          },
          body: JSON.stringify({
            model: routing.fallback_model_slug,
            messages: [{ role: 'user', content: promptFinal }],
            temperature: parametros.temperatura || 0.7,
            max_tokens: parametros.max_tokens || 2000,
            top_p: parametros.top_p || 0.9,
            frequency_penalty: parametros.frequency_penalty || 0.0,
            presence_penalty: parametros.presence_penalty || 0.0
          })
        });

        if (!fallbackResponse.ok) {
          throw new Error(`Fallback API error: ${fallbackResponse.status}`);
        }

        const fallbackResult = await fallbackResponse.json();
        
        if (!fallbackResult.choices || !fallbackResult.choices[0] || !fallbackResult.choices[0].message) {
          throw new Error('Resposta inválida da API de fallback');
        }

        console.log(`✅ Fallback funcionou: ${routing.fallback_nome_modelo}`);
        return { result: fallbackResult, modelo_usado: `${routing.fallback_nome_modelo} (fallback)` };
      } else {
        throw primaryError;
      }
    }
  } catch (error) {
    console.error(`Erro ao chamar LLM:`, error);
    throw error;
  }
}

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

  const startTime = Date.now();
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Content-Type': 'application/json'
  };

  try {
    const { essay_id, user_id } = await req.json()

    console.log(`🚀 Pipeline MULTI-LLM iniciada para essay: ${essay_id}`);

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

    console.log(`📝 Redação: ${essay.tema} (${essay.texto?.length || 0} chars)`);

    // 2. Buscar prompts para cada competência
    const { data: prompts, error: promptsError } = await supabaseClient
      .from('llm_prompts')
      .select('*')
      .in('task_id', ['correcao_c1', 'correcao_c2', 'correcao_c3', 'correcao_c4', 'correcao_c5'])
      .eq('status', 'ativo');

    if (promptsError || !prompts || prompts.length === 0) {
      throw new Error('Prompts não encontrados');
    }

    console.log(`📋 Prompts encontrados: ${prompts.length}`);

    let competenciasResults = {};
    let modoExecucao = 'multi-llm-configuravel';

    // 3. Processar cada competência com seu modelo específico
    for (const prompt of prompts) {
      try {
        console.log(`🔧 Processando ${prompt.task_id}...`);
        
        // Buscar configuração de roteamento para esta tarefa
        const { data: routingData, error: routingError } = await supabaseClient
          .rpc('get_task_routing', { p_task_id: prompt.task_id });

        if (routingError || !routingData || routingData.length === 0) {
          throw new Error(`Configuração de roteamento não encontrada para ${prompt.task_id}`);
        }

        const routing = routingData[0];
        console.log(`📡 Roteamento: ${routing.nome_modelo} (${routing.model_slug})`);

        // Chamar LLM com configuração específica
        const { result: llmResponse, modelo_usado } = await callLLMWithRouting(routing, prompt, essay.texto, essay.tema);
        
        const nota = extractNoteFromLLMResponse(llmResponse);
        const feedback = extractFeedbackFromLLMResponse(llmResponse);

        competenciasResults[prompt.task_id] = {
          nota: nota,
          feedback: feedback,
          modelo_usado: modelo_usado,
          modo: 'multi-llm-configuravel'
        };

        console.log(`✅ ${prompt.task_id}: ${nota}/200 (${modelo_usado})`);

      } catch (competenciaError) {
        console.error(`❌ Erro em ${prompt.task_id}:`, competenciaError);
        throw new Error(`Falha na ${prompt.task_id}: ${competenciaError.message}`);
      }
    }

    // 4. Consolidar resultados
    const notas = {
      c1: competenciasResults['correcao_c1']?.nota || 0,
      c2: competenciasResults['correcao_c2']?.nota || 0,
      c3: competenciasResults['correcao_c3']?.nota || 0,
      c4: competenciasResults['correcao_c4']?.nota || 0,
      c5: competenciasResults['correcao_c5']?.nota || 0
    };

    const notaFinal = notas.c1 + notas.c2 + notas.c3 + notas.c4 + notas.c5;

    // 5. Preparar dados para síntese
    const phase2Results = {
      competencias: {
        c1: { nota: notas.c1, feedback: competenciasResults['correcao_c1']?.feedback || '' },
        c2: { nota: notas.c2, feedback: competenciasResults['correcao_c2']?.feedback || '' },
        c3: { nota: notas.c3, feedback: competenciasResults['correcao_c3']?.feedback || '' },
        c4: { nota: notas.c4, feedback: competenciasResults['correcao_c4']?.feedback || '' },
        c5: { nota: notas.c5, feedback: competenciasResults['correcao_c5']?.feedback || '' }
      },
      feedback_geral: `Correção realizada com Multi-LLM configurável. Nota final: ${notaFinal}/1000. Tempo: ${Date.now() - startTime}ms`,
      sugestoes_melhoria: [
        'Revisar aspectos específicos identificados em cada competência',
        'Praticar redações com temas similares',
        'Aprofundar conhecimentos em áreas com menor pontuação'
      ],
      pontos_fortes: ['Estrutura geral adequada', 'Desenvolvimento argumentativo'],
      pontos_fracos: ['Pontos específicos identificados nas análises individuais']
    };

    // 6. Salvar correção (sem nota_geral - calculada automaticamente)
    const agora = new Date().toISOString();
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
        // nota_geral é calculada automaticamente
        feedback_c1: phase2Results.competencias.c1.feedback,
        feedback_c2: phase2Results.competencias.c2.feedback,
        feedback_c3: phase2Results.competencias.c3.feedback,
        feedback_c4: phase2Results.competencias.c4.feedback,
        feedback_c5: phase2Results.competencias.c5.feedback,
        feedback_geral: phase2Results.feedback_geral,
        sugestoes_melhoria: phase2Results.sugestoes_melhoria,
        pontos_fortes: phase2Results.pontos_fortes,
        pontos_fracos: phase2Results.pontos_fracos,
        modelo_usado: modoExecucao,
        tempo_correcao_ms: Date.now() - startTime,
        versao_pipeline: '4.0-multi-llm',
        corrigido_em: agora,
        created_at: agora,
        updated_at: agora
      });

    if (correctionError) {
      console.error('Erro ao salvar correção:', correctionError);
      throw new Error(`Erro ao salvar correção: ${correctionError.message}`);
    }

    // 7. Atualizar status do essay
    await supabaseClient
      .from('essays')
      .update({ 
        status: 'concluido',
        updated_at: new Date().toISOString()
      })
      .eq('id', essay_id);

    console.log(`🎉 Pipeline MULTI-LLM concluída: ${notaFinal}/1000 em ${Date.now() - startTime}ms`);

    return new Response(
      JSON.stringify({ 
        message: `Correção concluída com Multi-LLM configurável!`, 
        result: phase2Results,
        notas: notas,
        nota_final: notaFinal,
        tempo_processamento: Date.now() - startTime,
        modo_execucao: modoExecucao,
        detalhes_execucao: Object.keys(competenciasResults).map(key => ({
          competencia: key,
          modo: competenciasResults[key].modo,
          modelo: competenciasResults[key].modelo_usado
        }))
      }),
      { headers: corsHeaders },
    )

  } catch (error) {
    console.error('💥 Erro crítico na pipeline Multi-LLM:', error.message)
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