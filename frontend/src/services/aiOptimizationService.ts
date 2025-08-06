import { supabase } from './supabase';

export interface UsagePattern {
  pattern_type: 'hourly' | 'daily' | 'weekly' | 'user_behavior' | 'service_usage';
  pattern_name: string;
  description: string;
  frequency: number;
  cost_impact: number;
  optimization_opportunity: number;
  recommendations: string[];
  data_points: any[];
}

export interface PromptOptimization {
  service_type: string;
  current_prompt_length: number;
  optimized_prompt_length: number;
  token_reduction: number;
  cost_savings: number;
  quality_score: number;
  implementation_status: 'suggested' | 'testing' | 'implemented';
  ab_test_results?: {
    original_quality: number;
    optimized_quality: number;
    cost_difference: number;
  };
}

export interface CacheMetrics {
  cache_type: 'embeddings' | 'chat_responses' | 'corrections' | 'rag_results';
  total_requests: number;
  cache_hits: number;
  cache_misses: number;
  hit_rate: number;
  cost_savings: number;
  storage_cost: number;
  net_savings: number;
}

export interface OptimizationRecommendation {
  id: string;
  type: 'cost_reduction' | 'performance' | 'user_experience' | 'resource_allocation';
  priority: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  description: string;
  estimated_savings: number;
  implementation_effort: 'low' | 'medium' | 'high';
  impact_score: number;
  status: 'pending' | 'in_progress' | 'implemented' | 'rejected';
  created_at: string;
  estimated_completion: string;
}

class AIOptimizationService {
  /**
   * Analisa padrões de uso para identificar oportunidades de otimização
   */
  async analyzeUsagePatterns(days: number = 30): Promise<UsagePattern[]> {
    const patterns: UsagePattern[] = [];

    try {
      // 1. Análise por horário - identificar picos de uso
      const hourlyPattern = await this.analyzeHourlyPatterns(days);
      patterns.push(hourlyPattern);

      // 2. Análise por dia da semana
      const weeklyPattern = await this.analyzeWeeklyPatterns(days);
      patterns.push(weeklyPattern);

      // 3. Análise de comportamento de usuários
      const userBehaviorPattern = await this.analyzeUserBehaviorPatterns(days);
      patterns.push(userBehaviorPattern);

      // 4. Análise de uso por serviço
      const serviceUsagePattern = await this.analyzeServiceUsagePatterns(days);
      patterns.push(serviceUsagePattern);

      return patterns;
    } catch (error) {
      console.error('Erro ao analisar padrões:', error);
      return [];
    }
  }

  private async analyzeHourlyPatterns(days: number): Promise<UsagePattern> {
    const { data, error } = await supabase
      .from('ai_api_usage_logs')
      .select('created_at, cost_usd, service_type')
      .gte('created_at', new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString());

    if (error) throw error;

    // Agrupar por hora
    const hourlyData = (data || []).reduce((acc: any, log) => {
      const hour = new Date(log.created_at).getHours();
      if (!acc[hour]) {
        acc[hour] = { requests: 0, cost: 0 };
      }
      acc[hour].requests++;
      acc[hour].cost += parseFloat(log.cost_usd || '0');
      return acc;
    }, {});

    // Identificar picos
    const hours = Object.keys(hourlyData).map(Number);
    const avgCost = hours.reduce((sum, hour) => sum + hourlyData[hour].cost, 0) / hours.length;
    const peakHours = hours.filter(hour => hourlyData[hour].cost > avgCost * 1.5);

    return {
      pattern_type: 'hourly',
      pattern_name: 'Picos de Uso por Horário',
      description: `Identificados ${peakHours.length} horários de pico com custo 50% acima da média`,
      frequency: peakHours.length,
      cost_impact: peakHours.reduce((sum, hour) => sum + hourlyData[hour].cost, 0),
      optimization_opportunity: peakHours.length > 0 ? 15 : 5, // % de economia potencial
      recommendations: [
        'Implementar cache pré-aquecido nos horários de pico',
        'Considerar rate limiting inteligente',
        'Otimizar prompts para horários de maior uso'
      ],
      data_points: Object.entries(hourlyData).map(([hour, data]: [string, any]) => ({
        hour: parseInt(hour),
        requests: data.requests,
        cost: data.cost,
        is_peak: peakHours.includes(parseInt(hour))
      }))
    };
  }

  private async analyzeWeeklyPatterns(days: number): Promise<UsagePattern> {
    const { data, error } = await supabase
      .from('ai_api_usage_logs')
      .select('created_at, cost_usd, service_type')
      .gte('created_at', new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString());

    if (error) throw error;

    // Agrupar por dia da semana (0 = domingo)
    const weeklyData = (data || []).reduce((acc: any, log) => {
      const dayOfWeek = new Date(log.created_at).getDay();
      if (!acc[dayOfWeek]) {
        acc[dayOfWeek] = { requests: 0, cost: 0 };
      }
      acc[dayOfWeek].requests++;
      acc[dayOfWeek].cost += parseFloat(log.cost_usd || '0');
      return acc;
    }, {});

    const dayNames = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
    const avgCost = Object.values(weeklyData).reduce((sum: number, data: any) => sum + data.cost, 0) / Object.keys(weeklyData).length;

    return {
      pattern_type: 'weekly',
      pattern_name: 'Padrão Semanal de Uso',
      description: 'Análise de distribuição de uso ao longo da semana',
      frequency: 7,
      cost_impact: Object.values(weeklyData).reduce((sum: number, data: any) => sum + data.cost, 0),
      optimization_opportunity: 10,
      recommendations: [
        'Ajustar limites baseado no dia da semana',
        'Implementar cache diferenciado para fins de semana',
        'Otimizar recursos para dias de menor uso'
      ],
      data_points: Object.entries(weeklyData).map(([day, data]: [string, any]) => ({
        day: dayNames[parseInt(day)],
        day_number: parseInt(day),
        requests: data.requests,
        cost: data.cost,
        above_average: data.cost > avgCost
      }))
    };
  }

  private async analyzeUserBehaviorPatterns(days: number): Promise<UsagePattern> {
    const { data, error } = await supabase
      .from('v_user_ai_summary')
      .select('*')
      .order('total_cost_usd', { ascending: false })
      .limit(100);

    if (error) throw error;

    // Analisar distribuição de custos
    const costs = (data || []).map(user => parseFloat(user.total_cost_usd || '0'));
    const totalCost = costs.reduce((sum, cost) => sum + cost, 0);
    const avgCost = totalCost / costs.length;

    // Identificar usuários de alto custo (top 20%)
    const highCostThreshold = costs.sort((a, b) => b - a)[Math.floor(costs.length * 0.2)];
    const highCostUsers = (data || []).filter(user => parseFloat(user.total_cost_usd || '0') >= highCostThreshold);

    return {
      pattern_type: 'user_behavior',
      pattern_name: 'Comportamento de Usuários',
      description: `${highCostUsers.length} usuários (${((highCostUsers.length / (data?.length || 1)) * 100).toFixed(1)}%) representam a maior parte dos custos`,
      frequency: highCostUsers.length,
      cost_impact: highCostUsers.reduce((sum, user) => sum + parseFloat(user.total_cost_usd || '0'), 0),
      optimization_opportunity: 25, // Alto potencial de otimização
      recommendations: [
        'Implementar limites personalizados para usuários de alto uso',
        'Oferecer planos premium com melhor custo-benefício',
        'Analisar padrões específicos destes usuários',
        'Implementar cache personalizado para usuários frequentes'
      ],
      data_points: highCostUsers.map(user => ({
        user_id: user.user_id,
        name: user.nome_completo,
        cost: parseFloat(user.total_cost_usd || '0'),
        corrections: user.corrections_count || 0,
        chats: user.chat_messages_count || 0,
        efficiency: (user.corrections_count || 0) > 0 ? parseFloat(user.total_cost_usd || '0') / (user.corrections_count || 1) : 0
      }))
    };
  }

  private async analyzeServiceUsagePatterns(days: number): Promise<UsagePattern> {
    const { data, error } = await supabase
      .rpc('get_ai_cost_report', {
        p_start_date: new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString(),
        p_end_date: new Date().toISOString(),
        p_user_id: null
      });

    if (error) throw error;

    const totalCost = (data || []).reduce((sum: number, item: any) => sum + parseFloat(item.total_cost_usd || '0'), 0);
    const serviceData = (data || []).map((item: any) => ({
      service: item.service_type,
      cost: parseFloat(item.total_cost_usd || '0'),
      requests: parseInt(item.total_requests || '0'),
      tokens: parseInt(item.total_tokens || '0'),
      percentage: totalCost > 0 ? (parseFloat(item.total_cost_usd || '0') / totalCost) * 100 : 0,
      efficiency: parseInt(item.total_requests || '0') > 0 ? parseFloat(item.total_cost_usd || '0') / parseInt(item.total_requests || '0') : 0
    }));

    // Identificar serviços com maior oportunidade de otimização
    const highCostServices = serviceData.filter(service => service.percentage > 20);

    return {
      pattern_type: 'service_usage',
      pattern_name: 'Distribuição por Serviço',
      description: `${highCostServices.length} serviços representam a maior parte dos custos`,
      frequency: serviceData.length,
      cost_impact: totalCost,
      optimization_opportunity: 20,
      recommendations: [
        'Focar otimizações nos serviços de maior custo',
        'Implementar cache específico por tipo de serviço',
        'Analisar eficiência de prompts por serviço',
        'Considerar modelos alternativos para serviços específicos'
      ],
      data_points: serviceData
    };
  }

  /**
   * Analisa oportunidades de otimização de prompts
   */
  async analyzePromptOptimizations(): Promise<PromptOptimization[]> {
    try {
      // Buscar dados de uso por serviço para identificar prompts com maior impacto
      const { data: serviceData, error } = await supabase
        .from('ai_api_usage_logs')
        .select('service_type, input_tokens, output_tokens, cost_usd, model_used')
        .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
        .eq('success', true);

      if (error) throw error;

      // Agrupar por serviço e analisar
      const serviceStats = (data || []).reduce((acc: any, log) => {
        const service = log.service_type;
        if (!acc[service]) {
          acc[service] = {
            total_input_tokens: 0,
            total_output_tokens: 0,
            total_cost: 0,
            requests: 0,
            models: new Set()
          };
        }
        
        acc[service].total_input_tokens += parseInt(log.input_tokens || '0');
        acc[service].total_output_tokens += parseInt(log.output_tokens || '0');
        acc[service].total_cost += parseFloat(log.cost_usd || '0');
        acc[service].requests++;
        acc[service].models.add(log.model_used);
        
        return acc;
      }, {});

      // Gerar otimizações baseadas nos dados
      const optimizations: PromptOptimization[] = Object.entries(serviceStats).map(([service, stats]: [string, any]) => {
        const avgInputTokens = stats.total_input_tokens / stats.requests;
        const avgCostPerRequest = stats.total_cost / stats.requests;
        
        // Estimar potencial de redução baseado no tipo de serviço
        let reductionPotential = 0.15; // 15% padrão
        if (service === 'correction_pipeline') reductionPotential = 0.20; // 20% para correções
        if (service === 'chat_tutor') reductionPotential = 0.10; // 10% para chat
        
        const optimizedTokens = Math.floor(avgInputTokens * (1 - reductionPotential));
        const tokenReduction = avgInputTokens - optimizedTokens;
        const costSavings = avgCostPerRequest * reductionPotential;

        return {
          service_type: service,
          current_prompt_length: Math.floor(avgInputTokens),
          optimized_prompt_length: optimizedTokens,
          token_reduction: Math.floor(tokenReduction),
          cost_savings: costSavings,
          quality_score: 0.95, // Assumir 95% de qualidade mantida
          implementation_status: 'suggested' as const
        };
      });

      return optimizations.sort((a, b) => b.cost_savings - a.cost_savings);
    } catch (error) {
      console.error('Erro ao analisar otimizações de prompt:', error);
      return [];
    }
  }

  /**
   * Obtém métricas de cache atual
   */
  async getCacheMetrics(): Promise<CacheMetrics[]> {
    // Por enquanto, simular métricas de cache
    // Em implementação futura, integrar com sistema de cache real
    return [
      {
        cache_type: 'embeddings',
        total_requests: 1000,
        cache_hits: 350,
        cache_misses: 650,
        hit_rate: 35,
        cost_savings: 0.15,
        storage_cost: 0.02,
        net_savings: 0.13
      },
      {
        cache_type: 'chat_responses',
        total_requests: 500,
        cache_hits: 125,
        cache_misses: 375,
        hit_rate: 25,
        cost_savings: 0.08,
        storage_cost: 0.01,
        net_savings: 0.07
      },
      {
        cache_type: 'corrections',
        total_requests: 200,
        cache_hits: 40,
        cache_misses: 160,
        hit_rate: 20,
        cost_savings: 0.12,
        storage_cost: 0.015,
        net_savings: 0.105
      }
    ];
  }

  /**
   * Gera recomendações de otimização baseadas na análise
   */
  async generateOptimizationRecommendations(): Promise<OptimizationRecommendation[]> {
    try {
      const patterns = await this.analyzeUsagePatterns(30);
      const promptOptimizations = await this.analyzePromptOptimizations();
      const cacheMetrics = await this.getCacheMetrics();

      const recommendations: OptimizationRecommendation[] = [];

      // Recomendações baseadas em padrões
      patterns.forEach((pattern, index) => {
        if (pattern.optimization_opportunity > 15) {
          recommendations.push({
            id: `pattern-${pattern.pattern_type}-${index}`,
            type: 'cost_reduction',
            priority: pattern.optimization_opportunity > 20 ? 'high' : 'medium',
            title: `Otimizar ${pattern.pattern_name}`,
            description: pattern.description,
            estimated_savings: pattern.cost_impact * (pattern.optimization_opportunity / 100),
            implementation_effort: pattern.optimization_opportunity > 20 ? 'medium' : 'low',
            impact_score: pattern.optimization_opportunity,
            status: 'pending',
            created_at: new Date().toISOString(),
            estimated_completion: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
          });
        }
      });

      // Recomendações baseadas em prompts
      promptOptimizations.slice(0, 3).forEach((opt, index) => {
        recommendations.push({
          id: `prompt-${opt.service_type}-${index}`,
          type: 'cost_reduction',
          priority: opt.cost_savings > 0.01 ? 'high' : 'medium',
          title: `Otimizar prompts do serviço ${opt.service_type}`,
          description: `Reduzir ${opt.token_reduction} tokens por requisição, economizando $${opt.cost_savings.toFixed(4)} por uso`,
          estimated_savings: opt.cost_savings * 1000, // Estimativa para 1000 usos
          implementation_effort: 'medium',
          impact_score: (opt.token_reduction / opt.current_prompt_length) * 100,
          status: 'pending',
          created_at: new Date().toISOString(),
          estimated_completion: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString()
        });
      });

      // Recomendações baseadas em cache
      cacheMetrics.forEach((cache, index) => {
        if (cache.hit_rate < 40) {
          recommendations.push({
            id: `cache-${cache.cache_type}-${index}`,
            type: 'performance',
            priority: cache.hit_rate < 25 ? 'high' : 'medium',
            title: `Melhorar cache de ${cache.cache_type}`,
            description: `Taxa de acerto atual: ${cache.hit_rate}%. Meta: 40%+`,
            estimated_savings: cache.net_savings * 2, // Dobrar economia com melhor hit rate
            implementation_effort: 'high',
            impact_score: 40 - cache.hit_rate,
            status: 'pending',
            created_at: new Date().toISOString(),
            estimated_completion: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000).toISOString()
          });
        }
      });

      return recommendations.sort((a, b) => b.impact_score - a.impact_score);
    } catch (error) {
      console.error('Erro ao gerar recomendações:', error);
      return [];
    }
  }

  /**
   * Calcula ROI potencial das otimizações
   */
  async calculateOptimizationROI(days: number = 30): Promise<any> {
    try {
      const recommendations = await this.generateOptimizationRecommendations();
      const currentMetrics = await this.getCurrentCostMetrics(days);

      const totalPotentialSavings = recommendations.reduce((sum, rec) => sum + rec.estimated_savings, 0);
      const implementationCost = recommendations.reduce((sum, rec) => {
        const effortCost = { low: 100, medium: 500, high: 1000 };
        return sum + effortCost[rec.implementation_effort];
      }, 0);

      const monthlyCurrentCost = currentMetrics.totalCost * (30 / days);
      const monthlyPotentialSavings = totalPotentialSavings;
      const roi = implementationCost > 0 ? (monthlyPotentialSavings * 12 - implementationCost) / implementationCost : 0;

      return {
        current_monthly_cost: monthlyCurrentCost,
        potential_monthly_savings: monthlyPotentialSavings,
        implementation_cost: implementationCost,
        annual_roi: roi,
        payback_period_months: implementationCost > 0 ? implementationCost / monthlyPotentialSavings : 0,
        recommendations_count: recommendations.length,
        high_priority_count: recommendations.filter(r => r.priority === 'high').length
      };
    } catch (error) {
      console.error('Erro ao calcular ROI:', error);
      return null;
    }
  }

  private async getCurrentCostMetrics(days: number) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const { data, error } = await supabase
      .rpc('get_ai_cost_report', {
        p_start_date: startDate.toISOString(),
        p_end_date: new Date().toISOString(),
        p_user_id: null
      });

    if (error) throw error;

    const totalCost = (data || []).reduce((sum: number, item: any) => sum + parseFloat(item.total_cost_usd || '0'), 0);
    const totalTokens = (data || []).reduce((sum: number, item: any) => sum + parseInt(item.total_tokens || '0'), 0);
    const totalRequests = (data || []).reduce((sum: number, item: any) => sum + parseInt(item.total_requests || '0'), 0);

    return { totalCost, totalTokens, totalRequests };
  }
}

export const aiOptimizationService = new AIOptimizationService();