// Componente: RAGPerformanceOptimizer
// Sprint 5: Otimização de Performance
// Requisitos: Cache, índices, lazy loading, otimizações automáticas

import React, { useState, useEffect } from 'react';
import { 
  Zap, 
  Database, 
  Clock, 
  TrendingUp, 
  Settings, 
  RefreshCw,
  CheckCircle,
  AlertTriangle,
  XCircle,
  BarChart3,
  Activity,
  Cpu,
  HardDrive,
  Network,
  Target
} from 'lucide-react';
import { supabase } from '../services/api';

interface PerformanceMetrics {
  query_performance: {
    avg_response_time: number;
    p95_response_time: number;
    queries_per_second: number;
    cache_hit_rate: number;
  };
  database_performance: {
    connection_pool_usage: number;
    active_connections: number;
    slow_queries_count: number;
    index_usage_rate: number;
  };
  embedding_performance: {
    avg_embedding_time: number;
    embeddings_per_minute: number;
    jina_api_latency: number;
    batch_processing_rate: number;
  };
  system_resources: {
    cpu_usage: number;
    memory_usage: number;
    disk_usage: number;
    network_latency: number;
  };
}

interface OptimizationSuggestion {
  id: string;
  type: 'critical' | 'warning' | 'info';
  category: 'database' | 'cache' | 'embeddings' | 'queries';
  title: string;
  description: string;
  impact: 'high' | 'medium' | 'low';
  effort: 'low' | 'medium' | 'high';
  auto_fixable: boolean;
  fix_action?: string;
}

interface OptimizationConfig {
  auto_optimize_enabled: boolean;
  cache_ttl_hours: number;
  max_concurrent_embeddings: number;
  query_timeout_seconds: number;
  index_rebuild_threshold: number;
  cleanup_frequency_hours: number;
}

const RAGPerformanceOptimizer: React.FC = () => {
  const [metrics, setMetrics] = useState<PerformanceMetrics | null>(null);
  const [suggestions, setSuggestions] = useState<OptimizationSuggestion[]>([]);
  const [config, setConfig] = useState<OptimizationConfig>({
    auto_optimize_enabled: true,
    cache_ttl_hours: 6,
    max_concurrent_embeddings: 5,
    query_timeout_seconds: 30,
    index_rebuild_threshold: 80,
    cleanup_frequency_hours: 24
  });
  const [loading, setLoading] = useState(false);
  const [optimizing, setOptimizing] = useState(false);
  const [showConfig, setShowConfig] = useState(false);

  // Carregar métricas de performance
  const loadMetrics = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('rag-performance', {
        body: { action: 'metrics' }
      });

      if (error) throw error;
      setMetrics(data.metrics);
      setSuggestions(data.suggestions || []);
    } catch (error) {
      console.error('Erro ao carregar métricas:', error);
    } finally {
      setLoading(false);
    }
  };

  // Executar otimização automática
  const runOptimization = async (suggestionId?: string) => {
    setOptimizing(true);
    try {
      const { data, error } = await supabase.functions.invoke('rag-performance', {
        body: {
          action: 'optimize',
          suggestion_id: suggestionId,
          config
        }
      });

      if (error) throw error;
      
      await loadMetrics();
      alert(`Otimização ${suggestionId ? 'específica' : 'geral'} executada com sucesso!`);
    } catch (error) {
      console.error('Erro na otimização:', error);
      alert('Erro durante otimização');
    } finally {
      setOptimizing(false);
    }
  };

  // Salvar configurações
  const saveConfig = async () => {
    try {
      const { error } = await supabase.functions.invoke('rag-performance', {
        body: {
          action: 'configure',
          config
        }
      });

      if (error) throw error;
      
      alert('Configurações salvas com sucesso!');
      setShowConfig(false);
    } catch (error) {
      console.error('Erro ao salvar configurações:', error);
      alert('Erro ao salvar configurações');
    }
  };

  useEffect(() => {
    loadMetrics();
    
    // Auto-refresh a cada 30 segundos
    const interval = setInterval(loadMetrics, 30000);
    return () => clearInterval(interval);
  }, []);

  const getMetricColor = (value: number, thresholds: { good: number; warning: number }) => {
    if (value <= thresholds.good) return 'text-green-600';
    if (value <= thresholds.warning) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getSuggestionIcon = (type: string) => {
    switch (type) {
      case 'critical': return <XCircle className="w-5 h-5 text-red-500" />;
      case 'warning': return <AlertTriangle className="w-5 h-5 text-yellow-500" />;
      case 'info': return <CheckCircle className="w-5 h-5 text-blue-500" />;
      default: return <CheckCircle className="w-5 h-5 text-gray-500" />;
    }
  };

  const getImpactColor = (impact: string) => {
    switch (impact) {
      case 'high': return 'bg-red-100 text-red-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      case 'low': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Zap className="w-6 h-6 text-yellow-500" />
            Otimização de Performance RAG
          </h2>
          <p className="text-gray-600">
            Monitore e otimize a performance da base de conhecimento
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowConfig(!showConfig)}
            className="flex items-center gap-2 px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700"
          >
            <Settings className="w-4 h-4" />
            Configurações
          </button>
          
          <button
            onClick={() => runOptimization()}
            disabled={optimizing}
            className="flex items-center gap-2 px-4 py-2 bg-yellow-600 text-white rounded-md hover:bg-yellow-700 disabled:opacity-50"
          >
            <Zap className={`w-4 h-4 ${optimizing ? 'animate-pulse' : ''}`} />
            Otimizar Agora
          </button>
          
          <button
            onClick={loadMetrics}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Atualizar
          </button>
        </div>
      </div>

      {/* Configurações */}
      {showConfig && (
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Configurações de Otimização
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Otimização Automática
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={config.auto_optimize_enabled}
                    onChange={(e) => setConfig(prev => ({ ...prev, auto_optimize_enabled: e.target.checked }))}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm text-gray-600">Ativar otimização automática</span>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  TTL do Cache (horas)
                </label>
                <input
                  type="number"
                  value={config.cache_ttl_hours}
                  onChange={(e) => setConfig(prev => ({ ...prev, cache_ttl_hours: Number(e.target.value) }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  min="1"
                  max="168"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Embeddings Concorrentes
                </label>
                <input
                  type="number"
                  value={config.max_concurrent_embeddings}
                  onChange={(e) => setConfig(prev => ({ ...prev, max_concurrent_embeddings: Number(e.target.value) }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  min="1"
                  max="20"
                />
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Timeout de Query (segundos)
                </label>
                <input
                  type="number"
                  value={config.query_timeout_seconds}
                  onChange={(e) => setConfig(prev => ({ ...prev, query_timeout_seconds: Number(e.target.value) }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  min="5"
                  max="120"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Threshold Rebuild Índices (%)
                </label>
                <input
                  type="number"
                  value={config.index_rebuild_threshold}
                  onChange={(e) => setConfig(prev => ({ ...prev, index_rebuild_threshold: Number(e.target.value) }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  min="50"
                  max="95"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Frequência Limpeza (horas)
                </label>
                <input
                  type="number"
                  value={config.cleanup_frequency_hours}
                  onChange={(e) => setConfig(prev => ({ ...prev, cleanup_frequency_hours: Number(e.target.value) }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  min="1"
                  max="168"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 mt-6">
            <button
              onClick={() => setShowConfig(false)}
              className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
            >
              Cancelar
            </button>
            <button
              onClick={saveConfig}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
            >
              Salvar
            </button>
          </div>
        </div>
      )}

      {/* Métricas principais */}
      {metrics && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white p-6 rounded-lg shadow-sm border">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 rounded-xl bg-blue-100">
                <Clock className="w-6 h-6 text-blue-600" />
              </div>
              <div className="text-right">
                <div className={`text-2xl font-bold ${getMetricColor(metrics.query_performance.avg_response_time, { good: 500, warning: 1000 })}`}>
                  {metrics.query_performance.avg_response_time}ms
                </div>
                <div className="text-sm text-gray-600">Tempo Médio</div>
              </div>
            </div>
            <div className="text-xs text-gray-500">
              P95: {metrics.query_performance.p95_response_time}ms
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-sm border">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 rounded-xl bg-green-100">
                <Activity className="w-6 h-6 text-green-600" />
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold text-green-600">
                  {metrics.query_performance.queries_per_second.toFixed(1)}
                </div>
                <div className="text-sm text-gray-600">QPS</div>
              </div>
            </div>
            <div className="text-xs text-gray-500">
              Cache: {Math.round(metrics.query_performance.cache_hit_rate * 100)}%
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-sm border">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 rounded-xl bg-purple-100">
                <Database className="w-6 h-6 text-purple-600" />
              </div>
              <div className="text-right">
                <div className={`text-2xl font-bold ${getMetricColor(metrics.database_performance.connection_pool_usage, { good: 50, warning: 80 })}`}>
                  {Math.round(metrics.database_performance.connection_pool_usage)}%
                </div>
                <div className="text-sm text-gray-600">Pool Usage</div>
              </div>
            </div>
            <div className="text-xs text-gray-500">
              Conexões: {metrics.database_performance.active_connections}
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-sm border">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 rounded-xl bg-orange-100">
                <Cpu className="w-6 h-6 text-orange-600" />
              </div>
              <div className="text-right">
                <div className={`text-2xl font-bold ${getMetricColor(metrics.system_resources.cpu_usage, { good: 60, warning: 80 })}`}>
                  {Math.round(metrics.system_resources.cpu_usage)}%
                </div>
                <div className="text-sm text-gray-600">CPU</div>
              </div>
            </div>
            <div className="text-xs text-gray-500">
              RAM: {Math.round(metrics.system_resources.memory_usage)}%
            </div>
          </div>
        </div>
      )}

      {/* Performance detalhada */}
      {metrics && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-lg shadow-sm border">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-blue-500" />
              Performance de Consultas
            </h3>
            
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Tempo médio de resposta</span>
                <span className={`font-medium ${getMetricColor(metrics.query_performance.avg_response_time, { good: 500, warning: 1000 })}`}>
                  {metrics.query_performance.avg_response_time}ms
                </span>
              </div>
              
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">P95 tempo de resposta</span>
                <span className={`font-medium ${getMetricColor(metrics.query_performance.p95_response_time, { good: 1000, warning: 2000 })}`}>
                  {metrics.query_performance.p95_response_time}ms
                </span>
              </div>
              
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Consultas por segundo</span>
                <span className="font-medium text-green-600">
                  {metrics.query_performance.queries_per_second.toFixed(1)}
                </span>
              </div>
              
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Taxa de cache hit</span>
                <span className={`font-medium ${getMetricColor((1 - metrics.query_performance.cache_hit_rate) * 100, { good: 20, warning: 40 })}`}>
                  {Math.round(metrics.query_performance.cache_hit_rate * 100)}%
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-sm border">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Database className="w-5 h-5 text-purple-500" />
              Performance do Banco
            </h3>
            
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Uso do pool de conexões</span>
                <span className={`font-medium ${getMetricColor(metrics.database_performance.connection_pool_usage, { good: 50, warning: 80 })}`}>
                  {Math.round(metrics.database_performance.connection_pool_usage)}%
                </span>
              </div>
              
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Conexões ativas</span>
                <span className="font-medium text-blue-600">
                  {metrics.database_performance.active_connections}
                </span>
              </div>
              
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Queries lentas</span>
                <span className={`font-medium ${metrics.database_performance.slow_queries_count > 5 ? 'text-red-600' : 'text-green-600'}`}>
                  {metrics.database_performance.slow_queries_count}
                </span>
              </div>
              
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Uso de índices</span>
                <span className={`font-medium ${getMetricColor((1 - metrics.database_performance.index_usage_rate) * 100, { good: 10, warning: 30 })}`}>
                  {Math.round(metrics.database_performance.index_usage_rate * 100)}%
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Sugestões de otimização */}
      <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <Target className="w-5 h-5 text-green-500" />
            Sugestões de Otimização
          </h3>
        </div>

        <div className="divide-y divide-gray-200">
          {suggestions.map((suggestion) => (
            <div key={suggestion.id} className="p-6">
              <div className="flex items-start gap-4">
                {getSuggestionIcon(suggestion.type)}
                
                <div className="flex-1">
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-medium text-gray-900">{suggestion.title}</h4>
                      <p className="text-sm text-gray-600 mt-1">{suggestion.description}</p>
                    </div>
                    
                    <div className="flex items-center gap-2 ml-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getImpactColor(suggestion.impact)}`}>
                        {suggestion.impact} impact
                      </span>
                      
                      {suggestion.auto_fixable && (
                        <button
                          onClick={() => runOptimization(suggestion.id)}
                          disabled={optimizing}
                          className="flex items-center gap-1 px-3 py-1 bg-blue-600 text-white text-xs rounded-md hover:bg-blue-700 disabled:opacity-50"
                        >
                          <Zap className="w-3 h-3" />
                          Auto Fix
                        </button>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-4 mt-3 text-xs text-gray-500">
                    <span>Categoria: {suggestion.category}</span>
                    <span>Esforço: {suggestion.effort}</span>
                    {suggestion.fix_action && (
                      <span>Ação: {suggestion.fix_action}</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {suggestions.length === 0 && (
          <div className="text-center py-12">
            <CheckCircle className="w-12 h-12 text-green-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Sistema Otimizado
            </h3>
            <p className="text-gray-500">
              Nenhuma otimização necessária no momento
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default RAGPerformanceOptimizer;