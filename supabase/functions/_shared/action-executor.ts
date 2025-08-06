// Sistema de execução de ações avançadas (Function Calling)
import { IntentionResult, HolisticContext } from './types.ts';

export interface ActionResult {
  type: string;
  description: string;
  data: any;
  success: boolean;
}

export async function executeTutorActions(
  message: string,
  intention: IntentionResult,
  context: HolisticContext,
  userId: string,
  sessionId: string,
  supabase: any
): Promise<{
  actions: ActionResult[];
  suggestions: string[];
  specialActions: any[];
}> {
  const actions: ActionResult[] = [];
  const suggestions: string[] = [];
  const specialActions: any[] = [];

  try {
    console.log('🎬 Executando ações do tutor...');

    // Ação 1: Adicionar atividade de estudo (baseado no contexto)
    if (shouldAddStudyActivity(intention, context)) {
      const activityResult = await addStudyActivity(userId, context, supabase);
      if (activityResult.success) {
        actions.push({
          type: 'add_study_activity',
          description: `Atividade adicionada: ${activityResult.activity.title}`,
          data: activityResult.activity,
          success: true
        });
      }
    }

    // Ação 2: Buscar exemplos de redação
    if (intention.type === 'question' && message.toLowerCase().includes('exemplo')) {
      const examplesResult = await searchEssayExamples(message, supabase);
      if (examplesResult.length > 0) {
        actions.push({
          type: 'search_essay_examples',
          description: `${examplesResult.length} exemplos encontrados`,
          data: examplesResult,
          success: true
        });
      }
    }

    // Ação 3: Sugerir correção de competência específica
    if (context.essayHistory.length > 0) {
      const competencyAction = await suggestCompetencyImprovement(context.essayHistory, userId, supabase);
      if (competencyAction.success) {
        actions.push(competencyAction);
      }
    }

    // Ação 4: Criar plano de estudos personalizado
    if (intention.type === 'study_request') {
      const studyPlanResult = await createPersonalizedStudyPlan(userId, context, supabase);
      if (studyPlanResult.success) {
        actions.push(studyPlanResult);
      }
    }

    // Gerar sugestões proativas
    suggestions.push(...generateProactiveSuggestions(context, intention));

    // Log das ações executadas
    for (const action of actions) {
      await logTutorAction(userId, sessionId, action, supabase);
    }

    console.log('✅ Ações do tutor executadas:', actions.length);

  } catch (error) {
    console.error('❌ Erro ao executar ações do tutor:', error);
  }

  return { actions, suggestions, specialActions };
}

// Função para determinar se deve adicionar atividade de estudo
function shouldAddStudyActivity(intention: IntentionResult, context: HolisticContext): boolean {
  // Adicionar atividade se:
  if (intention.type === 'study_request') return true;
  
  // Se há redações com notas baixas
  if (context.essayHistory.length > 0) {
    const lastEssay = context.essayHistory[0];
    if (lastEssay.nota_final < 700) return true;
  }
  
  // Se não há atividades pendentes
  if (!context.studyPlan || context.studyPlan.length === 0) return true;
  
  return false;
}

// Função para adicionar atividade de estudo
async function addStudyActivity(userId: string, context: HolisticContext, supabase: any) {
  try {
    // Determinar tipo de atividade baseado no contexto
    let activityType = 'geral';
    let focusArea = 'Redação ENEM';
    
    if (context.essayHistory.length > 0) {
      const lastEssay = context.essayHistory[0];
      const corrections = lastEssay.corrections?.[0];
      
      if (corrections) {
        // Encontrar competência mais fraca
        const competencies = [
          { name: 'C1', score: corrections.competencia_1 },
          { name: 'C2', score: corrections.competencia_2 },
          { name: 'C3', score: corrections.competencia_3 },
          { name: 'C4', score: corrections.competencia_4 },
          { name: 'C5', score: corrections.competencia_5 }
        ];
        
        const weakest = competencies.reduce((min, comp) => comp.score < min.score ? comp : min);
        activityType = `competencia_${weakest.name.toLowerCase()}`;
        focusArea = `Competência ${weakest.name}`;
      }
    }

    const activity = {
      user_id: userId,
      title: `Praticar ${focusArea}`,
      description: `Atividade personalizada para melhorar sua performance em ${focusArea}`,
      type: activityType,
      difficulty: 'medium',
      estimated_time: 30,
      completed: false,
      created_at: new Date().toISOString()
    };

    const { data, error } = await supabase
      .from('plan_activities')
      .insert(activity)
      .select()
      .single();

    if (error) throw error;

    return {
      success: true,
      activity: data
    };

  } catch (error) {
    console.error('Erro ao adicionar atividade:', error);
    return { success: false, error: error.message };
  }
}

// Função para buscar exemplos de redação
async function searchEssayExamples(query: string, supabase: any) {
  try {
    const response = await supabase.functions.invoke('rag-search', {
      body: {
        message: query,
        user_id: 'system',
        chat_history: [],
        content_type: 'exemplo'
      }
    });

    if (response.data && !response.error) {
      return response.data.results || [];
    }

    return [];
  } catch (error) {
    console.error('Erro ao buscar exemplos:', error);
    return [];
  }
}

// Função para sugerir melhoria de competência
async function suggestCompetencyImprovement(essayHistory: any[], userId: string, supabase: any) {
  try {
    if (essayHistory.length === 0) {
      return { success: false };
    }

    const lastEssay = essayHistory[0];
    const corrections = lastEssay.corrections?.[0];
    
    if (!corrections) {
      return { success: false };
    }

    // Identificar competência mais fraca
    const competencies = [
      { name: 'C1', score: corrections.competencia_1, label: 'Norma Culta' },
      { name: 'C2', score: corrections.competencia_2, label: 'Compreensão do Tema' },
      { name: 'C3', score: corrections.competencia_3, label: 'Repertório Sociocultural' },
      { name: 'C4', score: corrections.competencia_4, label: 'Coesão e Coerência' },
      { name: 'C5', score: corrections.competencia_5, label: 'Proposta de Intervenção' }
    ];

    const weakest = competencies.reduce((min, comp) => comp.score < min.score ? comp : min);

    if (weakest.score < 160) { // Nota baixa
      return {
        type: 'suggest_competency_improvement',
        description: `Sugestão de melhoria para ${weakest.label}`,
        data: {
          competency: weakest.name,
          current_score: weakest.score,
          label: weakest.label,
          improvement_needed: 200 - weakest.score
        },
        success: true
      };
    }

    return { success: false };

  } catch (error) {
    console.error('Erro ao sugerir melhoria de competência:', error);
    return { success: false };
  }
}

// Função para criar plano de estudos personalizado
async function createPersonalizedStudyPlan(userId: string, context: HolisticContext, supabase: any) {
  try {
    const activities = [];
    
    // Baseado no histórico de redações
    if (context.essayHistory.length > 0) {
      const lastEssay = context.essayHistory[0];
      const corrections = lastEssay.corrections?.[0];
      
      if (corrections) {
        // Criar atividades para competências fracas
        const competencies = [
          { name: 'C1', score: corrections.competencia_1, activities: ['Exercícios de gramática', 'Revisão ortográfica'] },
          { name: 'C2', score: corrections.competencia_2, activities: ['Análise de temas', 'Interpretação de textos'] },
          { name: 'C3', score: corrections.competencia_3, activities: ['Leitura de repertório', 'Pesquisa de dados'] },
          { name: 'C4', score: corrections.competencia_4, activities: ['Prática de conectivos', 'Estruturação textual'] },
          { name: 'C5', score: corrections.competencia_5, activities: ['Elaboração de propostas', 'Análise de intervenções'] }
        ];

        for (const comp of competencies) {
          if (comp.score < 160) {
            activities.push(...comp.activities.map(activity => ({
              user_id: userId,
              title: activity,
              description: `Atividade para melhorar ${comp.name}`,
              type: `competencia_${comp.name.toLowerCase()}`,
              difficulty: 'medium',
              estimated_time: 25,
              completed: false,
              created_at: new Date().toISOString()
            })));
          }
        }
      }
    }

    if (activities.length > 0) {
      const { data, error } = await supabase
        .from('plan_activities')
        .insert(activities)
        .select();

      if (error) throw error;

      return {
        type: 'create_study_plan',
        description: `Plano de estudos criado com ${activities.length} atividades`,
        data: { activities: data },
        success: true
      };
    }

    return { success: false };

  } catch (error) {
    console.error('Erro ao criar plano de estudos:', error);
    return { success: false };
  }
}

// Função para gerar sugestões proativas
function generateProactiveSuggestions(context: HolisticContext, intention: IntentionResult): string[] {
  const suggestions: string[] = [];

  // Sugestões baseadas no histórico de redações
  if (context.essayHistory.length > 0) {
    const lastEssay = context.essayHistory[0];
    if (lastEssay.nota_final < 800) {
      suggestions.push('Que tal praticarmos a competência que mais precisa de atenção?');
    }
    
    if (context.essayHistory.length >= 3) {
      suggestions.push('Posso analisar sua evolução nas últimas redações');
    }
  }

  // Sugestões baseadas no plano de estudos
  if (context.studyPlan && context.studyPlan.length > 0) {
    const pendingActivities = context.studyPlan.filter((activity: any) => !activity.completed);
    if (pendingActivities.length > 0) {
      suggestions.push(`Você tem ${pendingActivities.length} atividades pendentes no seu plano`);
    }
  }

  // Sugestões baseadas na intenção
  if (intention.type === 'question') {
    suggestions.push('Posso buscar exemplos práticos para ilustrar melhor');
  }

  return suggestions;
}

// Função para registrar ações do tutor
async function logTutorAction(userId: string, sessionId: string, action: ActionResult, supabase: any) {
  try {
    await supabase
      .from('tutor_actions_log')
      .insert({
        user_id: userId,
        session_id: sessionId,
        action_type: action.type,
        action_data: action.data,
        success: action.success,
        created_at: new Date().toISOString()
      });
  } catch (error) {
    console.error('Erro ao registrar ação do tutor:', error);
  }
}