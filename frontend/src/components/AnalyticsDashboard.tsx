// Componente: AnalyticsDashboard
// Sprint 4: Dashboard de Analytics
// Requisitos: Métricas em tempo real, gráficos, alertas, relatórios exportáveis

import React, { useState, useEffect } from 'react';
import { 
  BarChart3, 
  TrendingUp, 
  TrendingDown, 
  Clock, 
  FileText, 
  Search, 
  AlertTriangle, 
  Download,
  RefreshCw,
  Calendar,
  Filter,
  Eye,
  CheckCircle,
  XCircle,
  Activity
} from 'lucide-react';
import { supabase } from '../services/api';

interface AnalyticsData {
  overview: {
    total_documents: number;
    active_documents: number;
    documents_by_type: Record<string, number>;
    documents_by_competencia: Record<string, number>;
  };
  processing: {
    total_files: number;
    success_rate: number;
    avg_processing_time_ms: number;
  };
  search_metrics: {
    total_queries: number;
    avg_response_time_ms: number;
    avg_results_count: number;
  };
  recent_queries: Array<{
    query_text: string;
    results_count: number;
    response_time_ms: number;
    created_at: string;
  }>;
}

interface PerformanceData {
  search_performance: Array<{
    date: string;
    queries_count: number;
    avg_response_time: number;
    avg_results: number;
  }>;
  processing_performance: Array<{
    date: string;
    files_processed: number;
    files_failed: number;
    avg_processing_time: number;
    total_chunks: number;
  }>;
  summary: {
    total_search_queries: number;
    avg_search_time: number;
    total_files_processed: number;
    processing_success_rate: number;
  };
}

interface QualityData {
  quality_distribution: {
    excellent: number;
    good: number;
    average: number;
    poor: number;
  };
  quality_by_content_type: Record<string, {
    avg_quality: number;
    document_count: number;
    avg_access_count: number;
  }>;
  documents_needing_attention: Array<{
    id: string;
    title: string;
    content_type: string;
    quality_score: number;
    access_count: number;
    upload_date: string;
  }>;
  overall_quality_score: number;
}

interface TrendsData {
  upload_trends: Array<{
    date: string;
    total_uploads: number;
    successful_uploads: number;
    failed_uploads: number;
  }>;
  query_trends: Array<{
    date: string;
    query_count: number;
    avg_results: number;
  }>;
  knowledge_growth: Array<{
    date: string;
    documents_added: number;
    content_types: number;
  }>;
  summary: {
    total_period_uploads: number;
    total_period_queries: number;
    knowledge_base_growth: number;
    avg_daily_activity: number;
  };
}

interface Alert {
  id: string;
  type: 'error' | 'warning' | 'info';
  title: string;
  message: string;
  timestamp: string;
  action?: {
    label: string;
    onClick: () => void;
  };
}

const AnalyticsDashboard: React.FC = () => {
  const [activeView, setActiveView] = useState<'overview' | 'performance' | 'quality' | 'trends'>('overview');
  const [timeRange, setTimeRange] = useState(30);
  const [loading, setLoading] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  
  // Estados dos dados
  const [overviewData, setOverviewData] = useState<AnalyticsData | null>(null);
  const [performanceData, setPerformanceData] = useState<PerformanceData | null>(null);
  const [qualityData, setQualityData] = useState<QualityData | null>(null);
  const [trendsData, setTrendsData] = useState<TrendsData | null>(null);
  const [alerts, setAlerts] = useState<Alert[]>([]);

  // Carregar dados de analytics
  const loadAnalytics = async (type: string) => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('rag-analytics', {
        body: {
          type,
          days_back: timeRange
        }
      });

      if (error) throw error;

      switch (type) {
        case 'overview':
          setOverviewData(data.data);
          break;
        case 'performance':
          setPerformanceData(data.data);
          break;
        case 'quality':
          setQualityData(data.data);
          generateQualityAlerts(data.data);
          break;
        case 'trends':
          setTrendsData(data.data);
          break;
      }

      setLastUpdate(new Date());
    } catch (error) {
      console.error(`Erro ao carregar analytics ${type}:`, error);
    } finally {
      setLoading(false);
    }
  };

  // Gerar alertas baseados na qualidade
  const generateQualityAlerts = (quality: QualityData) => {
    const newAlerts: Alert[] = [];

    // Alerta para documentos com baixa qualidade
    if (quality.documents_needing_attention.length > 0) {
      newAlerts.push({
        id: 'low-quality',
        type: 'warning',
        title: 'Documentos com Baixa Qualidade',
        message: `${quality.documents_needing_attention.length} documentos precisam de atenção`,
        timestamp: new Date().toISOString()
      });
    }

    // Alerta para score geral baixo
    if (quality.overall_quality_score < 0.6) {
      newAlerts.push({
        id: 'overall-quality',
        type: 'error',
        title: 'Score de Qualidade Baixo',
        message: `Score geral: ${Math.round(quality.overall_quality_score * 100)}%`,
        timestamp: new Date().toISOString()
      });
    }

    // Alerta para muitos documentos não acessados
    const neverAccessed = quality.documents_needing_attention.filter(d => d.access_count === 0).length;
    if (neverAccessed > 5) {
      newAlerts.push({
        id: 'never-accessed',
        type: 'info',
        title: 'Documentos Não Acessados',
        message: `${neverAccessed} documentos nunca foram acessados`,
        timestamp: new Date().toISOString()
      });
    }

    setAlerts(newAlerts);
  };

  // Exportar relatório
  const exportReport = async (format: 'json' | 'csv') => {
    try {
      const response = await supabase.functions.invoke('rag-analytics', {
        body: {
          type: 'export',
          days_back: timeRange,
          format
        }
      });

      if (format === 'csv') {
        // Para CSV, o response já vem como blob
        const blob = new Blob([response.data], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `rag-analytics-${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
      } else {
        // Para JSON
        const blob = new Blob([JSON.stringify(response.data, null, 2)], { type: 'application/json' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `rag-analytics-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
      }
    } catch (error) {
      console.error('Erro ao exportar relatório:', error);
      alert('Erro ao exportar relatório');
    }
  };

  // Atualizar dados quando view ou timeRange mudam
  useEffect(() => {
    loadAnalytics(activeView);
  }, [activeView, timeRange]);

  // Auto-refresh a cada 5 minutos
  useEffect(() => {
    const interval = setInterval(() => {
      loadAnalytics(activeView);
    }, 5 * 60 * 1000);

    return () => clearInterval(interval);
  }, [activeView, timeRange]);

  const formatNumber = (num: number) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  const formatTime = (ms: number) => {
    if (ms < 1000) return `${ms}ms`;
    return `${(ms / 1000).toFixed(1)}s`;
  };

  const getQualityColor = (score: number) => {
    if (score >= 0.8) return 'text-green-600 bg-green-100';
    if (score >= 0.6) return 'text-yellow-600 bg-yellow-100';
    return 'text-red-600 bg-red-100';
  };

  const getAlertIcon = (type: string) => {
    switch (type) {
      case 'error': return <XCircle className="w-5 h-5 text-red-500" />;
      case 'warning': return <AlertTriangle className="w-5 h-5 text-yellow-500" />;
      case 'info': return <Eye className="w-5 h-5 text-blue-500" />;
      default: return <AlertTriangle className="w-5 h-5" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header com controles */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Analytics RAG</h2>
          <p className="text-gray-600">
            Monitoramento e métricas da base de conhecimento
          </p>
        </div>

        <div className="flex items-center gap-4">
          {/* Seletor de período */}
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-gray-500" />
            <select
              value={timeRange}
              onChange={(e) => setTimeRange(Number(e.target.value))}
              className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value={7}>Últimos 7 dias</option>
              <option value={30}>Últimos 30 dias</option>
              <option value={90}>Últimos 90 dias</option>
              <option value={365}>Último ano</option>
            </select>
          </div>

          {/* Botão de atualizar */}
          <button
            onClick={() => loadAnalytics(activeView)}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Atualizar
          </button>

          {/* Botão de exportar */}
          <div className="relative group">
            <button className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700">
              <Download className="w-4 h-4" />
              Exportar
            </button>
            <div className="absolute right-0 top-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-10">
              <button
                onClick={() => exportReport('json')}
                className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
              >
                Exportar JSON
              </button>
              <button
                onClick={() => exportReport('csv')}
                className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
              >
                Exportar CSV
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Alertas */}
      {alerts.length > 0 && (
        <div className="space-y-2">
          {alerts.map((alert) => (
            <div
              key={alert.id}
              className={`flex items-start gap-3 p-4 rounded-lg border ${
                alert.type === 'error' ? 'bg-red-50 border-red-200' :
                alert.type === 'warning' ? 'bg-yellow-50 border-yellow-200' :
                'bg-blue-50 border-blue-200'
              }`}
            >
              {getAlertIcon(alert.type)}
              <div className="flex-1">
                <h4 className="font-medium text-gray-900">{alert.title}</h4>
                <p className="text-sm text-gray-600">{alert.message}</p>
              </div>
              <span className="text-xs text-gray-500">
                {new Date(alert.timestamp).toLocaleTimeString('pt-BR')}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Navegação das views */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {[
            { id: 'overview', label: 'Visão Geral', icon: BarChart3 },
            { id: 'performance', label: 'Performance', icon: Activity },
            { id: 'quality', label: 'Qualidade', icon: CheckCircle },
            { id: 'trends', label: 'Tendências', icon: TrendingUp }
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveView(id as any)}
              className={`py-2 px-1 border-b-2 font-medium text-sm flex items-center gap-2 ${
                activeView === id
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </nav>
      </div>

      {/* Última atualização */}
      {lastUpdate && (
        <div className="text-sm text-gray-500 flex items-center gap-2">
          <Clock className="w-4 h-4" />
          Última atualização: {lastUpdate.toLocaleString('pt-BR')}
        </div>
      )}

      {/* Conteúdo das views */}
      {loading && (
        <div className="flex items-center justify-center py-12">
          <RefreshCw className="w-8 h-8 animate-spin text-blue-600" />
          <span className="ml-2 text-gray-600">Carregando analytics...</span>
        </div>
      )}

      {!loading && activeView === 'overview' && overviewData && (
        <OverviewView data={overviewData} />
      )}

      {!loading && activeView === 'performance' && performanceData && (
        <PerformanceView data={performanceData} />
      )}

      {!loading && activeView === 'quality' && qualityData && (
        <QualityView data={qualityData} />
      )}

      {!loading && activeView === 'trends' && trendsData && (
        <TrendsView data={trendsData} />
      )}
    </div>
  );
};

// Componente de Visão Geral
const OverviewView: React.FC<{ data: AnalyticsData }> = ({ data }) => {
  return (
    <div className="space-y-6">
      {/* Cards principais */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total de Documentos</p>
              <p className="text-2xl font-bold text-gray-900">{data.overview.total_documents}</p>
            </div>
            <FileText className="w-8 h-8 text-blue-600" />
          </div>
          <p className="text-sm text-gray-500 mt-2">
            {data.overview.active_documents} ativos
          </p>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Consultas</p>
              <p className="text-2xl font-bold text-gray-900">{data.search_metrics.total_queries}</p>
            </div>
            <Search className="w-8 h-8 text-green-600" />
          </div>
          <p className="text-sm text-gray-500 mt-2">
            {data.search_metrics.avg_results_count} resultados/consulta
          </p>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Tempo de Resposta</p>
              <p className="text-2xl font-bold text-gray-900">
                {data.search_metrics.avg_response_time_ms}ms
              </p>
            </div>
            <Clock className="w-8 h-8 text-yellow-600" />
          </div>
          <p className="text-sm text-gray-500 mt-2">
            Média de busca
          </p>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Taxa de Sucesso</p>
              <p className="text-2xl font-bold text-gray-900">
                {Math.round(data.processing.success_rate)}%
              </p>
            </div>
            <CheckCircle className="w-8 h-8 text-green-600" />
          </div>
          <p className="text-sm text-gray-500 mt-2">
            Processamento
          </p>
        </div>
      </div>

      {/* Distribuição por tipo e competência */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Documentos por Tipo
          </h3>
          <div className="space-y-3">
            {Object.entries(data.overview.documents_by_type).map(([type, count]) => (
              <div key={type} className="flex items-center justify-between">
                <span className="text-sm text-gray-600 capitalize">
                  {type.replace('_', ' ')}
                </span>
                <div className="flex items-center gap-2">
                  <div className="w-24 bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-blue-600 h-2 rounded-full"
                      style={{
                        width: `${(count / data.overview.total_documents) * 100}%`
                      }}
                    />
                  </div>
                  <span className="text-sm font-medium text-gray-900 w-8 text-right">
                    {count}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Documentos por Competência
          </h3>
          <div className="space-y-3">
            {Object.entries(data.overview.documents_by_competencia).map(([comp, count]) => (
              <div key={comp} className="flex items-center justify-between">
                <span className="text-sm text-gray-600">
                  {comp === 'geral' ? 'Geral' : `Competência ${comp.replace('C', '')}`}
                </span>
                <div className="flex items-center gap-2">
                  <div className="w-24 bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-green-600 h-2 rounded-full"
                      style={{
                        width: `${(count / data.overview.total_documents) * 100}%`
                      }}
                    />
                  </div>
                  <span className="text-sm font-medium text-gray-900 w-8 text-right">
                    {count}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Consultas recentes */}
      <div className="bg-white p-6 rounded-lg shadow-sm border">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Consultas Recentes
        </h3>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Consulta
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Resultados
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Tempo
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Data
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {data.recent_queries.map((query, index) => (
                <tr key={index}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {query.query_text}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {query.results_count}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {query.response_time_ms}ms
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {new Date(query.created_at).toLocaleString('pt-BR')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

// Componente de Performance
const PerformanceView: React.FC<{ data: PerformanceData }> = ({ data }) => {
  return (
    <div className="space-y-6">
      {/* Resumo de performance */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Consultas Totais</p>
              <p className="text-2xl font-bold text-gray-900">{data.summary.total_search_queries}</p>
            </div>
            <Search className="w-8 h-8 text-blue-600" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Tempo Médio</p>
              <p className="text-2xl font-bold text-gray-900">{data.summary.avg_search_time}ms</p>
            </div>
            <Clock className="w-8 h-8 text-yellow-600" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Arquivos Processados</p>
              <p className="text-2xl font-bold text-gray-900">{data.summary.total_files_processed}</p>
            </div>
            <FileText className="w-8 h-8 text-green-600" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Taxa de Sucesso</p>
              <p className="text-2xl font-bold text-gray-900">{data.summary.processing_success_rate}%</p>
            </div>
            <CheckCircle className="w-8 h-8 text-green-600" />
          </div>
        </div>
      </div>

      {/* Gráficos de performance */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Performance de Busca (Últimos Dias)
          </h3>
          <div className="space-y-4">
            {data.search_performance.slice(-7).map((day) => (
              <div key={day.date} className="flex items-center justify-between">
                <span className="text-sm text-gray-600">
                  {new Date(day.date).toLocaleDateString('pt-BR')}
                </span>
                <div className="flex items-center gap-4">
                  <span className="text-sm text-gray-500">
                    {day.queries_count} consultas
                  </span>
                  <span className="text-sm font-medium text-gray-900">
                    {day.avg_response_time}ms
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Performance de Processamento
          </h3>
          <div className="space-y-4">
            {data.processing_performance.slice(-7).map((day) => (
              <div key={day.date} className="flex items-center justify-between">
                <span className="text-sm text-gray-600">
                  {new Date(day.date).toLocaleDateString('pt-BR')}
                </span>
                <div className="flex items-center gap-4">
                  <span className="text-sm text-green-600">
                    {day.files_processed} ✓
                  </span>
                  <span className="text-sm text-red-600">
                    {day.files_failed} ✗
                  </span>
                  <span className="text-sm font-medium text-gray-900">
                    {Math.round(day.avg_processing_time / 1000)}s
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

// Componente de Qualidade
const QualityView: React.FC<{ data: QualityData }> = ({ data }) => {
  return (
    <div className="space-y-6">
      {/* Score geral e distribuição */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Score Geral de Qualidade
          </h3>
          <div className="text-center">
            <div className={`text-6xl font-bold mb-2 ${
              data.overall_quality_score >= 0.8 ? 'text-green-600' :
              data.overall_quality_score >= 0.6 ? 'text-yellow-600' :
              'text-red-600'
            }`}>
              {Math.round(data.overall_quality_score * 100)}%
            </div>
            <p className="text-gray-600">Score médio da base</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Distribuição de Qualidade
          </h3>
          <div className="space-y-3">
            {Object.entries(data.quality_distribution).map(([range, count]) => {
              const labels = {
                excellent: 'Excelente (80-100%)',
                good: 'Boa (60-79%)',
                average: 'Média (40-59%)',
                poor: 'Baixa (0-39%)'
              };
              const colors = {
                excellent: 'bg-green-600',
                good: 'bg-blue-600',
                average: 'bg-yellow-600',
                poor: 'bg-red-600'
              };
              
              const total = Object.values(data.quality_distribution).reduce((sum, val) => sum + val, 0);
              
              return (
                <div key={range} className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">
                    {labels[range as keyof typeof labels]}
                  </span>
                  <div className="flex items-center gap-2">
                    <div className="w-24 bg-gray-200 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full ${colors[range as keyof typeof colors]}`}
                        style={{
                          width: `${total > 0 ? (count / total) * 100 : 0}%`
                        }}
                      />
                    </div>
                    <span className="text-sm font-medium text-gray-900 w-8 text-right">
                      {count}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Qualidade por tipo de conteúdo */}
      <div className="bg-white p-6 rounded-lg shadow-sm border">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Qualidade por Tipo de Conteúdo
        </h3>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Tipo
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Documentos
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Qualidade Média
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Acessos Médios
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {Object.entries(data.quality_by_content_type).map(([type, stats]) => (
                <tr key={type}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 capitalize">
                    {type.replace('_', ' ')}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {stats.document_count}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      stats.avg_quality >= 0.8 ? 'bg-green-100 text-green-800' :
                      stats.avg_quality >= 0.6 ? 'bg-yellow-100 text-yellow-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {Math.round(stats.avg_quality * 100)}%
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {stats.avg_access_count}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Documentos que precisam de atenção */}
      <div className="bg-white p-6 rounded-lg shadow-sm border">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Documentos que Precisam de Atenção
        </h3>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Documento
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Tipo
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Qualidade
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Acessos
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Upload
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {data.documents_needing_attention.map((doc) => (
                <tr key={doc.id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {doc.title}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 capitalize">
                    {doc.content_type.replace('_', ' ')}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      doc.quality_score >= 0.8 ? 'bg-green-100 text-green-800' :
                      doc.quality_score >= 0.6 ? 'bg-yellow-100 text-yellow-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {Math.round(doc.quality_score * 100)}%
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {doc.access_count}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {new Date(doc.upload_date).toLocaleDateString('pt-BR')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

// Componente de Tendências
const TrendsView: React.FC<{ data: TrendsData }> = ({ data }) => {
  return (
    <div className="space-y-6">
      {/* Resumo de tendências */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Uploads no Período</p>
              <p className="text-2xl font-bold text-gray-900">{data.summary.total_period_uploads}</p>
            </div>
            <TrendingUp className="w-8 h-8 text-blue-600" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Consultas no Período</p>
              <p className="text-2xl font-bold text-gray-900">{data.summary.total_period_queries}</p>
            </div>
            <Search className="w-8 h-8 text-green-600" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Crescimento da Base</p>
              <p className="text-2xl font-bold text-gray-900">{data.summary.knowledge_base_growth}</p>
            </div>
            <FileText className="w-8 h-8 text-purple-600" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Atividade Diária</p>
              <p className="text-2xl font-bold text-gray-900">{data.summary.avg_daily_activity}</p>
            </div>
            <Activity className="w-8 h-8 text-orange-600" />
          </div>
        </div>
      </div>

      {/* Gráficos de tendências */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Tendência de Uploads
          </h3>
          <div className="space-y-4">
            {data.upload_trends.slice(-10).map((day) => (
              <div key={day.date} className="flex items-center justify-between">
                <span className="text-sm text-gray-600">
                  {new Date(day.date).toLocaleDateString('pt-BR')}
                </span>
                <div className="flex items-center gap-4">
                  <span className="text-sm text-green-600">
                    {day.successful_uploads} ✓
                  </span>
                  <span className="text-sm text-red-600">
                    {day.failed_uploads} ✗
                  </span>
                  <span className="text-sm font-medium text-gray-900">
                    {day.total_uploads} total
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Tendência de Consultas
          </h3>
          <div className="space-y-4">
            {data.query_trends.slice(-10).map((day) => (
              <div key={day.date} className="flex items-center justify-between">
                <span className="text-sm text-gray-600">
                  {new Date(day.date).toLocaleDateString('pt-BR')}
                </span>
                <div className="flex items-center gap-4">
                  <span className="text-sm text-gray-500">
                    {day.query_count} consultas
                  </span>
                  <span className="text-sm font-medium text-gray-900">
                    {day.avg_results} resultados/consulta
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Crescimento da base de conhecimento */}
      <div className="bg-white p-6 rounded-lg shadow-sm border">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Crescimento da Base de Conhecimento
        </h3>
        <div className="space-y-4">
          {data.knowledge_growth.slice(-14).map((day) => (
            <div key={day.date} className="flex items-center justify-between">
              <span className="text-sm text-gray-600">
                {new Date(day.date).toLocaleDateString('pt-BR')}
              </span>
              <div className="flex items-center gap-4">
                <span className="text-sm text-blue-600">
                  +{day.documents_added} documentos
                </span>
                <span className="text-sm text-gray-500">
                  {day.content_types} tipos
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AnalyticsDashboard;