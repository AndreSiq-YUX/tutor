// Calculador de custos REAIS baseado em correções efetivamente realizadas
import { supabase } from './supabase';

interface RealCostData {
  totalCost: number;
  todayCost: number;
  avgCostPerCorrection: number;
  costByProvider: { [provider: string]: number };
  costByModel: { [model: string]: number };
  totalCorrections: number;
  todayCorrections: number;
  details: CorrectionCostDetail[];
}

interface CorrectionCostDetail {
  correctionId: string;
  date: string;
  modelUsed: string;
  inputTokens: number;
  outputTokens: number;
  cost: number;
  provider: string;
}

// Preços reais atualizados (Janeiro 2025)
const REAL_MODEL_PRICING = {
  // Modelos gratuitos
  'deepseek-r1-free': { input: 0.00, output: 0.00, provider: 'openrouter' },
  'deepseek/deepseek-r1': { input: 0.00, output: 0.00, provider: 'openrouter' }, // Versão free
  
  // OpenRouter (com markup)
  'gpt-4o-mini': { input: 0.20, output: 0.80, provider: 'openrouter' },
  'openai/gpt-4o-mini': { input: 0.20, output: 0.80, provider: 'openrouter' },
  'gpt-4o': { input: 3.00, output: 12.00, provider: 'openrouter' },
  'openai/gpt-4o': { input: 3.00, output: 12.00, provider: 'openrouter' },
  'claude-3-5-sonnet': { input: 3.60, output: 18.00, provider: 'openrouter' },
  'anthropic/claude-3-5-sonnet': { input: 3.60, output: 18.00, provider: 'openrouter' },
  'gemini-2.0-flash': { input: 0.075, output: 0.30, provider: 'openrouter' },
  'google/gemini-2.0-flash': { input: 0.075, output: 0.30, provider: 'openrouter' },
  
  // OpenAI Direct
  'gpt-4o-mini-direct': { input: 0.15, output: 0.60, provider: 'openai' },
  'gpt-4o-direct': { input: 2.50, output: 10.00, provider: 'openai' },
  
  // Anthropic Direct
  'claude-3-5-sonnet-direct': { input: 3.00, output: 15.00, provider: 'anthropic' }
};

// Função para identificar modelo e obter preços
function getModelPricing(modelUsed: string): { input: number, output: number, provider: string } {
  if (!modelUsed) {
    return { input: 0, output: 0, provider: 'unknown' };
  }

  const modelLower = modelUsed.toLowerCase();
  
  // Buscar correspondência exata primeiro
  for (const [key, pricing] of Object.entries(REAL_MODEL_PRICING)) {
    if (modelLower.includes(key.toLowerCase())) {
      return pricing;
    }
  }
  
  // Buscar por padrões
  if (modelLower.includes('deepseek') && (modelLower.includes('free') || modelLower.includes('r1'))) {
    return { input: 0.00, output: 0.00, provider: 'openrouter' };
  }
  
  if (modelLower.includes('gpt-4o-mini')) {
    return { input: 0.20, output: 0.80, provider: 'openrouter' };
  }
  
  if (modelLower.includes('gpt-4o')) {
    return { input: 3.00, output: 12.00, provider: 'openrouter' };
  }
  
  if (modelLower.includes('claude') && modelLower.includes('sonnet')) {
    return { input: 3.60, output: 18.00, provider: 'openrouter' };
  }
  
  if (modelLower.includes('gemini')) {
    return { input: 0.075, output: 0.30, provider: 'openrouter' };
  }
  
  // Fallback para modelo desconhecido
  console.warn(`Modelo desconhecido: ${modelUsed}, usando preços padrão`);
  return { input: 1.00, output: 4.00, provider: 'unknown' };
}

// Função para estimar tokens baseado no conteúdo real
function estimateTokensFromContent(text: string): number {
  if (!text || text.trim().length === 0) return 0;
  
  // Método mais preciso: contar palavras e aplicar ratio para português
  const words = text.trim().split(/\s+/).length;
  return Math.ceil(words * 1.3); // 1.3 tokens por palavra em português
}

// Função principal para calcular custos reais
export async function calculateRealCosts(): Promise<RealCostData> {
  try {
    console.log('💰 Calculando custos REAIS baseados em correções...');
    
    const today = new Date().toISOString().split('T')[0];
    
    // Buscar TODAS as correções com dados completos
    const { data: corrections, error } = await supabase
      .from('essay_corrections')
      .select(`
        id,
        created_at,
        modelo_usado,
        status,
        feedback_c1,
        feedback_c2,
        feedback_c3,
        feedback_c4,
        feedback_c5,
        feedback_geral,
        essays!inner(texto)
      `)
      .eq('status', 'concluido') // Apenas correções concluídas
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Erro ao buscar correções:', error);
      return getEmptyResult();
    }

    if (!corrections || corrections.length === 0) {
      console.log('⚠️ Nenhuma correção concluída encontrada');
      return getEmptyResult();
    }

    console.log(`📋 Analisando ${corrections.length} correções concluídas...`);

    const details: CorrectionCostDetail[] = [];
    let totalCost = 0;
    let todayCost = 0;
    const costByProvider: { [provider: string]: number } = {};
    const costByModel: { [model: string]: number } = {};
    let todayCorrections = 0;

    for (const correction of corrections) {
      try {
        // Verificar se a correção tem conteúdo gerado
        const feedbacks = [
          correction.feedback_c1,
          correction.feedback_c2,
          correction.feedback_c3,
          correction.feedback_c4,
          correction.feedback_c5,
          correction.feedback_geral
        ].filter(Boolean);

        if (feedbacks.length === 0) {
          console.log(`⚠️ Correção ${correction.id} sem feedback, pulando...`);
          continue;
        }

        // Calcular tokens reais
        const essayText = correction.essays?.texto || '';
        const feedbackText = feedbacks.join(' ');
        
        const inputTokens = estimateTokensFromContent(essayText + ' [PROMPT DE CORREÇÃO]');
        const outputTokens = estimateTokensFromContent(feedbackText);

        if (inputTokens === 0 && outputTokens === 0) {
          console.log(`⚠️ Correção ${correction.id} sem tokens calculáveis, pulando...`);
          continue;
        }

        // Obter preços do modelo
        const modelUsed = correction.modelo_usado || 'unknown';
        const pricing = getModelPricing(modelUsed);
        
        // Calcular custo real
        const inputCost = (inputTokens / 1000000) * pricing.input;
        const outputCost = (outputTokens / 1000000) * pricing.output;
        const correctionCost = inputCost + outputCost;

        // Acumular totais
        totalCost += correctionCost;
        
        if (correction.created_at?.startsWith(today)) {
          todayCost += correctionCost;
          todayCorrections++;
        }

        // Agrupar por provedor e modelo
        costByProvider[pricing.provider] = (costByProvider[pricing.provider] || 0) + correctionCost;
        costByModel[modelUsed] = (costByModel[modelUsed] || 0) + correctionCost;

        // Salvar detalhes
        details.push({
          correctionId: correction.id,
          date: correction.created_at || '',
          modelUsed,
          inputTokens,
          outputTokens,
          cost: correctionCost,
          provider: pricing.provider
        });

        console.log(`✅ Correção ${correction.id}: ${modelUsed} - $${correctionCost.toFixed(6)}`);

      } catch (error) {
        console.error(`Erro ao processar correção ${correction.id}:`, error);
      }
    }

    const result: RealCostData = {
      totalCost: Math.round(totalCost * 1000000) / 1000000, // 6 casas decimais
      todayCost: Math.round(todayCost * 1000000) / 1000000,
      avgCostPerCorrection: corrections.length > 0 ? Math.round((totalCost / corrections.length) * 1000000) / 1000000 : 0,
      costByProvider,
      costByModel,
      totalCorrections: corrections.length,
      todayCorrections,
      details
    };

    console.log('💰 RESULTADO FINAL:');
    console.log(`   Total: $${result.totalCost.toFixed(6)} (R$ ${(result.totalCost * 6.0).toFixed(4)})`);
    console.log(`   Hoje: $${result.todayCost.toFixed(6)} (R$ ${(result.todayCost * 6.0).toFixed(4)})`);
    console.log(`   Média: $${result.avgCostPerCorrection.toFixed(6)} por correção`);
    console.log(`   Correções: ${result.totalCorrections} total, ${result.todayCorrections} hoje`);

    return result;

  } catch (error) {
    console.error('Erro ao calcular custos reais:', error);
    return getEmptyResult();
  }
}

// Função para retornar resultado vazio
function getEmptyResult(): RealCostData {
  return {
    totalCost: 0,
    todayCost: 0,
    avgCostPerCorrection: 0,
    costByProvider: {},
    costByModel: {},
    totalCorrections: 0,
    todayCorrections: 0,
    details: []
  };
}

// Função para obter custos com cache
export async function getRealCostsWithCache(): Promise<RealCostData> {
  try {
    // Verificar se há cache recente (última hora)
    const cacheKey = 'real_costs_cache';
    const cacheExpiry = 60 * 60 * 1000; // 1 hora
    
    const cachedData = localStorage.getItem(cacheKey);
    const cacheTime = localStorage.getItem(`${cacheKey}_time`);
    
    if (cachedData && cacheTime) {
      const age = Date.now() - parseInt(cacheTime);
      if (age < cacheExpiry) {
        console.log('📊 Usando cache de custos (válido por mais ' + Math.round((cacheExpiry - age) / 60000) + ' min)');
        return JSON.parse(cachedData);
      }
    }

    // Cache expirado ou inexistente, calcular novamente
    console.log('🔄 Cache expirado, recalculando custos...');
    const freshData = await calculateRealCosts();
    
    // Salvar no cache
    localStorage.setItem(cacheKey, JSON.stringify(freshData));
    localStorage.setItem(`${cacheKey}_time`, Date.now().toString());
    
    return freshData;

  } catch (error) {
    console.error('Erro ao obter custos com cache:', error);
    return getEmptyResult();
  }
}

// Função para forçar recálculo (limpar cache)
export function clearCostCache(): void {
  localStorage.removeItem('real_costs_cache');
  localStorage.removeItem('real_costs_cache_time');
  console.log('🗑️ Cache de custos limpo');
}

export default {
  calculateRealCosts,
  getRealCostsWithCache,
  clearCostCache
};