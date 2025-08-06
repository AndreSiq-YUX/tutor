// Edge Function: update-chat-summary
// Atualiza o resumo único do aluno baseado em eventos específicos

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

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

    const { user_id, trigger_type, trigger_data, force_update }: UpdateSummaryRequest = await req.json();

    if (!user_id) {
      return new Response(
        JSON.stringify({ error: 'user_id é obrigatório' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Atualizando resumo para usuário ${user_id}, trigger: ${trigger_type}`);

    // Buscar resumo atual
    const { data: currentSummary } = await supabase
      .from('student_chat_summary')
      .select('*')
      .eq('user_id', user_id)
      .single();

    const lastUpdate = currentSummary?.updated_at || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

    // Determinar se deve atualizar baseado no trigger
    let shouldUpdate = force_update || false;

    if (trigger_type === 'chat_messages') {
      // Contar mensagens desde última atualização
      const { count: newMessagesCount } = await supabase
        .from('chat_messages')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user_id)
        .gte('created_at', lastUpdate);

      shouldUpdate = newMessagesCount >= 10;
    } else if (trigger_type === 'essay_correction') {
      // Sempre atualizar quando há nova correção de redação
      shouldUpdate = true;
    } else if (trigger_type === 'study_activity') {
      // Atualizar quando atividade de estudo é concluída
      shouldUpdate = trigger_data?.completed === true;
    }

    if (!shouldUpdate) {
      return new Response(
        JSON.stringify({ 
          updated: false, 
          reason: 'Critérios para atualização não atendidos',
          trigger_type,
          last_update: lastUpdate
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Buscar dados para o resumo baseado no trigger
    let contextData = '';

    if (trigger_type === 'chat_messages' || trigger_type === 'essay_correction') {
      // Buscar mensagens recentes
      const { data: messages } = await supabase
        .from('chat_messages')
        .select('role, mensagem, created_at')
        .eq('user_id', user_id)
        .order('created_at', { ascending: true })
        .limit(200);

      contextData += messages
        ?.map(m => `${m.role === 'user' ? 'Aluno' : 'Tutor'}: ${m.mensagem}`)
        .join('\n\n') || '';
    }

    if (trigger_type === 'essay_correction') {
      // Buscar últimas correções de redação
      const { data: essays } = await supabase
        .from('essays')
        .select(`
          tema, 
          status,
          created_at,
          corrections (
            competencia,
            nota,
            feedback
          )
        `)
        .eq('user_id', user_id)
        .order('created_at', { ascending: false })
        .limit(5);

      if (essays && essays.length > 0) {
        contextData += '\n\nÚLTIMAS REDAÇÕES E CORREÇÕES:\n';
        essays.forEach(essay => {
          contextData += `\nTema: ${essay.tema}\n`;
          if (essay.corrections) {
            essay.corrections.forEach((corr: any) => {
              contextData += `${corr.competencia}: ${corr.nota}/200 - ${corr.feedback}\n`;
            });
          }
        });
      }
    }

    if (trigger_type === 'study_activity') {
      // Buscar atividades de estudo recentes
      const { data: activities } = await supabase
        .from('user_study_activities')
        .select('title, description, competencia_foco, completed, completed_at')
        .eq('user_id', user_id)
        .order('created_at', { ascending: false })
        .limit(10);

      if (activities && activities.length > 0) {
        contextData += '\n\nATIVIDADES DE ESTUDO:\n';
        activities.forEach(activity => {
          const status = activity.completed ? '✅ Concluída' : '⏳ Pendente';
          contextData += `${status}: ${activity.title} (${activity.competencia_foco})\n`;
        });
      }
    }

    // Gerar prompt para atualização do resumo
    const summaryPrompt = currentSummary?.summary_text 
      ? `Você é um tutor de redação ENEM. Atualize o resumo do progresso do aluno incorporando as novas informações.

RESUMO ATUAL:
${currentSummary.summary_text}

NOVAS INFORMAÇÕES (${trigger_type}):
${contextData}

Atualize o resumo mantendo o histórico e incorporando os novos dados. Foque em:
1. Evolução das competências
2. Padrões de dificuldades e melhorias
3. Efetividade das orientações
4. Próximos passos baseados no progresso atual

RESUMO ATUALIZADO:`
      : `Crie um resumo completo do progresso deste aluno de redação ENEM:

DADOS DO ALUNO:
${contextData}

Inclua:
1. Principais dificuldades identificadas
2. Competências que precisam de atenção
3. Progressos observados
4. Padrões nas correções
5. Orientações efetivas
6. Próximos passos recomendados

RESUMO:`;

    // Chamar LLM para gerar resumo
    const summaryResponse = await callLLM(summaryPrompt, supabase);
    
    if (!summaryResponse) {
      throw new Error('Falha ao gerar resumo com LLM');
    }

    // Gerar embedding do resumo
    const embeddingResponse = await supabase.functions.invoke('jina-embeddings', {
      body: { 
        text: summaryResponse,
        model: 'jina-embeddings-v3',
        dimensions: 384
      }
    });

    // Extrair tópicos
    const topics = extractTopics(contextData);

    // Salvar resumo atualizado
    const summaryData = {
      user_id: user_id,
      summary_text: summaryResponse,
      summary_embedding: embeddingResponse.data?.embedding,
      conversation_count: (currentSummary?.conversation_count || 0) + 1,
      last_topics: topics,
      updated_at: new Date().toISOString()
    };

    const { error: upsertError } = await supabase
      .from('student_chat_summary')
      .upsert(summaryData, { onConflict: 'user_id' });

    if (upsertError) {
      throw upsertError;
    }

    console.log('Resumo atualizado com sucesso');

    return new Response(
      JSON.stringify({
        updated: true,
        trigger_type,
        summary_length: summaryResponse.length,
        topics_extracted: topics.length,
        conversation_count: summaryData.conversation_count
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Erro ao atualizar resumo:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

// Função auxiliar para chamar LLM
async function callLLM(prompt: string, supabase: any): Promise<string> {
  try {
    const { data: apiKeyData } = await supabase
      .from('api_keys_config')
      .select('api_key')
      .eq('servico', 'openai')
      .eq('ativo', true)
      .single();

    if (!apiKeyData) {
      throw new Error('API Key não encontrada');
    }

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKeyData.api_key}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.7,
        max_tokens: 800
      })
    });

    if (!response.ok) {
      throw new Error(`Erro na API LLM: ${response.status}`);
    }

    const data = await response.json();
    return data.choices[0].message.content;

  } catch (error) {
    console.error('Erro ao chamar LLM:', error);
    throw error;
  }
}

// Função auxiliar para extrair tópicos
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