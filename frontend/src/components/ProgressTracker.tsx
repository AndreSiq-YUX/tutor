// Componente: ProgressTracker (Evoluído)
// Parte do Sprint 3: Frontend Evoluído
// Requisitos: 7.3

import React, { useState, useEffect } from 'react';
import { Clock, CheckCircle, AlertCircle, FileText, TrendingUp, Award, Target } from 'lucide-react';
import { supabase } from '../services/api';

interface PipelineExecution {
  id: string;
  user_id: string;
  essay_text: string;
  tema: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  created_at: string;
  completed_at?: string;
  total_steps: number;
  completed_steps: number;
  current_step?: string;
  estimated_completion?: string;
  results?: {
    nota_final: number;
    competencias: {
      competencia_1: number;
      competencia_2: number;
      competencia_3: number;
      competencia_4: number;
      competencia_5: number;
    };
  };
}

interface ProgressTrackerProps {
  userId: string;
}

const ProgressTracker: React.FC<ProgressTrackerProps> = ({ userId }) => {
  const [executions, setExecutions] = useState<PipelineExecution[]>([]);
  const [loading, setLoading] = useState(true);

  // Carregar execuções do pipeline
  const loadExecutions = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('pipeline_executions')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(10);

      if (error) throw error;
      setExecutions(data || []);
    } catch (error) {
      console.error('Erro ao carregar execuções:', error);
    } finally {
      setLoading(false);
    }
  };

  // Configurar realtime para atualizações
  useEffect(() => {
    loadExecutions();

    // Subscription para atualizações em tempo real
    const subscription = supabase
      .channel('pipeline_executions_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'pipeline_executions',
          filter: `user_id=eq.${userId}`
        },
        (payload) => {
          console.log('Pipeline atualizado:', payload);
          loadExecutions(); // Recarregar execuções
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, [userId]);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <Clock className="w-5 h-5 text-yellow-500" />;
      case 'running':
        return <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />;
      case 'completed':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'failed':
        return <AlertCircle className="w-5 h-5 text-red-500" />;
      default:
        return <Clock className="w-5 h-5 text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'running': return 'bg-blue-100 text-blue-800';
      case 'completed': return 'bg-green-100 text-green-800';
      case 'failed': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'pending': return 'Na fila';
      case 'running': return 'Corrigindo';
      case 'completed': return 'Concluída';
      case 'failed': return 'Erro';
      default: return 'Desconhecido';
    }
  };

  const calculateProgress = (execution: PipelineExecution) => {
    if (execution.status === 'completed') return 100;
    if (execution.status === 'failed') return 0;
    if (execution.total_steps === 0) return 0;
    
    return Math.round((execution.completed_steps / execution.total_steps) * 100);
  };

  const formatDuration = (startDate: string, endDate?: string) => {
    const start = new Date(startDate);
    const end = endDate ? new Date(endDate) : new Date();
    const diffMs = end.getTime() - start.getTime();
    const diffMinutes = Math.floor(diffMs / (1000 * 60));
    
    if (diffMinutes < 1) return 'Menos de 1 minuto';
    if (diffMinutes < 60) return `${diffMinutes} minuto${diffMinutes > 1 ? 's' : ''}`;
    
    const hours = Math.floor(diffMinutes / 60);
    const minutes = diffMinutes % 60;
    return `${hours}h ${minutes}min`;
  };

  const getCompetenciaColor = (nota: number) => {
    if (nota >= 160) return 'text-green-600';
    if (nota >= 120) return 'text-yellow-600';
    if (nota >= 80) return 'text-orange-600';
    return 'text-red-600';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const runningExecutions = executions.filter(e => e.status === 'running' || e.status === 'pending');
  const completedExecutions = executions.filter(e => e.status === 'completed');
  const failedExecutions = executions.filter(e => e.status === 'failed');

  return (
    <div className="max-w-4xl mx-auto p-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          Progresso das Correções
        </h1>
        <p className="text-gray-600">
          Acompanhe o status das suas redações em tempo real
        </p>
      </div>

      {/* Estatísticas */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-4 rounded-lg shadow-sm border">
          <div className="flex items-center gap-3">
            <FileText className="w-8 h-8 text-blue-600" />
            <div>
              <p className="text-sm text-gray-600">Total</p>
              <p className="text-xl font-semibold">{executions.length}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg shadow-sm border">
          <div className="flex items-center gap-3">
            <Clock className="w-8 h-8 text-yellow-600" />
            <div>
              <p className="text-sm text-gray-600">Em Andamento</p>
              <p className="text-xl font-semibold">{runningExecutions.length}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg shadow-sm border">
          <div className="flex items-center gap-3">
            <CheckCircle className="w-8 h-8 text-green-600" />
            <div>
              <p className="text-sm text-gray-600">Concluídas</p>
              <p className="text-xl font-semibold">{completedExecutions.length}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg shadow-sm border">
          <div className="flex items-center gap-3">
            <TrendingUp className="w-8 h-8 text-purple-600" />
            <div>
              <p className="text-sm text-gray-600">Média</p>
              <p className="text-xl font-semibold">
                {completedExecutions.length > 0
                  ? Math.round(
                      completedExecutions.reduce((sum, e) => sum + (e.results?.nota_final || 0), 0) /
                      completedExecutions.length
                    )
                  : 0}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Execuções em Andamento */}
      {runningExecutions.length > 0 && (
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Correções em Andamento
          </h2>
          <div className="space-y-4">
            {runningExecutions.map((execution) => (
              <div key={execution.id} className="bg-white rounded-lg shadow-sm border p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    {getStatusIcon(execution.status)}
                    <div>
                      <h3 className="font-medium text-gray-900">
                        {execution.tema}
                      </h3>
                      <p className="text-sm text-gray-600">
                        Iniciada {formatDuration(execution.created_at)} atrás
                      </p>
                    </div>
                  </div>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(execution.status)}`}>
                    {getStatusText(execution.status)}
                  </span>
                </div>

                {/* Barra de Progresso */}
                <div className="mb-3">
                  <div className="flex justify-between text-sm text-gray-600 mb-1">
                    <span>Progresso</span>
                    <span>{calculateProgress(execution)}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${calculateProgress(execution)}%` }}
                    />
                  </div>
                </div>

                {/* Etapa Atual */}
                {execution.current_step && (
                  <div className="text-sm text-gray-600">
                    <span className="font-medium">Etapa atual:</span> {execution.current_step}
                  </div>
                )}

                {/* Tempo Estimado */}
                {execution.estimated_completion && (
                  <div className="text-sm text-gray-600 mt-1">
                    <span className="font-medium">Conclusão estimada:</span>{' '}
                    {new Date(execution.estimated_completion).toLocaleTimeString('pt-BR', {
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Histórico de Correções */}
      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          Histórico de Correções
        </h2>
        
        {executions.length === 0 ? (
          <div className="text-center py-8">
            <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Nenhuma correção ainda
            </h3>
            <p className="text-gray-600">
              Suas redações aparecerão aqui quando forem enviadas para correção
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {executions.map((execution) => (
              <div key={execution.id} className="bg-white rounded-lg shadow-sm border p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    {getStatusIcon(execution.status)}
                    <div>
                      <h3 className="font-medium text-gray-900">
                        {execution.tema}
                      </h3>
                      <p className="text-sm text-gray-600">
                        {new Date(execution.created_at).toLocaleDateString('pt-BR', {
                          day: '2-digit',
                          month: '2-digit',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    {execution.status === 'completed' && execution.results && (
                      <div className="flex items-center gap-2">
                        <Award className="w-4 h-4 text-yellow-500" />
                        <span className="font-semibold text-lg">
                          {execution.results.nota_final}
                        </span>
                      </div>
                    )}
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(execution.status)}`}>
                      {getStatusText(execution.status)}
                    </span>
                  </div>
                </div>

                {/* Resultados das Competências */}
                {execution.status === 'completed' && execution.results && (
                  <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                    <h4 className="text-sm font-medium text-gray-900 mb-2">
                      Notas por Competência
                    </h4>
                    <div className="grid grid-cols-5 gap-2">
                      {Object.entries(execution.results.competencias).map(([comp, nota]) => (
                        <div key={comp} className="text-center">
                          <div className="text-xs text-gray-600 mb-1">
                            {comp.replace('competencia_', 'C')}
                          </div>
                          <div className={`font-semibold ${getCompetenciaColor(nota)}`}>
                            {nota}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Duração */}
                <div className="mt-3 text-sm text-gray-600">
                  <span className="font-medium">Duração:</span>{' '}
                  {formatDuration(execution.created_at, execution.completed_at)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ProgressTracker;
