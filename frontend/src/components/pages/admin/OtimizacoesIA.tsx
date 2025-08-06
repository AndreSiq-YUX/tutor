import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card';
import { Button } from '../../ui/button';
import { Badge } from '../../ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../ui/select';
import { Progress } from '../../ui/progress';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar } from 'recharts';
import { aiOptimizationService, UsagePattern, PromptOptimization, OptimizationRecommendation, CacheMetrics } from '../../../services/aiOptimizationService';
import {
  TrendingUp,
  TrendingDown,
  Zap,
  Target,
  Lightbulb,
  CheckCircle,
  Clock,
  AlertTriangle,
  DollarSign,
  BarChart3,
  PieChart as PieChartIcon,
  RefreshCw,
  Download,
  Play,
  Pause,
  Settings,
  Brain,
  Database,
  MessageSquare,
  FileText,
  Activity,
  Gauge
} from 'lucide-react';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#84cc16'];

export function OtimizacoesIA() {
  const [loading, setLoading] = useState(true);
  const [periodo, setPeriodo] = useState('30');
  const [patterns, setPatterns] = useState<UsagePattern[]>([]);
  const [promptOptimizations, setPromptOptimizations] = useState<PromptOptimization[]>([]);
  const [recommendations, setRecommendations] = useState<OptimizationRecommendation[]>([]);
  const [cacheMetrics, setCacheMetrics] = useState<CacheMetrics[]>([]);
  const [roiData, setRoiData] = useState<any>(null);

  useEffect(() => {
    loadOptimizationData();
  }, [periodo]);

  const loadOptimizationData = async () => {
    setLoading(true);
    try {
      await Promise.all([
        loadUsagePatterns(),
        loadPromptOptimizations(),
        loadRecommendations(),
        loadCacheMetrics(),
        loadROIData()
      ]);
    } catch (error) {
      console.error('Erro ao carregar dados de otimização:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadUsagePatterns = async () => {
    try {
      const data = await aiOptimizationService.analyzeUsagePatterns(parseInt(periodo));
      setPatterns(data);
    } catch (error) {
      console.error('Erro ao carregar padrões:', error);
    }
  };

  const loadPromptOptimizations = async () => {
    try {
      const data = await aiOptimizationService.analyzePromptOptimizations();
      setPromptOptimizations(data);
    } catch (error) {
      console.error('Erro ao carregar otimizações de prompt:', error);
    }
  };

  const loadRecommendations = async () => {
    try {
      const data = await aiOptimizationService.generateOptimizationRecommendations();
      setRecommendations(data);
    } catch (error) {
      console.error('Erro ao carregar recomendações:', error);
    }
  };

  const loadCacheMetrics = async () => {
    try {
      const data = await aiOptimizationService.getCacheMetrics();
      setCacheMetrics(data);
    } catch (error) {
      console.error('Erro ao carregar métricas de cache:', error);
    }
  };

  const loadROIData = async () => {
    try {
      const data = await aiOptimizationService.calculateOptimizationROI(parseInt(periodo));
      setRoiData(data);
    } catch (error) {
      console.error('Erro ao carregar dados de ROI:', error);
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critical': return 'bg-red-500';
      case 'high': return 'bg-orange-500';
      case 'medium': return 'bg-yellow-500';
      case 'low': return 'bg-green-500';
      default: return 'bg-gray-500';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'implemented': return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'in_progress': return <Clock className="h-4 w-4 text-blue-500" />;
      case 'pending': return <AlertTriangle className="h-4 w-4 text-orange-500" />;
      default: return <AlertTriangle className="h-4 w-4 text-gray-500" />;
    }
  };

  const getServiceIcon = (serviceType: string) => {
    switch (serviceType) {
      case 'correction_pipeline': return <FileText className="h-4 w-4" />;
      case 'chat_tutor': return <MessageSquare className="h-4 w-4" />;
      case 'embeddings': return <Database className="h-4 w-4" />;
      default: return <Activity className="h-4 w-4" />;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="h-8 w-8 animate-spin text-blue-500" />
        <span className="ml-2 text-lg">Analisando oportunidades de otimização...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Otimizações de IA</h1>
          <p className="text-gray-600">Análise inteligente e recomendações para redução de custos</p>
        </div>
        <div className="flex gap-2">
          <Select value={periodo} onValueChange={setPeriodo}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">7 dias</SelectItem>
              <SelectItem value="30">30 dias</SelectItem>
              <SelectItem value="90">90 dias</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={loadOptimizationData} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            Atualizar
          </Button>
        </div>
      </div>

      {/* ROI Summary */}
      {roiData && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Economia Potencial</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                ${roiData.potential_monthly_savings.toFixed(2)}/mês
              </div>
              <p className="text-xs text-muted-foreground">
                {roiData.recommendations_count} oportunidades identificadas
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">ROI Anual</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {(roiData.annual_roi * 100).toFixed(0)}%
              </div>
              <p className="text-xs text-muted-foreground">
                Retorno sobre investimento
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Payback</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {roiData.payback_period_months.toFixed(1)} meses
              </div>
              <p className="text-xs text-muted-foreground">
                Tempo para recuperar investimento
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Alta Prioridade</CardTitle>
              <AlertTriangle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-orange-600">
                {roiData.high_priority_count}
              </div>
              <p className="text-xs text-muted-foreground">
                Recomendações críticas
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Tabs com Análises */}
      <Tabs defaultValue="recommendations" className="space-y-4">
        <TabsList>
          <TabsTrigger value="recommendations">Recomendações</TabsTrigger>
          <TabsTrigger value="patterns">Padrões de Uso</TabsTrigger>
          <TabsTrigger value="prompts">Otimização de Prompts</TabsTrigger>
          <TabsTrigger value="cache">Performance de Cache</TabsTrigger>
        </TabsList>

        <TabsContent value="recommendations" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Lightbulb className="h-5 w-5 mr-2" />
                Recomendações de Otimização ({recommendations.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {recommendations.map((rec) => (
                  <div key={rec.id} className="border rounded-lg p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex items-start space-x-3">
                        {getStatusIcon(rec.status)}
                        <div className="flex-1">
                          <div className="flex items-center space-x-2 mb-2">
                            <h3 className="font-semibold">{rec.title}</h3>
                            <Badge 
                              variant="outline" 
                              className={`${getPriorityColor(rec.priority)} text-white border-0`}
                            >
                              {rec.priority}
                            </Badge>
                            <Badge variant="secondary">{rec.type}</Badge>
                          </div>
                          <p className="text-sm text-gray-600 mb-3">{rec.description}</p>
                          <div className="flex items-center space-x-4 text-xs text-gray-500">
                            <span>💰 Economia: ${rec.estimated_savings.toFixed(2)}</span>
                            <span>⚡ Impacto: {rec.impact_score.toFixed(0)}%</span>
                            <span>🔧 Esforço: {rec.implementation_effort}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex space-x-2">
                        <Button size="sm" variant="outline">
                          <Settings className="h-4 w-4 mr-1" />
                          Configurar
                        </Button>
                        {rec.status === 'pending' && (
                          <Button size="sm">
                            <Play className="h-4 w-4 mr-1" />
                            Implementar
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="patterns" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {patterns.map((pattern, index) => (
              <Card key={pattern.pattern_type}>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span>{pattern.pattern_name}</span>
                    <Badge variant="outline">
                      {pattern.optimization_opportunity.toFixed(0)}% economia
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-gray-600 mb-4">{pattern.description}</p>
                  
                  <div className="space-y-3">
                    <div className="flex justify-between text-sm">
                      <span>Impacto no Custo:</span>
                      <span className="font-semibold">${pattern.cost_impact.toFixed(4)}</span>
                    </div>
                    
                    <div className="flex justify-between text-sm">
                      <span>Oportunidade:</span>
                      <span className="font-semibold text-green-600">
                        {pattern.optimization_opportunity.toFixed(0)}%
                      </span>
                    </div>

                    <Progress 
                      value={pattern.optimization_opportunity} 
                      className="h-2"
                    />
                  </div>

                  <div className="mt-4">
                    <h4 className="text-sm font-semibold mb-2">Recomendações:</h4>
                    <ul className="text-xs space-y-1">
                      {pattern.recommendations.map((rec, i) => (
                        <li key={i} className="flex items-start">
                          <span className="text-blue-500 mr-2">•</span>
                          {rec}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Visualização específica por tipo de padrão */}
                  {pattern.pattern_type === 'hourly' && pattern.data_points.length > 0 && (
                    <div className="mt-4">
                      <ResponsiveContainer width="100%" height={200}>
                        <BarChart data={pattern.data_points}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="hour" />
                          <YAxis />
                          <Tooltip />
                          <Bar 
                            dataKey="cost" 
                            fill={(entry: any) => entry.is_peak ? '#ef4444' : '#3b82f6'}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="prompts" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Brain className="h-5 w-5 mr-2" />
                Otimizações de Prompts
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {promptOptimizations.map((opt, index) => (
                  <div key={`${opt.service_type}-${index}`} className="border rounded-lg p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center space-x-2">
                        {getServiceIcon(opt.service_type)}
                        <h3 className="font-semibold capitalize">
                          {opt.service_type.replace('_', ' ')}
                        </h3>
                        <Badge 
                          variant={opt.implementation_status === 'implemented' ? 'default' : 'secondary'}
                        >
                          {opt.implementation_status}
                        </Badge>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-semibold text-green-600">
                          ${opt.cost_savings.toFixed(4)} por uso
                        </div>
                        <div className="text-xs text-gray-500">
                          {opt.quality_score * 100}% qualidade mantida
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-4 mb-4">
                      <div className="text-center">
                        <div className="text-2xl font-bold text-red-500">
                          {opt.current_prompt_length}
                        </div>
                        <div className="text-xs text-gray-500">Tokens Atuais</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-blue-500">
                          {opt.optimized_prompt_length}
                        </div>
                        <div className="text-xs text-gray-500">Tokens Otimizados</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-green-500">
                          -{opt.token_reduction}
                        </div>
                        <div className="text-xs text-gray-500">Redução</div>
                      </div>
                    </div>

                    <Progress 
                      value={(opt.token_reduction / opt.current_prompt_length) * 100} 
                      className="h-2 mb-3"
                    />

                    <div className="flex justify-between items-center">
                      <div className="text-sm text-gray-600">
                        Redução de {((opt.token_reduction / opt.current_prompt_length) * 100).toFixed(1)}% nos tokens
                      </div>
                      <div className="flex space-x-2">
                        <Button size="sm" variant="outline">
                          <Settings className="h-4 w-4 mr-1" />
                          Testar
                        </Button>
                        {opt.implementation_status === 'suggested' && (
                          <Button size="sm">
                            <Play className="h-4 w-4 mr-1" />
                            Implementar
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="cache" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Métricas de Cache */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Database className="h-5 w-5 mr-2" />
                  Performance de Cache
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {cacheMetrics.map((cache) => (
                    <div key={cache.cache_type} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="font-semibold capitalize">
                          {cache.cache_type.replace('_', ' ')}
                        </h3>
                        <Badge 
                          variant={cache.hit_rate > 40 ? 'default' : cache.hit_rate > 25 ? 'secondary' : 'destructive'}
                        >
                          {cache.hit_rate.toFixed(0)}% hit rate
                        </Badge>
                      </div>

                      <div className="grid grid-cols-2 gap-4 mb-3">
                        <div>
                          <div className="text-lg font-bold text-green-600">
                            {cache.cache_hits}
                          </div>
                          <div className="text-xs text-gray-500">Cache Hits</div>
                        </div>
                        <div>
                          <div className="text-lg font-bold text-red-500">
                            {cache.cache_misses}
                          </div>
                          <div className="text-xs text-gray-500">Cache Misses</div>
                        </div>
                      </div>

                      <Progress value={cache.hit_rate} className="h-2 mb-3" />

                      <div className="flex justify-between text-sm">
                        <span>Economia Líquida:</span>
                        <span className="font-semibold text-green-600">
                          ${cache.net_savings.toFixed(4)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Gráfico de Performance */}
            <Card>
              <CardHeader>
                <CardTitle>Comparação de Performance</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <RadarChart data={cacheMetrics.map(cache => ({
                    cache_type: cache.cache_type.replace('_', ' '),
                    hit_rate: cache.hit_rate,
                    efficiency: (cache.net_savings / cache.cost_savings) * 100,
                    volume: (cache.total_requests / 1000) * 10 // Normalizar para escala
                  }))}>
                    <PolarGrid />
                    <PolarAngleAxis dataKey="cache_type" />
                    <PolarRadiusAxis angle={90} domain={[0, 100]} />
                    <Radar
                      name="Hit Rate"
                      dataKey="hit_rate"
                      stroke="#3b82f6"
                      fill="#3b82f6"
                      fillOpacity={0.3}
                    />
                    <Radar
                      name="Efficiency"
                      dataKey="efficiency"
                      stroke="#10b981"
                      fill="#10b981"
                      fillOpacity={0.3}
                    />
                    <Tooltip />
                  </RadarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          {/* Recomendações de Cache */}
          <Card>
            <CardHeader>
              <CardTitle>Recomendações de Cache</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {cacheMetrics
                  .filter(cache => cache.hit_rate < 40)
                  .map((cache) => (
                    <div key={`rec-${cache.cache_type}`} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center space-x-3">
                        <Gauge className="h-5 w-5 text-orange-500" />
                        <div>
                          <p className="font-medium">
                            Melhorar cache de {cache.cache_type.replace('_', ' ')}
                          </p>
                          <p className="text-sm text-gray-600">
                            Hit rate atual: {cache.hit_rate.toFixed(0)}% (meta: 40%+)
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-semibold text-green-600">
                          +${(cache.net_savings * 2).toFixed(4)} potencial
                        </div>
                        <Button size="sm" variant="outline" className="mt-1">
                          Otimizar
                        </Button>
                      </div>
                    </div>
                  ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}