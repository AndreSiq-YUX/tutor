// Componente: ProcessingStatus
// Sprint 2: Interface de Upload Avançada
// Mostra status de processamento em tempo real

import React, { useState, useEffect } from 'react';
import { CheckCircle, AlertCircle, Clock, RefreshCw, FileText, Zap } from 'lucide-react';

interface ProcessingStatusProps {
  documentId: string;
  onComplete?: (result: any) => void;
  onError?: (error: string) => void;
}

interface ProcessingStatus {
  status: 'processing' | 'completed' | 'failed';
  progress: number;
  current_step: string;
  chunks_created?: number;
  processing_time_ms?: number;
  error_details?: any;
  quality_score?: number;
}

const ProcessingStatus: React.FC<ProcessingStatusProps> = ({ 
  documentId, 
  onComplete, 
  onError 
}) => {
  const [status, setStatus] = useState<ProcessingStatus>({
    status: 'processing',
    progress: 0,
    current_step: 'Iniciando processamento...'
  });
  const [startTime] = useState(Date.now());

  useEffect(() => {
    let intervalId: NodeJS.Timeout;
    let attempts = 0;
    const maxAttempts = 60; // 60 segundos máximo

    const checkStatus = async () => {
      try {
        const response = await fetch('/api/supabase/functions/manage-rag-documents', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            action: 'get_processing_status',
            document_id: documentId
          })
        });

        const data = await response.json();
        
        if (data.success) {
          const newStatus = data.status;
          setStatus(newStatus);

          if (newStatus.status === 'completed') {
            clearInterval(intervalId);
            onComplete?.(newStatus);
          } else if (newStatus.status === 'failed') {
            clearInterval(intervalId);
            onError?.(newStatus.error_details?.message || 'Processamento falhou');
          }
        }

        attempts++;
        if (attempts >= maxAttempts) {
          clearInterval(intervalId);
          onError?.('Timeout no processamento');
        }

      } catch (error) {
        console.error('Erro ao verificar status:', error);
        attempts++;
        
        if (attempts >= maxAttempts) {
          clearInterval(intervalId);
          onError?.('Erro ao verificar status do processamento');
        }
      }
    };

    // Verificar status a cada segundo
    intervalId = setInterval(checkStatus, 1000);
    
    // Verificação inicial
    checkStatus();

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [documentId, onComplete, onError]);

  const getElapsedTime = () => {
    const elapsed = Math.floor((Date.now() - startTime) / 1000);
    return `${elapsed}s`;
  };

  const getStatusIcon = () => {
    switch (status.status) {
      case 'processing':
        return <RefreshCw className="w-5 h-5 text-blue-500 animate-spin" />;
      case 'completed':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'failed':
        return <AlertCircle className="w-5 h-5 text-red-500" />;
      default:
        return <Clock className="w-5 h-5 text-gray-400" />;
    }
  };

  const getStatusColor = () => {
    switch (status.status) {
      case 'processing': return 'border-blue-200 bg-blue-50';
      case 'completed': return 'border-green-200 bg-green-50';
      case 'failed': return 'border-red-200 bg-red-50';
      default: return 'border-gray-200 bg-gray-50';
    }
  };

  const getProgressSteps = () => {
    const steps = [
      { key: 'validation', label: 'Validação', progress: 10 },
      { key: 'chunking', label: 'Divisão em chunks', progress: 30 },
      { key: 'embedding', label: 'Geração de embeddings', progress: 70 },
      { key: 'storage', label: 'Armazenamento', progress: 90 },
      { key: 'completed', label: 'Concluído', progress: 100 }
    ];

    return steps.map(step => ({
      ...step,
      active: status.progress >= step.progress,
      current: status.current_step.toLowerCase().includes(step.key)
    }));
  };

  return (
    <div className={`border rounded-lg p-4 ${getStatusColor()}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          {getStatusIcon()}
          <span className="font-medium text-gray-900">
            {status.status === 'processing' && 'Processando documento...'}
            {status.status === 'completed' && 'Processamento concluído!'}
            {status.status === 'failed' && 'Erro no processamento'}
          </span>
        </div>
        <div className="text-sm text-gray-500">
          {getElapsedTime()}
        </div>
      </div>

      {/* Progress Bar */}
      <div className="mb-3">
        <div className="flex justify-between text-sm text-gray-600 mb-1">
          <span>{status.current_step}</span>
          <span>{status.progress}%</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className={`h-2 rounded-full transition-all duration-300 ${
              status.status === 'failed' ? 'bg-red-500' : 
              status.status === 'completed' ? 'bg-green-500' : 'bg-blue-500'
            }`}
            style={{ width: `${status.progress}%` }}
          />
        </div>
      </div>

      {/* Steps */}
      <div className="grid grid-cols-5 gap-2 mb-3">
        {getProgressSteps().map((step, index) => (
          <div
            key={step.key}
            className={`text-center p-2 rounded text-xs ${
              step.active 
                ? 'bg-blue-100 text-blue-800' 
                : 'bg-gray-100 text-gray-500'
            } ${step.current ? 'ring-2 ring-blue-300' : ''}`}
          >
            {step.label}
          </div>
        ))}
      </div>

      {/* Results */}
      {status.status === 'completed' && (
        <div className="bg-white rounded p-3 border border-green-200">
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <div className="flex items-center justify-center gap-1 text-green-600 mb-1">
                <FileText className="w-4 h-4" />
                <span className="font-medium">{status.chunks_created || 0}</span>
              </div>
              <div className="text-xs text-gray-600">Chunks criados</div>
            </div>
            <div>
              <div className="flex items-center justify-center gap-1 text-green-600 mb-1">
                <Clock className="w-4 h-4" />
                <span className="font-medium">
                  {status.processing_time_ms ? `${Math.round(status.processing_time_ms / 1000)}s` : '-'}
                </span>
              </div>
              <div className="text-xs text-gray-600">Tempo total</div>
            </div>
            <div>
              <div className="flex items-center justify-center gap-1 text-green-600 mb-1">
                <Zap className="w-4 h-4" />
                <span className="font-medium">
                  {status.quality_score ? `${Math.round(status.quality_score * 100)}%` : '-'}
                </span>
              </div>
              <div className="text-xs text-gray-600">Qualidade</div>
            </div>
          </div>
        </div>
      )}

      {/* Error Details */}
      {status.status === 'failed' && status.error_details && (
        <div className="bg-white rounded p-3 border border-red-200">
          <div className="text-sm text-red-800">
            <strong>Erro:</strong> {status.error_details.message}
          </div>
          {status.error_details.details && (
            <div className="text-xs text-red-600 mt-1">
              {status.error_details.details}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ProcessingStatus;