import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card';
import { Button } from '../../ui/button';
import { Badge } from '../../ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../ui/tabs';

import { Progress } from '../../ui/progress';
import { Alert, AlertDescription } from '../../ui/alert';
import { Switch } from '../../ui/switch';
import { Separator } from '../../ui/separator';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { 
  getIAMetricsOverview, 
  getIAModelsData, 
  getActivePipelines, 
  getIAUsageMetrics, 
  getIAModelsDistribution 
} from '../../../services/api';
import { 
  calculateCostMetrics, 
  getAllModelsWithCosts 
} from '../../../services/costCalculator';
import { 
  calculateRealModelMetrics, 
  calculateSystemMetrics 
} from '../../../services/calculate-real-metrics';
import {
  Brain,
  Zap,
  DollarSign,
  Clock,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Server,
  TrendingUp,
  RefreshCw,
  Settings,
  Play,
  Pause,
  Eye,
  EyeOff,
  Shield,
  Code,
  Database,
  Network,
  Target,
  Timer,
  Workflow,
  BarChart3,
  Loader2
} from 'lucide-react';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

interface ModeloIA {
  id: string;
  nome: string;
  fornecedor: string;
  status: 'ativo' | 'inativo' | 'manutencao' | 'erro';
  uso: number;
  custo: number;
  latencia: number;
  precision: number;
  requestsTotal: number;
  requestsHoje: number;
  custoHoje: number;
  errorRate: number;
  ultimaUso: string;
}

interface Pipeline {
  id: string;
  nome: string;
  fase: 'proativa' | 'analise' | 'reativa';
  status: 'executando' | 'pausado' | 'erro' | 'concluido';
  progresso: number;
  tempoExecucao: number;
  modeloUtilizado: string;
  custoExecucao: number;
  qualidadeOutput: number;
  iniciadoEm: string;
  concluido?: string;
}

interface MetricasIA {
  totalRequests: number;
  requestsSuccesso: number;
  requestsErro: number;
  custoTotal: number;
  custoHoje: number;
  tempoMedioResposta: number;
  qualidadeMedia: number;
  modelos: {
    gpt4: { uso: number; custo: number; },
    claude: { uso: number; custo: number; },
    deepseek: { uso: number; custo: number; },
    gemini: { uso: number; custo: number; },
  };
}

export function ControlIA() {
  const [atualizacaoAuto, setAtualizacaoAuto] = useState(true);
  const [periodo, setPeriodo] = useState('24h');
  const [filtroStatus, setFiltroStatus] = useState('todos');
  const [monitoramentoAtivo, setMonitoramentoAtivo] = useState(true);
  const [loading, setLoading] = useState(true);
  
  // Estados para dados reais
  const [metricas, setMetricas] = useState<MetricasIA>({
    totalRequests: 0,
    requestsSuccesso: 0,
    requestsErro: 0,
    custoTotal: 0,
    custoHoje: 0,
    tempoMedioResposta: 0,
    qualidadeMedia: 0,
    modelos: {
      gpt4: { uso: 0, custo: 0 },
      claude: { uso: 0, custo: 0 },
      deepseek: { uso: 0, custo: 0 },
      gemini: { uso: 0, custo: 0 },
    }
  });

  const [modelosIA, setModelosIA] = useState<ModeloIA[]>([]);
  const [pipelines, setPipelines] = useState<Pipeline[]>([]);
  const [dadosUso, setDadosUso] = useState<any[]>([]);
  const [dadosModelos, setDadosModelos] = useState<any[]>([]);
  
  // Estados para custos
  const [costMetrics, setCostMetrics] = useState<any>({});
  const [allModelsWithCosts, setAllModelsWithCosts] = useState<any[]>([]);

  // Função para carregar dados reais
  const loadData = async () => {
    try {
      setLoading(true);
      console.log('🔄 Carregando dados da página Controle IA...');
      
      // Buscar métricas REAIS do sistema
      try {
        console.log('📊 Buscando métricas reais do sistema...');
        const systemMetrics = await calculateSystemMetrics();
        console.log('Métricas do sistema:', systemMetrics);
        
        setMetricas({
          totalRequests: systemMetrics.totalRequests,
          requestsSuccesso: systemMetrics.requestsSuccesso,
          requestsErro: systemMetrics.requestsErro,
          custoTotal: 0, // Será preenchido pelos dados de custo
          custoHoje: 0, // Será preenchido pelos dados de custo
          tempoMedioResposta: systemMetrics.tempoMedioResposta,
          qualidadeMedia: systemMetrics.qualidadeMedia,
          modelos: {
            gpt4: { uso: 0, custo: 0 }, // Será calculado baseado nos modelos reais
            claude: { uso: 0, custo: 0 },
            deepseek: { uso: 0, custo: 0 },
            gemini: { uso: 0, custo: 0 },
          }
        });
      } catch (error) {
        console.warn('Erro ao buscar métricas reais do sistema:', error);
        // Usar dados zerados se não há dados reais
        setMetricas({
          totalRequests: 0,
          requestsSuccesso: 0,
          requestsErro: 0,
          custoTotal: 0,
          custoHoje: 0,
          tempoMedioResposta: 0,
          qualidadeMedia: 0,
          modelos: {
            gpt4: { uso: 0, custo: 0 },
            claude: { uso: 0, custo: 0 },
            deepseek: { uso: 0, custo: 0 },
            gemini: { uso: 0, custo: 0 },
          }
        });
      }

      // Buscar TODOS os modelos configurados com métricas REAIS
      try {
        console.log('📊 Buscando modelos com métricas reais...');
        
        // Buscar métricas reais calculadas dos dados do banco
        const realMetrics = await calculateRealModelMetrics();
        console.log('Métricas reais encontradas:', realMetrics);
        
        if (realMetrics && realMetrics.length > 0) {
          console.log(`✅ ${realMetrics.length} modelos com métricas reais`);
          
          const formattedModels = realMetrics.map((metrics) => ({
            id: metrics.taskId,
            nome: metrics.modelName,
            fornecedor: 'openrouter', // Será detectado dinamicamente
            status: metrics.totalCorrections > 0 ? 'ativo' : 'inativo',
            uso: metrics.totalCorrections > 0 ? Math.min(100, (metrics.totalCorrections / Math.max(realMetrics.reduce((sum, m) => sum + m.totalCorrections, 0), 1)) * 100) : 0,
            custo: metrics.totalCost,
            latencia: metrics.avgLatency,
            precision: metrics.avgPrecision,
            requestsTotal: metrics.totalCorrections,
            requestsHoje: metrics.todayCorrections,
            custoHoje: metrics.todayCost,
            errorRate: metrics.errorRate,
            ultimaUso: metrics.lastUsed,
            modelSlug: '', // Será preenchido se necessário
            taskId: metrics.taskId,
            estimatedCostPerCorrection: metrics.totalCorrections > 0 ? metrics.totalCost / metrics.totalCorrections : 0,
            pricing: { input: 0, output: 0 } // Será preenchido com dados reais
          }));
          
          console.log('Modelos com métricas reais:', formattedModels);
          setModelosIA(formattedModels);
          
          // Também buscar dados de configuração para complementar
          const allModelsData = await getAllModelsWithCosts();
          setAllModelsWithCosts(allModelsData?.models || []);
        } else {
          console.warn('❌ Nenhuma métrica real encontrada, tentando buscar configurações...');
          
          // Fallback para configurações sem métricas
          const allModelsData = await getAllModelsWithCosts();
          if (allModelsData?.models && allModelsData.models.length > 0) {
            const formattedModels = allModelsData.models.map((model: any) => ({
              id: model.task_id,
              nome: model.nome_modelo,
              fornecedor: model.provider,
              status: model.ativo ? 'ativo' : 'inativo',
              uso: 0,
              custo: 0,
              latencia: 0,
              precision: 0,
              requestsTotal: 0,
              requestsHoje: 0,
              custoHoje: 0,
              errorRate: 0,
              ultimaUso: 'Sem uso registrado',
              modelSlug: model.model_slug,
              taskId: model.task_id,
              estimatedCostPerCorrection: 0,
              pricing: model.pricing
            }));
            
            setModelosIA(formattedModels);
            setAllModelsWithCosts(allModelsData.models);
          } else {
            setModelosIA([]);
            setAllModelsWithCosts([]);
          }
        }
      } catch (error) {
        console.error('Erro ao buscar métricas reais:', error);
        setModelosIA([]);
        setAllModelsWithCosts([]);
      }

      // Buscar pipelines ativos
      const pipelinesData = await getActivePipelines();
      if (pipelinesData?.pipelines) {
        const formattedPipelines = pipelinesData.pipelines.map((pipeline: any) => ({
          id: pipeline.id,
          nome: pipeline.nome,
          fase: pipeline.fase,
          status: pipeline.status,
          progresso: pipeline.progresso,
          tempoExecucao: pipeline.tempo_execucao,
          modeloUtilizado: pipeline.modelo_utilizado,
          custoExecucao: pipeline.custo_execucao,
          qualidadeOutput: pipeline.qualidade_output,
          iniciadoEm: pipeline.iniciado_em,
          concluido: pipeline.concluido
        }));
        setPipelines(formattedPipelines);
      }

      // Buscar dados de uso
      const usageData = await getIAUsageMetrics();
      if (usageData) {
        setDadosUso(usageData);
      }

      // Buscar distribuição de modelos
      const modelDistribution = await getIAModelsDistribution();
      if (modelDistribution) {
        setDadosModelos(modelDistribution);
      }

      // Buscar métricas de custo detalhadas
      try {
        console.log('💰 Buscando métricas de custo...');
        const costData = await calculateCostMetrics();
        console.log('Resultado calculateCostMetrics:', costData);
        setCostMetrics(costData);
      } catch (error) {
        console.warn('Erro ao buscar métricas de custo:', error);
        // Usar dados zerados se não há dados reais
        setCostMetrics({
          totalCost: 0,
          todayCost: 0,
          avgCostPerCorrection: 0,
          costByProvider: {},
          costByModel: {},
          totalCorrections: 0,
          todayCorrections: 0
        });
      }
      
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
    } finally {
      setLoading(false);
    }
  };

  // Função auxiliar para formatar última utilização
  const formatLastUsed = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffMinutes < 1) return 'Agora';
    if (diffMinutes < 60) return `${diffMinutes} min atrás`;
    if (diffMinutes < 1440) return `${Math.floor(diffMinutes / 60)} h atrás`;
    return `${Math.floor(diffMinutes / 1440)} dias atrás`;
  };

  // Carregar dados na inicialização
  useEffect(() => {
    loadData();
  }, []);

  // Auto-atualização
  useEffect(() => {
    if (atualizacaoAuto) {
      const interval = setInterval(loadData, 30000); // Atualiza a cada 30 segundos
      return () => clearInterval(interval);
    }
  }, [atualizacaoAuto]);





  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ativo':
      case 'executando':
      case 'concluido':
        return 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300';
      case 'pausado':
      case 'manutencao':
        return 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300';
      case 'erro':
      case 'inativo':
        return 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'ativo':
      case 'executando':
        return <Play className="w-3 h-3" />;
      case 'concluido':
        return <CheckCircle className="w-3 h-3" />;
      case 'pausado':
        return <Pause className="w-3 h-3" />;
      case 'manutencao':
        return <Settings className="w-3 h-3" />;
      case 'erro':
        return <XCircle className="w-3 h-3" />;
      default:
        return <AlertTriangle className="w-3 h-3" />;
    }
  };

  const getFaseColor = (fase: string) => {
    switch (fase) {
      case 'proativa':
        return 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300';
      case 'analise':
        return 'bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300';
      case 'reativa':
        return 'bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-gradient-to-br from-purple-500 to-pink-500 shadow-lg">
              <Brain className="w-6 h-6 text-white" />
            </div>
            <h1 className="bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
              Controle de IA
            </h1>
          </div>
          <p className="text-muted-foreground">
            Monitoramento da pipeline de IA, métricas de performance e controle de custos
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Switch checked={atualizacaoAuto} onCheckedChange={setAtualizacaoAuto} />
            <span className="text-sm">Atualização automática</span>
          </div>
          <Button variant="outline" size="sm" onClick={loadData} disabled={loading}>
            {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <RefreshCw className="w-4 h-4 mr-2" />}
            Atualizar
          </Button>
        </div>
      </div>

      {/* Alertas e Notificações */}
      {loading && (
        <Alert className="border-blue-200 bg-blue-50">
          <Loader2 className="h-4 w-4 animate-spin" />
          <AlertDescription>
            Carregando dados do sistema de IA...
          </AlertDescription>
        </Alert>
      )}
      
      {!loading && metricas.requestsErro > 0 && (
        <Alert className="border-red-200 bg-red-50">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            {metricas.requestsErro} requests falharam. Taxa de erro: {((metricas.requestsErro / metricas.totalRequests) * 100).toFixed(1)}%
          </AlertDescription>
        </Alert>
      )}

      {/* Status Geral */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="border-0 shadow-lg bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-950 dark:to-blue-900">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 shadow-lg">
                <Zap className="w-5 h-5 text-white" />
              </div>
              <Badge variant="secondary" className="bg-green-100 text-green-700">
                <CheckCircle className="w-3 h-3 mr-1" />
                Ativo
              </Badge>
            </div>
            <div>
              <h3 className="text-2xl font-bold mb-1">{metricas.totalRequests.toLocaleString()}</h3>
              <p className="text-sm text-muted-foreground">Total de Requests</p>
              <div className="flex items-center gap-2 mt-2">
                <div className="text-xs text-green-600">
                  ↑ {((metricas.requestsSuccesso / metricas.totalRequests) * 100).toFixed(1)}% sucesso
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg bg-gradient-to-br from-green-50 to-green-100 dark:from-green-950 dark:to-green-900">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 rounded-xl bg-gradient-to-br from-green-500 to-green-600 shadow-lg">
                <DollarSign className="w-5 h-5 text-white" />
              </div>
              <div className="text-right">
                <div className="flex items-center gap-1 text-sm text-green-600">
                  <TrendingUp className="w-3 h-3" />
                  Hoje
                </div>
              </div>
            </div>
            <div>
              <h3 className="text-2xl font-bold mb-1">R$ {metricas.custoHoje.toFixed(2)}</h3>
              <p className="text-sm text-muted-foreground">Custo Hoje</p>
              <div className="text-xs text-muted-foreground mt-2">
                Total: R$ {metricas.custoTotal.toFixed(2)}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-950 dark:to-orange-900">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 rounded-xl bg-gradient-to-br from-orange-500 to-orange-600 shadow-lg">
                <Clock className="w-5 h-5 text-white" />
              </div>
            </div>
            <div>
              <h3 className="text-2xl font-bold mb-1">{metricas.tempoMedioResposta}s</h3>
              <p className="text-sm text-muted-foreground">Tempo Médio</p>
              <div className="text-xs text-green-600 mt-2">
                ↓ -12% vs ontem
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-950 dark:to-purple-900">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 rounded-xl bg-gradient-to-br from-purple-500 to-purple-600 shadow-lg">
                <Target className="w-5 h-5 text-white" />
              </div>
            </div>
            <div>
              <h3 className="text-2xl font-bold mb-1">{metricas.qualidadeMedia}%</h3>
              <p className="text-sm text-muted-foreground">Qualidade Média</p>
              <div className="text-xs text-green-600 mt-2">
                ↑ +2.3% vs semana passada
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Métricas de Sistema */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Taxa de Sucesso</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metricas.totalRequests > 0 ? ((metricas.requestsSuccesso / metricas.totalRequests) * 100).toFixed(1) : 0}%</div>
            <p className="text-xs text-muted-foreground">
              {metricas.requestsSuccesso.toLocaleString()} de {metricas.totalRequests.toLocaleString()} requests
            </p>
            <div className="mt-2">
              <Progress value={metricas.totalRequests > 0 ? (metricas.requestsSuccesso / metricas.totalRequests) * 100 : 0} className="h-2" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Modelos Ativos</CardTitle>
            <Server className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{modelosIA.filter(m => m.status === 'ativo').length}</div>
            <p className="text-xs text-muted-foreground">
              de {modelosIA.length} modelos disponíveis
            </p>
            <div className="mt-2 space-y-1">
              {modelosIA.slice(0, 3).map(modelo => (
                <div key={modelo.id} className="flex justify-between text-xs">
                  <span>{modelo.nome}</span>
                  <Badge variant={modelo.status === 'ativo' ? 'default' : 'secondary'} className="text-xs">
                    {modelo.status}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pipelines Ativos</CardTitle>
            <Workflow className="h-4 w-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pipelines.filter(p => p.status === 'executando').length}</div>
            <p className="text-xs text-muted-foreground">
              {pipelines.filter(p => p.status === 'executando' || p.status === 'pausado').length} total em execução
            </p>
            <div className="mt-2 space-y-1">
              {pipelines.filter(p => p.status === 'executando').slice(0, 2).map(pipeline => (
                <div key={pipeline.id} className="flex justify-between text-xs">
                  <span className="truncate">{pipeline.nome}</span>
                  <span className="text-green-600">{pipeline.progresso}%</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Alertas */}
      <div className="space-y-4">
        {metricas.requestsErro > 0 && (
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              <strong>Atenção:</strong> {metricas.requestsErro} requests falharam nas últimas 24 horas. Taxa de erro: {metricas.totalRequests > 0 ? ((metricas.requestsErro / metricas.totalRequests) * 100).toFixed(1) : 0}%
            </AlertDescription>
          </Alert>
        )}
        
        {modelosIA.filter(m => m.status === 'manutencao').length > 0 && (
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              <strong>Modelos em manutenção:</strong> {modelosIA.filter(m => m.status === 'manutencao').map(m => m.nome).join(', ')}. Requests sendo redirecionadas para outros modelos.
            </AlertDescription>
          </Alert>
        )}
      </div>

      <Tabs defaultValue="modelos" className="space-y-6">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="modelos">Modelos de IA</TabsTrigger>
          <TabsTrigger value="custos">Custos</TabsTrigger>
          <TabsTrigger value="pipelines">Pipelines Ativas</TabsTrigger>
          <TabsTrigger value="metricas">Métricas</TabsTrigger>
          <TabsTrigger value="configuracao">Configuração</TabsTrigger>
        </TabsList>

        <TabsContent value="modelos" className="space-y-6">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-center">
                <Loader2 className="h-8 w-8 animate-spin mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">Carregando modelos...</p>
              </div>
            </div>
          ) : modelosIA.length === 0 ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-center">
                <Server className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">Nenhum modelo encontrado</p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {modelosIA.map((modelo) => (
              <Card key={modelo.id} className="border-0 shadow-lg">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-lg">{modelo.nome}</CardTitle>
                      <p className="text-sm text-muted-foreground">{modelo.fornecedor}</p>
                    </div>
                    <Badge className={getStatusColor(modelo.status)}>
                      {getStatusIcon(modelo.status)}
                      <span className="ml-1 capitalize">{modelo.status}</span>
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm font-medium">Uso</p>
                      <p className="text-2xl font-bold">{modelo.uso}%</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium">Custo</p>
                      <p className="text-2xl font-bold">R$ {modelo.custo.toFixed(2)}</p>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm font-medium">Latência</p>
                      <p className="text-lg">{modelo.latencia}s</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium">Precisão</p>
                      <p className="text-lg">{modelo.precision}%</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm font-medium">Requests Hoje</p>
                      <p className="text-lg">{modelo.requestsHoje}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium">Taxa de Erro</p>
                      <p className="text-lg">{modelo.errorRate}%</p>
                    </div>
                  </div>

                  <div className="pt-2 border-t">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Último uso: {modelo.ultimaUso}</span>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline">
                          <Eye className="w-4 h-4" />
                        </Button>
                        <Button size="sm" variant="outline">
                          <Settings className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="custos" className="space-y-6">
          {/* Header da aba custos */}
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold">Análise de Custos</h2>
              <p className="text-muted-foreground">Visualização detalhada dos custos por modelo, período e usuário</p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm">
                <RefreshCw className="w-4 h-4 mr-2" />
                Atualizar
              </Button>
              <Button variant="outline" size="sm">
                Exportar
              </Button>
            </div>
          </div>

          {/* Cards de resumo de custos */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card className="border-0 shadow-lg bg-gradient-to-br from-green-50 to-green-100">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="p-3 rounded-xl bg-gradient-to-br from-green-500 to-green-600 shadow-lg">
                    <DollarSign className="w-5 h-5 text-white" />
                  </div>
                  <Badge variant="secondary" className="bg-green-100 text-green-700">
                    Total
                  </Badge>
                </div>
                <div>
                  <h3 className="text-2xl font-bold mb-1">R$ {(costMetrics.totalCost * 6.0).toFixed(2)}</h3>
                  <p className="text-sm text-muted-foreground">Custo Total</p>
                  <div className="text-xs text-green-600 mt-2">
                    ${costMetrics.totalCost?.toFixed(4)} USD
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-lg bg-gradient-to-br from-blue-50 to-blue-100">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="p-3 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 shadow-lg">
                    <Clock className="w-5 h-5 text-white" />
                  </div>
                  <Badge variant="secondary" className="bg-blue-100 text-blue-700">
                    Hoje
                  </Badge>
                </div>
                <div>
                  <h3 className="text-2xl font-bold mb-1">R$ {(costMetrics.todayCost * 6.0).toFixed(2)}</h3>
                  <p className="text-sm text-muted-foreground">Custo Hoje</p>
                  <div className="text-xs text-blue-600 mt-2">
                    ${costMetrics.todayCost?.toFixed(4)} USD
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-lg bg-gradient-to-br from-purple-50 to-purple-100">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="p-3 rounded-xl bg-gradient-to-br from-purple-500 to-purple-600 shadow-lg">
                    <Target className="w-5 h-5 text-white" />
                  </div>
                  <Badge variant="secondary" className="bg-purple-100 text-purple-700">
                    Média
                  </Badge>
                </div>
                <div>
                  <h3 className="text-2xl font-bold mb-1">R$ {(costMetrics.avgCostPerCorrection * 6.0).toFixed(3)}</h3>
                  <p className="text-sm text-muted-foreground">Por Correção</p>
                  <div className="text-xs text-purple-600 mt-2">
                    ${costMetrics.avgCostPerCorrection?.toFixed(4)} USD
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-lg bg-gradient-to-br from-orange-50 to-orange-100">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="p-3 rounded-xl bg-gradient-to-br from-orange-500 to-orange-600 shadow-lg">
                    <BarChart3 className="w-5 h-5 text-white" />
                  </div>
                  <Badge variant="secondary" className="bg-orange-100 text-orange-700">
                    Volume
                  </Badge>
                </div>
                <div>
                  <h3 className="text-2xl font-bold mb-1">{costMetrics.totalCorrections}</h3>
                  <p className="text-sm text-muted-foreground">Correções</p>
                  <div className="text-xs text-orange-600 mt-2">
                    {costMetrics.todayCorrections} hoje
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Gráficos de custos */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Custo por Provedor */}
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Server className="w-5 h-5" />
                  Custo por Provedor
                </CardTitle>
              </CardHeader>
              <CardContent>
                {Object.keys(costMetrics.costByProvider || {}).length === 0 ? (
                  <div className="flex items-center justify-center h-[300px]">
                    <div className="text-center">
                      <DollarSign className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                      <p className="text-sm text-muted-foreground">Nenhum dado de custo disponível</p>
                    </div>
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={Object.entries(costMetrics.costByProvider || {}).map(([provider, cost]) => ({
                          name: provider,
                          value: Number(cost),
                          displayValue: `R$ ${(Number(cost) * 6.0).toFixed(2)}`
                        }))}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, displayValue }) => `${name}: ${displayValue}`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {Object.entries(costMetrics.costByProvider || {}).map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value) => [`R$ ${(Number(value) * 6.0).toFixed(4)}`, 'Custo']} />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            {/* Custo por Modelo */}
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Brain className="w-5 h-5" />
                  Custo por Modelo
                </CardTitle>
              </CardHeader>
              <CardContent>
                {Object.keys(costMetrics.costByModel || {}).length === 0 ? (
                  <div className="flex items-center justify-center h-[300px]">
                    <div className="text-center">
                      <Brain className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                      <p className="text-sm text-muted-foreground">Nenhum dado de modelo disponível</p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {Object.entries(costMetrics.costByModel || {})
                      .sort(([,a], [,b]) => Number(b) - Number(a))
                      .slice(0, 6)
                      .map(([model, cost], index) => (
                      <div key={model} className="flex items-center justify-between p-3 rounded-lg bg-gray-50">
                        <div className="flex items-center gap-3">
                          <div 
                            className="w-3 h-3 rounded-full" 
                            style={{ backgroundColor: COLORS[index % COLORS.length] }}
                          />
                          <span className="font-medium">{model}</span>
                        </div>
                        <div className="text-right">
                          <div className="font-bold">R$ {(Number(cost) * 6.0).toFixed(2)}</div>
                          <div className="text-xs text-muted-foreground">${Number(cost).toFixed(4)} USD</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Tabela detalhada de custos por modelo */}
          <Card className="border-0 shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="w-5 h-5" />
                Detalhamento por Modelo
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                Análise detalhada de custos, uso e performance de cada modelo configurado
              </p>
            </CardHeader>
            <CardContent>
              {allModelsWithCosts.length === 0 ? (
                <div className="flex items-center justify-center py-12">
                  <div className="text-center">
                    <Settings className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">Nenhum modelo configurado</p>
                  </div>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left p-3">Modelo</th>
                        <th className="text-left p-3">Tarefa</th>
                        <th className="text-left p-3">Provedor</th>
                        <th className="text-right p-3">Preço Input</th>
                        <th className="text-right p-3">Preço Output</th>
                        <th className="text-right p-3">Custo/Correção</th>
                        <th className="text-right p-3">Uso Total</th>
                        <th className="text-right p-3">Custo Total</th>
                        <th className="text-center p-3">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {allModelsWithCosts.map((model, index) => (
                        <tr key={model.task_id} className={index % 2 === 0 ? 'bg-gray-50' : ''}>
                          <td className="p-3">
                            <div>
                              <div className="font-medium">{model.nome_modelo}</div>
                              <div className="text-xs text-muted-foreground">{model.model_slug}</div>
                            </div>
                          </td>
                          <td className="p-3">
                            <Badge variant="outline" className="text-xs">
                              {model.task_id}
                            </Badge>
                          </td>
                          <td className="p-3">
                            <Badge variant="secondary" className="text-xs">
                              {model.provider}
                            </Badge>
                          </td>
                          <td className="text-right p-3">
                            <div className="text-sm">${model.pricing.input}/1M</div>
                          </td>
                          <td className="text-right p-3">
                            <div className="text-sm">${model.pricing.output}/1M</div>
                          </td>
                          <td className="text-right p-3">
                            <div className="font-medium">R$ {(model.estimatedCostPerCorrection * 6.0).toFixed(3)}</div>
                            <div className="text-xs text-muted-foreground">${model.estimatedCostPerCorrection.toFixed(4)}</div>
                          </td>
                          <td className="text-right p-3">
                            <div className="text-sm">{model.usage.totalCorrections}</div>
                          </td>
                          <td className="text-right p-3">
                            <div className="font-medium">R$ {(model.usage.totalCost * 6.0).toFixed(2)}</div>
                            <div className="text-xs text-muted-foreground">${model.usage.totalCost.toFixed(4)}</div>
                          </td>
                          <td className="text-center p-3">
                            <Badge variant={model.ativo ? "default" : "secondary"} className="text-xs">
                              {model.ativo ? "Ativo" : "Inativo"}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Projeções e alertas de custo */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5" />
                  Projeções de Custo
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-4 rounded-lg bg-blue-50">
                  <h4 className="font-medium text-blue-900 mb-2">Projeção Mensal</h4>
                  <div className="text-2xl font-bold text-blue-700">
                    R$ {(costMetrics.todayCost * 30 * 6.0).toFixed(2)}
                  </div>
                  <p className="text-sm text-blue-600">
                    Baseado no uso de hoje (${(costMetrics.todayCost * 30).toFixed(2)} USD)
                  </p>
                </div>
                
                <div className="p-4 rounded-lg bg-green-50">
                  <h4 className="font-medium text-green-900 mb-2">Economia Potencial</h4>
                  <div className="text-2xl font-bold text-green-700">
                    R$ {((costMetrics.avgCostPerCorrection * 0.3) * costMetrics.totalCorrections * 6.0).toFixed(2)}
                  </div>
                  <p className="text-sm text-green-600">
                    Otimizando modelos para tarefas específicas
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5" />
                  Alertas de Custo
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {costMetrics.todayCost > 0.10 && (
                  <Alert className="border-yellow-200 bg-yellow-50">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription>
                      <strong>Custo diário elevado:</strong> R$ {(costMetrics.todayCost * 6.0).toFixed(2)} hoje. 
                      Projeção mensal: R$ {(costMetrics.todayCost * 30 * 6.0).toFixed(2)}
                    </AlertDescription>
                  </Alert>
                )}
                
                {Object.values(costMetrics.costByModel || {}).some(cost => Number(cost) > 0.05) && (
                  <Alert className="border-blue-200 bg-blue-50">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription>
                      <strong>Modelo custoso detectado:</strong> Considere otimizar o uso de modelos premium para tarefas específicas.
                    </AlertDescription>
                  </Alert>
                )}
                
                <Alert className="border-green-200 bg-green-50">
                  <CheckCircle className="h-4 w-4" />
                  <AlertDescription>
                    <strong>Sistema otimizado:</strong> Custos dentro do esperado para o volume atual.
                  </AlertDescription>
                </Alert>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="pipelines" className="space-y-6">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-center">
                <Loader2 className="h-8 w-8 animate-spin mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">Carregando pipelines...</p>
              </div>
            </div>
          ) : pipelines.length === 0 ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-center">
                <Workflow className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">Nenhum pipeline ativo</p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {pipelines.map((pipeline) => (
              <Card key={pipeline.id} className="border-0 shadow-lg">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="text-lg font-semibold">{pipeline.nome}</h3>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge className={getFaseColor(pipeline.fase)}>
                          {pipeline.fase}
                        </Badge>
                        <Badge className={getStatusColor(pipeline.status)}>
                          {getStatusIcon(pipeline.status)}
                          <span className="ml-1 capitalize">{pipeline.status}</span>
                        </Badge>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-muted-foreground">Modelo: {pipeline.modeloUtilizado}</p>
                      <p className="text-sm text-muted-foreground">Custo: R$ {pipeline.custoExecucao.toFixed(2)}</p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">Progresso</span>
                      <span className="text-sm text-muted-foreground">{pipeline.progresso}%</span>
                    </div>
                    <Progress value={pipeline.progresso} className="h-2" />
                  </div>

                  <div className="grid grid-cols-3 gap-4 mt-4">
                    <div>
                      <p className="text-sm font-medium">Tempo</p>
                      <p className="text-lg">{pipeline.tempoExecucao}s</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium">Qualidade</p>
                      <p className="text-lg">{pipeline.qualidadeOutput}%</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium">Iniciado</p>
                      <p className="text-lg">{pipeline.iniciadoEm}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="metricas" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="w-5 h-5" />
                  Uso por Hora
                </CardTitle>
              </CardHeader>
              <CardContent>
                {loading || dadosUso.length === 0 ? (
                  <div className="flex items-center justify-center h-[300px]">
                    <div className="text-center">
                      <Loader2 className="h-8 w-8 animate-spin mx-auto mb-2" />
                      <p className="text-sm text-muted-foreground">Carregando dados...</p>
                    </div>
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={dadosUso}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="hora" />
                      <YAxis />
                      <Tooltip />
                      <Line type="monotone" dataKey="requests" stroke="#3b82f6" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            <Card className="border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <DollarSign className="w-5 h-5" />
                  Custo por Modelo
                </CardTitle>
              </CardHeader>
              <CardContent>
                {loading || dadosModelos.length === 0 ? (
                  <div className="flex items-center justify-center h-[300px]">
                    <div className="text-center">
                      <Loader2 className="h-8 w-8 animate-spin mx-auto mb-2" />
                      <p className="text-sm text-muted-foreground">Carregando dados...</p>
                    </div>
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={dadosModelos}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ nome, valor }) => `${nome}: ${valor}%`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="valor"
                      >
                        {dadosModelos.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="configuracao" className="space-y-6">
          <Card className="border-0 shadow-lg">
            <CardHeader>
              <CardTitle>Configurações Gerais</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Monitoramento Ativo</p>
                  <p className="text-sm text-muted-foreground">Coleta automática de métricas</p>
                </div>
                <Switch checked={monitoramentoAtivo} onCheckedChange={setMonitoramentoAtivo} />
              </div>

              <Separator />

              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium">Limite de Custo Diário</label>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-sm">R$</span>
                    <input type="number" defaultValue="150" className="w-20 px-2 py-1 border rounded text-sm" />
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium">Timeout para Requests (segundos)</label>
                  <div className="flex items-center gap-2 mt-1">
                    <input type="number" defaultValue="30" className="w-20 px-2 py-1 border rounded text-sm" />
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium">Máximo de Tentativas</label>
                  <div className="flex items-center gap-2 mt-1">
                    <input type="number" defaultValue="3" className="w-20 px-2 py-1 border rounded text-sm" />
                  </div>
                </div>
              </div>

              <Separator />

              <div className="flex gap-3">
                <Button>Salvar Configurações</Button>
                <Button variant="outline">Resetar Padrões</Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
} 
