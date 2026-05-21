import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card';
import { Button } from '../../ui/button';
import { Input } from '../../ui/input';
import { Label } from '../../ui/label';
import { Textarea } from '../../ui/textarea';
import { Badge } from '../../ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../../ui/dialog';
import { Alert, AlertDescription } from '../../ui/alert';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../ui/table';
import { Switch } from '../../ui/switch';
import { Separator } from '../../ui/separator';
import { ScrollArea } from '../../ui/scroll-area';
import { Progress } from '../../ui/progress';
import {
  Code,
  Save,
  Play,
  History,
  Copy,
  Download,
  Upload,
  Edit,
  Trash2,
  Plus,
  Settings,
  RefreshCw,
  CheckCircle,
  XCircle,
  AlertTriangle,
  FileText,
  Zap,
  Brain,
  Target,
  Clock,
  BarChart3,
  Eye,
  GitBranch,
  Tag,
  User,
  Calendar,
  Search,
  Filter,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  Bookmark,
  Star,
  MessageSquare,
  Type,
  Database,
  Activity,
  DollarSign,
  Loader2
} from 'lucide-react';

// Imports para API
import { 
  getPrompts, 
  getPromptById, 
  createPrompt, 
  updatePrompt, 
  deletePrompt, 
  testPrompt, 
  getPromptTests,
  type Prompt as PromptType,
  type PromptHistorico,
  type PromptTest,
  getModelConfigs,
  type ModelConfig as RoutingModelConfig
} from '../../../services/api';

export function EditorPrompts() {
  const [prompts, setPrompts] = useState<PromptType[]>([]);
  const [promptSelecionado, setPromptSelecionado] = useState<PromptType | null>(null);
  const [modoEdicao, setModoEdicao] = useState(false);
  const [filtroCategoria, setFiltroCategoria] = useState('todas');
  const [filtroStatus, setFiltroStatus] = useState('todos');
  const [busca, setBusca] = useState('');
  const [testeAtivo, setTesteAtivo] = useState(false);
  const [resultadoTeste, setResultadoTeste] = useState<PromptTest | null>(null);
  const [showHistorico, setShowHistorico] = useState(false);
  const [promptEditado, setPromptEditado] = useState<PromptType | null>(null);
  const [loading, setLoading] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [testando, setTestando] = useState(false);
  const [testesRealizados, setTestesRealizados] = useState<PromptTest[]>([]);
  const [entradaTeste, setEntradaTeste] = useState('');
  const [parametrosTeste, setParametrosTeste] = useState({
    temperatura: 0.3,
    max_tokens: 1000,
    top_p: 0.9
  });

  // Carregar dados
  useEffect(() => {
    carregarPrompts();
  }, []);

  const carregarPrompts = async () => {
    try {
      setLoading(true);
      const dados = await getPrompts({
        categoria: filtroCategoria,
        status: filtroStatus,
        busca: busca
      });
      setPrompts(dados);
    } catch (error) {
      console.error('Erro ao carregar prompts:', error);
      alert('Erro ao carregar prompts');
    } finally {
      setLoading(false);
    }
  };

  // Recarregar quando filtros mudarem
  useEffect(() => {
    carregarPrompts();
  }, [filtroCategoria, filtroStatus, busca]);

  const filtrarPrompts = () => {
    return prompts.filter(prompt => {
      const matchCategoria = filtroCategoria === 'todas' || prompt.categoria === filtroCategoria;
      const matchStatus = filtroStatus === 'todos' || prompt.status === filtroStatus;
      const matchBusca = busca === '' || 
        prompt.nome.toLowerCase().includes(busca.toLowerCase()) ||
        prompt.descricao?.toLowerCase().includes(busca.toLowerCase()) ||
        prompt.tags.some(tag => tag.toLowerCase().includes(busca.toLowerCase()));
      
      return matchCategoria && matchStatus && matchBusca;
    });
  };

  const getCategoriaColor = (categoria: string) => {
    switch (categoria) {
      case 'correcao':
        return 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300';
      case 'chat':
        return 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300';
      case 'rag':
        return 'bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300';
      case 'sugestao':
        return 'bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300';
      case 'sistema':
        return 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ativo':
        return 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300';
      case 'teste':
        return 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300';
      case 'inativo':
        return 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300';
      case 'depreciado':
        return 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'ativo':
        return <CheckCircle className="w-3 h-3" />;
      case 'teste':
        return <AlertTriangle className="w-3 h-3" />;
      case 'inativo':
        return <XCircle className="w-3 h-3" />;
      case 'depreciado':
        return <Trash2 className="w-3 h-3" />;
      default:
        return <AlertTriangle className="w-3 h-3" />;
    }
  };

  const executarTeste = async () => {
    if (!promptSelecionado || !entradaTeste) return;

    setTesteAtivo(true);
    setResultadoTeste({
      id: Date.now().toString(),
      prompt_id: promptSelecionado.id,
      entrada: entradaTeste,
      saida: '',
      modelo_usado: modeloEfetivo || 'não configurado',
      tempo_execucao: 0,
      custo_estimado: 0,
      qualidade_score: 0,
      status: 'executando',
      created_at: new Date().toISOString()
    });

    // Simulação de teste
    setTimeout(() => {
      setResultadoTeste({
        id: Date.now().toString(),
        prompt_id: promptSelecionado.id,
        entrada: entradaTeste,
        saida: 'Exemplo de resposta do modelo para o prompt testado. A análise foi executada com sucesso e retornou os resultados esperados.',
        modelo_usado: modeloEfetivo || 'não configurado',
        tempo_execucao: 2400,
        custo_estimado: 0.045,
        qualidade_score: 92.5,
        status: 'concluido',
        created_at: new Date().toISOString()
      });
      setTesteAtivo(false);
    }, 3000);
  };

  const salvarPrompt = async () => {
    if (!promptEditado) return;
    
    try {
      setSalvando(true);
      
      if (promptEditado.id) {
        // Atualizar prompt existente
        await updatePrompt(promptEditado.id, promptEditado);
      } else {
        // Criar novo prompt
        await createPrompt(promptEditado);
      }
      
      setModoEdicao(false);
      setPromptEditado(null);
      await carregarPrompts(); // Recarregar lista
      
    } catch (error) {
      console.error('Erro ao salvar prompt:', error);
      alert('Erro ao salvar prompt');
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-gradient-to-br from-green-500 to-blue-500 shadow-lg">
              <Code className="w-6 h-6 text-white" />
            </div>
            <h1 className="bg-gradient-to-r from-green-600 to-blue-600 bg-clip-text text-transparent">
              Editor de Prompts
            </h1>
          </div>
          <p className="text-muted-foreground">
            Gerencie e edite todos os prompts da IA com versionamento e testes
          </p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline">
            <Upload className="w-4 h-4 mr-2" />
            Importar
          </Button>
          <Button variant="outline">
            <Download className="w-4 h-4 mr-2" />
            Exportar
          </Button>
          <Button>
            <Plus className="w-4 h-4 mr-2" />
            Novo Prompt
          </Button>
        </div>
      </div>

      {/* Filtros */}
      <Card className="border-0 shadow-lg">
        <CardContent className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Buscar prompts..."
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                className="pl-10"
              />
            </div>

            <Select value={filtroCategoria} onValueChange={setFiltroCategoria}>
              <SelectTrigger>
                <SelectValue placeholder="Categoria" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todas">Todas as categorias</SelectItem>
                <SelectItem value="correcao">Correção</SelectItem>
                <SelectItem value="chat">Chat</SelectItem>
                <SelectItem value="rag">RAG</SelectItem>
                <SelectItem value="sugestao">Sugestão</SelectItem>
                <SelectItem value="sistema">Sistema</SelectItem>
              </SelectContent>
            </Select>

            <Select value={filtroStatus} onValueChange={setFiltroStatus}>
              <SelectTrigger>
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos os status</SelectItem>
                <SelectItem value="ativo">Ativo</SelectItem>
                <SelectItem value="teste">Teste</SelectItem>
                <SelectItem value="inativo">Inativo</SelectItem>
                <SelectItem value="depreciado">Depreciado</SelectItem>
              </SelectContent>
            </Select>

            <Button variant="outline">
              <Filter className="w-4 h-4 mr-2" />
              Filtros Avançados
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Lista de Prompts */}
        <div className="lg:col-span-1">
          <Card className="border-0 shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="w-5 h-5" />
                Prompts ({filtrarPrompts().length})
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <ScrollArea className="h-[600px]">
                <div className="space-y-2 p-4">
                  {filtrarPrompts().map((prompt) => (
                    <div
                      key={prompt.id}
                      className={`p-4 rounded-lg border cursor-pointer transition-all ${
                        promptSelecionado?.id === prompt.id
                          ? 'border-primary bg-primary/5'
                          : 'border-border hover:border-primary/50'
                      }`}
                      onClick={() => setPromptSelecionado(prompt)}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <h3 className="font-medium text-sm">{prompt.nome}</h3>
                        <Badge className={getStatusColor(prompt.status)}>
                          {getStatusIcon(prompt.status)}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mb-2">
                        {prompt.descricao}
                      </p>
                      <div className="flex items-center gap-2 mb-2">
                        <Badge variant="outline" className={getCategoriaColor(prompt.categoria)}>
                          {prompt.categoria}
                        </Badge>
                        <span className="text-xs text-muted-foreground">v{prompt.versao}</span>
                      </div>
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>{prompt.metricas?.usos || 0} usos</span>
                        <span>{prompt.ultimo_uso || 'Nunca usado'}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>

        {/* Editor */}
        <div className="lg:col-span-2">
          {promptSelecionado ? (
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Edit className="w-5 h-5" />
                      {promptSelecionado.nome}
                    </CardTitle>
                    <p className="text-sm text-muted-foreground">
                      {promptSelecionado.descricao}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowHistorico(true)}
                    >
                      <History className="w-4 h-4 mr-2" />
                      Histórico
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setModoEdicao(!modoEdicao);
                        setPromptEditado(promptSelecionado);
                      }}
                    >
                      <Edit className="w-4 h-4 mr-2" />
                      {modoEdicao ? 'Cancelar' : 'Editar'}
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                <Tabs defaultValue="editor" className="w-full">
                  <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="editor">Editor</TabsTrigger>
                    <TabsTrigger value="teste">Teste</TabsTrigger>
                    <TabsTrigger value="metricas">Métricas</TabsTrigger>
                  </TabsList>

                  <TabsContent value="editor" className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label className="text-sm font-medium">Categoria</Label>
                        <Select
                          value={modoEdicao ? (promptEditado?.categoria || '') : promptSelecionado.categoria}
                          onValueChange={(value) => {
                            if (modoEdicao && promptEditado) {
                              setPromptEditado({
                                ...promptEditado,
                                categoria: value as any
                              });
                            }
                          }}
                          disabled={!modoEdicao}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="correcao">Correção</SelectItem>
                            <SelectItem value="chat">Chat</SelectItem>
                            <SelectItem value="rag">RAG</SelectItem>
                            <SelectItem value="sugestao">Sugestão</SelectItem>
                            <SelectItem value="sistema">Sistema</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <Label className="text-sm font-medium">Status</Label>
                        <Select
                          value={modoEdicao ? (promptEditado?.status || '') : promptSelecionado.status}
                          onValueChange={(value) => {
                            if (modoEdicao && promptEditado) {
                              setPromptEditado({
                                ...promptEditado,
                                status: value as any
                              });
                            }
                          }}
                          disabled={!modoEdicao}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="ativo">Ativo</SelectItem>
                            <SelectItem value="teste">Teste</SelectItem>
                            <SelectItem value="inativo">Inativo</SelectItem>
                            <SelectItem value="depreciado">Depreciado</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div>
                      <Label className="text-sm font-medium">Conteúdo do Prompt</Label>
                      <Textarea
                        value={modoEdicao ? (promptEditado?.prompt_template || '') : promptSelecionado.prompt_template}
                        onChange={(e) => {
                          if (modoEdicao && promptEditado) {
                            setPromptEditado({
                              ...promptEditado,
                              prompt_template: e.target.value
                            });
                          }
                        }}
                        placeholder="Digite o conteúdo do prompt..."
                        className="min-h-[300px] font-mono text-sm"
                        disabled={!modoEdicao}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label className="text-sm font-medium">Temperatura</Label>
                        <Input
                          type="number"
                          step="0.1"
                          min="0"
                          max="2"
                          value={modoEdicao ? (promptEditado?.parametros.temperatura || 0) : promptSelecionado.parametros.temperatura}
                          onChange={(e) => {
                            if (modoEdicao && promptEditado) {
                              setPromptEditado({
                                ...promptEditado,
                                parametros: {
                                  ...promptEditado.parametros,
                                  temperatura: parseFloat(e.target.value)
                                }
                              });
                            }
                          }}
                          disabled={!modoEdicao}
                        />
                      </div>

                      <div>
                        <Label className="text-sm font-medium">Max Tokens</Label>
                        <Input
                          type="number"
                          min="1"
                          max="4000"
                          value={modoEdicao ? (promptEditado?.parametros.max_tokens || 0) : promptSelecionado.parametros.max_tokens}
                          onChange={(e) => {
                            if (modoEdicao && promptEditado) {
                              setPromptEditado({
                                ...promptEditado,
                                parametros: {
                                  ...promptEditado.parametros,
                                  max_tokens: parseInt(e.target.value)
                                }
                              });
                            }
                          }}
                          disabled={!modoEdicao}
                        />
                      </div>
                    </div>

                    {modoEdicao && (
                      <div className="flex gap-3 pt-4">
                        <Button onClick={salvarPrompt}>
                          <Save className="w-4 h-4 mr-2" />
                          Salvar Alterações
                        </Button>
                        <Button variant="outline" onClick={() => setModoEdicao(false)}>
                          Cancelar
                        </Button>
                      </div>
                    )}
                  </TabsContent>

                  <TabsContent value="teste" className="space-y-4">
                    <div>
                      <Label className="text-sm font-medium">Entrada para Teste</Label>
                      <Textarea
                        value={entradaTeste}
                        onChange={(e) => setEntradaTeste(e.target.value)}
                        placeholder="Digite a entrada para testar o prompt..."
                        className="min-h-[200px]"
                      />
                    </div>

                    <div className="flex gap-3">
                      <Button onClick={executarTeste} disabled={testeAtivo || !entradaTeste}>
                        <Play className="w-4 h-4 mr-2" />
                        {testeAtivo ? 'Executando...' : 'Executar Teste'}
                      </Button>
                      <Button variant="outline" onClick={() => setEntradaTeste('')}>
                        <RotateCcw className="w-4 h-4 mr-2" />
                        Limpar
                      </Button>
                    </div>

                    {testeAtivo && (
                      <div className="space-y-2">
                        <Label className="text-sm font-medium">Executando teste...</Label>
                        <Progress value={66} className="h-2" />
                      </div>
                    )}

                    {resultadoTeste && resultadoTeste.status === 'concluido' && (
                      <div className="space-y-4">
                        <div>
                          <Label className="text-sm font-medium">Resultado</Label>
                          <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                            <p className="text-sm">{resultadoTeste.saida}</p>
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-4">
                          <div>
                            <p className="text-sm font-medium">Tempo</p>
                            <p className="text-lg">{resultadoTeste.tempo_execucao || 0}s</p>
                          </div>
                          <div>
                            <p className="text-sm font-medium">Custo</p>
                            <p className="text-lg">R$ {(resultadoTeste.custo_estimado || 0).toFixed(3)}</p>
                          </div>
                          <div>
                            <p className="text-sm font-medium">Qualidade</p>
                            <p className="text-lg">{resultadoTeste.qualidade_score || 0}%</p>
                          </div>
                        </div>
                      </div>
                    )}
                  </TabsContent>

                  <TabsContent value="metricas" className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <Card>
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between mb-2">
                            <p className="text-sm font-medium">Total de Usos</p>
                            <Activity className="w-4 h-4 text-muted-foreground" />
                          </div>
                          <p className="text-2xl font-bold">{promptSelecionado.metricas?.usos?.toLocaleString() || 0}</p>
                          <p className="text-xs text-muted-foreground">
                            {promptSelecionado.metricas?.sucessos || 0} sucessos ({promptSelecionado.metricas?.usos ? ((promptSelecionado.metricas.sucessos / promptSelecionado.metricas.usos) * 100).toFixed(1) : 0}%)
                          </p>
                        </CardContent>
                      </Card>

                      <Card>
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between mb-2">
                            <p className="text-sm font-medium">Tempo Médio</p>
                            <Clock className="w-4 h-4 text-muted-foreground" />
                          </div>
                          <p className="text-2xl font-bold">{promptSelecionado.metricas?.tempo_medio || 0}s</p>
                          <p className="text-xs text-green-600">↓ -8% vs semana passada</p>
                        </CardContent>
                      </Card>

                      <Card>
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between mb-2">
                            <p className="text-sm font-medium">Qualidade Média</p>
                            <Target className="w-4 h-4 text-muted-foreground" />
                          </div>
                          <p className="text-2xl font-bold">{promptSelecionado.metricas?.qualidade_media || 0}%</p>
                          <p className="text-xs text-green-600">↑ +2.1% vs semana passada</p>
                        </CardContent>
                      </Card>

                      <Card>
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between mb-2">
                            <p className="text-sm font-medium">Custo Médio</p>
                            <DollarSign className="w-4 h-4 text-muted-foreground" />
                          </div>
                          <p className="text-2xl font-bold">R$ {promptSelecionado.metricas?.custo_medio?.toFixed(3) || 0}</p>
                          <p className="text-xs text-green-600">↓ -5.2% vs semana passada</p>
                        </CardContent>
                      </Card>
                    </div>

                    <div className="space-y-2">
                      <Label className="text-sm font-medium">Informações Adicionais</Label>
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <p className="font-medium">Criado por:</p>
                          <p className="text-muted-foreground">{promptSelecionado.criado_por || 'Sistema'}</p>
                        </div>
                        <div>
                          <p className="font-medium">Modelo:</p>
                          <p className="text-muted-foreground">{modeloEfetivo || 'Modelo precisa ser configurado'}</p>
                        </div>
                        <div>
                          <p className="font-medium">Versão:</p>
                          <p className="text-muted-foreground">{promptSelecionado.versao}</p>
                        </div>
                        <div>
                          <p className="font-medium">Último uso:</p>
                          <p className="text-muted-foreground">{promptSelecionado.ultimo_uso || 'Nunca usado'}</p>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label className="text-sm font-medium">Tags</Label>
                      <div className="flex flex-wrap gap-2">
                        {promptSelecionado.tags.map((tag, index) => (
                          <Badge key={index} variant="outline">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          ) : (
            <Card className="border-0 shadow-lg">
              <CardContent className="p-12 text-center">
                <Code className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-lg font-semibold mb-2">Selecione um prompt</h3>
                <p className="text-muted-foreground">
                  Escolha um prompt da lista ao lado para editar ou testar
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Dialog Histórico */}
      <Dialog open={showHistorico} onOpenChange={setShowHistorico}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Histórico de Versões</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {promptSelecionado?.historico?.map((item) => (
              <div key={item.id} className="border rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">v{item.versao}</Badge>
                    <span className="text-sm font-medium">{item.autor}</span>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {new Date(item.created_at).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground mb-2">{item.motivo}</p>
                <p className="text-sm">{item.alteracoes}</p>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
