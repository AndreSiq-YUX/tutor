// Componente: DocumentQualityAlerts
// Sprint 3: Gestão de Documentos Avançada
// Mostra documentos que precisam de atenção baseado em qualidade e uso

import React, { useState, useEffect } from 'react';
import { AlertTriangle, RefreshCw, CheckCircle, Clock, Eye, FileText } from 'lucide-react';
import { supabase } from '../services/api';

interface DocumentIssue {
  document_id: string;
  title: string;
  issue_type: 'no_quality_score' | 'low_quality' | 'never_accessed' | 'outdated' | 'review_needed';
  priority_score: number;
  recommendation: string;
}

interface DocumentQualityAlertsProps {
  onDocumentAction?: (documentId: string, action: string) => void;
}

const DocumentQualityAlerts: React.FC<DocumentQualityAlertsProps> = ({ onDocumentAction }) => {
  const [issues, setIssues] = useState<DocumentIssue[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingIds, setProcessingIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    loadDocumentIssues();
  }, []);

  const loadDocumentIssues = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.rpc('get_documents_needing_attention');
      
      if (error) throw error;
      
      setIssues(data || []);
    } catch (error) {
      console.error('Erro ao carregar problemas de documentos:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDocumentAction = async (documentId: string, action: 'reprocess' | 'review' | 'deactivate') => {
    setProcessingIds(prev => new Set([...prev, documentId]));
    
    try {
      if (action === 'reprocess') {
        const { error } = await supabase.functions.invoke('manage-rag-documents', {
          body: {
            action: 'reprocess',
            document_id: documentId
          }
        });
        
        if (error) throw error;
        
        // Remover da lista após reprocessar
        setIssues(prev => prev.filter(issue => issue.document_id !== documentId));
      }
      
      onDocumentAction?.(documentId, action);
    } catch (error) {
      console.error(`Erro ao ${action} documento:`, error);
      alert(`Erro ao ${action} documento`);
    } finally {
      setProcessingIds(prev => {
        const newSet = new Set(prev);
        newSet.delete(documentId);
        return newSet;
      });
    }
  };

  const getIssueIcon = (issueType: string) => {
    switch (issueType) {
      case 'no_quality_score':
        return <FileText className="w-5 h-5 text-orange-500" />;
      case 'low_quality':
        return <AlertTriangle className="w-5 h-5 text-red-500" />;
      case 'never_accessed':
        return <Eye className="w-5 h-5 text-gray-500" />;
      case 'outdated':
        return <Clock className="w-5 h-5 text-yellow-500" />;
      default:
        return <CheckCircle className="w-5 h-5 text-blue-500" />;
    }
  };

  const getIssueColor = (issueType: string) => {
    switch (issueType) {
      case 'no_quality_score':
        return 'border-orange-200 bg-orange-50';
      case 'low_quality':
        return 'border-red-200 bg-red-50';
      case 'never_accessed':
        return 'border-gray-200 bg-gray-50';
      case 'outdated':
        return 'border-yellow-200 bg-yellow-50';
      default:
        return 'border-blue-200 bg-blue-50';
    }
  };

  const getPriorityBadge = (priority: number) => {
    if (priority >= 10) {
      return <span className="px-2 py-1 text-xs font-medium bg-red-100 text-red-800 rounded-full">Alta</span>;
    } else if (priority >= 6) {
      return <span className="px-2 py-1 text-xs font-medium bg-yellow-100 text-yellow-800 rounded-full">Média</span>;
    } else {
      return <span className="px-2 py-1 text-xs font-medium bg-green-100 text-green-800 rounded-full">Baixa</span>;
    }
  };

  if (loading) {
    return (
      <div className="bg-white p-6 rounded-lg shadow-sm border">
        <div className="flex items-center justify-center">
          <RefreshCw className="w-6 h-6 text-gray-400 animate-spin" />
          <span className="ml-2 text-gray-600">Analisando documentos...</span>
        </div>
      </div>
    );
  }

  if (issues.length === 0) {
    return (
      <div className="bg-white p-6 rounded-lg shadow-sm border">
        <div className="text-center">
          <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Todos os documentos estão em boa condição!
          </h3>
          <p className="text-gray-600">
            Não há documentos que precisem de atenção no momento.
          </p>
          <button
            onClick={loadDocumentIssues}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            Verificar novamente
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border">
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-orange-500" />
            <h3 className="text-lg font-medium text-gray-900">
              Documentos que Precisam de Atenção
            </h3>
            <span className="px-2 py-1 text-xs font-medium bg-orange-100 text-orange-800 rounded-full">
              {issues.length}
            </span>
          </div>
          <button
            onClick={loadDocumentIssues}
            disabled={loading}
            className="p-2 text-gray-400 hover:text-gray-600"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      <div className="divide-y divide-gray-200">
        {issues.slice(0, 10).map((issue) => (
          <div key={issue.document_id} className={`p-4 ${getIssueColor(issue.issue_type)}`}>
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-3 flex-1">
                {getIssueIcon(issue.issue_type)}
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h4 className="font-medium text-gray-900 truncate">
                      {issue.title}
                    </h4>
                    {getPriorityBadge(issue.priority_score)}
                  </div>
                  <p className="text-sm text-gray-600 mb-2">
                    {issue.recommendation}
                  </p>
                  <div className="text-xs text-gray-500">
                    Tipo: {issue.issue_type.replace('_', ' ')} • Prioridade: {issue.priority_score}
                  </div>
                </div>
              </div>
              
              <div className="flex items-center gap-2 ml-4">
                {issue.issue_type === 'no_quality_score' || issue.issue_type === 'low_quality' ? (
                  <button
                    onClick={() => handleDocumentAction(issue.document_id, 'reprocess')}
                    disabled={processingIds.has(issue.document_id)}
                    className="px-3 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
                  >
                    {processingIds.has(issue.document_id) ? (
                      <RefreshCw className="w-3 h-3 animate-spin" />
                    ) : (
                      'Reprocessar'
                    )}
                  </button>
                ) : (
                  <button
                    onClick={() => handleDocumentAction(issue.document_id, 'review')}
                    className="px-3 py-1 text-xs bg-gray-600 text-white rounded hover:bg-gray-700"
                  >
                    Revisar
                  </button>
                )}
                
                <button
                  onClick={() => handleDocumentAction(issue.document_id, 'deactivate')}
                  disabled={processingIds.has(issue.document_id)}
                  className="px-3 py-1 text-xs bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50"
                >
                  Desativar
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {issues.length > 10 && (
        <div className="p-4 bg-gray-50 text-center">
          <p className="text-sm text-gray-600">
            Mostrando 10 de {issues.length} documentos. 
            <button 
              onClick={() => {/* Implementar paginação */}}
              className="text-blue-600 hover:text-blue-800 ml-1"
            >
              Ver todos
            </button>
          </p>
        </div>
      )}
    </div>
  );
};

export default DocumentQualityAlerts;