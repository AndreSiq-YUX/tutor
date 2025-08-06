import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card';
import { Button } from '../../ui/button';
import { Badge } from '../../ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../ui/select';
import { Input } from '../../ui/input';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area } from 'recharts';
import { supabase } from '../../../services/supabase';
import {
  Brain,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Users,
  Activity,
  AlertTriangle,
  Download,
  RefreshCw,
  Search,
  Filter,
  Calendar,
  Zap,
  MessageSquare,
  FileText,
  Database,
  Eye,
  Clock,
  CheckCircle,
  XCircle
} from 'lucide-react';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#84cc16'];

interface CostMetrics {
  totalCost: number;
  totalTokens: number;
  totalRequests: number;
  avgCostPerRequest: number;
  successRate: number;
  topModels: Array<{ model: string; cost: number; requests: number }>;
  costByService: Array<{ service: string; cost: number; percentage: number }>;
  dailyCosts: Array<{ date: string; cost: number; tokens: number; requests: number }>;
  userLimits: Array<{ user: string; used: number; limit: number; percentage: number }>;
}

interface UserMetrics {
  user_id: string;
  nome_completo: string;
  email: string;
  plan_name: string;
  corrections_count: number;
  chat_messages_count: number;
  total_cost_usd: number;
  last_activity: string;
  within_limits: boolean;
}

export function CustosIA() {
  const [loading, setLoading] = useState(true);
  const [periodo, setPeriodo] = useState('7');
  const [filtroServico, setFiltroServico] = useState('todos');
  const [filtroUsuario, setFiltroUsuario] = useState('');
  const [metrics, setMetrics] = useState<CostMetrics | null>(null);
  const [userMetrics, setUserMetrics] = useState<UserMetrics[]>([]);
  const [alertas, setAlertas] = useState<any[]>([]);

  useEffect(() => {
    loadDashboardData();
  }, [periodo, filtroServico]);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      await Promise.all([
        loadCostMetrics(),
        loadUserMetrics(),
        loadAlertas()
      ]);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadCostMetrics = async () => {
    try {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - parseInt(periodo));

      // Buscar relatório de custos
      const { data: costReport, error: costError } = await supabase
        .rpc('get_ai_cost_report', {
          p_start_date: startDate.toISOString(),
          p_end_date: new Date().toISOString(),
          p_user_id: null
        });

      if (costError) throw costError;

      // Buscar dados do dashboard
      const { data: dashboardData, error: dashboardError } = await supabase
        .from('v_ai_cost_dashboard')
        .select('*')
        .gte('date', startDate.toISOString())
        .order('date', { ascending: true });

      if (dashboardError) throw dashboardError;

      // Processar dados
      const totalCost = costReport?.reduce((sum: number, item: any) => sum + parseFloat(item.total_cost_usd || 0), 0) || 0;
      const totalTokens = costReport?.reduce((sum: number, item: any) => sum + parseInt(item.total_tokens || 0), 0) || 0;
      const totalRequests = costReport?.reduce((sum: number, item: any) => sum + parseInt(item.total_requests || 0), 0) || 0;

      const costByService = costReport?.map((item: any) => ({
        service: getServiceDisplayName(item.service_type),
        cost: parseFloat(item.total_cost_usd || 0),
        percentage: totalCost > 0 ? (parseFloat(item.total_cost_usd || 0) / totalCost) * 100 : 0
      })) || [];

      const dailyCosts = dashboardData?.map((item: any) => ({
        date: new Date(item.date).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
        cost: parseFloat(item.total_cost_usd || 0),
        tokens: parseInt(item.total_tokens || 0),
        requests: parseInt(item.requests || 0)
      })) || [];

      setMetrics({
        totalCost,
        totalTokens,
        totalRequests,
        avgCostPerRequest: totalRequests > 0 ? totalCost / totalRequests : 0,
        successRate: costReport?.reduce((sum: number, item: any) => sum + parseFloat(item.success_rate || 0), 0) / (costReport?.length || 1) || 0,
        topModels: costReport?.slice(0, 5).map((item: any) => ({
          model: item.model_used,
          cost: parseFloat(item.total_cost_usd || 0),
          requests: parseInt(item.total_requests || 0)
        })) || [],
        costByService,
        dailyCosts,
        userLimits: []
      });

    } catch (error) {
      console.error('Erro ao carregar métricas de custo:', error);
    }
  };

  const loadUserMetrics = async () => {
    try {
      const { data, error } = await supabase
        .from('v_user_ai_summary')
        .select('*')
        .order('total_cost_usd', { ascending: false })
        .limit(20);

      if (error) throw error;

      // Para cada usuário, verificar limites
      const usersWithLimits = await Promise.all(
        (data || []).map(async (user: any) => {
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
            return { ...user, within_limits: true };
          }
        })
      );

      setUserMetrics(usersWithLimits);
    } catch (error) {
      console.error('Erro ao carregar métricas de usuário:', error);
    }
  };

  const loadAlertas = async () => {
    try {
      // Buscar usuários próximos do limite
      const usuariosProximosLimite = userMetrics.filter(user => {
        const correctionUsage = (user.corrections_count || 0) / (user.corrections_limit || 1);
        const chatUsage = (user.chat_messages_count || 0) / (user.chat_messages_limit || 1);
        return correctionUsage > 0.8 || chatUsage > 0.8;
      });

      // Buscar erros recentes
      const { data: recentErrors, error } = await supabase
        .from('ai_api_usage_logs')
        .select('*')
        .eq('success', false)
        .gte('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())
        .order('created_at', { ascending: false })
        .limit(10);

      const alertasGerados = [
        ...usuariosProximosLimite.map(user => ({
          tipo: 'limite',
          titulo: 'Usuário próximo do limite',
          descricao: `${user.nome_completo} está usando ${Math.round(((user.corrections_count || 0) / (user.corrections_limit || 1)) * 100)}% do limite de correções`,
          severidade: 'warning',
          usuario: user.nome_completo,
          data: new Date().toISOString()
        })),
        ...(recentErrors || []).map((error: any) => ({
          tipo: 'erro',
          titulo: 'Erro na API de IA',
          descricao: error.error_message || 'Erro desconhecido',
          severidade: 'error',
          servico: error.service_type,
          data: error.created_at
        }))
      ];

      setAlertas(alertasGerados.slice(0, 10));
    } catch (error) {
      console.error('Erro ao carregar alertas:', error);
    }
  };

  const getServiceDisplayName = (serviceType: string) => {
    const names: { [key: string]: string } = {
      'correction_pipeline': 'Correções',
      'chat_tutor': 'Chat Tutor',
      'chat_summary': 'Resumos',
      'embeddings': 'Embeddings',
      'rag_search': 'Busca RAG',
      'ocr': 'OCR',
      'other': 'Outros'
    };
    return names[serviceType] || serviceType;
  };

  const exportarRelatorio = async () => {
    try {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - parseInt(periodo));

      const { data, error } = await supabase
        .rpc('get_ai_cost_report', {
          p_start_date: startDate.toISOString(),
          p_end_date: new Date().toISOString(),
          p_user_id: null
        });

      if (error) throw error;

      // Converter para CSV
      const csvContent = [
        ['Serviço', 'Modelo', 'Requisições', 'Tokens', 'Custo (USD)', 'Taxa de Sucesso'],
        ...(data || []).map((item: any) => [
          getServiceDisplayName(item.service_type),
          item.model_used,
          item.total_requests,
          item.total_tokens,
          item.total_cost_usd,
          `${item.success_rate}%`
        ])
      ].map(row => row.join(',')).join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `relatorio-custos-ia-${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Erro ao exportar relatório:', error);
    }
  };

  const filteredUserMetrics = userMetrics.filter(user => 
    !filtroUsuario || 
    user.nome_completo?.toLowerCase().includes(filtroUsuario.toLowerCase()) ||
    user.email?.toLowerCase().includes(filtroUsuario.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="h-8 w-8 animate-spin text-blue-500" />
        <span className="ml-2 text-lg">Carregando dados de custos...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Custos de IA</h1>
          <p className="text-gray-600">Monitoramento e controle de gastos com APIs de IA</p>
        </div>
        <div className="flex gap-2">
          <Select value={periodo} onValueChange={setPeriodo}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="1">Hoje</SelectItem>
              <SelectItem value="7">7 dias</SelectItem>
              <SelectItem value="30">30 dias</SelectItem>
              <SelectItem value="90">90 dias</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={loadDashboardData} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            Atualizar
          </Button>
          <Button onClick={exportarRelatorio} variant="outline" size="sm">
            <Download className="h-4 w-4 mr-2" />
            Exportar
          </Button>
        </div>
      </div>

      {/* Alertas */}
      {alertas.length > 0 && (
        <Card className="border-orange-200 bg-orange-50">
          <CardHeader>
            <CardTitle className="flex items-center text-orange-800">
              <AlertTriangle className="h-5 w-5 mr-2" />
              Alertas ({alertas.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {alertas.slice(0, 3).map((alerta, index) => (
                <div key={index} className="flex items-center justify-between p-2 bg-white rounded border">
                  <div className="flex items-center">
                    {alerta.severidade === 'error' ? (
                      <XCircle className="h-4 w-4 text-red-500 mr-2" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 text-orange-500 mr-2" />
                    )}
                    <div>
                      <p className="font-medium text-sm">{alerta.titulo}</p>
                      <p className="text-xs text-gray-600">{alerta.descricao}</p>
                    </div>
                  </div>
                  <Badge variant={alerta.severidade === 'error' ? 'destructive' : 'secondary'}>
                    {alerta.tipo}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Métricas Principais */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Custo Total</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ${metrics?.totalCost.toFixed(4) || '0.0000'}
            </div>
            <p className="text-xs text-muted-foreground">
              Últimos {periodo} dias
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total de Tokens</CardTitle>
            <Zap className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {(metrics?.totalTokens || 0).toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">
              Tokens processados
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Requisições</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {(metrics?.totalRequests || 0).toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">
              Chamadas de API
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Taxa de Sucesso</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {metrics?.successRate.toFixed(1) || '0.0'}%
            </div>
            <p className="text-xs text-muted-foreground">
              Requisições bem-sucedidas
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs com Análises */}
      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Visão Geral</TabsTrigger>
          <TabsTrigger value="services">Por Serviço</TabsTrigger>
          <TabsTrigger value="users">Por Usuário</TabsTrigger>
          <TabsTrigger value="models">Por Modelo</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Gráfico de Custos Diários */}
            <Card>
              <CardHeader>
                <CardTitle>Custos Diários</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={metrics?.dailyCosts || []}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip 
                      formatter={(value: any, name: string) => [
                        name === 'cost' ? `$${value.toFixed(4)}` : value.toLocaleString(),
                        name === 'cost' ? 'Custo' : name === 'tokens' ? 'Tokens' : 'Requisições'
                      ]}
                    />
                    <Area type="monotone" dataKey="cost" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.3} />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Distribuição por Serviço */}
            <Card>
              <CardHeader>
                <CardTitle>Custos por Serviço</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={metrics?.costByService || []}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ service, percentage }) => `${service} (${percentage.toFixed(1)}%)`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="cost"
                    >
                      {(metrics?.costByService || []).map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value: any) => [`$${value.toFixed(4)}`, 'Custo']} />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="services" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Análise por Serviço</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {metrics?.costByService.map((service, index) => (
                  <div key={service.service} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center">
                      <div 
                        className="w-4 h-4 rounded mr-3"
                        style={{ backgroundColor: COLORS[index % COLORS.length] }}
                      />
                      <div>
                        <p className="font-medium">{service.service}</p>
                        <p className="text-sm text-gray-600">{service.percentage.toFixed(1)}% do total</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold">${service.cost.toFixed(4)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="users" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                Usuários por Custo
                <div className="flex items-center space-x-2">
                  <Search className="h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Buscar usuário..."
                    value={filtroUsuario}
                    onChange={(e) => setFiltroUsuario(e.target.value)}
                    className="w-64"
                  />
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {filteredUserMetrics.map((user) => (
                  <div key={user.user_id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center">
                      <div className="mr-3">
                        {user.within_limits ? (
                          <CheckCircle className="h-5 w-5 text-green-500" />
                        ) : (
                          <AlertTriangle className="h-5 w-5 text-red-500" />
                        )}
                      </div>
                      <div>
                        <p className="font-medium">{user.nome_completo || 'Nome não disponível'}</p>
                        <p className="text-sm text-gray-600">{user.email}</p>
                        <div className="flex items-center space-x-4 mt-1">
                          <Badge variant="outline">{user.plan_name || 'Sem plano'}</Badge>
                          <span className="text-xs text-gray-500">
                            {user.corrections_count || 0} correções • {user.chat_messages_count || 0} chats
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold">${(user.total_cost_usd || 0).toFixed(4)}</p>
                      <p className="text-xs text-gray-500">
                        {user.last_activity ? new Date(user.last_activity).toLocaleDateString('pt-BR') : 'Sem atividade'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="models" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Top Modelos por Custo</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={metrics?.topModels || []}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="model" />
                  <YAxis />
                  <Tooltip 
                    formatter={(value: any, name: string) => [
                      name === 'cost' ? `$${value.toFixed(4)}` : value.toLocaleString(),
                      name === 'cost' ? 'Custo' : 'Requisições'
                    ]}
                  />
                  <Bar dataKey="cost" fill="#3b82f6" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}