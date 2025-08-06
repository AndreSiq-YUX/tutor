// Função para calcular métricas REAIS baseadas nos dados do banco
import { supabase } from './supabase';

interface RealModelMetrics {
  taskId: string;
  modelName: string;
  totalCorrections: number;
  todayCorrections: number;
  avgLatency: number;
  avgPrecision: number;
  errorRate: number;
  lastUsed: string;
  totalCost: number;
  todayCost: number;
}

export async function calculateRealModelMetrics(): Promise<RealModelMetrics[]> {
  try {
    console.log('📊 Calculando métricas REAIS dos modelos...');
    
    const today = new Date().toISOString().split('T')[0];
    
    // Buscar todas as correções com dados completos
    const { data: corrections, error: correctionsError } = await supabase
      .from('essay_corrections')
      .select(`
        id,
        created_at,
        modelo_usado,
        nota_c1,
        nota_c2,
        nota_c3,
        nota_c4,
        nota_c5,
        nota_final,
        tempo_processamento,
        status,
        essays!inner(id, texto)
      `);

    if (correctionsError) {
      console.error('Erro ao buscar correções:', correctionsError);
      return [];
    }

    console.log(`📋 Encontradas ${corrections?.length || 0} correções para análise`);

    if (!corrections || corrections.length === 0) {
      return [];
    }

    // Buscar configurações de modelos
    const { data: modelConfigs, error: configError } = await supabase
      .from('llm_routing_profiles')
      .select('task_id, nome_modelo, model_slug, ativo');

    if (configError) {
      console.error('Erro ao buscar configurações:', configError);
      return [];
    }

    const metrics: RealModelMetrics[] = [];

    // Calcular métricas para cada modelo configurado
    for (const config of modelConfigs || []) {
      // Filtrar correções que usaram este modelo
      const modelCorrections = corrections.filter(correction => 
        correction.modelo_usado?.includes(config.nome_modelo) ||
        correction.modelo_usado?.includes(config.model_slug) ||
        correction.modelo_usado?.includes(config.task_id)
      );

      if (modelCorrections.length === 0) {
        // Modelo configurado mas sem uso
        metrics.push({
          taskId: config.task_id,
          modelName: config.nome_modelo,
          totalCorrections: 0,
          todayCorrections: 0,
          avgLatency: 0,
          avgPrecision: 0,
          errorRate: 0,
          lastUsed: 'Nunca usado',
          totalCost: 0,
          todayCost: 0
        });
        continue;
      }

      // Calcular métricas reais
      const totalCorrections = modelCorrections.length;
      const todayCorrections = modelCorrections.filter(c => 
        c.created_at?.startsWith(today)
      ).length;

      // Calcular latência média (se disponível)
      const correctionsWithLatency = modelCorrections.filter(c => c.tempo_processamento);
      const avgLatency = correctionsWithLatency.length > 0
        ? correctionsWithLatency.reduce((sum, c) => sum + (c.tempo_processamento || 0), 0) / correctionsWithLatency.length
        : 0;

      // Calcular precisão média baseada nas notas
      const correctionsWithNotes = modelCorrections.filter(c => c.nota_final !== null);
      const avgPrecision = correctionsWithNotes.length > 0
        ? correctionsWithNotes.reduce((sum, c) => sum + (c.nota_final || 0), 0) / correctionsWithNotes.length / 10 // Converter para percentual
        : 0;

      // Calcular taxa de erro
      const failedCorrections = modelCorrections.filter(c => 
        c.status === 'erro' || c.nota_final === null || c.nota_final === 0
      ).length;
      const errorRate = totalCorrections > 0 ? (failedCorrections / totalCorrections) * 100 : 0;

      // Última utilização
      const sortedCorrections = modelCorrections.sort((a, b) => 
        new Date(b.created_at || '').getTime() - new Date(a.created_at || '').getTime()
      );
      const lastUsed = sortedCorrections[0]?.created_at 
        ? formatLastUsed(sortedCorrections[0].created_at)
        : 'Sem registro';

      // Estimar custos (será substituído por dados reais das APIs quando disponível)
      const estimatedCostPerCorrection = 0.05; // Placeholder
      const totalCost = totalCorrections * estimatedCostPerCorrection;
      const todayCost = todayCorrections * estimatedCostPerCorrection;

      metrics.push({
        taskId: config.task_id,
        modelName: config.nome_modelo,
        totalCorrections,
        todayCorrections,
        avgLatency: Math.round(avgLatency * 100) / 100,
        avgPrecision: Math.round(avgPrecision * 100) / 100,
        errorRate: Math.round(errorRate * 100) / 100,
        lastUsed,
        totalCost,
        todayCost
      });

      console.log(`✅ ${config.nome_modelo}: ${totalCorrections} correções, precisão ${avgPrecision.toFixed(1)}%`);
    }

    console.log(`📊 Métricas calculadas para ${metrics.length} modelos`);
    return metrics;

  } catch (error) {
    console.error('Erro ao calcular métricas reais:', error);
    return [];
  }
}

// Função auxiliar para formatar última utilização
function formatLastUsed(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
  
  if (diffMinutes < 1) return 'Agora';
  if (diffMinutes < 60) return `${diffMinutes} min atrás`;
  if (diffMinutes < 1440) return `${Math.floor(diffMinutes / 60)} h atrás`;
  return `${Math.floor(diffMinutes / 1440)} dias atrás`;
}

// Função para calcular métricas de sistema
export async function calculateSystemMetrics() {
  try {
    console.log('🔧 Calculando métricas do sistema...');
    
    const today = new Date().toISOString().split('T')[0];
    
    // Buscar estatísticas gerais
    const { data: corrections, error } = await supabase
      .from('essay_corrections')
      .select(`
        id,
        created_at,
        status,
        nota_final,
        tempo_processamento
      `);

    if (error || !corrections) {
      console.error('Erro ao buscar correções para métricas:', error);
      return {
        totalRequests: 0,
        requestsSuccesso: 0,
        requestsErro: 0,
        tempoMedioResposta: 0,
        qualidadeMedia: 0,
        todayRequests: 0
      };
    }

    const totalRequests = corrections.length;
    const requestsSuccesso = corrections.filter(c => 
      c.status === 'concluido' && c.nota_final !== null && c.nota_final > 0
    ).length;
    const requestsErro = corrections.filter(c => 
      c.status === 'erro' || c.nota_final === null || c.nota_final === 0
    ).length;
    const todayRequests = corrections.filter(c => 
      c.created_at?.startsWith(today)
    ).length;

    // Tempo médio de resposta
    const correctionsWithTime = corrections.filter(c => c.tempo_processamento);
    const tempoMedioResposta = correctionsWithTime.length > 0
      ? correctionsWithTime.reduce((sum, c) => sum + (c.tempo_processamento || 0), 0) / correctionsWithTime.length
      : 0;

    // Qualidade média
    const correctionsWithNotes = corrections.filter(c => c.nota_final !== null && c.nota_final > 0);
    const qualidadeMedia = correctionsWithNotes.length > 0
      ? correctionsWithNotes.reduce((sum, c) => sum + (c.nota_final || 0), 0) / correctionsWithNotes.length / 10
      : 0;

    const metrics = {
      totalRequests,
      requestsSuccesso,
      requestsErro,
      tempoMedioResposta: Math.round(tempoMedioResposta * 100) / 100,
      qualidadeMedia: Math.round(qualidadeMedia * 100) / 100,
      todayRequests
    };

    console.log('📊 Métricas do sistema:', metrics);
    return metrics;

  } catch (error) {
    console.error('Erro ao calcular métricas do sistema:', error);
    return {
      totalRequests: 0,
      requestsSuccesso: 0,
      requestsErro: 0,
      tempoMedioResposta: 0,
      qualidadeMedia: 0,
      todayRequests: 0
    };
  }
}

export default {
  calculateRealModelMetrics,
  calculateSystemMetrics
};