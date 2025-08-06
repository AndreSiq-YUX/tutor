// Sistema centralizado de cálculo de custos
import { supabase } from './supabase';
import { getRealBillingWithCache } from './real-api-billing-integration';
import { getRealCostsWithCache } from './real-cost-calculator';

// Preços reais das APIs (atualizados em Janeiro 2025)
export const API_PRICING = {
  // OpenAI Direct
  'openai': {
    'gpt-4o': { input: 2.50, output: 10.00 },
    'gpt-4o-mini': { input: 0.15, output: 0.60 },
    'gpt-4-turbo': { input: 10.00, output: 30.00 },
    'gpt-4': { input: 30.00, output: 60.00 },
    'o1-preview': { input: 15.00, output: 60.00 },
    'o1-mini': { input: 3.00, output: 12.00 },
    'o3-mini': { input: 1.00, output: 4.00 },
    'chatgpt-4o-latest': { input: 5.00, output: 15.00 }
  },
  
  // OpenRouter (com markup)
  'openrouter': {
    'gpt-4o': { input: 3.00, output: 12.00 },
    'gpt-4o-mini': { input: 0.20, output: 0.80 },
    'gpt-4-turbo': { input: 12.00, output: 36.00 },
    'claude-3-5-sonnet': { input: 3.60, output: 18.00 },
    'claude-3-haiku': { input: 0.30, output: 1.50 },
    'deepseek-r1': { input: 0.00, output: 0.00 }, // Versão free
    'deepseek-chat': { input: 0.14, output: 0.28 },
    'gemini-2.0-flash': { input: 0.075, output: 0.30 },
    'gemini-1.5-pro': { input: 1.25, output: 5.00 },
    'qwen-2.5-72b': { input: 0.40, output: 0.40 },
    'qwen-2.5-coder-32b': { input: 0.30, output: 0.30 }
  },
  
  // Anthropic Direct
  'anthropic': {
    'claude-3-5-sonnet': { input: 3.00, output: 15.00 },
    'claude-3-haiku': { input: 0.25, output: 1.25 },
    'claude-3-opus': { input: 15.00, output: 75.00 }
  },
  
  // Perplexity
  'perplexity': {
    'llama-3.1-sonar-small': { input: 0.20, output: 0.20 },
    'llama-3.1-sonar-large': { input: 1.00, output: 1.00 },
    'llama-3.1-sonar-huge': { input: 5.00, output: 5.00 }
  }
};

// Interface para dados de custo
export interface CostBreakdown {
  modelName: string;
  provider: string;
  inputTokens: number;
  outputTokens: number;
  inputCost: number;
  outputCost: number;
  totalCost: number;
  pricePerInputToken: number;
  pricePerOutputToken: number;
}

// Interface para configuração de modelo
export interface ModelConfig {
  task_id: string;
  nome_modelo: string;
  model_slug: string;
  provider: string;
  api_endpoint: string;
  ativo: boolean;
}

// Função para normalizar nome do modelo
const normalizeModelName = (modelName: string): string => {
  return modelName
    .toLowerCase()
    .replace(/[^a-z0-9.-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
};

// Função para detectar provedor baseado no endpoint
const detectProvider = (apiEndpoint: string): string => {
  if (!apiEndpoint) return 'openrouter';
  
  const endpoint = apiEndpoint.toLowerCase();
  
  // OpenAI endpoints
  if (endpoint.includes('api.openai.com') || endpoint.includes('openai.com/v1')) {
    return 'openai';
  }
  
  // OpenRouter endpoints
  if (endpoint.includes('openrouter.ai') || endpoint.includes('openrouter.com')) {
    return 'openrouter';
  }
  
  // Anthropic endpoints
  if (endpoint.includes('api.anthropic.com') || endpoint.includes('anthropic.com/v1')) {
    return 'anthropic';
  }
  
  // Perplexity endpoints
  if (endpoint.includes('api.perplexity.ai') || endpoint.includes('perplexity.ai')) {
    return 'perplexity';
  }
  
  // Outros endpoints conhecidos
  if (endpoint.includes('together.ai') || endpoint.includes('togetherai.com')) {
    return 'openrouter'; // Together AI usa preços similares ao OpenRouter
  }
  
  if (endpoint.includes('replicate.com')) {
    return 'openrouter'; // Replicate usa preços similares
  }
  
  // Fallback para OpenRouter (mais comum no sistema)
  return 'openrouter';
};

// Mapeamento explícito de modelos para melhor correspondência
const MODEL_ALIASES: { [key: string]: string } = {
  // OpenAI models
  'gpt-4o': 'gpt-4o',
  'gpt-4o-mini': 'gpt-4o-mini',
  'gpt-4-turbo': 'gpt-4-turbo',
  'gpt-4': 'gpt-4',
  'o1-preview': 'o1-preview',
  'o1-mini': 'o1-mini',
  'o3-mini': 'o3-mini',
  'chatgpt-4o-latest': 'chatgpt-4o-latest',
  
  // Claude models
  'claude-3-5-sonnet': 'claude-3-5-sonnet',
  'claude-3-haiku': 'claude-3-haiku',
  'claude-3-opus': 'claude-3-opus',
  'claude-3.5-sonnet': 'claude-3-5-sonnet',
  'claude-3-5-sonnet-20241022': 'claude-3-5-sonnet',
  
  // DeepSeek models
  'deepseek-r1': 'deepseek-r1',
  'deepseek-chat': 'deepseek-chat',
  'deepseek/deepseek-r1': 'deepseek-r1',
  'deepseek/deepseek-chat': 'deepseek-chat',
  
  // Gemini models
  'gemini-2.0-flash': 'gemini-2.0-flash',
  'gemini-1.5-pro': 'gemini-1.5-pro',
  'google/gemini-2.0-flash-exp': 'gemini-2.0-flash',
  
  // Qwen models
  'qwen-2.5-72b': 'qwen-2.5-72b',
  'qwen-2.5-coder-32b': 'qwen-2.5-coder-32b',
  
  // OpenRouter prefixed models
  'openai/gpt-4o': 'gpt-4o',
  'openai/gpt-4o-mini': 'gpt-4o-mini',
  'anthropic/claude-3-5-sonnet': 'claude-3-5-sonnet',
  'anthropic/claude-3-haiku': 'claude-3-haiku'
};

// Função para encontrar preço do modelo
const findModelPricing = (provider: string, modelSlug: string): { input: number, output: number } => {
  const providerPricing = API_PRICING[provider as keyof typeof API_PRICING];
  if (!providerPricing) return API_PRICING.openrouter['gpt-4o-mini'];
  
  const normalizedSlug = normalizeModelName(modelSlug);
  
  // 1. Buscar no mapeamento de aliases primeiro
  const aliasKey = MODEL_ALIASES[modelSlug] || MODEL_ALIASES[normalizedSlug];
  if (aliasKey && providerPricing[aliasKey]) {
    return providerPricing[aliasKey];
  }
  
  // 2. Buscar correspondência exata
  for (const [model, pricing] of Object.entries(providerPricing)) {
    if (normalizeModelName(model) === normalizedSlug) {
      return pricing;
    }
  }
  
  // 3. Buscar correspondência parcial
  for (const [model, pricing] of Object.entries(providerPricing)) {
    const normalizedModel = normalizeModelName(model);
    if (normalizedSlug.includes(normalizedModel) || normalizedModel.includes(normalizedSlug)) {
      return pricing;
    }
  }
  
  // 4. Fallback inteligente baseado no tipo de modelo
  const fallbacks = [
    { patterns: ['gpt-4o-mini', '4o-mini'], key: 'gpt-4o-mini' },
    { patterns: ['gpt-4o', '4o'], key: 'gpt-4o' },
    { patterns: ['claude-3-5', 'sonnet'], key: 'claude-3-5-sonnet' },
    { patterns: ['claude-3-haiku', 'haiku'], key: 'claude-3-haiku' },
    { patterns: ['deepseek-r1', 'deepseek'], key: 'deepseek-r1' },
    { patterns: ['gemini-2.0', 'gemini'], key: 'gemini-2.0-flash' },
    { patterns: ['o1-preview', 'o1'], key: 'o1-preview' },
    { patterns: ['o3-mini', 'o3'], key: 'o3-mini' }
  ];
  
  for (const fallback of fallbacks) {
    if (fallback.patterns.some(pattern => normalizedSlug.includes(pattern))) {
      if (providerPricing[fallback.key]) {
        return providerPricing[fallback.key];
      }
      // Tentar em outros provedores
      for (const [otherProvider, otherPricing] of Object.entries(API_PRICING)) {
        if (otherPricing[fallback.key]) {
          return otherPricing[fallback.key];
        }
      }
    }
  }
  
  // 5. Fallback final - modelo mais barato disponível
  return API_PRICING.openrouter['gpt-4o-mini'];
};

// Função para estimar tokens baseado no texto
export const estimateTokens = (text: string): number => {
  if (!text || text.trim().length === 0) return 0;
  
  // Estimativa mais precisa para português brasileiro
  // Baseada em análise de textos reais do ENEM
  const cleanText = text.trim();
  
  // Contagem de palavras (mais precisa que caracteres)
  const wordCount = cleanText.split(/\s+/).length;
  
  // Ratio ajustado: ~1.3 tokens por palavra em português
  // Considera pontuação, acentos e estrutura da língua
  const estimatedTokens = Math.ceil(wordCount * 1.3);
  
  // Fallback baseado em caracteres se contagem de palavras falhar
  if (estimatedTokens === 0 || isNaN(estimatedTokens)) {
    return Math.ceil(cleanText.length / 3.2); // Ratio ajustado para português
  }
  
  return estimatedTokens;
};

// Função principal para calcular custo
export const calculateModelCost = (
  modelName: string,
  modelSlug: string,
  provider: string,
  inputTokens: number,
  outputTokens: number
): CostBreakdown => {
  const pricing = findModelPricing(provider, modelSlug);
  
  const inputCost = (inputTokens / 1000000) * pricing.input;
  const outputCost = (outputTokens / 1000000) * pricing.output;
  const totalCost = inputCost + outputCost;
  
  return {
    modelName,
    provider,
    inputTokens,
    outputTokens,
    inputCost: Math.round(inputCost * 10000) / 10000,
    outputCost: Math.round(outputCost * 10000) / 10000,
    totalCost: Math.round(totalCost * 10000) / 10000,
    pricePerInputToken: pricing.input / 1000000,
    pricePerOutputToken: pricing.output / 1000000
  };
};

// Função para calcular custo de uma correção completa
export const calculateCorrectionCost = async (correctionId: string): Promise<{
  totalCost: number;
  breakdown: CostBreakdown[];
  competencias: { [key: string]: CostBreakdown };
}> => {
  try {
    // Buscar dados da correção com LEFT JOIN para evitar falhas
    const { data: correction, error: correctionError } = await supabase
      .from('essay_corrections')
      .select(`
        *,
        essays(texto, tema)
      `)
      .eq('id', correctionId)
      .single();

    if (correctionError || !correction) {
      throw new Error('Correção não encontrada');
    }

    // Buscar configurações dos modelos usados
    const { data: modelConfigs, error: configError } = await supabase
      .from('llm_routing_profiles')
      .select(`
        task_id,
        nome_modelo,
        model_slug,
        api_keys_config!inner(servico, api_endpoint)
      `)
      .eq('ativo', true);

    if (configError) {
      throw new Error('Erro ao buscar configurações de modelos');
    }

    // Usar texto da redação ou fallback realista
    const essayText = correction.essays?.texto || 'Texto de redação não disponível. Estimativa baseada em redação típica de 500 palavras sobre tema do ENEM.';
    const promptText = 'Analise esta redação do ENEM seguindo os critérios das competências. Forneça feedback detalhado e nota de 0 a 200 pontos.';
    const inputTokensPerCall = estimateTokens(essayText + promptText);
    
    const breakdown: CostBreakdown[] = [];
    const competencias: { [key: string]: CostBreakdown } = {};
    
    // Calcular custo para cada competência
    const competenciasTasks = [
      { comp: 'C1', task: 'correcao_c1', feedback: correction.feedback_c1 },
      { comp: 'C2', task: 'correcao_c2_c3', feedback: correction.feedback_c2 },
      { comp: 'C3', task: 'correcao_c2_c3', feedback: correction.feedback_c3 },
      { comp: 'C4', task: 'correcao_c4', feedback: correction.feedback_c4 },
      { comp: 'C5', task: 'correcao_c5', feedback: correction.feedback_c5 },
      { comp: 'Síntese', task: 'sintese_final', feedback: correction.feedback_geral }
    ];

    for (const { comp, task, feedback } of competenciasTasks) {
      const modelConfig = modelConfigs?.find(c => c.task_id === task);
      
      if (modelConfig && feedback) {
        const provider = detectProvider(modelConfig.api_keys_config.api_endpoint);
        const outputTokens = estimateTokens(feedback);
        
        const cost = calculateModelCost(
          modelConfig.nome_modelo,
          modelConfig.model_slug,
          provider,
          inputTokensPerCall,
          outputTokens
        );
        
        breakdown.push(cost);
        competencias[comp] = cost;
      }
    }

    const totalCost = breakdown.reduce((sum, cost) => sum + cost.totalCost, 0);

    return {
      totalCost: Math.round(totalCost * 10000) / 10000,
      breakdown,
      competencias
    };

  } catch (error) {
    console.error('Erro ao calcular custo da correção:', error);
    throw error;
  }
};

// Função para buscar todos os modelos configurados com custos
export const getAllModelsWithCosts = async (): Promise<{
  models: Array<ModelConfig & {
    pricing: { input: number, output: number };
    estimatedCostPerCorrection: number;
    usage: {
      totalCorrections: number;
      totalCost: number;
      avgCostPerCorrection: number;
    };
  }>;
}> => {
  try {
    console.log('🔍 getAllModelsWithCosts: Iniciando busca...');
    
    // Buscar configurações dos modelos sem JOIN para evitar problemas de permissão
    const { data: modelConfigs, error: configError } = await supabase
      .from('llm_routing_profiles')
      .select(`
        task_id,
        nome_modelo,
        model_slug,
        ativo,
        api_key_id
      `);

    console.log('🔍 Configurações encontradas:', modelConfigs?.length || 0);
    
    if (configError) {
      console.error('Erro ao buscar configurações:', configError);
      // Retornar array vazio em caso de erro - não inventar dados
      return { models: [] };
    }

    if (!modelConfigs || modelConfigs.length === 0) {
      console.warn('⚠️ Nenhuma configuração de modelo encontrada');
      return { models: [] };
    }

    // Buscar correções para calcular uso real
    const { data: corrections, error: correctionsError } = await supabase
      .from('essay_corrections')
      .select('modelo_usado, created_at');

    if (correctionsError) {
      console.warn('Erro ao buscar correções:', correctionsError);
    }

    // Buscar API keys separadamente se necessário
    const { data: apiKeys } = await supabase
      .from('api_keys_config')
      .select('id, servico, api_endpoint')
      .eq('ativo', true);

    const models = modelConfigs.map(config => {
      // Encontrar API key correspondente
      const apiKey = apiKeys?.find(key => key.id === config.api_key_id);
      
      // Detectar provedor
      const provider = apiKey?.api_endpoint 
        ? detectProvider(apiKey.api_endpoint)
        : (apiKey?.servico || 'openrouter');
      
      const pricing = findModelPricing(provider, config.model_slug);
      
      // Calcular uso real baseado em correções
      const modelCorrections = corrections?.filter(c => 
        c.modelo_usado?.includes(config.nome_modelo) ||
        c.modelo_usado?.includes(config.model_slug) ||
        c.modelo_usado?.includes(config.task_id)
      ) || [];

      // Estimar custo médio por correção (baseado em redação típica)
      const avgInputTokens = 2000; // ~500 palavras de redação + prompt
      const avgOutputTokens = 1500; // ~400 palavras de feedback
      const estimatedCostPerCorrection = calculateModelCost(
        config.nome_modelo,
        config.model_slug,
        provider,
        avgInputTokens,
        avgOutputTokens
      ).totalCost;

      return {
        task_id: config.task_id,
        nome_modelo: config.nome_modelo,
        model_slug: config.model_slug,
        provider,
        api_endpoint: apiKey?.api_endpoint || 'https://openrouter.ai/api/v1/chat/completions',
        ativo: config.ativo,
        pricing,
        estimatedCostPerCorrection,
        usage: {
          totalCorrections: modelCorrections.length,
          totalCost: modelCorrections.length * estimatedCostPerCorrection,
          avgCostPerCorrection: estimatedCostPerCorrection
        }
      };
    });

    console.log('✅ getAllModelsWithCosts: Retornando', models.length, 'modelos');
    return { models };

  } catch (error) {
    console.error('❌ Erro ao buscar modelos com custos:', error);
    return { models: [] };
  }
};

// Função para calcular métricas de custo consolidadas (otimizada)
export const calculateCostMetrics = async (): Promise<{
  totalCost: number;
  todayCost: number;
  avgCostPerCorrection: number;
  costByProvider: { [provider: string]: number };
  costByModel: { [model: string]: number };
  totalCorrections: number;
  todayCorrections: number;
}> => {
  try {
    console.log('💰 calculateCostMetrics: Iniciando cálculo...');
    
    // PRIMEIRO: Calcular custos REAIS baseados nas correções efetivamente realizadas
    try {
      console.log('📊 Calculando custos reais baseados em correções...');
      const realCosts = await getRealCostsWithCache();
      
      if (realCosts.totalCorrections > 0) {
        console.log(`✅ Encontradas ${realCosts.totalCorrections} correções com custos calculados`);
        console.log('💰 Custos reais calculados:', {
          totalCost: realCosts.totalCost.toFixed(6),
          todayCost: realCosts.todayCost.toFixed(6),
          avgCost: realCosts.avgCostPerCorrection.toFixed(6),
          providers: Object.keys(realCosts.costByProvider).length,
          models: Object.keys(realCosts.costByModel).length
        });
        
        return {
          totalCost: realCosts.totalCost,
          todayCost: realCosts.todayCost,
          avgCostPerCorrection: realCosts.avgCostPerCorrection,
          costByProvider: realCosts.costByProvider,
          costByModel: realCosts.costByModel,
          totalCorrections: realCosts.totalCorrections,
          todayCorrections: realCosts.todayCorrections
        };
      } else {
        console.log('⚠️ Nenhuma correção encontrada para calcular custos');
      }
    } catch (error) {
      console.warn('❌ Erro ao calcular custos reais:', error);
    }
    
    // SEGUNDO: Tentar buscar custos das APIs externas (fallback)
    try {
      console.log('📡 Tentando buscar custos das APIs externas como fallback...');
      const realBilling = await getRealBillingWithCache();
      
      if (realBilling.usage.length > 0) {
        console.log(`✅ Encontrados ${realBilling.usage.length} registros de uso das APIs`);
        
        return {
          totalCost: realBilling.totalCost,
          todayCost: realBilling.todayCost,
          avgCostPerCorrection: realBilling.usage.length > 0 ? realBilling.totalCost / realBilling.usage.length : 0,
          costByProvider: realBilling.costByProvider,
          costByModel: realBilling.costByModel,
          totalCorrections: realBilling.usage.length,
          todayCorrections: realBilling.usage.filter(u => u.timestamp.startsWith(new Date().toISOString().split('T')[0])).length
        };
      }
    } catch (error) {
      console.warn('❌ Erro ao buscar custos das APIs:', error);
    }
    
    // FALLBACK: Calcular baseado em correções se não há dados reais das APIs
    const today = new Date().toISOString().split('T')[0];
    
    // Buscar correções com dados essenciais
    const { data: corrections, error } = await supabase
      .from('essay_corrections')
      .select(`
        id,
        created_at,
        modelo_usado,
        feedback_c1,
        feedback_c2,
        feedback_c3,
        feedback_c4,
        feedback_c5,
        feedback_geral,
        essays(texto)
      `);

    console.log('💰 Correções encontradas:', corrections?.length || 0);

    if (error) {
      console.warn('Erro ao buscar correções:', error);
      return {
        totalCost: 0,
        todayCost: 0,
        avgCostPerCorrection: 0,
        costByProvider: {},
        costByModel: {},
        totalCorrections: 0,
        todayCorrections: 0
      };
    }

    if (!corrections || corrections.length === 0) {
      console.warn('⚠️ Nenhuma correção encontrada');
      return {
        totalCost: 0,
        todayCost: 0,
        avgCostPerCorrection: 0,
        costByProvider: {},
        costByModel: {},
        totalCorrections: 0,
        todayCorrections: 0
      };
    }

    // Buscar configurações dos modelos uma vez
    const { data: modelConfigs } = await supabase
      .from('llm_routing_profiles')
      .select(`
        task_id,
        nome_modelo,
        model_slug,
        api_keys_config!inner(servico, api_endpoint)
      `);

    // Criar mapa de configurações para acesso rápido
    const configMap = new Map();
    modelConfigs?.forEach(config => {
      configMap.set(config.task_id, {
        nome_modelo: config.nome_modelo,
        model_slug: config.model_slug,
        provider: detectProvider(config.api_keys_config.api_endpoint)
      });
    });

    let totalCost = 0;
    let todayCost = 0;
    const costByProvider: { [provider: string]: number } = {};
    const costByModel: { [model: string]: number } = {};

    // Processar correções em lote
    for (const correction of corrections || []) {
      try {
        // Calcular custo estimado sem fazer queries adicionais
        const essayText = correction.essays?.texto || 'Texto padrão de redação ENEM com aproximadamente 500 palavras sobre tema proposto.';
        const inputTokens = estimateTokens(essayText + 'Prompt de análise ENEM');
        
        // Estimar custo para cada competência
        const competencias = [
          { task: 'correcao_c1', feedback: correction.feedback_c1 },
          { task: 'correcao_c2_c3', feedback: correction.feedback_c2 },
          { task: 'correcao_c2_c3', feedback: correction.feedback_c3 },
          { task: 'correcao_c4', feedback: correction.feedback_c4 },
          { task: 'correcao_c5', feedback: correction.feedback_c5 },
          { task: 'sintese_final', feedback: correction.feedback_geral }
        ];

        let correctionCost = 0;

        for (const comp of competencias) {
          if (comp.feedback) {
            const config = configMap.get(comp.task);
            if (config) {
              const outputTokens = estimateTokens(comp.feedback);
              const cost = calculateModelCost(
                config.nome_modelo,
                config.model_slug,
                config.provider,
                inputTokens,
                outputTokens
              );
              
              correctionCost += cost.totalCost;
              
              // Agrupar por provedor e modelo
              costByProvider[config.provider] = (costByProvider[config.provider] || 0) + cost.totalCost;
              costByModel[config.nome_modelo] = (costByModel[config.nome_modelo] || 0) + cost.totalCost;
            }
          }
        }

        totalCost += correctionCost;
        
        if (correction.created_at?.startsWith(today)) {
          todayCost += correctionCost;
        }

      } catch (error) {
        console.warn(`Erro ao calcular custo da correção ${correction.id}:`, error);
        // Usar custo estimado padrão em caso de erro
        const estimatedCost = 0.05; // $0.05 por correção
        totalCost += estimatedCost;
        if (correction.created_at?.startsWith(today)) {
          todayCost += estimatedCost;
        }
      }
    }

    const totalCorrections = corrections?.length || 0;
    const todayCorrections = corrections?.filter(c => c.created_at?.startsWith(today)).length || 0;

    return {
      totalCost: Math.round(totalCost * 10000) / 10000,
      todayCost: Math.round(todayCost * 10000) / 10000,
      avgCostPerCorrection: totalCorrections > 0 ? Math.round((totalCost / totalCorrections) * 10000) / 10000 : 0,
      costByProvider,
      costByModel,
      totalCorrections,
      todayCorrections
    };

  } catch (error) {
    console.error('Erro ao calcular métricas de custo:', error);
    
    // Retornar dados zerados em caso de erro
    return {
      totalCost: 0,
      todayCost: 0,
      avgCostPerCorrection: 0,
      costByProvider: {},
      costByModel: {},
      totalCorrections: 0,
      todayCorrections: 0
    };
  }
};

export default {
  calculateModelCost,
  calculateCorrectionCost,
  getAllModelsWithCosts,
  calculateCostMetrics,
  estimateTokens,
  API_PRICING
};