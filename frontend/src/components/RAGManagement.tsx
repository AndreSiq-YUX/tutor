// Componente: RAGManagement
// Parte do Sprint 3: Frontend Evoluído
// Requisitos: 4.5, 5.1, 5.3, 5.5, 8.1, 8.2

import React, { useState, useEffect } from 'react';
import { Upload, FileText, BarChart3, Search, Filter, RefreshCw, Trash2, Edit, Eye, AlertTriangle, Database, Zap } from 'lucide-react';
import { supabase } from '../services/api';
import UploadSection from './UploadSection';
import DocumentQualityAlerts from './DocumentQualityAlerts';
import AnalyticsDashboard from './AnalyticsDashboard';
import RAGBackupSystem from './RAGBackupSystem';
import RAGPerformanceOptimizer from './RAGPerformanceOptimizer';

interface Document {
  id: string;
  title: string;
  content_type?: string | null;
  competencia?: string;
  tags?: string[] | null;
  processing_status?: string | null;
  upload_date?: string | null;
  uploaded_by?: string | null;
  access_count?: number | null;
  quality_score?: number | null;
  file_size?: number | null;
  users?: { name: string; email: string };
}

interface Analytics {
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
}

const RAGManagement: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'documents' | 'upload' | 'analytics' | 'quality' | 'backup' | 'performance'>('documents');
  const [documents, setDocuments] = useState<Document[]>([]);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({
    content_type: '',
    competencia: '',
    status: '',
    quality_range: '',
    date_range: '',
    access_range: '',
    tags: [] as string[]
  });
  const [sortConfig, setSortConfig] = useState({
    field: 'upload_date',
    direction: 'desc' as 'asc' | 'desc'
  });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    total_pages: 0
  });
  const [selectedDocuments, setSelectedDocuments] = useState<string[]>([]);
  const [bulkAction, setBulkAction] = useState<'reprocess' | 'delete' | 'activate' | 'deactivate' | ''>('');

  // Carregar documentos
  const loadDocuments = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('manage-rag-documents', {
        body: {
          action: 'list',
          filters: {
            ...Object.fromEntries(
              Object.entries(filters).filter(([key, value]) => {
                if (key === 'tags') return Array.isArray(value) && value.length > 0;
                return value !== '' && value !== null && value !== undefined;
              })
            )
          },
          search: searchTerm || undefined,
          page: pagination.page,
          limit: pagination.limit,
          sort_by: sortConfig.field,
          sort_order: sortConfig.direction
        }
      });

      if (error) throw error;

      // Mapear campos da API para interface do frontend
      const mappedDocuments = (data.documents || []).map((doc: any) => ({
        ...doc,
        title: doc.titulo || doc.title, // Mapear titulo -> title
        tags: doc.tags || [], // Garantir que tags seja array
      }));
      
      setDocuments(mappedDocuments);
      setPagination(prev => ({
        ...prev,
        total: data.pagination.total,
        total_pages: data.pagination.total_pages
      }));
    } catch (error) {
      console.error('Erro ao carregar documentos:', error);
    } finally {
      setLoading(false);
    }
  };

  // Carregar analytics
  const loadAnalytics = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('rag-analytics', {
        body: {
          type: 'overview',
          days_back: 30
        }
      });

      if (error) throw error;
      setAnalytics(data.data);
    } catch (error) {
      console.error('Erro ao carregar analytics:', error);
    }
  };

  // Deletar documento
  const deleteDocument = async (documentId: string) => {
    if (!confirm('Tem certeza que deseja deletar este documento?')) return;

    try {
      const { error } = await supabase.functions.invoke('manage-rag-documents', {
        body: {
          action: 'delete',
          document_id: documentId
        }
      });

      if (error) throw error;
      
      await loadDocuments();
      alert('Documento deletado com sucesso!');
    } catch (error) {
      console.error('Erro ao deletar documento:', error);
      alert('Erro ao deletar documento');
    }
  };

  // Reprocessar documento
  const reprocessDocument = async (documentId: string) => {
    if (!confirm('Tem certeza que deseja reprocessar este documento?')) return;

    try {
      const { error } = await supabase.functions.invoke('manage-rag-documents', {
        body: {
          action: 'reprocess',
          document_id: documentId
        }
      });

      if (error) throw error;
      
      await loadDocuments();
      alert('Documento reprocessado com sucesso!');
    } catch (error) {
      console.error('Erro ao reprocessar documento:', error);
      alert('Erro ao reprocessar documento');
    }
  };

  // Operações em lote
  const handleBulkAction = async () => {
    if (selectedDocuments.length === 0 || !bulkAction) return;

    const actionText = {
      'reprocess': 'reprocessar',
      'delete': 'deletar',
      'activate': 'ativar',
      'deactivate': 'desativar'
    }[bulkAction];

    if (!confirm(`Tem certeza que deseja ${actionText} ${selectedDocuments.length} documento(s)?`)) return;

    try {
      setLoading(true);
      
      // Processar em lotes de 5 para não sobrecarregar
      const batchSize = 5;
      for (let i = 0; i < selectedDocuments.length; i += batchSize) {
        const batch = selectedDocuments.slice(i, i + batchSize);
        
        await Promise.all(batch.map(async (documentId) => {
          const { error } = await supabase.functions.invoke('manage-rag-documents', {
            body: {
              action: bulkAction === 'activate' ? 'update' : bulkAction === 'deactivate' ? 'update' : bulkAction,
              document_id: documentId,
              ...(bulkAction === 'activate' && { processing_status: 'active' }),
              ...(bulkAction === 'deactivate' && { processing_status: 'inactive' })
            }
          });
          
          if (error) throw error;
        }));
      }
      
      await loadDocuments();
      setSelectedDocuments([]);
      setBulkAction('');
      alert(`${selectedDocuments.length} documento(s) ${actionText}(s) com sucesso!`);
    } catch (error) {
      console.error(`Erro ao ${actionText} documentos:`, error);
      alert(`Erro ao ${actionText} documentos`);
    } finally {
      setLoading(false);
    }
  };

  // Selecionar/deselecionar documento
  const toggleDocumentSelection = (documentId: string) => {
    setSelectedDocuments(prev => 
      prev.includes(documentId) 
        ? prev.filter(id => id !== documentId)
        : [...prev, documentId]
    );
  };

  // Selecionar/deselecionar todos
  const toggleSelectAll = () => {
    if (selectedDocuments.length === documents.length) {
      setSelectedDocuments([]);
    } else {
      setSelectedDocuments(documents.map(doc => doc.id));
    }
  };

  useEffect(() => {
    loadDocuments();
    loadAnalytics();
  }, [pagination.page, filters, searchTerm]);

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return 'N/A';
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'text-green-600 bg-green-100';
      case 'processing': return 'text-yellow-600 bg-yellow-100';
      case 'error': return 'text-red-600 bg-red-100';
      case 'inactive': return 'text-gray-600 bg-gray-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const getQualityColor = (score?: number) => {
    if (!score) return 'text-gray-500';
    if (score >= 0.8) return 'text-green-600';
    if (score >= 0.6) return 'text-yellow-600';
    return 'text-red-600';
  };

  return (
    <div className="max-w-7xl mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Gestão da Base RAG
        </h1>
        <p className="text-gray-600">
          Gerencie documentos, monitore performance e analise métricas da base de conhecimento
        </p>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 mb-6">
        <nav className="-mb-px flex space-x-8">
          {[
            { id: 'documents', label: 'Documentos', icon: FileText },
            { id: 'upload', label: 'Upload', icon: Upload },
            { id: 'quality', label: 'Qualidade', icon: AlertTriangle },
            { id: 'analytics', label: 'Analytics', icon: BarChart3 },
            { id: 'backup', label: 'Backup', icon: Database },
            { id: 'performance', label: 'Performance', icon: Zap }
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id as any)}
              className={`py-2 px-1 border-b-2 font-medium text-sm flex items-center gap-2 ${
                activeTab === id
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

      {/* Tab Content */}
      {activeTab === 'analytics' && (
        <AnalyticsDashboard />
      )}

      {activeTab === 'backup' && (
        <RAGBackupSystem />
      )}

      {activeTab === 'performance' && (
        <RAGPerformanceOptimizer />
      )}

      {activeTab === 'documents' && (
        <div className="space-y-6">
          {/* Filtros e Busca */}
          <div className="bg-white p-4 rounded-lg shadow-sm border">
            {/* Linha 1: Busca e filtros básicos */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Buscar
                </label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Buscar por título ou conteúdo..."
                    className="pl-10 w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Tipo de Conteúdo
                </label>
                <select
                  value={filters.content_type}
                  onChange={(e) => setFilters(prev => ({ ...prev, content_type: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Todos os tipos</option>
                  <option value="cartilha">Cartilha</option>
                  <option value="redacao_modelo">Redação Modelo</option>
                  <option value="guia_gramatical">Guia Gramatical</option>
                  <option value="repertorio">Repertório</option>
                  <option value="exercicio">Exercício</option>
                  <option value="exemplo">Exemplo</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Competência
                </label>
                <select
                  value={filters.competencia}
                  onChange={(e) => setFilters(prev => ({ ...prev, competencia: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Todas as competências</option>
                  <option value="C1">Competência 1</option>
                  <option value="C2">Competência 2</option>
                  <option value="C3">Competência 3</option>
                  <option value="C4">Competência 4</option>
                  <option value="C5">Competência 5</option>
                  <option value="geral">Geral</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Status
                </label>
                <select
                  value={filters.status}
                  onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Todos os status</option>
                  <option value="active">Ativo</option>
                  <option value="processing">Processando</option>
                  <option value="error">Erro</option>
                  <option value="inactive">Inativo</option>
                </select>
              </div>
            </div>

            {/* Linha 2: Filtros avançados */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Qualidade
                </label>
                <select
                  value={filters.quality_range}
                  onChange={(e) => setFilters(prev => ({ ...prev, quality_range: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Todas as qualidades</option>
                  <option value="excellent">Excelente (80-100%)</option>
                  <option value="good">Boa (60-79%)</option>
                  <option value="average">Média (40-59%)</option>
                  <option value="poor">Baixa (0-39%)</option>
                  <option value="unscored">Sem score</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Data de Upload
                </label>
                <select
                  value={filters.date_range}
                  onChange={(e) => setFilters(prev => ({ ...prev, date_range: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Todas as datas</option>
                  <option value="today">Hoje</option>
                  <option value="week">Última semana</option>
                  <option value="month">Último mês</option>
                  <option value="quarter">Últimos 3 meses</option>
                  <option value="year">Último ano</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Acessos
                </label>
                <select
                  value={filters.access_range}
                  onChange={(e) => setFilters(prev => ({ ...prev, access_range: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Todos os acessos</option>
                  <option value="never">Nunca acessado</option>
                  <option value="low">Baixo (1-5)</option>
                  <option value="medium">Médio (6-20)</option>
                  <option value="high">Alto (21+)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Ordenar por
                </label>
                <div className="flex gap-2">
                  <select
                    value={sortConfig.field}
                    onChange={(e) => setSortConfig(prev => ({ ...prev, field: e.target.value }))}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="upload_date">Data</option>
                    <option value="titulo">Título</option>
                    <option value="quality_score">Qualidade</option>
                    <option value="access_count">Acessos</option>
                    <option value="file_size">Tamanho</option>
                  </select>
                  <button
                    onClick={() => setSortConfig(prev => ({ 
                      ...prev, 
                      direction: prev.direction === 'asc' ? 'desc' : 'asc' 
                    }))}
                    className="px-3 py-2 border border-gray-300 rounded-md hover:bg-gray-50"
                    title={`Ordenação ${sortConfig.direction === 'asc' ? 'crescente' : 'decrescente'}`}
                  >
                    {sortConfig.direction === 'asc' ? '↑' : '↓'}
                  </button>
                </div>
              </div>
            </div>

            <div className="mt-4 flex justify-between items-center">
              <div className="flex items-center gap-4">
                <button
                  onClick={loadDocuments}
                  disabled={loading}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
                >
                  <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                  Atualizar
                </button>

                {selectedDocuments.length > 0 && (
                  <div className="flex items-center gap-2">
                    <select
                      value={bulkAction}
                      onChange={(e) => setBulkAction(e.target.value as any)}
                      className="px-3 py-2 border border-gray-300 rounded-md text-sm"
                    >
                      <option value="">Ação em lote</option>
                      <option value="reprocess">Reprocessar</option>
                      <option value="activate">Ativar</option>
                      <option value="deactivate">Desativar</option>
                      <option value="delete">Deletar</option>
                    </select>
                    <button
                      onClick={handleBulkAction}
                      disabled={!bulkAction}
                      className="px-3 py-2 bg-orange-600 text-white rounded-md hover:bg-orange-700 disabled:opacity-50 text-sm"
                    >
                      Aplicar ({selectedDocuments.length})
                    </button>
                  </div>
                )}
              </div>

              <span className="text-sm text-gray-600">
                {pagination.total} documentos encontrados
              </span>
            </div>
          </div>

          {/* Tabela de Documentos */}
          <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      <input
                        type="checkbox"
                        checked={selectedDocuments.length === documents.length && documents.length > 0}
                        onChange={toggleSelectAll}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                        onClick={() => setSortConfig({ field: 'titulo', direction: sortConfig.field === 'titulo' && sortConfig.direction === 'asc' ? 'desc' : 'asc' })}>
                      <div className="flex items-center gap-1">
                        Documento
                        {sortConfig.field === 'titulo' && (
                          <span className="text-blue-500">
                            {sortConfig.direction === 'asc' ? '↑' : '↓'}
                          </span>
                        )}
                      </div>
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Tipo/Competência
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                        onClick={() => setSortConfig({ field: 'quality_score', direction: sortConfig.field === 'quality_score' && sortConfig.direction === 'desc' ? 'asc' : 'desc' })}>
                      <div className="flex items-center gap-1">
                        Qualidade
                        {sortConfig.field === 'quality_score' && (
                          <span className="text-blue-500">
                            {sortConfig.direction === 'asc' ? '↑' : '↓'}
                          </span>
                        )}
                      </div>
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                        onClick={() => setSortConfig({ field: 'access_count', direction: sortConfig.field === 'access_count' && sortConfig.direction === 'desc' ? 'asc' : 'desc' })}>
                      <div className="flex items-center gap-1">
                        Acessos
                        {sortConfig.field === 'access_count' && (
                          <span className="text-blue-500">
                            {sortConfig.direction === 'asc' ? '↑' : '↓'}
                          </span>
                        )}
                      </div>
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                        onClick={() => setSortConfig({ field: 'upload_date', direction: sortConfig.field === 'upload_date' && sortConfig.direction === 'desc' ? 'asc' : 'desc' })}>
                      <div className="flex items-center gap-1">
                        Upload
                        {sortConfig.field === 'upload_date' && (
                          <span className="text-blue-500">
                            {sortConfig.direction === 'asc' ? '↑' : '↓'}
                          </span>
                        )}
                      </div>
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Ações
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {documents.map((doc) => (
                    <tr key={doc.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <input
                          type="checkbox"
                          checked={selectedDocuments.includes(doc.id)}
                          onChange={() => toggleDocumentSelection(doc.id)}
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {doc.title || 'Sem título'}
                          </div>
                          <div className="text-sm text-gray-500">
                            {formatFileSize(doc.file_size)}
                          </div>
                          {doc.tags && doc.tags.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-1">
                              {doc.tags.slice(0, 3).map((tag, index) => (
                                <span
                                  key={index}
                                  className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800"
                                >
                                  {tag}
                                </span>
                              ))}
                              {doc.tags.length > 3 && (
                                <span className="text-xs text-gray-500">
                                  +{doc.tags.length - 3}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {doc.content_type ? doc.content_type.replace('_', ' ') : 'N/A'}
                        </div>
                        {doc.competencia && (
                          <div className="text-sm text-gray-500">
                            {doc.competencia}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(doc.processing_status || 'unknown')}`}>
                          {doc.processing_status || 'N/A'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className={`text-sm font-medium ${getQualityColor(doc.quality_score)}`}>
                          {doc.quality_score ? `${Math.round(doc.quality_score * 100)}%` : 'N/A'}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {doc.access_count}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {doc.upload_date ? new Date(doc.upload_date).toLocaleDateString('pt-BR') : 'N/A'}
                        </div>
                        <div className="text-sm text-gray-500">
                          {doc.users?.name || 'Usuário desconhecido'}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => reprocessDocument(doc.id)}
                            className="text-blue-600 hover:text-blue-900"
                            title="Reprocessar"
                          >
                            <RefreshCw className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => deleteDocument(doc.id)}
                            className="text-red-600 hover:text-red-900"
                            title="Deletar"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Paginação */}
            {pagination.total_pages > 1 && (
              <div className="bg-white px-4 py-3 flex items-center justify-between border-t border-gray-200">
                <div className="flex-1 flex justify-between sm:hidden">
                  <button
                    onClick={() => setPagination(prev => ({ ...prev, page: Math.max(1, prev.page - 1) }))}
                    disabled={pagination.page === 1}
                    className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
                  >
                    Anterior
                  </button>
                  <button
                    onClick={() => setPagination(prev => ({ ...prev, page: Math.min(prev.total_pages, prev.page + 1) }))}
                    disabled={pagination.page === pagination.total_pages}
                    className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
                  >
                    Próximo
                  </button>
                </div>
                <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm text-gray-700">
                      Mostrando{' '}
                      <span className="font-medium">
                        {(pagination.page - 1) * pagination.limit + 1}
                      </span>{' '}
                      até{' '}
                      <span className="font-medium">
                        {Math.min(pagination.page * pagination.limit, pagination.total)}
                      </span>{' '}
                      de{' '}
                      <span className="font-medium">{pagination.total}</span>{' '}
                      resultados
                    </p>
                  </div>
                  <div>
                    <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px">
                      <button
                        onClick={() => setPagination(prev => ({ ...prev, page: Math.max(1, prev.page - 1) }))}
                        disabled={pagination.page === 1}
                        className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50"
                      >
                        Anterior
                      </button>
                      
                      {/* Números das páginas */}
                      {Array.from({ length: Math.min(5, pagination.total_pages) }, (_, i) => {
                        const pageNum = i + 1;
                        return (
                          <button
                            key={pageNum}
                            onClick={() => setPagination(prev => ({ ...prev, page: pageNum }))}
                            className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
                              pagination.page === pageNum
                                ? 'z-10 bg-blue-50 border-blue-500 text-blue-600'
                                : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                            }`}
                          >
                            {pageNum}
                          </button>
                        );
                      })}
                      
                      <button
                        onClick={() => setPagination(prev => ({ ...prev, page: Math.min(prev.total_pages, prev.page + 1) }))}
                        disabled={pagination.page === pagination.total_pages}
                        className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50"
                      >
                        Próximo
                      </button>
                    </nav>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'upload' && (
        <UploadSection onUploadComplete={loadDocuments} />
      )}

      {activeTab === 'quality' && (
        <DocumentQualityAlerts 
          onDocumentAction={(documentId, action) => {
            console.log(`Ação ${action} no documento ${documentId}`);
            // Recarregar documentos se necessário
            if (action === 'reprocess') {
              loadDocuments();
            }
          }}
        />
      )}

      {activeTab === 'analytics' && analytics && (
        <AnalyticsSection analytics={analytics} />
      )}
    </div>
  );
};



// Componente de Analytics melhorado
const AnalyticsSection: React.FC<{ analytics: Analytics }> = ({ analytics }) => {
  const [selectedPeriod, setSelectedPeriod] = useState(30);
  const [analyticsData, setAnalyticsData] = useState<Analytics | null>(analytics);
  const [loading, setLoading] = useState(false);

  const loadAnalytics = async (daysBack: number) => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('rag-analytics', {
        body: {
          type: 'overview',
          days_back: daysBack
        }
      });

      if (error) throw error;
      setAnalyticsData(data.data);
    } catch (error) {
      console.error('Erro ao carregar analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePeriodChange = (days: number) => {
    setSelectedPeriod(days);
    loadAnalytics(days);
  };

  const currentAnalytics = analyticsData || analytics;

  return (
    <div className="space-y-6">
      {/* Controles de Período */}
      <div className="bg-white p-4 rounded-lg shadow-sm border">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-medium text-gray-900">
            Analytics RAG
          </h3>
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-600">Período:</span>
            {[7, 30, 90].map((days) => (
              <button
                key={days}
                onClick={() => handlePeriodChange(days)}
                disabled={loading}
                className={`px-3 py-1 rounded text-sm ${
                  selectedPeriod === days
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                } disabled:opacity-50`}
              >
                {days}d
              </button>
            ))}
            <button
              onClick={() => loadAnalytics(selectedPeriod)}
              disabled={loading}
              className="ml-2 p-1 text-gray-400 hover:text-gray-600"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      {/* Cards de Métricas */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <FileText className="h-8 w-8 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Total de Documentos</p>
              <p className="text-2xl font-semibold text-gray-900">
                {currentAnalytics.overview.total_documents}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                {currentAnalytics.overview.active_documents} ativos
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <Search className="h-8 w-8 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Consultas ({selectedPeriod}d)</p>
              <p className="text-2xl font-semibold text-gray-900">
                {currentAnalytics.search_metrics.total_queries}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                {currentAnalytics.search_metrics.avg_response_time_ms}ms médio
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <BarChart3 className="h-8 w-8 text-purple-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Taxa de Sucesso</p>
              <p className="text-2xl font-semibold text-gray-900">
                {Math.round(currentAnalytics.processing.success_rate)}%
              </p>
              <p className="text-xs text-gray-500 mt-1">
                {currentAnalytics.processing.avg_processing_time_ms}ms processamento
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <Eye className="h-8 w-8 text-orange-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Resultados Médios</p>
              <p className="text-2xl font-semibold text-gray-900">
                {Math.round(currentAnalytics.search_metrics.avg_results_count)}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                por consulta
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Distribuição por Tipo de Conteúdo */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <h4 className="text-lg font-medium text-gray-900 mb-4">
            Documentos por Tipo
          </h4>
          <div className="space-y-3">
            {Object.entries(currentAnalytics.overview.documents_by_type || {}).map(([type, count]) => (
              <div key={type} className="flex items-center justify-between">
                <span className="text-sm text-gray-600 capitalize">
                  {type.replace('_', ' ')}
                </span>
                <div className="flex items-center gap-2">
                  <div className="w-20 bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-blue-600 h-2 rounded-full"
                      style={{
                        width: `${(count / currentAnalytics.overview.total_documents) * 100}%`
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
          <h4 className="text-lg font-medium text-gray-900 mb-4">
            Documentos por Competência
          </h4>
          <div className="space-y-3">
            {Object.entries(currentAnalytics.overview.documents_by_competencia || {}).map(([comp, count]) => (
              <div key={comp} className="flex items-center justify-between">
                <span className="text-sm text-gray-600">
                  {comp === 'geral' ? 'Geral' : `Competência ${comp.replace('C', '')}`}
                </span>
                <div className="flex items-center gap-2">
                  <div className="w-20 bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-green-600 h-2 rounded-full"
                      style={{
                        width: `${(count / currentAnalytics.overview.total_documents) * 100}%`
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

      {/* Alertas e Recomendações */}
      <div className="bg-white p-6 rounded-lg shadow-sm border">
        <h4 className="text-lg font-medium text-gray-900 mb-4">
          Status do Sistema
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className={`p-4 rounded-lg ${
            currentAnalytics.processing.success_rate > 90 
              ? 'bg-green-50 border border-green-200' 
              : 'bg-yellow-50 border border-yellow-200'
          }`}>
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${
                currentAnalytics.processing.success_rate > 90 ? 'bg-green-500' : 'bg-yellow-500'
              }`} />
              <span className="text-sm font-medium">Processamento</span>
            </div>
            <p className="text-xs text-gray-600 mt-1">
              {currentAnalytics.processing.success_rate > 90 
                ? 'Sistema funcionando normalmente' 
                : 'Taxa de sucesso abaixo do esperado'}
            </p>
          </div>

          <div className={`p-4 rounded-lg ${
            currentAnalytics.search_metrics.avg_response_time_ms < 1000 
              ? 'bg-green-50 border border-green-200' 
              : 'bg-yellow-50 border border-yellow-200'
          }`}>
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${
                currentAnalytics.search_metrics.avg_response_time_ms < 1000 ? 'bg-green-500' : 'bg-yellow-500'
              }`} />
              <span className="text-sm font-medium">Performance</span>
            </div>
            <p className="text-xs text-gray-600 mt-1">
              {currentAnalytics.search_metrics.avg_response_time_ms < 1000 
                ? 'Tempo de resposta adequado' 
                : 'Tempo de resposta elevado'}
            </p>
          </div>

          <div className={`p-4 rounded-lg ${
            currentAnalytics.overview.active_documents > 0 
              ? 'bg-green-50 border border-green-200' 
              : 'bg-red-50 border border-red-200'
          }`}>
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${
                currentAnalytics.overview.active_documents > 0 ? 'bg-green-500' : 'bg-red-500'
              }`} />
              <span className="text-sm font-medium">Base de Conhecimento</span>
            </div>
            <p className="text-xs text-gray-600 mt-1">
              {currentAnalytics.overview.active_documents > 0 
                ? `${currentAnalytics.overview.active_documents} documentos ativos` 
                : 'Nenhum documento ativo'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RAGManagement;
