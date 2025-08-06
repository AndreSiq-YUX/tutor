import { supabase } from './supabase';

export interface CostMetrics {
  totalCost: number;
  totalTokens: number;
  totalRequests: number;
  avgCostPerRequest: number;
  successRate: number;
  period: string;
}

export interface ServiceCostBreakdown {
  service_type: string;
  model_used: string;
  total_requests: number;
  total_tokens: number;
  total_cost_usd: number;
  avg_cost_per_request: number;
  success_rate: number;
}

export interface UserCostSummary {
  user_id: string;
  nome_completo: string;
  email: string;
  plan_name: string;
  corrections_count: number;
  chat_messages_count: number;
  embeddings_count: number;
  total_cost_usd: number;
  last_activity: string;
  within_limits: boolean;
  corrections_limit: number;
  chat_messages_limit: number;
}

export interface DailyCostData {
  date: string;
  service_type: string;
  requests: number;
  total_tokens: number;
  total_cost_usd: number;
  success_rate: number;
}

export interface CostAlert {
  id: string;
  type: 'user_limit' | 'high_cost' | 'api_error' | 'unusual_usage';
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  description: string;
  user_id?: string;
  service_type?: string;
  cost_amount?: number;
  created_at: string;
  resolved: boolean;
}

class AICostService {
  /**
   * Obtém métricas gerais de custo para um período
   */
  async getCostMetrics(days: number = 7): Promise<CostMetrics> {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const { data, error } = await supabase
      .rpc('get_ai_cost_report', {
        p_start_date: startDate.toISOString(),
        p_end_date: new Date().toISOString(),
        p_user_id: null
      });

    if (error) throw error;

    const totalCost = data?.reduce((sum: number, item: any) => sum + parseFloat(item.total_cost_usd || 0), 0) || 0;
    const totalTokens = data?.reduce((sum: number, item: any) => sum + parseInt(item.total_tokens || 0), 0) || 0;
    const totalRequests = data?.reduce((sum: number, item: any) => sum + parseInt(item.total_requests || 0), 0) || 0;
    const avgSuccessRate = data?.reduce((sum: number, item: any) => sum + parseFloat(item.success_rate || 0), 0) / (data?.length || 1) || 0;

    return {
      totalCost,
      totalTokens,
      totalRequests,
      avgCostPerRequest: totalRequests > 0 ? totalCost / totalRequests : 0,
      successRate: avgSuccessRate,
      period: `${days} dias`
    };
  }

  /**
   * Obtém breakdown de custos por serviço
   */
  async getServiceCostBreakdown(days: number = 7): Promise<ServiceCostBreakdown[]> {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const { data, error } = await supabase
      .rpc('get_ai_cost_report', {
        p_start_date: startDate.toISOString(),
        p_end_date: new Date().toISOString(),
        p_user_id: null
      });

    if (error) throw error;

    return data || [];
  }

  /**
   * Obtém dados de custo diário para gráficos
   */
  async getDailyCostData(days: number = 30): Promise<DailyCostData[]> {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const { data, error } = await supabase
      .from('v_ai_cost_dashboard')
      .select('*')
      .gte('date', startDate.toISOString())
      .order('date', { ascending: true });

    if (error) throw error;

    return data || [];
  }

  /**
   * Obtém resumo de custos por usuário
   */
  async getUserCostSummary(limit: number = 50): Promise<UserCostSummary[]> {
    const { data: users, error: usersError } = await supabase
      .from('v_user_ai_summary')
      .select('*')
      .order('total_cost_usd', { ascending: false })
      .limit(limit);

    if (usersError) throw usersError;

    // Para cada usuário, verificar limites
    const usersWithLimits = await Promise.all(
      (users || []).map(async (user: any) => {
        try {
          const { data: limits } = await supabase
            .rpc('check_user_ai_limits', { p_user_id: user.user_id });

          return {
            ...user,
            within_limits: limits?.[0]?.within_limits || true,
            corrections_limit: limits?.[0]?.corrections_limit || 0,
            chat_messages_limit: limits?.[0]?.chat_messages_limit || 0
          };
        } catch {
          return { 
            ...user, 
            within_limits: true,
            corrections_limit: 0,
            chat_messages_limit: 0
          };
        }
      })
    );

    return usersWithLimits;
  }

  /**
   * Obtém métricas específicas de um usuário
   */
  async getUserMetrics(userId: string): Promise<any> {
    const { data, error } = await supabase
      .rpc('get_user_ai_metrics', { p_user_id: userId });

    if (error) throw error;

    return data?.[0] || null;
  }

  /**
   * Verifica limites de um usuário
   */
  async checkUserLimits(userId: string): Promise<any> {
    const { data, error } = await supabase
      .rpc('check_user_ai_limits', { p_user_id: userId });

    if (error) throw error;

    return data?.[0] || null;
  }

  /**
   * Obtém alertas de custo
   */
  async getCostAlerts(): Promise<CostAlert[]> {
    try {
      // Buscar usuários próximos do limite
      const users = await this.getUserCostSummary(100);
      const alerts: CostAlert[] = [];

      // Alertas de limite de usuário
      users.forEach(user => {
        const correctionUsage = (user.corrections_count || 0) / Math.max(user.corrections_limit || 1, 1);
        const chatUsage = (user.chat_messages_count || 0) / Math.max(user.chat_messages_limit || 1, 1);

        if (correctionUsage > 0.9) {
          alerts.push({
            id: `limit-corrections-${user.user_id}`,
            type: 'user_limit',
            severity: 'high',
            title: 'Limite de correções quase atingido',
            description: `${user.nome_completo} usou ${Math.round(correctionUsage * 100)}% do limite de correções`,
            user_id: user.user_id,
            created_at: new Date().toISOString(),
            resolved: false
          });
        }

        if (chatUsage > 0.9) {
          alerts.push({
            id: `limit-chat-${user.user_id}`,
            type: 'user_limit',
            severity: 'high',
            title: 'Limite de chat quase atingido',
            description: `${user.nome_completo} usou ${Math.round(chatUsage * 100)}% do limite de mensagens`,
            user_id: user.user_id,
            created_at: new Date().toISOString(),
            resolved: false
          });
        }

        // Alerta de custo alto
        if ((user.total_cost_usd || 0) > 10) {
          alerts.push({
            id: `high-cost-${user.user_id}`,
            type: 'high_cost',
            severity: 'medium',
            title: 'Usuário com custo elevado',
            description: `${user.nome_completo} gerou $${user.total_cost_usd?.toFixed(2)} em custos`,
            user_id: user.user_id,
            cost_amount: user.total_cost_usd,
            created_at: new Date().toISOString(),
            resolved: false
          });
        }
      });

      // Buscar erros recentes da API
      const { data: recentErrors } = await supabase
        .from('ai_api_usage_logs')
        .select('*')
        .eq('success', false)
        .gte('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())
        .order('created_at', { ascending: false })
        .limit(10);

      // Alertas de erro de API
      (recentErrors || []).forEach((error: any) => {
        alerts.push({
          id: `api-error-${error.id}`,
          type: 'api_error',
          severity: 'medium',
          title: 'Erro na API de IA',
          description: error.error_message || 'Erro desconhecido na API',
          service_type: error.service_type,
          created_at: error.created_at,
          resolved: false
        });
      });

      return alerts.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    } catch (error) {
      console.error('Erro ao buscar alertas:', error);
      return [];
    }
  }

  /**
   * Exporta relatório de custos em CSV
   */
  async exportCostReport(days: number = 30): Promise<string> {
    const data = await this.getServiceCostBreakdown(days);
    
    const csvContent = [
      ['Serviço', 'Modelo', 'Requisições', 'Tokens', 'Custo (USD)', 'Custo Médio', 'Taxa de Sucesso'],
      ...data.map(item => [
        this.getServiceDisplayName(item.service_type),
        item.model_used,
        item.total_requests.toString(),
        item.total_tokens.toString(),
        item.total_cost_usd.toFixed(6),
        item.avg_cost_per_request.toFixed(6),
        `${item.success_rate.toFixed(1)}%`
      ])
    ].map(row => row.join(',')).join('\n');

    return csvContent;
  }

  /**
   * Obtém estatísticas de uso por modelo
   */
  async getModelUsageStats(days: number = 7): Promise<any[]> {
    const data = await this.getServiceCostBreakdown(days);
    
    // Agrupar por modelo
    const modelStats = data.reduce((acc: any, item) => {
      const model = item.model_used;
      if (!acc[model]) {
        acc[model] = {
          model,
          total_requests: 0,
          total_tokens: 0,
          total_cost: 0,
          services: new Set()
        };
      }
      
      acc[model].total_requests += item.total_requests;
      acc[model].total_tokens += item.total_tokens;
      acc[model].total_cost += item.total_cost_usd;
      acc[model].services.add(item.service_type);
      
      return acc;
    }, {});

    return Object.values(modelStats).map((stat: any) => ({
      ...stat,
      services: Array.from(stat.services),
      avg_cost_per_request: stat.total_requests > 0 ? stat.total_cost / stat.total_requests : 0
    })).sort((a: any, b: any) => b.total_cost - a.total_cost);
  }

  /**
   * Obtém tendências de custo (comparação com período anterior)
   */
  async getCostTrends(days: number = 7): Promise<any> {
    const currentPeriod = await this.getCostMetrics(days);
    
    // Período anterior
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - (days * 2));
    const endDate = new Date();
    endDate.setDate(endDate.getDate() - days);

    const { data: previousData, error } = await supabase
      .rpc('get_ai_cost_report', {
        p_start_date: startDate.toISOString(),
        p_end_date: endDate.toISOString(),
        p_user_id: null
      });

    if (error) throw error;

    const previousCost = previousData?.reduce((sum: number, item: any) => sum + parseFloat(item.total_cost_usd || 0), 0) || 0;
    const previousTokens = previousData?.reduce((sum: number, item: any) => sum + parseInt(item.total_tokens || 0), 0) || 0;
    const previousRequests = previousData?.reduce((sum: number, item: any) => sum + parseInt(item.total_requests || 0), 0) || 0;

    return {
      current: currentPeriod,
      previous: {
        totalCost: previousCost,
        totalTokens: previousTokens,
        totalRequests: previousRequests
      },
      trends: {
        costChange: previousCost > 0 ? ((currentPeriod.totalCost - previousCost) / previousCost) * 100 : 0,
        tokensChange: previousTokens > 0 ? ((currentPeriod.totalTokens - previousTokens) / previousTokens) * 100 : 0,
        requestsChange: previousRequests > 0 ? ((currentPeriod.totalRequests - previousRequests) / previousRequests) * 100 : 0
      }
    };
  }

  /**
   * Converte tipo de serviço para nome amigável
   */
  private getServiceDisplayName(serviceType: string): string {
    const names: { [key: string]: string } = {
      'correction_pipeline': 'Correções de Redação',
      'chat_tutor': 'Chat Tutor',
      'chat_summary': 'Resumos de Chat',
      'embeddings': 'Embeddings',
      'rag_search': 'Busca RAG',
      'ocr': 'OCR',
      'proactive_repertoire': 'Repertório Proativo',
      'other': 'Outros'
    };
    return names[serviceType] || serviceType;
  }
}

export const aiCostService = new AICostService();