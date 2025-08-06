// Integração com APIs reais de billing para custos precisos
import { supabase } from './supabase';

interface RealAPIUsage {
  provider: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  cost: number;
  timestamp: string;
  requestId?: string;
}

interface BillingData {
  totalCost: number;
  todayCost: number;
  costByProvider: { [provider: string]: number };
  costByModel: { [model: string]: number };
  usage: RealAPIUsage[];
}

// OpenRouter API - Tem endpoint de billing real
export async function fetchOpenRouterBilling(apiKey: string): Promise<RealAPIUsage[]> {
  try {
    console.log('💰 Buscando dados reais do OpenRouter...');
    
    // OpenRouter tem endpoint de credits/usage
    const response = await fetch('https://openrouter.ai/api/v1/auth/key', {
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      throw new Error(`OpenRouter API error: ${response.status}`);
    }

    const data = await response.json();
    console.log('OpenRouter key info:', data);

    // Buscar usage data se disponível
    const usageResponse = await fetch('https://openrouter.ai/api/v1/generation', {
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      }
    });

    if (usageResponse.ok) {
      const usageData = await usageResponse.json();
      console.log('OpenRouter usage:', usageData);
      
      return usageData.data?.map((item: any) => ({
        provider: 'openrouter',
        model: item.model || 'unknown',
        inputTokens: item.usage?.prompt_tokens || 0,
        outputTokens: item.usage?.completion_tokens || 0,
        cost: item.usage?.total_cost || 0,
        timestamp: item.created_at || new Date().toISOString(),
        requestId: item.id
      })) || [];
    }

    return [];

  } catch (error) {
    console.error('Erro ao buscar billing do OpenRouter:', error);
    return [];
  }
}

// OpenAI API - Tem endpoint de usage
export async function fetchOpenAIBilling(apiKey: string): Promise<RealAPIUsage[]> {
  try {
    console.log('💰 Buscando dados reais da OpenAI...');
    
    const today = new Date().toISOString().split('T')[0];
    const response = await fetch(`https://api.openai.com/v1/usage?date=${today}`, {
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      console.warn(`OpenAI usage API error: ${response.status}`);
      return [];
    }

    const data = await response.json();
    console.log('OpenAI usage:', data);
    
    return data.data?.map((item: any) => ({
      provider: 'openai',
      model: item.snapshot_id || 'gpt-model',
      inputTokens: item.n_context_tokens_total || 0,
      outputTokens: item.n_generated_tokens_total || 0,
      cost: (item.total_cost || 0) / 100, // Centavos para dólares
      timestamp: item.aggregation_timestamp || new Date().toISOString()
    })) || [];

  } catch (error) {
    console.error('Erro ao buscar billing da OpenAI:', error);
    return [];
  }
}

// Anthropic - Não tem API pública de billing, usar estimativas
export async function fetchAnthropicBilling(apiKey: string): Promise<RealAPIUsage[]> {
  console.log('💰 Anthropic não tem API de billing pública, usando estimativas...');
  return [];
}

// Função principal para buscar todos os dados de billing reais
export async function fetchAllRealBilling(): Promise<BillingData> {
  try {
    console.log('🔍 Buscando dados reais de billing de todas as APIs...');
    
    // Buscar API keys ativas
    const { data: apiKeys, error } = await supabase
      .from('api_keys_config')
      .select('servico, api_key, nome_amigavel')
      .eq('ativo', true);

    if (error || !apiKeys) {
      console.error('Erro ao buscar API keys:', error);
      return {
        totalCost: 0,
        todayCost: 0,
        costByProvider: {},
        costByModel: {},
        usage: []
      };
    }

    console.log(`📊 Encontradas ${apiKeys.length} API keys ativas`);

    const allUsage: RealAPIUsage[] = [];
    
    // Buscar dados de cada provedor
    for (const keyConfig of apiKeys) {
      try {
        let providerUsage: RealAPIUsage[] = [];
        
        switch (keyConfig.servico.toLowerCase()) {
          case 'openrouter':
            providerUsage = await fetchOpenRouterBilling(keyConfig.api_key);
            break;
            
          case 'openai':
            providerUsage = await fetchOpenAIBilling(keyConfig.api_key);
            break;
            
          case 'anthropic':
            providerUsage = await fetchAnthropicBilling(keyConfig.api_key);
            break;
            
          default:
            console.warn(`Provedor não suportado para billing: ${keyConfig.servico}`);
        }
        
        allUsage.push(...providerUsage);
        console.log(`✅ ${keyConfig.servico}: ${providerUsage.length} registros de uso`);
        
      } catch (error) {
        console.error(`Erro ao buscar billing de ${keyConfig.servico}:`, error);
      }
    }

    // Calcular métricas
    const today = new Date().toISOString().split('T')[0];
    const totalCost = allUsage.reduce((sum, usage) => sum + usage.cost, 0);
    const todayCost = allUsage
      .filter(usage => usage.timestamp.startsWith(today))
      .reduce((sum, usage) => sum + usage.cost, 0);

    // Agrupar por provedor
    const costByProvider: { [provider: string]: number } = {};
    allUsage.forEach(usage => {
      costByProvider[usage.provider] = (costByProvider[usage.provider] || 0) + usage.cost;
    });

    // Agrupar por modelo
    const costByModel: { [model: string]: number } = {};
    allUsage.forEach(usage => {
      costByModel[usage.model] = (costByModel[usage.model] || 0) + usage.cost;
    });

    const result = {
      totalCost,
      todayCost,
      costByProvider,
      costByModel,
      usage: allUsage
    };

    console.log('💰 Dados reais de billing coletados:', {
      totalRecords: allUsage.length,
      totalCost: totalCost.toFixed(4),
      todayCost: todayCost.toFixed(4),
      providers: Object.keys(costByProvider).length,
      models: Object.keys(costByModel).length
    });

    return result;

  } catch (error) {
    console.error('Erro ao buscar dados reais de billing:', error);
    return {
      totalCost: 0,
      todayCost: 0,
      costByProvider: {},
      costByModel: {},
      usage: []
    };
  }
}

// Função para salvar dados de billing no banco (para cache)
export async function saveRealBillingData(billingData: BillingData): Promise<boolean> {
  try {
    if (billingData.usage.length === 0) {
      console.log('Nenhum dado de billing para salvar');
      return true;
    }

    // Salvar no banco para cache
    const { error } = await supabase
      .from('api_usage_logs')
      .upsert(
        billingData.usage.map(usage => ({
          provider: usage.provider,
          model: usage.model,
          input_tokens: usage.inputTokens,
          output_tokens: usage.outputTokens,
          cost: usage.cost,
          timestamp: usage.timestamp,
          request_id: usage.requestId,
          created_at: new Date().toISOString()
        })),
        { onConflict: 'request_id' }
      );

    if (error) {
      console.error('Erro ao salvar dados de billing:', error);
      return false;
    }

    console.log(`✅ ${billingData.usage.length} registros de billing salvos`);
    return true;

  } catch (error) {
    console.error('Erro ao salvar dados de billing:', error);
    return false;
  }
}

// Função para buscar dados de billing com cache
export async function getRealBillingWithCache(): Promise<BillingData> {
  try {
    // Primeiro, tentar buscar dados recentes do cache
    const { data: cachedData, error: cacheError } = await supabase
      .from('api_usage_logs')
      .select('*')
      .gte('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()) // Últimas 24h
      .order('created_at', { ascending: false });

    if (!cacheError && cachedData && cachedData.length > 0) {
      console.log(`📊 Usando dados de cache: ${cachedData.length} registros`);
      
      const usage: RealAPIUsage[] = cachedData.map(item => ({
        provider: item.provider,
        model: item.model,
        inputTokens: item.input_tokens,
        outputTokens: item.output_tokens,
        cost: item.cost,
        timestamp: item.timestamp,
        requestId: item.request_id
      }));

      const today = new Date().toISOString().split('T')[0];
      const totalCost = usage.reduce((sum, u) => sum + u.cost, 0);
      const todayCost = usage
        .filter(u => u.timestamp.startsWith(today))
        .reduce((sum, u) => sum + u.cost, 0);

      const costByProvider: { [provider: string]: number } = {};
      const costByModel: { [model: string]: number } = {};
      
      usage.forEach(u => {
        costByProvider[u.provider] = (costByProvider[u.provider] || 0) + u.cost;
        costByModel[u.model] = (costByModel[u.model] || 0) + u.cost;
      });

      return {
        totalCost,
        todayCost,
        costByProvider,
        costByModel,
        usage
      };
    }

    // Se não há cache, buscar dados reais das APIs
    console.log('📡 Cache vazio, buscando dados reais das APIs...');
    const realData = await fetchAllRealBilling();
    
    // Salvar no cache
    if (realData.usage.length > 0) {
      await saveRealBillingData(realData);
    }

    return realData;

  } catch (error) {
    console.error('Erro ao buscar billing com cache:', error);
    return {
      totalCost: 0,
      todayCost: 0,
      costByProvider: {},
      costByModel: {},
      usage: []
    };
  }
}

export default {
  fetchAllRealBilling,
  getRealBillingWithCache,
  saveRealBillingData
};