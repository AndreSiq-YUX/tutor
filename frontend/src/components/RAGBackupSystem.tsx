// Componente: RAGBackupSystem
// Sprint 5: Sistema de Backup e Recuperação
// Requisitos: Backup automático, versionamento, recuperação de dados

import React, { useState, useEffect } from 'react';
import { 
  Download, 
  Upload, 
  RefreshCw, 
  Clock, 
  Database, 
  Shield, 
  AlertTriangle,
  CheckCircle,
  XCircle,
  Calendar,
  FileText,
  Archive,
  Trash2,
  Eye,
  Settings
} from 'lucide-react';
import { supabase } from '../services/api';

interface BackupInfo {
  id: string;
  name: string;
  type: 'full' | 'incremental' | 'documents' | 'analytics';
  size: number;
  created_at: string;
  status: 'completed' | 'failed' | 'in_progress';
  documents_count: number;
  metadata: {
    version: string;
    compression: string;
    checksum: string;
  };
}

interface BackupConfig {
  auto_backup_enabled: boolean;
  backup_frequency: 'daily' | 'weekly' | 'monthly';
  retention_days: number;
  compression_enabled: boolean;
  include_analytics: boolean;
  include_embeddings: boolean;
}

const RAGBackupSystem: React.FC = () => {
  const [backups, setBackups] = useState<BackupInfo[]>([]);
  const [config, setConfig] = useState<BackupConfig>({
    auto_backup_enabled: true,
    backup_frequency: 'daily',
    retention_days: 30,
    compression_enabled: true,
    include_analytics: true,
    include_embeddings: false
  });
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [selectedBackup, setSelectedBackup] = useState<string | null>(null);
  const [showConfig, setShowConfig] = useState(false);

  // Carregar lista de backups
  const loadBackups = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('rag-backup', {
        body: { action: 'list' }
      });

      if (error) throw error;
      setBackups(data.backups || []);
    } catch (error) {
      console.error('Erro ao carregar backups:', error);
    } finally {
      setLoading(false);
    }
  };

  // Criar novo backup
  const createBackup = async (type: BackupInfo['type']) => {
    setCreating(true);
    try {
      const { data, error } = await supabase.functions.invoke('rag-backup', {
        body: {
          action: 'create',
          type,
          config: {
            compression: config.compression_enabled,
            include_analytics: config.include_analytics,
            include_embeddings: config.include_embeddings
          }
        }
      });

      if (error) throw error;
      
      await loadBackups();
      alert(`Backup ${type} criado com sucesso!`);
    } catch (error) {
      console.error('Erro ao criar backup:', error);
      alert('Erro ao criar backup');
    } finally {
      setCreating(false);
    }
  };

  // Restaurar backup
  const restoreBackup = async (backupId: string) => {
    if (!confirm('Tem certeza que deseja restaurar este backup? Esta ação não pode ser desfeita.')) {
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('rag-backup', {
        body: {
          action: 'restore',
          backup_id: backupId
        }
      });

      if (error) throw error;
      
      alert('Backup restaurado com sucesso!');
      await loadBackups();
    } catch (error) {
      console.error('Erro ao restaurar backup:', error);
      alert('Erro ao restaurar backup');
    } finally {
      setLoading(false);
    }
  };

  // Deletar backup
  const deleteBackup = async (backupId: string) => {
    if (!confirm('Tem certeza que deseja deletar este backup?')) {
      return;
    }

    try {
      const { error } = await supabase.functions.invoke('rag-backup', {
        body: {
          action: 'delete',
          backup_id: backupId
        }
      });

      if (error) throw error;
      
      await loadBackups();
      alert('Backup deletado com sucesso!');
    } catch (error) {
      console.error('Erro ao deletar backup:', error);
      alert('Erro ao deletar backup');
    }
  };

  // Baixar backup
  const downloadBackup = async (backupId: string) => {
    try {
      const { data, error } = await supabase.functions.invoke('rag-backup', {
        body: {
          action: 'download',
          backup_id: backupId
        }
      });

      if (error) throw error;

      // Criar blob e fazer download
      const blob = new Blob([data.content], { type: 'application/zip' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = data.filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Erro ao baixar backup:', error);
      alert('Erro ao baixar backup');
    }
  };

  // Salvar configurações
  const saveConfig = async () => {
    try {
      const { error } = await supabase.functions.invoke('rag-backup', {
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
    loadBackups();
  }, []);

  const formatFileSize = (bytes: number) => {
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    if (bytes === 0) return '0 Bytes';
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'failed': return <XCircle className="w-4 h-4 text-red-500" />;
      case 'in_progress': return <RefreshCw className="w-4 h-4 text-blue-500 animate-spin" />;
      default: return <Clock className="w-4 h-4 text-gray-500" />;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'full': return 'bg-blue-100 text-blue-800';
      case 'incremental': return 'bg-green-100 text-green-800';
      case 'documents': return 'bg-purple-100 text-purple-800';
      case 'analytics': return 'bg-orange-100 text-orange-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Database className="w-6 h-6 text-blue-600" />
            Sistema de Backup RAG
          </h2>
          <p className="text-gray-600">
            Gerencie backups e recuperação da base de conhecimento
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
            onClick={loadBackups}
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
            Configurações de Backup
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Backup Automático
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={config.auto_backup_enabled}
                    onChange={(e) => setConfig(prev => ({ ...prev, auto_backup_enabled: e.target.checked }))}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm text-gray-600">Ativar backup automático</span>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Frequência
                </label>
                <select
                  value={config.backup_frequency}
                  onChange={(e) => setConfig(prev => ({ ...prev, backup_frequency: e.target.value as any }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="daily">Diário</option>
                  <option value="weekly">Semanal</option>
                  <option value="monthly">Mensal</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Retenção (dias)
                </label>
                <input
                  type="number"
                  value={config.retention_days}
                  onChange={(e) => setConfig(prev => ({ ...prev, retention_days: Number(e.target.value) }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  min="1"
                  max="365"
                />
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Opções de Backup
                </label>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={config.compression_enabled}
                      onChange={(e) => setConfig(prev => ({ ...prev, compression_enabled: e.target.checked }))}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-sm text-gray-600">Compressão</span>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={config.include_analytics}
                      onChange={(e) => setConfig(prev => ({ ...prev, include_analytics: e.target.checked }))}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-sm text-gray-600">Incluir analytics</span>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={config.include_embeddings}
                      onChange={(e) => setConfig(prev => ({ ...prev, include_embeddings: e.target.checked }))}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-sm text-gray-600">Incluir embeddings</span>
                  </div>
                </div>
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

      {/* Ações rápidas */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <button
          onClick={() => createBackup('full')}
          disabled={creating}
          className="flex items-center justify-center gap-2 p-4 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 disabled:opacity-50"
        >
          <Database className="w-5 h-5 text-blue-600" />
          <span className="font-medium text-blue-700">Backup Completo</span>
        </button>

        <button
          onClick={() => createBackup('incremental')}
          disabled={creating}
          className="flex items-center justify-center gap-2 p-4 bg-green-50 border border-green-200 rounded-lg hover:bg-green-100 disabled:opacity-50"
        >
          <RefreshCw className="w-5 h-5 text-green-600" />
          <span className="font-medium text-green-700">Backup Incremental</span>
        </button>

        <button
          onClick={() => createBackup('documents')}
          disabled={creating}
          className="flex items-center justify-center gap-2 p-4 bg-purple-50 border border-purple-200 rounded-lg hover:bg-purple-100 disabled:opacity-50"
        >
          <FileText className="w-5 h-5 text-purple-600" />
          <span className="font-medium text-purple-700">Só Documentos</span>
        </button>

        <button
          onClick={() => createBackup('analytics')}
          disabled={creating}
          className="flex items-center justify-center gap-2 p-4 bg-orange-50 border border-orange-200 rounded-lg hover:bg-orange-100 disabled:opacity-50"
        >
          <Archive className="w-5 h-5 text-orange-600" />
          <span className="font-medium text-orange-700">Só Analytics</span>
        </button>
      </div>

      {/* Lista de backups */}
      <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">
            Backups Disponíveis
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Backup
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Tipo
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Tamanho
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Documentos
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Data
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Ações
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {backups.map((backup) => (
                <tr key={backup.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">
                      {backup.name}
                    </div>
                    <div className="text-sm text-gray-500">
                      v{backup.metadata.version}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getTypeColor(backup.type)}`}>
                      {backup.type}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      {getStatusIcon(backup.status)}
                      <span className="text-sm text-gray-900 capitalize">
                        {backup.status.replace('_', ' ')}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {formatFileSize(backup.size)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {backup.documents_count.toLocaleString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {new Date(backup.created_at).toLocaleString('pt-BR')}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => downloadBackup(backup.id)}
                        className="text-blue-600 hover:text-blue-900"
                        title="Baixar"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                      
                      {backup.status === 'completed' && (
                        <button
                          onClick={() => restoreBackup(backup.id)}
                          className="text-green-600 hover:text-green-900"
                          title="Restaurar"
                        >
                          <Upload className="w-4 h-4" />
                        </button>
                      )}
                      
                      <button
                        onClick={() => deleteBackup(backup.id)}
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

        {backups.length === 0 && !loading && (
          <div className="text-center py-12">
            <Database className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Nenhum backup encontrado
            </h3>
            <p className="text-gray-500">
              Crie seu primeiro backup usando os botões acima
            </p>
          </div>
        )}
      </div>

      {/* Status do sistema */}
      <div className="bg-white p-6 rounded-lg shadow-sm border">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <Shield className="w-5 h-5 text-green-500" />
          Status do Sistema
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center">
            <div className="text-2xl font-bold text-green-600">
              {config.auto_backup_enabled ? 'Ativo' : 'Inativo'}
            </div>
            <div className="text-sm text-gray-600">Backup Automático</div>
          </div>
          
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-600">
              {backups.filter(b => b.status === 'completed').length}
            </div>
            <div className="text-sm text-gray-600">Backups Completos</div>
          </div>
          
          <div className="text-center">
            <div className="text-2xl font-bold text-purple-600">
              {formatFileSize(backups.reduce((sum, b) => sum + b.size, 0))}
            </div>
            <div className="text-sm text-gray-600">Espaço Total</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RAGBackupSystem;