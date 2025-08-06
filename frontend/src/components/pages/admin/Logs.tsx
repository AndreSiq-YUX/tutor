import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../ui/tabs';
import { Button } from '../../ui/button';
import { Input } from '../../ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../ui/select';
import { Badge } from '../../ui/badge';
import { 
  Activity, 
  AlertTriangle, 
  BarChart3, 
  Bug, 
  CheckCircle, 
  Clock, 
  DollarSign, 
  Download, 
  Filter, 
  HardDrive, 
  RefreshCw, 
  Search, 
  Server, 
  Shield, 
  TrendingUp, 
  Users, 
  Zap,
  Eye,
  AlertCircle,
  Info
} from 'lucide-react';
import { Progress } from '../../ui/progress';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../../ui/tooltip';
import { Alert, AlertDescription, AlertTitle } from '../../ui/alert';
import { 
  getSystemLogs, 
  getSystemMetrics, 
  getSystemStats, 
  getSystemAlerts, 
  type LogEntry, 
  type SystemMetrics,
  type AlertConfig 
} from '../../../services/api';

interface SystemStats {
  usuariosAtivos: number;
  redacoesCorrigidas: number;
  execucoesPipeline: number;
  custoHoje: number;
  qualidadeMedia: number;
  uptime: number;
  sistemaStatus: string;
}

export function Logs() {
  // Estados
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [metrics, setMetrics] = useState<SystemMetrics[]>([]);
  const [stats, setStats] = useState<SystemStats | null>(null);
  const [alerts, setAlerts] = useState<AlertConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(false);

  // Filtros
  const [filters, setFilters] = useState({
    level: 'todos',
    service: 'todos',
    periodo: '1h',
    search: '',
    limit: 100
  });

  const [metricsPeriod, setMetricsPeriod] = useState('1h');

  // Carregar dados iniciais
  useEffect(() => {
    loadData();
  }, [filters, metricsPeriod]);

  // Auto refresh
  useEffect(() => {
    if (!autoRefresh) return;
    
    const interval = setInterval(() => {
      loadData();
    }, 30000); // 30 segundos

    return () => clearInterval(interval);
  }, [autoRefresh, filters, metricsPeriod]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [logsData, metricsData, statsData, alertsData] = await Promise.all([
        getSystemLogs(filters),
        getSystemMetrics(metricsPeriod),
        getSystemStats(),
        getSystemAlerts()
      ]);

      setLogs(logsData);
      setMetrics(metricsData);
      setStats(statsData);
      setAlerts(alertsData);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const exportLogs = () => {
    const csvContent = [
      'Timestamp,Level,Service,Message,Duration,Cost,Model',
      ...logs.map(log => 
        `"${log.timestamp}","${log.level}","${log.service}","${log.message}","${log.duration || ''}","${log.cost || ''}","${log.model || ''}"`
      )
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `logs-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const getLevelColor = (level: string) => {
    switch (level) {
      case 'error': return 'bg-red-500 text-white';
      case 'warning': return 'bg-yellow-500 text-black';
      case 'info': return 'bg-blue-500 text-white';
      case 'debug': return 'bg-gray-500 text-white';
      default: return 'bg-gray-300 text-black';
    }
  };

  const getServiceIcon = (service: string) => {
    switch (service) {
      case 'api': return <Server className="w-4 h-4" />;
      case 'ia': return <Zap className="w-4 h-4" />;
      case 'auth': return <Shield className="w-4 h-4" />;
      case 'database': return <HardDrive className="w-4 h-4" />;
      case 'frontend': return <Eye className="w-4 h-4" />;
      case 'supabase': return <Activity className="w-4 h-4" />;
      default: return <Activity className="w-4 h-4" />;
    }
  };

  const getAlertIcon = (level: string) => {
    switch (level) {
      case 'error': return <AlertTriangle className="w-4 h-4 text-red-500" />;
      case 'warning': return <AlertCircle className="w-4 h-4 text-yellow-500" />;
      case 'info': return <Info className="w-4 h-4 text-blue-500" />;
      default: return <Info className="w-4 h-4 text-gray-500" />;
    }
  };

  if (loading && !stats) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="w-8 h-8 animate-spin" />
        <span className="ml-2">Carregando dados do sistema...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Logs e Métricas</h1>
          <p className="text-gray-600">Monitoramento e análise do sistema</p>
        </div>
        <div className="flex items-center gap-4">
          <Button
            variant={autoRefresh ? "default" : "outline"}
            onClick={() => setAutoRefresh(!autoRefresh)}
            className="flex items-center gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${autoRefresh ? 'animate-spin' : ''}`} />
            Auto Refresh
          </Button>
          <Button onClick={loadData} disabled={loading}>
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Atualizar
          </Button>
        </div>
      </div>

      {/* Status Overview Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Status do Sistema</p>
                  <div className="flex items-center gap-2 mt-2">
                    <div className={`w-3 h-3 rounded-full ${
                      stats.sistemaStatus === 'operacional' ? 'bg-green-500' : 'bg-red-500'
                    }`} />
                    <span className="text-2xl font-bold capitalize">{stats.sistemaStatus}</span>
                  </div>
                  <p className="text-sm text-gray-500 mt-1">Uptime: {stats.uptime}%</p>
                </div>
                <CheckCircle className="w-8 h-8 text-green-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Usuários Ativos</p>
                  <p className="text-2xl font-bold">{stats.usuariosAtivos.toLocaleString()}</p>
                  <p className="text-sm text-green-600 mt-1">
                    <TrendingUp className="w-3 h-3 inline mr-1" />
                    Online agora
                  </p>
                </div>
                <Users className="w-8 h-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Execuções Hoje</p>
                  <p className="text-2xl font-bold">{stats.execucoesPipeline.toLocaleString()}</p>
                  <p className="text-sm text-blue-600 mt-1">
                    {stats.redacoesCorrigidas} correções
                  </p>
                </div>
                <Activity className="w-8 h-8 text-purple-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Custo Hoje</p>
                  <p className="text-2xl font-bold">${stats.custoHoje.toFixed(2)}</p>
                  <p className="text-sm text-gray-600 mt-1">
                    Qualidade: {stats.qualidadeMedia}%
                  </p>
                </div>
                <DollarSign className="w-8 h-8 text-green-500" />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <Tabs defaultValue="logs" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="logs">Logs do Sistema</TabsTrigger>
          <TabsTrigger value="metrics">Métricas</TabsTrigger>
          <TabsTrigger value="alerts">Alertas</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
        </TabsList>

        {/* Logs Tab */}
        <TabsContent value="logs" className="space-y-6">
          {/* Filtros */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Filter className="w-5 h-5" />
                Filtros
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
                <div className="md:col-span-2">
                  <Input
                    placeholder="Pesquisar logs..."
                    value={filters.search}
                    onChange={(e) => handleFilterChange('search', e.target.value)}
                    className="w-full"
                  />
                </div>
                <Select value={filters.level} onValueChange={(value) => handleFilterChange('level', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Nível" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todos os Níveis</SelectItem>
                    <SelectItem value="error">Error</SelectItem>
                    <SelectItem value="warning">Warning</SelectItem>
                    <SelectItem value="info">Info</SelectItem>
                    <SelectItem value="debug">Debug</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={filters.service} onValueChange={(value) => handleFilterChange('service', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Serviço" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todos os Serviços</SelectItem>
                    <SelectItem value="api">API</SelectItem>
                    <SelectItem value="ia">IA</SelectItem>
                    <SelectItem value="auth">Auth</SelectItem>
                    <SelectItem value="database">Database</SelectItem>
                    <SelectItem value="frontend">Frontend</SelectItem>
                    <SelectItem value="supabase">Supabase</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={filters.periodo} onValueChange={(value) => handleFilterChange('periodo', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Período" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="5m">Últimos 5min</SelectItem>
                    <SelectItem value="1h">Última hora</SelectItem>
                    <SelectItem value="6h">Últimas 6h</SelectItem>
                    <SelectItem value="1d">Último dia</SelectItem>
                    <SelectItem value="1w">Última semana</SelectItem>
                  </SelectContent>
                </Select>
                <Button onClick={exportLogs} variant="outline" className="flex items-center gap-2">
                  <Download className="w-4 h-4" />
                  Exportar
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Lista de Logs */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Logs Recentes ({logs.length})</span>
                <Badge variant="outline">{filters.periodo}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {logs.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    Nenhum log encontrado para os filtros selecionados
                  </div>
                ) : (
                  logs.map((log) => (
                    <div
                      key={log.id}
                      className="flex items-start gap-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {getServiceIcon(log.service)}
                        <Badge variant="outline" className={`text-xs ${getLevelColor(log.level)}`}>
                          {log.level.toUpperCase()}
                        </Badge>
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium text-sm">{log.message}</span>
                          {log.duration && (
                            <Badge variant="outline" className="text-xs">
                              {log.duration}ms
                            </Badge>
                          )}
                          {log.cost && (
                            <Badge variant="outline" className="text-xs text-green-600">
                              ${log.cost}
                            </Badge>
                          )}
                        </div>
                        <div className="text-xs text-gray-500 flex items-center gap-2">
                          <Clock className="w-3 h-3" />
                          {new Date(log.timestamp).toLocaleString('pt-BR')}
                          {log.model && (
                            <>
                              <span>•</span>
                              <span>{log.model}</span>
                            </>
                          )}
                          {log.userId && (
                            <>
                              <span>•</span>
                              <span>User: {log.userId}</span>
                            </>
                          )}
                        </div>
                        {log.tags.length > 0 && (
                          <div className="flex gap-1 mt-2">
                            {log.tags.map((tag, index) => (
                              <Badge key={index} variant="secondary" className="text-xs">
                                {tag}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Metrics Tab */}
        <TabsContent value="metrics" className="space-y-6">
          <div className="flex items-center gap-4 mb-6">
            <Select value={metricsPeriod} onValueChange={setMetricsPeriod}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Período" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1h">Última hora</SelectItem>
                <SelectItem value="6h">Últimas 6h</SelectItem>
                <SelectItem value="1d">Último dia</SelectItem>
                <SelectItem value="1w">Última semana</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* CPU e Memória */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="w-5 h-5" />
                  Performance do Sistema
                </CardTitle>
              </CardHeader>
              <CardContent>
                {metrics.length > 0 && (
                  <div className="space-y-4">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium">CPU</span>
                        <span className="text-sm text-gray-600">
                          {metrics[metrics.length - 1]?.cpu}%
                        </span>
                      </div>
                      <Progress value={metrics[metrics.length - 1]?.cpu} className="h-2" />
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium">Memória</span>
                        <span className="text-sm text-gray-600">
                          {metrics[metrics.length - 1]?.memory}%
                        </span>
                      </div>
                      <Progress value={metrics[metrics.length - 1]?.memory} className="h-2" />
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Requests e Errors */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="w-5 h-5" />
                  Tráfego de Requests
                </CardTitle>
              </CardHeader>
              <CardContent>
                {metrics.length > 0 && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">Total Requests</span>
                      <span className="text-lg font-bold">
                        {metrics.reduce((sum, m) => sum + m.requests, 0)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">Errors</span>
                      <span className="text-lg font-bold text-red-600">
                        {metrics.reduce((sum, m) => sum + m.errors, 0)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">Taxa de Erro</span>
                      <span className="text-lg font-bold">
                        {(
                          (metrics.reduce((sum, m) => sum + m.errors, 0) /
                          Math.max(metrics.reduce((sum, m) => sum + m.requests, 0), 1)) * 100
                        ).toFixed(2)}%
                      </span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Latência */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="w-5 h-5" />
                  Latência
                </CardTitle>
              </CardHeader>
              <CardContent>
                {metrics.length > 0 && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">Latência Atual</span>
                      <span className="text-lg font-bold">
                        {metrics[metrics.length - 1]?.latency.toFixed(2)}s
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">Latência Média</span>
                      <span className="text-lg font-bold">
                        {(
                          metrics.reduce((sum, m) => sum + m.latency, 0) / metrics.length
                        ).toFixed(2)}s
                      </span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Custos e Qualidade */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <DollarSign className="w-5 h-5" />
                  Custos e Qualidade
                </CardTitle>
              </CardHeader>
              <CardContent>
                {metrics.length > 0 && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">Custo Total</span>
                      <span className="text-lg font-bold text-green-600">
                        ${metrics.reduce((sum, m) => sum + m.cost, 0).toFixed(2)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">Qualidade Média</span>
                      <span className="text-lg font-bold text-blue-600">
                        {(
                          metrics.reduce((sum, m) => sum + m.quality, 0) / metrics.length
                        ).toFixed(1)}%
                      </span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Alerts Tab */}
        <TabsContent value="alerts" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5" />
                Configurações de Alertas
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {alerts.map((alert) => (
                  <Alert key={alert.id}>
                    <div className="flex items-center gap-2">
                      {getAlertIcon(alert.nivel)}
                      <AlertTitle className="flex items-center justify-between w-full">
                        <span>{alert.nome}</span>
                        <div className="flex items-center gap-2">
                          <Badge variant={alert.ativo ? "default" : "secondary"}>
                            {alert.ativo ? "Ativo" : "Inativo"}
                          </Badge>
                          <Badge variant="outline">
                            {alert.nivel.toUpperCase()}
                          </Badge>
                        </div>
                      </AlertTitle>
                    </div>
                    <AlertDescription className="mt-2">
                      <p className="text-sm text-gray-600 mb-2">{alert.descricao}</p>
                      <div className="text-xs text-gray-500">
                        Condição: {alert.condicao} | Threshold: {alert.threshold}
                        <br />
                        Notificações: {alert.notificacoes.join(', ')}
                      </div>
                    </AlertDescription>
                  </Alert>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Analytics Tab */}
        <TabsContent value="analytics" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Distribuição de Logs por Serviço</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {['api', 'ia', 'auth', 'database', 'frontend', 'supabase'].map((service) => {
                    const count = logs.filter(log => log.service === service).length;
                    const percentage = logs.length > 0 ? (count / logs.length) * 100 : 0;
                    return (
                      <div key={service} className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {getServiceIcon(service)}
                          <span className="text-sm font-medium capitalize">{service}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Progress value={percentage} className="w-20 h-2" />
                          <span className="text-sm text-gray-600 w-12 text-right">
                            {count}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Distribuição por Nível</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {['error', 'warning', 'info', 'debug'].map((level) => {
                    const count = logs.filter(log => log.level === level).length;
                    const percentage = logs.length > 0 ? (count / logs.length) * 100 : 0;
                    return (
                      <div key={level} className="flex items-center justify-between">
                        <Badge variant="outline" className={`${getLevelColor(level)} text-xs`}>
                          {level.toUpperCase()}
                        </Badge>
                        <div className="flex items-center gap-2">
                          <Progress value={percentage} className="w-20 h-2" />
                          <span className="text-sm text-gray-600 w-12 text-right">
                            {count}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
} 
