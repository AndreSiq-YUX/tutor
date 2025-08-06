import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card';
import { Button } from '../../ui/button';
import { Badge } from '../../ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../ui/select';
import { Progress } from '../../ui/progress';
import { Switch } from '../../ui/switch';
import { Input } from '../../ui/input';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area } from 'recharts';
import { supabase } from '../../../services/supabase';
import {
  Database,
  Zap,
  TrendingUp,
  TrendingDown,
  RefreshCw,
  Trash2,
  Settings,
  Activity,
  Clock,
  HardDrive,
  Target,
  AlertTriangle,
  CheckCircle,
  Play,
  Pause,
  BarChart3,
  PieChart as PieChartIcon,
  Download,
  Upload
} from 'lucide-react';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

interface CacheStats {
  total_entries: number;
  hit_rate: number;
  storage_usage: number;
  most_accessed: any[];
  cache_by_type: { [key: string]: number };
  performance_metrics: {
    avg_retrieval_time: number;
    cache_efficiency: number;
    storage_efficiency: number;
  };
  efficiency_score: number;
  recommendations: string[];
  health_status: string;
}

interface CacheConfig {
  config_name: string;
  config_value: any;
  description: string;
  is_active: boolean;
}

export function CacheManagement() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<CacheStats | null>(null);
  const [configs, setConfigs] = useState<CacheConfig[]>([]);
  const [testResults, setTestResults] = useState<any>(null);
  const [autoCleanup, setAutoCleanup] = useState(true);
  const [cleanupInterval, setCleanupInterval] = useState(300);

  useEffect(() => {
    loadCacheData();
    
    // Auto-refresh a cada 30 segundos
    const interval = setInterval(loadCacheData, 30000);
    return () => clearInterval(interval);
  }, []);

  const loadCacheData = async () => {
    setLoading(true);
    try {
      await Promise.all([
        loadCacheStats(),
        loadCacheConfigs()
      ]);
    } catch (error) {
      console.error('Erro ao carregar dados do cache:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadCacheStats = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('cache-manager', {
        body: { action: 'stats' }
      });

      if (error) throw error;
      setStats(data.result);
    } catch (error) {
      console.error('Erro ao carregar estatísticas:', error);
    }
  };

  const loadCacheConfigs = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('cache-manager', {
        body: { 
          action: 'config',
          data: { action: 'get' }
        }
      });

      if (error) throw error;
      setConfigs(data.result.configs || []);
    } catch (error) {
      console.error('Erro ao carregar configurações:', error);
    }
  };

  const performCleanup = async (type: 'expired' | 'least_used' = 'expired') => {
    try {
      const { data, error } = await supabase.functions.invoke('cache-manager', {
        body: { 
          action: 'cleanup',
          data: { type }
        }
      });

      if (error) throw error;
      
      console.log('Limpeza realizada:', data.result);
      await loadCacheStats(); // Recarregar estatísticas
    } catch (error) {
      console.error('Erro na limpeza:', error);
    }
  };

  const optimizeCache = async (apply: boolean = false) => {
    try {
      const { data, error } = await supabase.functions.invoke('cache-manager', {
        body: { 
          action: 'optimize',
          data: { apply_optimizations: apply }
        }
      });

      if (error) throw error;
      
      console.log('Otimização:', data.result);
      if (apply) {
        await loadCacheStats();
      }
      
      return data.result;
    } catch (error) {
      console.error('Erro na otimização:', error);
    }
  };

  const testCacheSystem = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('cache-manager', {
        body: { action: 'test' }
      });

      if (error) throw error;
      setTestResults(data.result);
    } catch (error) {
      console.error('Erro no teste:', error);
    }
  };

  const updateConfig = async (configName: string, newValue: any) => {
    try {
      const { data, error } = await supabase.functions.invoke('cache-manager', {
        body: { 
          action: 'config',
          data: { 
            action: 'update',
            config_name: configName,
            config_value: newValue
          }
        }
      });

      if (error) throw error;
      await loadCacheConfigs();
    } catch (error) {
      console.error('Erro ao atualizar configuração:', error);
    }
  };

  const getHealthColor = (status: string) => {
    switch (status) {
      case 'excellent': return 'text-green-600 bg-green-100';
      case 'good': return 'text-blue-600 bg-blue-100';
      case 'fair': return 'text-yellow-600 bg-yellow-100';
      case 'poor': return 'text-red-600 bg-red-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="h-8 w-8 animate-spin text-blue-500" />
        <span className="ml-2 text-lg">Carregando dados do cache...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Gerenciamento de Cache</h1>
          <p className="text-gray-600">Sistema inteligente de cache para otimização de performance</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={testCacheSystem} variant="outline" size="sm">
            <Activity className="h-4 w-4 mr-2" />
            Testar Sistema
          </Button>
          <Button onClick={loadCacheData} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            Atualizar
          </Button>
        </div>
      </div>

      {/* Status Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Status do Cache</CardTitle>
              <Database className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="flex items-center space-x-2">
                <Badge className={getHealthColor(stats.health_status)}>
                  {stats.health_status}
                </Badge>
                <span className="text-2xl font-bold">
                  {stats.efficiency_score}/100
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                Score de eficiência
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Hit Rate</CardTitle>
              <Target className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {stats.hit_rate.toFixed(1)}%
              </div>
              <Progress value={stats.hit_rate} className="h-2 mt-2" />
              <p className="text-xs text-muted-foreground">
                Taxa de acerto do cache
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Entradas Ativas</CardTitle>
              <BarChart3 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {stats.total_entries.toLocaleString()}
              </div>
              <p className="text-xs text-muted-foreground">
                Itens no cache
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Uso de Storage</CardTitle>
              <HardDrive className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {formatBytes(stats.storage_usage)}
              </div>
              <p className="text-xs text-muted-foreground">
                Espaço utilizado
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Recomendações */}
      {stats && stats.recommendations.length > 0 && (
        <Card className="border-blue-200 bg-blue-50">
          <CardHeader>
            <CardTitle className="flex items-center text-blue-800">
              <AlertTriangle className="h-5 w-5 mr-2" />
              Recomendações ({stats.recommendations.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {stats.recommendations.map((rec, index) => (
                <div key={index} className="flex items-start p-2 bg-white rounded border">
                  <CheckCircle className="h-4 w-4 text-blue-500 mr-2 mt-0.5" />
                  <p className="text-sm text-blue-800">{rec}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Tabs principais */}
      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Visão Geral</TabsTrigger>
          <TabsTrigger value="performance">Performance</TabsTrigger>
          <TabsTrigger value="config">Configurações</TabsTrigger>
          <TabsTrigger value="maintenance">Manutenção</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          {stats && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Distribuição por Tipo */}
              <Card>
                <CardHeader>
                  <CardTitle>Cache por Tipo</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={Object.entries(stats.cache_by_type).map(([type, count]) => ({
                          name: type,
                          value: count,
                          percentage: ((count / stats.total_entries) * 100).toFixed(1)
                        }))}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percentage }) => `${name} (${percentage}%)`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {Object.entries(stats.cache_by_type).map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Itens Mais Acessados */}
              <Card>
                <CardHeader>
                  <CardTitle>Itens Mais Acessados</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {stats.most_accessed.slice(0, 5).map((item, index) => (
                      <div key={index} className="flex items-center justify-between p-2 border rounded">
                        <div className="flex items-center space-x-2">
                          <Badge variant="outline">{item.cache_type}</Badge>
                          <span className="text-sm font-medium truncate max-w-48">
                            {item.cache_key}
                          </span>
                        </div>
                        <div className="text-right">
                          <div className="text-sm font-bold">{item.hit_count} hits</div>
                          <div className="text-xs text-gray-500">
                            {formatBytes(item.content_size || 0)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>

        <TabsContent value="performance" className="space-y-4">
          {stats && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Tempo de Recuperação</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">
                    {stats.performance_metrics.avg_retrieval_time}ms
                  </div>
                  <p className="text-sm text-gray-600">Tempo médio</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Eficiência do Cache</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">
                    {stats.performance_metrics.cache_efficiency.toFixed(1)}%
                  </div>
                  <Progress value={stats.performance_metrics.cache_efficiency} className="h-2 mt-2" />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Eficiência de Storage</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">
                    {stats.performance_metrics.storage_efficiency.toFixed(1)}
                  </div>
                  <p className="text-sm text-gray-600">Hits por KB</p>
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>

        <TabsContent value="config" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {configs.map((config) => (
              <Card key={config.config_name}>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span className="capitalize">{config.config_name.replace('_', ' ')}</span>
                    <Switch 
                      checked={config.is_active}
                      onCheckedChange={(checked) => 
                        updateConfig(config.config_name, { ...config.config_value, is_active: checked })
                      }
                    />
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-gray-600 mb-3">{config.description}</p>
                  <div className="space-y-2">
                    {Object.entries(config.config_value).map(([key, value]) => (
                      <div key={key} className="flex items-center justify-between">
                        <span className="text-sm font-medium">{key}:</span>
                        <span className="text-sm">{String(value)}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="maintenance" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Limpeza Manual */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Trash2 className="h-5 w-5 mr-2" />
                  Limpeza Manual
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex space-x-2">
                  <Button 
                    onClick={() => performCleanup('expired')}
                    variant="outline"
                    className="flex-1"
                  >
                    <Clock className="h-4 w-4 mr-2" />
                    Limpar Expirados
                  </Button>
                  <Button 
                    onClick={() => performCleanup('least_used')}
                    variant="outline"
                    className="flex-1"
                  >
                    <TrendingDown className="h-4 w-4 mr-2" />
                    Limpar Menos Usados
                  </Button>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Switch 
                    checked={autoCleanup}
                    onCheckedChange={setAutoCleanup}
                  />
                  <span className="text-sm">Limpeza automática</span>
                </div>
                
                {autoCleanup && (
                  <div className="flex items-center space-x-2">
                    <span className="text-sm">Intervalo:</span>
                    <Input
                      type="number"
                      value={cleanupInterval}
                      onChange={(e) => setCleanupInterval(Number(e.target.value))}
                      className="w-20"
                    />
                    <span className="text-sm">segundos</span>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Otimização */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Zap className="h-5 w-5 mr-2" />
                  Otimização Automática
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button 
                  onClick={() => optimizeCache(false)}
                  variant="outline"
                  className="w-full"
                >
                  <Settings className="h-4 w-4 mr-2" />
                  Analisar Otimizações
                </Button>
                
                <Button 
                  onClick={() => optimizeCache(true)}
                  className="w-full"
                >
                  <Play className="h-4 w-4 mr-2" />
                  Aplicar Otimizações
                </Button>
              </CardContent>
            </Card>

            {/* Resultados de Teste */}
            {testResults && (
              <Card className="lg:col-span-2">
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Activity className="h-5 w-5 mr-2" />
                    Resultados do Teste
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-3 gap-4 mb-4">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-blue-600">
                        {testResults.tests_run}
                      </div>
                      <div className="text-sm text-gray-600">Testes Executados</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-green-600">
                        {testResults.tests_passed}
                      </div>
                      <div className="text-sm text-gray-600">Sucessos</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-red-600">
                        {testResults.tests_failed}
                      </div>
                      <div className="text-sm text-gray-600">Falhas</div>
                    </div>
                  </div>
                  
                  <Progress value={testResults.success_rate} className="h-2 mb-4" />
                  
                  <div className="space-y-2">
                    {testResults.details.map((test: any, index: number) => (
                      <div key={index} className="flex items-center justify-between p-2 border rounded">
                        <span className="font-medium">{test.test}</span>
                        <Badge variant={test.status === 'passed' ? 'default' : 'destructive'}>
                          {test.status}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}