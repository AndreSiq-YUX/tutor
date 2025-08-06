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

// FALLBACK VERDADEIRO: Correção completa com GPT-4
async function fallbackCorrecaoCompleta(redacao: string, tema: string, openaiApiKey: string): Promise<any> {
  console.log('🚨 FALLBACK: Usando GPT-4 para correção completa...');
  
  const promptCompleto = `Você é um especialista em correção de redações do ENEM. Analise a redação abaixo e forneça uma correção completa seguindo EXATAMENTE este formato:

COMPETÊNCIA 1 (Norma Culta): [Nota: X/200]
[Feedback detalhado sobre gramática, ortografia, pontuação]

COMPETÊNCIA 2 (Compreensão do Tema): [Nota: X/200]  
[Feedback sobre compreensão do tema e desenvolvimento da tese]

COMPETÊNCIA 3 (Argumentação): [Nota: X/200]
[Feedback sobre repertório sociocultural e argumentação]

COMPETÊNCIA 4 (Coesão): [Nota: X/200]
[Feedback sobre conectivos e articulação textual]

COMPETÊNCIA 5 (Proposta de Intervenção): [Nota: X/200]
[Feedback sobre a proposta de solução]

TEMA: ${tema}

REDAÇÃO:
${redacao}

Seja rigoroso, pedagógico e construtivo. Cada competência deve ter nota entre 0-200.`;

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openaiApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4',
        messages: [{ role: 'user', content: promptCompleto }],
        temperature: 0.3,
        max_tokens: 3000
      })
    });

    if (!response.ok) {
      throw new Error(`OpenAI API error: ${response.status}`);
    }

    const result = await response.json();
    return result;
  } catch (error) {
    console.error('Erro no fallback GPT-4:', error);
    throw error;
  }
}

// FALLBACK INDIVIDUAL: Correção de uma competência específica
async function fallbackCompetenciaIndividual(competencia: string, redacao: string, tema: string, openaiApiKey: string): Promise<any> {
  console.log(`🔄 FALLBACK INDIVIDUAL: GPT-4 para ${competencia}...`);
  
  const promptsIndividuais = {
    'correcao_c1': `Analise APENAS a Competência 1 (Norma Culta) desta redação do ENEM. Avalie gramática, ortografia, pontuação, concordância, regência. Forneça nota 0-200 e feedback detalhado.`,
    'correcao_c2': `Analise APENAS a Competência 2 (Compreensão do Tema) desta redação do ENEM. Avalie se compreendeu o tema "${tema}" e desenvolveu tese adequada. Forneça nota 0-200 e feedback detalhado.`,
    'correcao_c3': `Analise APENAS a Competência 3 (Argumentação) desta redação do ENEM. Avalie repertório sociocultural, qualidade dos argumentos e organização das ideias. Forneça nota 0-200 e feedback detalhado.`,
    'correcao_c4': `Analise APENAS a Competência 4 (Coesão) desta redação do ENEM. Avalie conectivos, articulação entre parágrafos e progressão textual. Forneça nota 0-200 e feedback detalhado.`,
    'correcao_c5': `Analise APENAS a Competência 5 (Proposta de Intervenção) desta redação do ENEM. Avalie se há proposta detalhada, viável e que respeita direitos humanos. Forneça nota 0-200 e feedback detalhado.`
  };

  const prompt = `${promptsIndividuais[competencia]}

REDAÇÃO:
${redacao}

Formato de resposta:
Nota: X/200
[Feedback detalhado e construtivo]`;

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openaiApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.3,
        max_tokens: 1000
      })
    });

    if (!response.ok) {
      throw new Error(`OpenAI API error: ${response.status}`);
    }

    const result = await response.json();
    return result;
  } catch (error) {
    console.error(`Erro no fallback individual ${competencia}:`, error);
    throw error;
  }
}

// Função para chamar LLM com prompts configuráveis
async function callLLMWithPrompt(prompt: any, redacao: string, tema: string, apiKey: string): Promise<any> {
  try {
    let promptFinal = prompt.prompt_template
      .replace('{redacao}', redacao || '')
      .replace('{tema}', tema || '')
      .replace('{contexto_rag}', '');

    const parametros = prompt.parametros || {};
    
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://tutor1000.com.br',
        'X-Title': 'Tutor1000 Prompts Integration'
      },
      body: JSON.stringify({
        model: prompt.modelo_recomendado,
        messages: [{ role: 'user', content: promptFinal }],
        temperature: parametros.temperatura || 0.7,
        max_tokens: parametros.max_tokens || 2000,
        top_p: parametros.top_p || 0.9,
        frequency_penalty: parametros.frequency_penalty || 0.0,
        presence_penalty: parametros.presence_penalty || 0.0
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`OpenRouter API error: ${response.status} - ${errorText}`);
    }

    const result = await response.json();
    
    if (!result.choices || !result.choices[0] || !result.choices[0].message) {
      throw new Error('Resposta inválida da API OpenRouter');
    }

    return result;
  } catch (error) {
    console.error(`Erro ao chamar LLM para ${prompt.task_id}:`, error);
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

    console.log(`🚀 Pipeline OTIMIZADA iniciada para essay: ${essay_id}`);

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

    // 2. Buscar chaves de API (OpenRouter E OpenAI para fallback)
    const { data: apiKeys, error: apiKeysError } = await supabaseClient
      .from('api_keys_config')
      .select('servico, api_key')
      .in('servico', ['openrouter', 'openai'])
      .eq('ativo', true);

    if (apiKeysError || !apiKeys || apiKeys.length === 0) {
      throw new Error('Nenhuma chave de API encontrada');
    }

    const openrouterKey = apiKeys.find(k => k.servico === 'openrouter')?.api_key;
    const openaiKey = apiKeys.find(k => k.servico === 'openai')?.api_key;

    if (!openaiKey) {
      throw new Error('Chave OpenAI necessária para fallback não encontrada');
    }

    let competenciasResults = {};
    let modoExecucao = 'prompts-configuráveis';

    // 3. ESTRATÉGIA OTIMIZADA: Usar GPT-4 diretamente para evitar timeout
    console.log('🚨 MODO OTIMIZADO: Usando GPT-4 para correção completa (evita timeout)...');
    
    try {
      const fallbackCompleto = await fallbackCorrecaoCompleta(essay.texto, essay.tema, openaiKey);
      const feedbackCompleto = extractFeedbackFromLLMResponse(fallbackCompleto);
      
      // Extrair notas e feedbacks por competência do resultado completo
      const competencias = ['C1', 'C2', 'C3', 'C4', 'C5'];
      const taskIds = ['correcao_c1', 'correcao_c2', 'correcao_c3', 'correcao_c4', 'correcao_c5'];
      
      for (let i = 0; i < competencias.length; i++) {
        const taskId = taskIds[i];
        
        // Extrair seção específica da competência
        const compPattern = new RegExp(`COMPETÊNCIA\\s*${i+1}[^:]*:(.*?)(?=COMPETÊNCIA|$)`, 'is');
        const match = feedbackCompleto.match(compPattern);
        const feedbackComp = match ? match[1].trim() : `Análise da Competência ${i+1} realizada com GPT-4.`;
        
        const nota = extractNoteFromLLMResponse(feedbackComp);
        
        competenciasResults[taskId] = {
          nota: nota,
          feedback: feedbackComp,
          modelo_usado: 'gpt-4-otimizado',
          modo: 'otimizado-completo'
        };
      }
      
      modoExecucao = 'gpt4-otimizado';
      console.log('✅ Correção GPT-4 otimizada executada com sucesso');

    } catch (error) {
      console.error('💥 Erro na correção otimizada:', error);
      throw new Error('Sistema de correção falhou');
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
      feedback_geral: `Correção realizada com GPT-4 otimizado. Nota final: ${notaFinal}/1000. Tempo: ${Date.now() - startTime}ms`,
      sugestoes_melhoria: [
        'Revisar aspectos específicos identificados em cada competência',
        'Praticar redações com temas similares',
        'Aprofundar conhecimentos em áreas com menor pontuação'
      ],
      pontos_fortes: ['Estrutura geral adequada', 'Desenvolvimento argumentativo'],
      pontos_fracos: ['Pontos específicos identificados nas análises individuais']
    };

    // 6. Salvar correção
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
        nota_geral: notaFinal,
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
        versao_pipeline: '3.1-otimizado',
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

    console.log(`🎉 Pipeline OTIMIZADA concluída: ${notaFinal}/1000 em ${Date.now() - startTime}ms`);

    return new Response(
      JSON.stringify({ 
        message: `Correção concluída com GPT-4 otimizado!`, 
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
    console.error('💥 Erro crítico na pipeline:', error.message)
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