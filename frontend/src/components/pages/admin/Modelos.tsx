import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { AlertTriangle, CheckCircle, Settings, Eye, EyeOff, Save, TestTube, RefreshCw, Plus, Trash2, Wifi, WifiOff, Edit, X } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { toast } from 'sonner';
import { supabase } from '@/services/supabase';

// Interfaces
interface ApiKey {
  id: string;
  servico: string;
  nome_amigavel?: string;
  api_key: string;
  descricao?: string;
  ativo: boolean;
  created_at: string;
}

interface ModelConfig {
  id?: string;
  task_id: string;
  api_key_id: string;
  nome_modelo: string;
  model_slug: string;
  fallback_api_key_id?: string;
  fallback_nome_modelo?: string;
  fallback_model_slug?: string;
  ativo: boolean;
}

interface ApiKeyTestResult {
  api_key_id: string;
  success: boolean;
  latencia: number;
  erro?: string;
  resposta_preview?: string;
  provedor: string;
  timestamp: string;
}

// Tasks da pipeline
const PIPELINE_TASKS = [
  { id: 'fase1_proativa', nome: 'Fase 1: Repertório Proativo', tipo: 'rag' },
  { id: 'correcao_c1', nome: 'C1: Norma Culta', tipo: 'correcao' },
  { id: 'correcao_c2', nome: 'C2: Compreensão do Tema', tipo: 'correcao' },
  { id: 'correcao_c3', nome: 'C3: Repertório Sociocultural', tipo: 'correcao' },
  { id: 'correcao_c4', nome: 'C4: Coesão e Coerência', tipo: 'correcao' },
  { id: 'correcao_c5', nome: 'C5: Proposta de Intervenção', tipo: 'correcao' },
  { id: 'sintese_final', nome: 'Síntese Final', tipo: 'sintese' },
  { id: 'fase3_reativa', nome: 'Fase 3: Busca Reativa', tipo: 'rag' },
  { id: 'ia_chat', nome: 'Chat com IA', tipo: 'chat' },
  { id: 'resumo_ia', nome: 'Resumo IA do Aluno', tipo: 'resumo' }
];

const ModelosPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState('api-keys');
  const [loading, setLoading] = useState(false);
  
  // Estados para API Keys
  const [apiKeys, setApiKeys] = useState<ApiKey[]>([]);
  const [showApiKey, setShowApiKey] = useState<Record<string, boolean>>({});
  const [newApiKey, setNewApiKey] = useState({
    servico: '',
    nome_amigavel: '',
    api_key: '',
    descricao: ''
  });

  // Estados para configurações de modelos
  const [modelConfigs, setModelConfigs] = useState<ModelConfig[]>([]);
  const [apiKeyTestResults, setApiKeyTestResults] = useState<Record<string, ApiKeyTestResult>>({});
  const [testingApiKey, setTestingApiKey] = useState<string | null>(null);
  
  // Estados para modo de edição
  const [editingTask, setEditingTask] = useState<string | null>(null);
  const [editingConfig, setEditingConfig] = useState<ModelConfig | null>(null);
  const [originalConfig, setOriginalConfig] = useState<ModelConfig | null>(null);

  // Carregar dados ao montar o componente
  useEffect(() => {
    loadApiKeys();
    loadModelConfigs();
  }, []);

  // Funções para API Keys
  const loadApiKeys = async () => {
    try {
      const { data, error } = await supabase
        .from('api_keys_config')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setApiKeys(data || []);
    } catch (error) {
      console.error('Erro ao carregar API keys:', error);
      toast.error('Erro ao carregar API keys');
    }
  };

  const saveApiKey = async () => {
    if (!newApiKey.servico || !newApiKey.nome_amigavel || !newApiKey.api_key) {
      toast.error('Preencha todos os campos obrigatórios');
      return;
    }

    setLoading(true);
    try {
      // Validações básicas da API Key
      if (newApiKey.api_key.length < 10) {
        throw new Error('API Key muito curta. Verifique se está correta.');
      }

      // Validação específica por provedor
      const validationRules: Record<string, { prefix?: string; minLength: number }> = {
        openrouter: { prefix: 'sk-or-', minLength: 50 },
        openai: { prefix: 'sk-', minLength: 40 },
        perplexity: { prefix: 'pplx-', minLength: 40 },
        google: { minLength: 30 }
      };

      const rule = validationRules[newApiKey.servico];
      if (rule) {
        if (rule.prefix && !newApiKey.api_key.startsWith(rule.prefix)) {
          throw new Error(`API Key do ${newApiKey.servico} deve começar com "${rule.prefix}"`);
        }
        if (newApiKey.api_key.length < rule.minLength) {
          throw new Error(`API Key do ${newApiKey.servico} deve ter pelo menos ${rule.minLength} caracteres`);
        }
      }

      const { error } = await supabase
        .from('api_keys_config')
        .insert([{
          servico: newApiKey.servico,
          nome_amigavel: newApiKey.nome_amigavel,
          api_key: newApiKey.api_key,
          descricao: newApiKey.descricao,
          ativo: true
        }]);

      if (error) throw error;

      toast.success('API Key salva com sucesso!');
      setNewApiKey({ servico: '', nome_amigavel: '', api_key: '', descricao: '' });
      loadApiKeys();
    } catch (error: any) {
      console.error('Erro ao salvar API key:', error);
      toast.error(error.message || 'Erro ao salvar API key');
    } finally {
      setLoading(false);
    }
  };

  const deleteApiKey = async (id: string) => {
    if (!confirm('Tem certeza que deseja deletar esta API key?')) return;

    setLoading(true);
    try {
      const { error } = await supabase
        .from('api_keys_config')
        .delete()
        .eq('id', id);

      if (error) throw error;

      toast.success('API Key deletada com sucesso!');
      loadApiKeys();
    } catch (error: any) {
      console.error('Erro ao deletar API key:', error);
      toast.error(error.message || 'Erro ao deletar API key');
    } finally {
      setLoading(false);
    }
  };

  const toggleApiKeyVisibility = (id: string) => {
    setShowApiKey(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const loadModelConfigs = async () => {
    try {
      const { data, error } = await supabase
        .from('llm_routing_profiles')
        .select('*')
        .order('task_id');

      if (error) throw error;
      
      // Converter formato do banco para o formato do componente
      const configs = (data || []).map((item: any) => ({
        id: item.id,
        task_id: item.task_id,
        api_key_id: item.api_key_id || '',
        nome_modelo: item.nome_modelo || '',
        model_slug: item.model_slug || '',
        fallback_api_key_id: item.fallback_api_key_id || '',
        fallback_nome_modelo: item.fallback_nome_modelo || '',
        fallback_model_slug: item.fallback_model_slug || '',
        ativo: item.ativo || true
      }));

      setModelConfigs(configs);
    } catch (error) {
      console.error('Erro ao carregar configurações:', error);
      toast.error('Erro ao carregar configurações de modelos');
    }
  };

  const saveModelConfig = async (config: ModelConfig) => {
    setLoading(true);
    try {
      const configToSave = {
        task_id: config.task_id,
        model_id: config.model_slug || 'default-model', // Campo obrigatório
        api_key_id: config.api_key_id || null,
        nome_modelo: config.nome_modelo,
        model_slug: config.model_slug,
        fallback_api_key_id: (config.fallback_api_key_id && config.fallback_api_key_id !== 'none') ? config.fallback_api_key_id : null,
        fallback_nome_modelo: config.fallback_nome_modelo,
        fallback_model_slug: config.fallback_model_slug,
        ativo: config.ativo
      };

      const { error } = await supabase
        .from('llm_routing_profiles')
        .upsert(configToSave, { 
          onConflict: 'task_id'
        });

      if (error) throw error;

      toast.success('Configuração salva com sucesso!');
      loadModelConfigs();
    } catch (error: any) {
      console.error('Erro ao salvar configuração:', error);
      toast.error(error.message || 'Erro ao salvar configuração');
    } finally {
      setLoading(false);
    }
  };

  // Funções para modo de edição
  const startEditing = (taskId: string, config: ModelConfig) => {
    setEditingTask(taskId);
    setEditingConfig({ ...config });
    setOriginalConfig({ ...config });
  };

  const cancelEditing = () => {
    setEditingTask(null);
    setEditingConfig(null);
    setOriginalConfig(null);
  };

  const saveEditing = async () => {
    if (!editingConfig) return;
    
    try {
      await saveModelConfig(editingConfig);
      setEditingTask(null);
      setEditingConfig(null);
      setOriginalConfig(null);
    } catch (error) {
      // Erro já tratado na função saveModelConfig
    }
  };

  const updateEditingConfig = (updates: Partial<ModelConfig>) => {
    if (editingConfig) {
      setEditingConfig({ ...editingConfig, ...updates });
    }
  };

  const hasUnsavedChanges = () => {
    if (!editingConfig || !originalConfig) return false;
    
    return JSON.stringify(editingConfig) !== JSON.stringify(originalConfig);
  };

  // Função para testar API Keys
  const testApiKeyConnectivity = async (apiKey: ApiKey) => {
    setTestingApiKey(apiKey.id);
    
    try {
      const startTime = Date.now();
      
      const { data, error } = await supabase.functions.invoke('test-model', {
        body: {
          test_type: 'connectivity',
          servico: apiKey.servico,
          api_key_id: apiKey.id,
          prompt_teste: 'Teste de conectividade: responda apenas "OK" se você recebeu esta mensagem.'
        }
      });

      const latencia = Date.now() - startTime;

      if (error) throw error;

      const result: ApiKeyTestResult = {
        api_key_id: apiKey.id,
        success: data.success,
        latencia,
        erro: data.erro,
        resposta_preview: data.resposta_preview,
        provedor: apiKey.servico,
        timestamp: new Date().toISOString()
      };

      setApiKeyTestResults(prev => ({
        ...prev,
        [apiKey.id]: result
      }));

      if (data.success) {
        toast.success(`${apiKey.nome_amigavel}: Conectividade OK! (${latencia}ms)`);
      } else {
        toast.error(`${apiKey.nome_amigavel}: Falha na conectividade - ${data.erro}`);
      }
    } catch (error: any) {
      console.error('Erro ao testar API key:', error);
      
      const result: ApiKeyTestResult = {
        api_key_id: apiKey.id,
        success: false,
        latencia: 0,
        erro: error.message,
        provedor: apiKey.servico,
        timestamp: new Date().toISOString()
      };

      setApiKeyTestResults(prev => ({
        ...prev,
        [apiKey.id]: result
      }));

      toast.error(`${apiKey.nome_amigavel}: Erro - ${error.message}`);
    } finally {
      setTestingApiKey(null);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold text-gray-900">Configuração de Modelos de IA</h1>
          <p className="text-gray-600">Gerencie API Keys e configure o roteamento de modelos para cada etapa da pipeline</p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="api-keys">API Keys</TabsTrigger>
            <TabsTrigger value="routing">Roteamento</TabsTrigger>
            <TabsTrigger value="test">Testes de Conectividade</TabsTrigger>
          </TabsList>

          {/* Aba API Keys */}
          <TabsContent value="api-keys">
            <div className="grid gap-6">
              {/* Formulário para adicionar nova API Key */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Plus className="h-5 w-5" />
                    Adicionar Nova API Key
                  </CardTitle>
                  <CardDescription>
                    Configure suas chaves de API para os diferentes provedores de IA
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="servico">Provedor</Label>
                      <Select value={newApiKey.servico} onValueChange={(value) => 
                        setNewApiKey(prev => ({ ...prev, servico: value }))
                      }>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione o provedor" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="openrouter">OpenRouter</SelectItem>
                          <SelectItem value="perplexity">Perplexity</SelectItem>
                          <SelectItem value="openai">OpenAI</SelectItem>
                          <SelectItem value="google">Google</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="nome_amigavel">Nome Amigável</Label>
                      <Input
                        id="nome_amigavel"
                        value={newApiKey.nome_amigavel}
                        onChange={(e) => setNewApiKey(prev => ({ ...prev, nome_amigavel: e.target.value }))}
                        placeholder="Ex: OpenRouter Principal"
                      />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="api_key">API Key</Label>
                    <Input
                      id="api_key"
                      type="password"
                      value={newApiKey.api_key}
                      onChange={(e) => setNewApiKey(prev => ({ ...prev, api_key: e.target.value }))}
                      placeholder="Insira sua API key"
                    />
                  </div>
                  <div>
                    <Label htmlFor="descricao">Descrição (opcional)</Label>
                    <Textarea
                      id="descricao"
                      value={newApiKey.descricao}
                      onChange={(e) => setNewApiKey(prev => ({ ...prev, descricao: e.target.value }))}
                      placeholder="Descrição opcional da API key"
                      rows={2}
                    />
                  </div>
                  <Button onClick={saveApiKey} disabled={loading} className="w-full">
                    <Save className="h-4 w-4 mr-2" />
                    {loading ? 'Salvando...' : 'Salvar API Key'}
                  </Button>
                </CardContent>
              </Card>

              {/* Lista de API Keys existentes */}
              <Card>
                <CardHeader>
                  <CardTitle>API Keys Configuradas</CardTitle>
                  <CardDescription>
                    Gerencie suas chaves de API existentes
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {apiKeys.map((key) => (
                      <div key={key.id} className="border rounded-lg p-4">
                        <div className="flex items-center justify-between">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <Badge variant={key.ativo ? "default" : "secondary"}>
                                {key.servico}
                              </Badge>
                              <span className="font-medium">{key.nome_amigavel}</span>
                              {key.ativo && <CheckCircle className="h-4 w-4 text-green-600" />}
                            </div>
                            <p className="text-sm text-gray-500">{key.descricao}</p>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-mono">
                                {showApiKey[key.id] ? key.api_key : '••••••••••••••••••'}
                              </span>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => toggleApiKeyVisibility(key.id)}
                              >
                                {showApiKey[key.id] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                              </Button>
                            </div>
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => deleteApiKey(key.id)}
                            disabled={loading}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                    {apiKeys.length === 0 && (
                      <div className="text-center py-8 text-gray-500">
                        Nenhuma API Key configurada ainda.
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Aba Roteamento */}
          <TabsContent value="routing">
            <Card>
              <CardHeader>
                <CardTitle>Configuração de Roteamento</CardTitle>
                <CardDescription>
                  Configure qual modelo usar para cada etapa da pipeline de correção
                </CardDescription>
                <div className="flex gap-2 mt-4">
                  <Button 
                    onClick={loadModelConfigs}
                    variant="outline"
                    size="sm"
                  >
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Recarregar Configurações
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  {PIPELINE_TASKS.map((task) => {
                    const config = modelConfigs.find(c => c.task_id === task.id) || {
                      task_id: task.id,
                      api_key_id: '',
                      nome_modelo: '',
                      model_slug: '',
                      fallback_api_key_id: '',
                      fallback_nome_modelo: '',
                      fallback_model_slug: '',
                      ativo: true
                    };

                    // Garantir que os valores não sejam undefined
                    const safeConfig = {
                      ...config,
                      api_key_id: config.api_key_id || '',
                      nome_modelo: config.nome_modelo || '',
                      model_slug: config.model_slug || '',
                      fallback_api_key_id: config.fallback_api_key_id || '',
                      fallback_nome_modelo: config.fallback_nome_modelo || '',
                      fallback_model_slug: config.fallback_model_slug || ''
                    };

                    const isEditing = editingTask === task.id;
                    const displayConfig = isEditing ? editingConfig! : safeConfig;

                    return (
                      <div key={task.id} className="border rounded-lg p-6 space-y-6">
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="font-medium text-lg">{task.nome}</h3>
                              {isEditing && (
                                <Badge variant="secondary" className="text-xs">
                                  Editando
                                </Badge>
                              )}
                              {isEditing && hasUnsavedChanges() && (
                                <Badge variant="destructive" className="text-xs">
                                  Não salvo
                                </Badge>
                              )}
                            </div>
                            <Badge variant="outline">{task.tipo}</Badge>
                          </div>
                          <div className="flex items-center gap-2">
                            <Switch
                              checked={displayConfig.ativo}
                              onCheckedChange={(checked) => {
                                if (isEditing) {
                                  updateEditingConfig({ ativo: checked });
                                } else {
                                  const updatedConfig = { ...safeConfig, ativo: checked };
                                  saveModelConfig(updatedConfig);
                                }
                              }}
                            />
                            {!isEditing ? (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => startEditing(task.id, safeConfig)}
                              >
                                <Edit className="h-4 w-4 mr-2" />
                                Editar
                              </Button>
                            ) : (
                              <div className="flex gap-2">
                                <Button
                                  variant="default"
                                  size="sm"
                                  onClick={saveEditing}
                                  disabled={loading || !hasUnsavedChanges()}
                                >
                                  <Save className="h-4 w-4 mr-2" />
                                  {loading ? 'Salvando...' : hasUnsavedChanges() ? 'Salvar Alterações' : 'Sem Alterações'}
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={cancelEditing}
                                  disabled={loading}
                                >
                                  <X className="h-4 w-4 mr-2" />
                                  Cancelar
                                </Button>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Modelo Principal */}
                        <div className="bg-blue-50 p-4 rounded-lg space-y-4">
                          <h4 className="font-medium text-blue-900">🎯 Modelo Principal</h4>
                          
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                              <Label>API Key</Label>
                              <Select
                                value={displayConfig.api_key_id}
                                onValueChange={(value) => {
                                  if (isEditing) {
                                    updateEditingConfig({ api_key_id: value });
                                  }
                                }}
                                disabled={!isEditing}
                              >
                                <SelectTrigger>
                                  <SelectValue placeholder="Selecione a API Key" />
                                </SelectTrigger>
                                <SelectContent>
                                  {apiKeys.filter(key => key.ativo && key.id).map((key) => (
                                    <SelectItem key={key.id} value={key.id}>
                                      {key.nome_amigavel || key.servico} ({key.servico})
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>

                            <div>
                              <Label>Nome do Modelo</Label>
                              <Input
                                value={displayConfig.nome_modelo}
                                onChange={(e) => {
                                  if (isEditing) {
                                    updateEditingConfig({ nome_modelo: e.target.value });
                                  }
                                }}
                                placeholder="Ex: DeepSeek R1 Free"
                                disabled={!isEditing}
                              />
                            </div>

                            <div>
                              <Label>Slug da API</Label>
                              <Input
                                value={displayConfig.model_slug}
                                onChange={(e) => {
                                  if (isEditing) {
                                    updateEditingConfig({ model_slug: e.target.value });
                                  }
                                }}
                                placeholder="Ex: deepseek/deepseek-r1-0528:free"
                                disabled={!isEditing}
                              />
                            </div>
                          </div>
                        </div>

                        {/* Modelo Fallback */}
                        <div className="bg-orange-50 p-4 rounded-lg space-y-4">
                          <h4 className="font-medium text-orange-900">🔄 Modelo Fallback</h4>
                          
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                              <Label>API Key Fallback</Label>
                              <Select
                                value={displayConfig.fallback_api_key_id || 'none'}
                                onValueChange={(value) => {
                                  if (isEditing) {
                                    updateEditingConfig({ 
                                      fallback_api_key_id: value === 'none' ? '' : value 
                                    });
                                  }
                                }}
                                disabled={!isEditing}
                              >
                                <SelectTrigger>
                                  <SelectValue placeholder="Selecione a API Key" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="none">Sem fallback</SelectItem>
                                  {apiKeys.filter(key => key.ativo && key.id).map((key) => (
                                    <SelectItem key={key.id} value={key.id}>
                                      {key.nome_amigavel || key.servico} ({key.servico})
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>

                            <div>
                              <Label>Nome do Modelo Fallback</Label>
                              <Input
                                value={displayConfig.fallback_nome_modelo}
                                onChange={(e) => {
                                  if (isEditing) {
                                    updateEditingConfig({ fallback_nome_modelo: e.target.value });
                                  }
                                }}
                                placeholder="Ex: GPT-4 Fallback"
                                disabled={!isEditing}
                              />
                            </div>

                            <div>
                              <Label>Slug da API Fallback</Label>
                              <Input
                                value={displayConfig.fallback_model_slug}
                                onChange={(e) => {
                                  if (isEditing) {
                                    updateEditingConfig({ fallback_model_slug: e.target.value });
                                  }
                                }}
                                placeholder="Ex: gpt-4"
                                disabled={!isEditing}
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Aba Testes */}
          <TabsContent value="test">
            <Card>
              <CardHeader>
                <CardTitle>Testes de Conectividade</CardTitle>
                <CardDescription>
                  Teste a conectividade das suas API Keys
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {apiKeys.map((key) => {
                    const testResult = apiKeyTestResults[key.id];
                    
                    return (
                      <div key={key.id} className="border rounded-lg p-4">
                        <div className="flex items-center justify-between">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <Badge variant={key.ativo ? "default" : "secondary"}>
                                {key.servico}
                              </Badge>
                              <span className="font-medium">{key.nome_amigavel}</span>
                              {testResult && (
                                <Badge variant={testResult.success ? "default" : "destructive"}>
                                  {testResult.success ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
                                </Badge>
                              )}
                            </div>
                            {testResult && (
                              <div className="text-sm text-gray-500">
                                {testResult.success 
                                  ? `✅ Conectividade OK (${testResult.latencia}ms)`
                                  : `❌ Erro: ${testResult.erro}`
                                }
                              </div>
                            )}
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => testApiKeyConnectivity(key)}
                            disabled={testingApiKey === key.id}
                          >
                            <TestTube className="h-4 w-4 mr-2" />
                            {testingApiKey === key.id ? 'Testando...' : 'Testar'}
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                  {apiKeys.length === 0 && (
                    <div className="text-center py-8 text-gray-500">
                      Nenhuma API Key para testar.
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default ModelosPage;