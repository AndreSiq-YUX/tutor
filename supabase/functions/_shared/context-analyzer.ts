// Análise inteligente de contexto multi-camada
import { ContextNeeds, IntentionResult, HolisticContext } from './types.ts';

export function analyzeContextNeeds(
  message: string, 
  history: Array<{ role: string; content: string }>, 
  intention: IntentionResult
): ContextNeeds {
  const needs: ContextNeeds = {
    essays: false,
    studyPlan: false,
    rag: false,
    profile: false
  };

  const lowerMessage = message.toLowerCase();
  const recentContext = history.slice(-5).map(h => h.content).join(' ').toLowerCase();
  const intentionType = intention.type;

  // ANÁLISE DE NECESSIDADE DE REDAÇÕES
  if (
    intentionType === 'essay_submission' ||
    /\b(redação|nota|competência|c[1-5]|melhorar|progresso|última|anterior|correção|feedback)\b/.test(lowerMessage) ||
    /\b(redação|nota|feedback|competência)\b/.test(recentContext)
  ) {
    needs.essays = true;
  }

  // ANÁLISE DE NECESSIDADE DE PLANO DE ESTUDOS
  if (
    intentionType === 'study_request' ||
    /\b(atividade|exercício|estudar|plano|próximo|o que fazer|cronograma|tarefa)\b/.test(lowerMessage) ||
    /\b(estudar|atividade|exercício)\b/.test(recentContext)
  ) {
    needs.studyPlan = true;
  }

  // ANÁLISE DE NECESSIDADE DE RAG
  if (
    intentionType === 'question' ||
    /\b(como|exemplo|explicar|definir|técnica|método|dica|ajuda|competência|c[1-5])\b/.test(lowerMessage) ||
    lowerMessage.includes('?') ||
    /\b(como|exemplo|explicar|competência)\b/.test(recentContext)
  ) {
    needs.rag = true;
  }

  // ANÁLISE DE NECESSIDADE DE PERFIL
  needs.profile = history.length === 0; // Apenas primeira mensagem

  return needs;
}

export async function buildHolisticContext(
  userId: string, 
  message: string, 
  intention: IntentionResult, 
  contextNeeds: ContextNeeds,
  supabase: any
): Promise<HolisticContext> {
  const context: HolisticContext = {
    longTermResults: [],
    essayHistory: [],
    studyPlan: null,
    studentProfile: null,
    ragResults: []
  };

  try {
    // Buscar resumo de curto prazo
    const { data: summary } = await supabase
      .from('student_chat_summary')
      .select('summary_text, last_topics')
      .eq('user_id', userId)
      .single();

    if (summary) {
      context.shortTermSummary = summary.summary_text;
    }

    // Buscar histórico de redações (apenas se necessário)
    if (contextNeeds.essays) {
      const { data: essays } = await supabase
        .from('essays')
        .select(`
          id, tema, nota_final, created_at,
          corrections(competencia_1, competencia_2, competencia_3, competencia_4, competencia_5)
        `)
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(5);

      if (essays) {
        context.essayHistory = essays;
      }
    }

    // Buscar plano de estudos (apenas se necessário)
    if (contextNeeds.studyPlan) {
      const { data: studyPlan } = await supabase
        .from('plan_activities')
        .select('*')
        .eq('user_id', userId)
        .eq('completed', false)
        .order('created_at', { ascending: false })
        .limit(10);

      if (studyPlan) {
        context.studyPlan = studyPlan;
      }
    }

    // Buscar perfil do estudante (apenas se necessário)
    if (contextNeeds.profile) {
      const { data: profile } = await supabase
        .from('users')
        .select('name, email, created_at')
        .eq('id', userId)
        .single();

      if (profile) {
        context.studentProfile = profile;
      }
    }

    // Busca semântica de longo prazo (se relevante)
    if (contextNeeds.rag && intention.type === 'question') {
      const { data: longTermResults } = await supabase
        .from('chat_message_embeddings')
        .select('message_content, created_at')
        .eq('user_id', userId)
        .eq('message_type', 'question')
        .order('created_at', { ascending: false })
        .limit(5);

      if (longTermResults) {
        context.longTermResults = longTermResults;
      }
    }

    // Busca RAG (se relevante)
    if (contextNeeds.rag) {
      console.log('🔍 Iniciando busca RAG contextual...');
      
      const ragResponse = await supabase.functions.invoke('rag-search', {
        body: {
          message: message,
          user_id: userId,
          chat_history: []
        }
      });

      console.log('📊 Resposta RAG contextual:', {
        error: ragResponse.error,
        hasData: !!ragResponse.data
      });

      if (ragResponse.data && !ragResponse.error) {
        context.ragResults = ragResponse.data.rag_context || [];
        console.log('✅ RAG Results contextuais encontrados:', context.ragResults.length);
      }
    }

  } catch (error) {
    console.error('Erro ao construir contexto holístico:', error);
  }

  return context;
}

export function buildContextualPrompt(
  basePrompt: string,
  context: HolisticContext,
  contextNeeds: ContextNeeds
): string {
  let contextualInfo = '';

  // Incluir contexto de redações se necessário
  if (contextNeeds.essays && context.essayHistory.length > 0) {
    contextualInfo += `\n[CONTEXTO - REDAÇÕES ANTERIORES]:\n${context.essayHistory.slice(0, 3).map(essay => `- ${essay.tema}: ${essay.nota_final}/1000 pontos`).join('\n')}`;
  }

  // Incluir plano de estudos se necessário
  if (contextNeeds.studyPlan && context.studyPlan && context.studyPlan.length > 0) {
    contextualInfo += `\n[CONTEXTO - ATIVIDADES PENDENTES]:\n${context.studyPlan.slice(0, 5).map((activity: any) => `- ${activity.title}`).join('\n')}`;
  }

  // Incluir contexto RAG se necessário
  if (contextNeeds.rag && context.ragResults.length > 0) {
    console.log('📚 Incluindo contexto RAG na conversa:', context.ragResults.length, 'resultados');
    contextualInfo += `\n[CONTEXTO - BASE DE CONHECIMENTO]:\n${context.ragResults.map((result: any) => {
      const content = result.content || result.text || result.chunk_text || '';
      return content.substring(0, 300) + (content.length > 300 ? '...' : '');
    }).join('\n\n')}`;
  }

  // Incluir resumo de curto prazo se disponível
  if (context.shortTermSummary) {
    contextualInfo += `\n[CONTEXTO - RESUMO DA CONVERSA]:\n${context.shortTermSummary}`;
  }

  return basePrompt + contextualInfo;
}