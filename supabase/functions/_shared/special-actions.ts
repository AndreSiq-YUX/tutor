// Sistema de ações especiais e botões dinâmicos
import { EssayDetectionResult } from './types.ts';

export interface SpecialAction {
  type: string;
  label: string;
  description: string;
  data: any;
}

export function generateEssayActions(essayText: string, detection: EssayDetectionResult): SpecialAction[] {
  const actions: SpecialAction[] = [];

  // Ação para correção completa
  actions.push({
    type: 'redirect_to_essay_page',
    label: '📝 Correção Completa',
    description: 'Enviar para correção detalhada com todas as competências',
    data: { 
      essay_text: essayText,
      word_count: detection.wordCount,
      confidence: detection.confidence
    }
  });

  // Ação para análise rápida
  actions.push({
    type: 'quick_analysis',
    label: '⚡ Análise Rápida',
    description: 'Receber feedback imediato aqui no chat',
    data: { 
      essay_text: essayText,
      word_count: detection.wordCount
    }
  });

  return actions;
}

export function generateStudyActions(context: any): SpecialAction[] {
  const actions: SpecialAction[] = [];

  // Se há redações com notas baixas, sugerir atividades específicas
  if (context.essayHistory && context.essayHistory.length > 0) {
    const lastEssay = context.essayHistory[0];
    if (lastEssay.nota_final < 800) {
      actions.push({
        type: 'suggest_study_activity',
        label: '📚 Atividade Personalizada',
        description: 'Criar atividade baseada na sua última redação',
        data: {
          based_on_essay: lastEssay.id,
          focus_competencies: getWeakCompetencies(lastEssay)
        }
      });
    }
  }

  // Ação para plano de estudos
  actions.push({
    type: 'create_study_plan',
    label: '📅 Plano de Estudos',
    description: 'Criar cronograma personalizado',
    data: {
      duration: '1_week',
      focus: 'general'
    }
  });

  return actions;
}

export function generateContextualActions(
  message: string,
  intention: any,
  context: any
): SpecialAction[] {
  const actions: SpecialAction[] = [];

  // Ações baseadas na intenção
  switch (intention.type) {
    case 'question':
      if (message.toLowerCase().includes('exemplo')) {
        actions.push({
          type: 'search_examples',
          label: '🔍 Buscar Exemplos',
          description: 'Encontrar exemplos relacionados à sua pergunta',
          data: { query: message }
        });
      }
      break;

    case 'study_request':
      actions.push(...generateStudyActions(context));
      break;
  }

  // Ações baseadas no contexto
  if (context.essayHistory && context.essayHistory.length > 0) {
    const recentEssays = context.essayHistory.slice(0, 3);
    const avgScore = recentEssays.reduce((sum: number, essay: any) => sum + essay.nota_final, 0) / recentEssays.length;
    
    if (avgScore < 700) {
      actions.push({
        type: 'improvement_plan',
        label: '🎯 Plano de Melhoria',
        description: 'Estratégia personalizada para aumentar sua nota',
        data: {
          current_average: avgScore,
          recent_essays: recentEssays.length
        }
      });
    }
  }

  return actions;
}

function getWeakCompetencies(essay: any): string[] {
  const competencies = [];
  const corrections = essay.corrections?.[0];
  
  if (!corrections) return [];

  if (corrections.competencia_1 < 160) competencies.push('C1');
  if (corrections.competencia_2 < 160) competencies.push('C2');
  if (corrections.competencia_3 < 160) competencies.push('C3');
  if (corrections.competencia_4 < 160) competencies.push('C4');
  if (corrections.competencia_5 < 160) competencies.push('C5');

  return competencies;
}

export function generateSuggestedActions(
  context: any,
  intention: any
): string[] {
  const suggestions: string[] = [];

  // Sugestões baseadas no histórico
  if (context.essayHistory && context.essayHistory.length > 0) {
    const lastEssay = context.essayHistory[0];
    if (lastEssay.nota_final < 800) {
      suggestions.push('Que tal praticarmos a competência que mais precisa de atenção?');
    }
    
    if (context.essayHistory.length >= 3) {
      suggestions.push('Posso analisar sua evolução nas últimas redações');
    }
  }

  // Sugestões baseadas na intenção
  if (intention.type === 'question') {
    suggestions.push('Posso buscar exemplos práticos para ilustrar melhor');
  }

  // Sugestões baseadas no plano de estudos
  if (context.studyPlan && context.studyPlan.length > 0) {
    const pendingActivities = context.studyPlan.filter((activity: any) => !activity.completed);
    if (pendingActivities.length > 0) {
      suggestions.push(`Você tem ${pendingActivities.length} atividades pendentes no seu plano`);
    }
  }

  return suggestions;
}