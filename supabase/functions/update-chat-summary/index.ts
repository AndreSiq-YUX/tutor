// Edge Function: update-chat-summary - COM TRACKING DE CUSTOS
// Atualiza o resumo único do aluno baseado em eventos específicos

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { createAICostTracker, CostCalculator } from '../_shared/ai-cost-tracker.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Credentials': 'true',
  'Access-Control-Max-Age': '86400'
};

interface UpdateSummaryRequest {
  user_id: string;
  trigger_type: 'chat_messages' | 'essay_correction' | 'study_activity';
  trigger_data?: any;
  force_update?: boolean;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  try {
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error('Supabase URL or Service Role Key not set');
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    const tracker = createAICostTracker(); // ← NOVO: Criar tracker

    const { user_id, trigger_type, trigger_data, force_update }: UpdateSummaryRequest = await req.json();

    if (!user_id) {
      return new Response(
        JSON.stringify({ error: 'user_id é obrigatório' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`📝 [SUMMARY-TRACKING] Atualizando resumo para usuário ${user_id}, trigger: ${trigger_type}`);

    // Buscar resumo atual
    const { data: currentSummary } = await supabase
      .from('student_chat_summary')
      .select('*')
      .eq('user_id', user_id)
      .single();

    // Verificar se precisa atualizar
    const shouldUpdate = force_update || shouldUpdateSummary(currentSummary, trigger_type);
    
    if (!shouldUpdate) {
      console.log('📝 [SUMMARY-TRACKING] Resumo não precisa ser atualizado');
      return new Response(
        JSON.stringify({ 
          updated: false, 
          reason: 'Resumo ainda está atual',
          current_summary: currentSummary?.summary_text || null
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Coletar dados para o resumo
    const summaryData = await collectSummaryData(user_id, supabase);
    
    if (!summaryData.hasContent) {
      console.log('📝 [SUMMARY-TRACKING] Não há conteúdo suficiente para resumo');
      return new Response(
        JSON.stringify({ 
          updated: false, 
          reason: 'Não há conteúdo suficiente para gerar resumo'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Gerar novo resumo com LLM
    console.log('🤖 [SUMMARY-TRACKING] Gerando resumo com LLM...');
    const { newSummary, usage } = await generateSummaryWithLLM(
      summaryData, 
      currentSummary?.summary_text, 
      supabase,
      tracker, // ← NOVO: Passar tracker
      user_id  // ← NOVO: Passar user_id
    );

    // Gerar embedding do resumo
    console.log('🧠 [SUMMARY-TRACKING] Gerando embedding do resumo...');
    const embedding = await generateSummaryEmbedding(newSummary, tracker, user_id);

    // Salvar ou atualizar resumo
    const summaryRecord = {
      user_id: user_id,
      summary_text: newSummary,
      summary_embedding: JSON.stringify(embedding),
      conversation_count: summaryData.totalMessages,
      last_topics: summaryData.topics,
      updated_at: new Date().toISOString()
    };

    let savedSummary;
    if (currentSummary) {
      const { data, error } = await supabase
        .from('student_chat_summary')
        .update(summaryRecord)
        .eq('user_id', user_id)
        .select()
        .single();
      
      if (error) throw error;
      savedSummary = data;
    } else {
      const { data, error } = await supabase
        .from('student_chat_summary')
        .insert(summaryRecord)
        .select()
        .single();
      
      if (error) throw error;
      savedSummary = data;
    }

    console.log('✅ [SUMMARY-TRACKING] Resumo atualizado com sucesso');

    return new Response(
      JSON.stringify({
        updated: true,
        summary: savedSummary,
        usage_info: { // ← NOVO: Informações de uso
          tokens_used: usage?.total_tokens || 0,
          cost_usd: usage?.cost_usd || 0,
          model_used: usage?.model_used || 'unknown',
          operations: ['summary_generation', 'embedding_generation']
        }
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('❌ [SUMMARY-TRACKING] Erro:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

// Função para verificar se deve atualizar o resumo
function shouldUpdateSummary(currentSummary: any, triggerType: string): boolean {
  if (!currentSummary) return true;
  
  const lastUpdate = new Date(currentSummary.updated_at);
  const now = new Date();
  const hoursSinceUpdate = (now.getTime() - lastUpdate.getTime()) / (1000 * 60 * 60);
  
  // Atualizar se:
  // - Mais de 24 horas desde a última atualização
  // - Mais de 6 horas E houve correção de redação
  // - Mais de 2 horas E houve atividade de estudo
  
  if (hoursSinceUpdate > 24) return true;
  if (hoursSinceUpdate > 6 && triggerType === 'essay_correction') return true;
  if (hoursSinceUpdate > 2 && triggerType === 'study_activity') return true;
  
  return false;
}

// Função para coletar dados para o resumo
async function collectSummaryData(userId: string, supabase: any) {
  // Buscar mensagens recentes do chat
  const { data: recentMessages } = await supabase
    .from('chat_messages')
    .select('mensagem, role, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(50);

  // Buscar correções recentes
  const { data: recentCorrections } = await supabase
    .from('essay_corrections')
    .select('feedback_geral, c1, c2, c3, c4, c5, corrigido_em')
    .eq('user_id', userId)
    .order('corrigido_em', { ascending: false })
    .limit(5);

  // Buscar atividades de estudo
  const { data: studyActivities } = await supabase
    .from('user_study_activities')
    .select('title, description, competencia_foco, completed, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(10);

  const hasContent = (recentMessages?.length || 0) > 0 || 
                    (recentCorrections?.length || 0) > 0 || 
                    (studyActivities?.length || 0) > 0;

  // Extrair tópicos das mensagens
  const topics = extractTopicsFromData(recentMessages, recentCorrections, studyActivities);

  return {
    hasContent,
    recentMessages: recentMessages || [],
    recentCorrections: recentCorrections || [],
    studyActivities: studyActivities || [],
    topics,
    totalMessages: recentMessages?.length || 0
  };
}

// Função para gerar resumo com LLM - COM TRACKING
async function generateSummaryWithLLM(
  summaryData: any, 
  currentSummary: string | null, 
  supabase: any,
  tracker: any, // ← NOVO
  userId: string // ← NOVO
): Promise<{ newSummary: string; usage: any }> {
  const startTime = Date.now();
  
  try {
    // Construir prompt
    const prompt = buildSummaryPrompt(summaryData, currentSummary);

    // Buscar API key
    const { data: apiKeyData } = await supabase
      .from('api_keys_config')
      .select('api_key')
      .eq('servico', 'openai')
      .eq('ativo', true)
      .single();

    if (!apiKeyData) {
      throw new Error('API Key não encontrada');
    }

    // ← NOVO: Preparar dados para tracking
    const requestId = `summary-${userId}-${Date.now()}`;
    const modelUsed = 'gpt-3.5-turbo';

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKeyData.api_key}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: modelUsed,
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.7,
        max_tokens: 800
      })
    });

    const responseTime = Date.now() - startTime;

    if (!response.ok) {
      const error = `Erro na API LLM: ${response.status}`;
      
      // ← NOVO: Registrar erro
      await tracker.logAPIUsage({
        user_id: userId,
        service_type: 'chat_summary',
        function_name: 'update-chat-summary',
        model_used: modelUsed,
        input_tokens: 0,
        output_tokens: 0,
        cost_usd: 0,
        request_id: requestId,
        response_time_ms: responseTime,
        success: false,
        error_message: error,
        api_provider: 'openai',
        model_config: {
          temperature: 0.7,
          max_tokens: 800
        },
        request_metadata: {
          prompt_length: prompt.length,
          has_current_summary: !!currentSummary,
          messages_count: summaryData.totalMessages
        }
      });
      
      throw new Error(error);
    }

    const data = await response.json();
    const newSummary = data.choices[0].message.content;

    // ← NOVO: Extrair dados de uso e calcular custo
    const usage = data.usage || {};
    const inputTokens = usage.prompt_tokens || 0;
    const outputTokens = usage.completion_tokens || 0;
    const cost = CostCalculator.calculateCost(inputTokens, outputTokens, modelUsed);

    // ← NOVO: Registrar uso bem-sucedido
    await tracker.logAPIUsage({
      user_id: userId,
      service_type: 'chat_summary',
      function_name: 'update-chat-summary',
      model_used: modelUsed,
      input_tokens: inputTokens,
      output_tokens: outputTokens,
      cost_usd: cost,
      request_id: requestId,
      response_time_ms: responseTime,
      success: true,
      api_provider: 'openai',
      model_config: {
        temperature: 0.7,
        max_tokens: 800
      },
      request_metadata: {
        prompt_length: prompt.length,
        response_length: newSummary.length,
        has_current_summary: !!currentSummary,
        messages_count: summaryData.totalMessages
      }
    });

    console.log(`💰 [SUMMARY-TRACKING] Custo registrado: $${cost} (${inputTokens}+${outputTokens} tokens)`);

    return {
      newSummary,
      usage: {
        prompt_tokens: inputTokens,
        completion_tokens: outputTokens,
        total_tokens: inputTokens + outputTokens,
        cost_usd: cost,
        model_used: modelUsed,
        response_time_ms: responseTime
      }
    };

  } catch (error) {
    // ← NOVO: Registrar erro se ainda não foi registrado
    if (!error.message.includes('Erro na API LLM')) {
      await tracker.logAPIUsage({
        user_id: userId,
        service_type: 'chat_summary',
        function_name: 'update-chat-summary',
        model_used: 'gpt-3.5-turbo',
        input_tokens: 0,
        output_tokens: 0,
        cost_usd: 0,
        request_id: `summary-error-${userId}-${Date.now()}`,
        response_time_ms: Date.now() - startTime,
        success: false,
        error_message: error.message,
        api_provider: 'openai'
      });
    }
    
    console.error('❌ [SUMMARY-TRACKING] Erro ao chamar LLM:', error);
    throw error;
  }
}

// Função para gerar embedding do resumo - COM TRACKING
async function generateSummaryEmbedding(
  summaryText: string, 
  tracker: any, 
  userId: string
): Promise<number[]> {
  try {
    // Chamar função de embeddings com tracking
    const response = await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/jina-embeddings`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        input: summaryText,
        user_id: userId // ← NOVO: Passar user_id para tracking
      })
    });

    if (!response.ok) {
      throw new Error(`Erro ao gerar embedding: ${response.status}`);
    }

    const data = await response.json();
    return data.data[0].embedding;

  } catch (error) {
    console.error('❌ [SUMMARY-TRACKING] Erro ao gerar embedding:', error);
    // Retornar array vazio em caso de erro (não crítico)
    return [];
  }
}

// Função para construir prompt do resumo
function buildSummaryPrompt(summaryData: any, currentSummary: string | null): string {
  let prompt = `Você é um tutor especializado em redação ENEM. Crie um resumo personalizado do progresso do aluno baseado nos dados abaixo.

DADOS DO ALUNO:
`;

  // Adicionar mensagens do chat
  if (summaryData.recentMessages.length > 0) {
    prompt += `\nMENSAGENS RECENTES DO CHAT:\n`;
    summaryData.recentMessages.slice(0, 10).forEach((msg: any, index: number) => {
      if (msg.role === 'user') {
        prompt += `${index + 1}. Aluno: ${msg.mensagem.substring(0, 200)}...\n`;
      }
    });
  }

  // Adicionar correções
  if (summaryData.recentCorrections.length > 0) {
    prompt += `\nCORREÇÕES RECENTES:\n`;
    summaryData.recentCorrections.forEach((corr: any, index: number) => {
      prompt += `${index + 1}. Notas: C1=${corr.c1}, C2=${corr.c2}, C3=${corr.c3}, C4=${corr.c4}, C5=${corr.c5}\n`;
      if (corr.feedback_geral) {
        prompt += `   Feedback: ${corr.feedback_geral.substring(0, 300)}...\n`;
      }
    });
  }

  // Adicionar atividades de estudo
  if (summaryData.studyActivities.length > 0) {
    prompt += `\nATIVIDADES DE ESTUDO:\n`;
    summaryData.studyActivities.forEach((activity: any, index: number) => {
      prompt += `${index + 1}. ${activity.title} (${activity.competencia_foco || 'Geral'}) - ${activity.completed ? 'Concluída' : 'Pendente'}\n`;
    });
  }

  // Adicionar resumo atual se existir
  if (currentSummary) {
    prompt += `\nRESUMO ATUAL:\n${currentSummary}\n`;
  }

  prompt += `\nINSTRUÇÕES:
1. Crie um resumo de no máximo 500 palavras
2. Destaque os pontos fortes e áreas de melhoria
3. Seja específico sobre as competências
4. Mantenha tom motivador e construtivo
5. Inclua sugestões práticas de estudo
6. Se há resumo atual, atualize com as novas informações

RESUMO ATUALIZADO:`;

  return prompt;
}

// Função auxiliar para extrair tópicos
function extractTopicsFromData(messages: any[], corrections: any[], activities: any[]): string[] {
  const topics = new Set<string>();
  
  // Extrair tópicos das mensagens
  messages?.forEach(msg => {
    if (msg.role === 'user') {
      const extractedTopics = extractTopics(msg.mensagem);
      extractedTopics.forEach(topic => topics.add(topic));
    }
  });
  
  // Extrair tópicos das correções
  corrections?.forEach(corr => {
    if (corr.c1 < 160) topics.add('Competência 1 - Norma Culta');
    if (corr.c2 < 160) topics.add('Competência 2 - Compreensão do Tema');
    if (corr.c3 < 160) topics.add('Competência 3 - Repertório Sociocultural');
    if (corr.c4 < 160) topics.add('Competência 4 - Coesão e Coerência');
    if (corr.c5 < 160) topics.add('Competência 5 - Proposta de Intervenção');
  });
  
  // Extrair tópicos das atividades
  activities?.forEach(activity => {
    if (activity.competencia_foco) {
      topics.add(`Competência ${activity.competencia_foco}`);
    }
    if (!activity.completed) {
      topics.add('Atividades Pendentes');
    }
  });
  
  return Array.from(topics).slice(0, 5);
}

// Função auxiliar para extrair tópicos de texto
function extractTopics(text: string): string[] {
  const topics = [];
  const lowerText = text.toLowerCase();
  
  if (lowerText.includes('competência 1') || lowerText.includes('c1') || lowerText.includes('norma culta')) {
    topics.push('Competência 1 - Norma Culta');
  }
  if (lowerText.includes('competência 2') || lowerText.includes('c2') || lowerText.includes('tema')) {
    topics.push('Competência 2 - Compreensão do Tema');
  }
  if (lowerText.includes('competência 3') || lowerText.includes('c3') || lowerText.includes('repertório')) {
    topics.push('Competência 3 - Repertório Sociocultural');
  }
  if (lowerText.includes('competência 4') || lowerText.includes('c4') || lowerText.includes('coesão')) {
    topics.push('Competência 4 - Coesão e Coerência');
  }
  if (lowerText.includes('competência 5') || lowerText.includes('c5') || lowerText.includes('proposta')) {
    topics.push('Competência 5 - Proposta de Intervenção');
  }
  
  if (lowerText.includes('redação') || lowerText.includes('texto')) {
    topics.push('Redação');
  }
  if (lowerText.includes('estudo') || lowerText.includes('plano')) {
    topics.push('Plano de Estudos');
  }
  
  return topics.slice(0, 5);
}