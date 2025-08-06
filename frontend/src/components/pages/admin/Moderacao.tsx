import React, { useState, useEffect } from 'react';
import { 
  Card, 
  CardHeader, 
  CardTitle, 
  CardContent 
} from '../../ui/card';
import { 
  Button 
} from '../../ui/button';
import { 
  Input 
} from '../../ui/input';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '../../ui/select';
import { 
  Badge 
} from '../../ui/badge';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription 
} from '../../ui/dialog';
import { 
  Tabs, 
  TabsContent, 
  TabsList, 
  TabsTrigger 
} from '../../ui/tabs';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '../../ui/table';
import { 
  Textarea 
} from '../../ui/textarea';
import { 
  ScrollArea 
} from '../../ui/scroll-area';
import {
  AlertTriangle,
  Shield,
  Clock,
  CheckCircle,
  XCircle,
  Eye,
  Filter,
  Search,
  RefreshCw,
  AlertCircle,
  MessageSquare,
  FileText,
  User,
  TrendingUp,
  BarChart3,
  Activity
} from 'lucide-react';
import { 
  getConteudoModeracao, 
  getModerationStats, 
  moderarConteudo, 
  getHistoricoModeracao, 
  type ConteudoModeracao, 
  type ModerationStats 
} from '../../../services/api';

export function Moderacao() {
  const [conteudo, setConteudo] = useState<ConteudoModeracao[]>([]);
  const [historico, setHistorico] = useState<ConteudoModeracao[]>([]);
  const [stats, setStats] = useState<ModerationStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<ConteudoModeracao | null>(null);
  const [moderationAction, setModerationAction] = useState<'aprovar' | 'rejeitar' | null>(null);
  const [moderationReason, setModerationReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Filtros
  const [filtroStatus, setFiltroStatus] = useState<'todos' | 'pendente' | 'aprovado' | 'rejeitado'>('todos');
  const [filtroTipo, setFiltroTipo] = useState<'todos' | 'redacao' | 'chat' | 'comentario'>('todos');
  const [busca, setBusca] = useState('');
  const [autoRefresh, setAutoRefresh] = useState(false);

  // Carregar dados
  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const [conteudoData, statsData, historicoData] = await Promise.all([
        getConteudoModeracao(
          filtroStatus === 'todos' ? undefined : filtroStatus,
          filtroTipo === 'todos' ? undefined : filtroTipo,
          busca || undefined
        ),
        getModerationStats(),
        getHistoricoModeracao(20)
      ]);

      setConteudo(conteudoData);
      setStats(statsData);
      setHistorico(historicoData);
    } catch (err) {
      console.error('Erro ao carregar dados de moderação:', err);
      setError(err instanceof Error ? err.message : 'Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  // Carregar dados iniciais
  useEffect(() => {
    loadData();
  }, [filtroStatus, filtroTipo, busca]);

  // Auto-refresh
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (autoRefresh) {
      interval = setInterval(loadData, 30000); // 30 segundos
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [autoRefresh]);

  // Moderar conteúdo
  const handleModeration = async () => {
    if (!selectedItem || !moderationAction) return;
    
    try {
      setIsSubmitting(true);
      await moderarConteudo(selectedItem.id, moderationAction, moderationReason);
      
      // Atualizar dados
      await loadData();
      
      // Fechar modal
      setSelectedItem(null);
      setModerationAction(null);
      setModerationReason('');
    } catch (err) {
      console.error('Erro ao moderar conteúdo:', err);
      setError(err instanceof Error ? err.message : 'Erro ao moderar conteúdo');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getPriorityColor = (prioridade: string) => {
    switch (prioridade) {
      case 'alta': return 'bg-red-500';
      case 'media': return 'bg-yellow-500';
      case 'baixa': return 'bg-green-500';
      default: return 'bg-gray-500';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pendente': return 'bg-yellow-500';
      case 'aprovado': return 'bg-green-500';
      case 'rejeitado': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  const getTipoIcon = (tipo: string) => {
    switch (tipo) {
      case 'redacao': return <FileText className="w-4 h-4" />;
      case 'chat': return <MessageSquare className="w-4 h-4" />;
      case 'comentario': return <MessageSquare className="w-4 h-4" />;
      default: return <User className="w-4 h-4" />;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="flex items-center space-x-2">
          <RefreshCw className="w-6 h-6 animate-spin" />
          <span>Carregando sistema de moderação...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold">Moderação de Conteúdo</h1>
          <p className="text-muted-foreground">
            Gerencie e revise conteúdo sinalizado na plataforma
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setAutoRefresh(!autoRefresh)}
            className={autoRefresh ? 'bg-green-50' : ''}
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${autoRefresh ? 'animate-spin' : ''}`} />
            Auto-refresh
          </Button>
          <Button onClick={loadData} size="sm">
            <RefreshCw className="w-4 h-4 mr-2" />
            Atualizar
          </Button>
        </div>
      </div>

      {/* Estatísticas */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pendentes</CardTitle>
              <Clock className="h-4 w-4 text-yellow-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.pendentes}</div>
              <p className="text-xs text-muted-foreground">
                Aguardando revisão
              </p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Aprovados</CardTitle>
              <CheckCircle className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.aprovados}</div>
              <p className="text-xs text-muted-foreground">
                Conteúdo aprovado
              </p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Rejeitados</CardTitle>
              <XCircle className="h-4 w-4 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.rejeitados}</div>
              <p className="text-xs text-muted-foreground">
                Conteúdo removido
              </p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total</CardTitle>
              <Activity className="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total}</div>
              <p className="text-xs text-muted-foreground">
                Itens moderados
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filtros */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Filter className="w-4 h-4 mr-2" />
            Filtros
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">Status</label>
              <Select value={filtroStatus} onValueChange={(value: any) => setFiltroStatus(value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos</SelectItem>
                  <SelectItem value="pendente">Pendente</SelectItem>
                  <SelectItem value="aprovado">Aprovado</SelectItem>
                  <SelectItem value="rejeitado">Rejeitado</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-2">Tipo</label>
              <Select value={filtroTipo} onValueChange={(value: any) => setFiltroTipo(value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o tipo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos</SelectItem>
                  <SelectItem value="redacao">Redações</SelectItem>
                  <SelectItem value="chat">Chat</SelectItem>
                  <SelectItem value="comentario">Comentários</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-2">Buscar</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  placeholder="Buscar por conteúdo ou usuário..."
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Conteúdo Principal */}
      <Tabs defaultValue="pendentes" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="pendentes">Pendentes ({stats?.pendentes || 0})</TabsTrigger>
          <TabsTrigger value="historico">Histórico ({historico.length})</TabsTrigger>
          <TabsTrigger value="estatisticas">Estatísticas</TabsTrigger>
        </TabsList>
        
        {/* Conteúdo Pendente */}
        <TabsContent value="pendentes" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <AlertTriangle className="w-4 h-4 mr-2" />
                Conteúdo Pendente
              </CardTitle>
            </CardHeader>
            <CardContent>
              {conteudo.length === 0 ? (
                <div className="text-center py-8">
                  <Shield className="w-12 h-12 mx-auto mb-4 text-green-500" />
                  <p className="text-lg font-medium">Nenhum conteúdo pendente!</p>
                  <p className="text-muted-foreground">Todos os itens foram revisados.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {conteudo.map((item) => (
                    <div key={item.id} className="border rounded-lg p-4 hover:bg-gray-50 transition-colors">
                      <div className="flex justify-between items-start mb-3">
                        <div className="flex items-center space-x-3">
                          {getTipoIcon(item.tipo)}
                          <div>
                            <Badge variant="secondary" className={`${getPriorityColor(item.prioridade)} text-white`}>
                              {item.prioridade.toUpperCase()}
                            </Badge>
                            <Badge variant="outline" className="ml-2">
                              {item.tipo}
                            </Badge>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <span className="text-sm text-muted-foreground">
                            {item.reportes} reporte(s)
                          </span>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setSelectedItem(item)}
                          >
                            <Eye className="w-4 h-4 mr-1" />
                            Revisar
                          </Button>
                        </div>
                      </div>
                      
                      <div className="space-y-2">
                        <div className="flex items-center space-x-2 text-sm">
                          <User className="w-4 h-4" />
                          <span className="font-medium">{item.usuario.nome}</span>
                          <span className="text-muted-foreground">({item.usuario.email})</span>
                        </div>
                        
                        <div className="bg-gray-100 rounded p-3">
                          <p className="text-sm line-clamp-3">{item.conteudo}</p>
                        </div>
                        
                        <div className="flex justify-between items-center text-sm text-muted-foreground">
                          <span>Enviado em {new Date(item.dataSubmissao).toLocaleDateString('pt-BR')}</span>
                          {item.conteudoOriginal?.tema && (
                            <span className="italic">Tema: {item.conteudoOriginal.tema}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        
        {/* Histórico */}
        <TabsContent value="historico" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <BarChart3 className="w-4 h-4 mr-2" />
                Histórico de Moderação
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Usuário</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Moderador</TableHead>
                    <TableHead>Data</TableHead>
                    <TableHead>Motivo</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {historico.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>
                        <div className="flex items-center">
                          {getTipoIcon(item.tipo)}
                          <span className="ml-2">{item.tipo}</span>
                        </div>
                      </TableCell>
                      <TableCell>{item.usuario.nome}</TableCell>
                      <TableCell>
                        <Badge className={`${getStatusColor(item.status)} text-white`}>
                          {item.status}
                        </Badge>
                      </TableCell>
                      <TableCell>{item.moderador?.nome || 'Sistema'}</TableCell>
                      <TableCell>
                        {new Date(item.dataModeracao || item.dataSubmissao).toLocaleDateString('pt-BR')}
                      </TableCell>
                      <TableCell>
                        <span className="text-sm text-muted-foreground">
                          {item.motivo || 'Sem motivo especificado'}
                        </span>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
        
        {/* Estatísticas */}
        <TabsContent value="estatisticas" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <TrendingUp className="w-4 h-4 mr-2" />
                  Distribuição por Tipo
                </CardTitle>
              </CardHeader>
              <CardContent>
                {stats && (
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <span>Redações</span>
                      <Badge variant="outline">{stats.porTipo.essay}</Badge>
                    </div>
                    <div className="flex justify-between items-center">
                      <span>Chat</span>
                      <Badge variant="outline">{stats.porTipo.chat}</Badge>
                    </div>
                    <div className="flex justify-between items-center">
                      <span>Comentários</span>
                      <Badge variant="outline">{stats.porTipo.correction}</Badge>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Activity className="w-4 h-4 mr-2" />
                  Resumo Geral
                </CardTitle>
              </CardHeader>
              <CardContent>
                {stats && (
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <span>Taxa de Aprovação</span>
                      <Badge variant="outline">
                        {stats.total > 0 ? Math.round((stats.aprovados / stats.total) * 100) : 0}%
                      </Badge>
                    </div>
                    <div className="flex justify-between items-center">
                      <span>Taxa de Rejeição</span>
                      <Badge variant="outline">
                        {stats.total > 0 ? Math.round((stats.rejeitados / stats.total) * 100) : 0}%
                      </Badge>
                    </div>
                    <div className="flex justify-between items-center">
                      <span>Pendências</span>
                      <Badge variant="outline">
                        {stats.total > 0 ? Math.round((stats.pendentes / stats.total) * 100) : 0}%
                      </Badge>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Modal de Moderação */}
      <Dialog open={!!selectedItem} onOpenChange={() => setSelectedItem(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center">
              <Shield className="w-5 h-5 mr-2" />
              Moderação de Conteúdo
            </DialogTitle>
            <DialogDescription>
              Revise o conteúdo sinalizado e tome uma decisão de moderação.
            </DialogDescription>
          </DialogHeader>
          
          {selectedItem && (
            <div className="space-y-6">
              {/* Informações do Conteúdo */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <h4 className="font-medium">Informações do Usuário</h4>
                  <div className="bg-gray-50 rounded p-3 space-y-1">
                    <p><strong>Nome:</strong> {selectedItem.usuario.nome}</p>
                    <p><strong>Email:</strong> {selectedItem.usuario.email}</p>
                    <p><strong>Tipo:</strong> {selectedItem.tipo}</p>
                    <p><strong>Prioridade:</strong> 
                      <Badge className={`ml-2 ${getPriorityColor(selectedItem.prioridade)} text-white`}>
                        {selectedItem.prioridade}
                      </Badge>
                    </p>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <h4 className="font-medium">Detalhes da Submissão</h4>
                  <div className="bg-gray-50 rounded p-3 space-y-1">
                    <p><strong>Data:</strong> {new Date(selectedItem.dataSubmissao).toLocaleString('pt-BR')}</p>
                    <p><strong>Reportes:</strong> {selectedItem.reportes}</p>
                    {selectedItem.conteudoOriginal?.tema && (
                      <p><strong>Tema:</strong> {selectedItem.conteudoOriginal.tema}</p>
                    )}
                  </div>
                </div>
              </div>
              
              {/* Conteúdo */}
              <div className="space-y-2">
                <h4 className="font-medium">Conteúdo Sinalizado</h4>
                <ScrollArea className="h-32 w-full border rounded p-3">
                  <p className="text-sm whitespace-pre-wrap">{selectedItem.conteudo}</p>
                </ScrollArea>
              </div>
              
              {/* Ações de Moderação */}
              {!moderationAction ? (
                <div className="flex justify-center space-x-4">
                  <Button
                    variant="outline"
                    onClick={() => setModerationAction('aprovar')}
                    className="flex items-center space-x-2"
                  >
                    <CheckCircle className="w-4 h-4" />
                    <span>Aprovar</span>
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={() => setModerationAction('rejeitar')}
                    className="flex items-center space-x-2"
                  >
                    <XCircle className="w-4 h-4" />
                    <span>Rejeitar</span>
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-center space-x-2">
                    {moderationAction === 'aprovar' ? (
                      <CheckCircle className="w-5 h-5 text-green-500" />
                    ) : (
                      <XCircle className="w-5 h-5 text-red-500" />
                    )}
                    <span className="font-medium">
                      {moderationAction === 'aprovar' ? 'Aprovar' : 'Rejeitar'} Conteúdo
                    </span>
                  </div>
                  
                  <div className="space-y-2">
                    <label className="block text-sm font-medium">
                      Motivo da moderação {moderationAction === 'rejeitar' && <span className="text-red-500">*</span>}
                    </label>
                    <Textarea
                      placeholder={moderationAction === 'aprovar' 
                        ? 'Motivo da aprovação (opcional)' 
                        : 'Explique por que este conteúdo está sendo rejeitado...'
                      }
                      value={moderationReason}
                      onChange={(e) => setModerationReason(e.target.value)}
                      rows={3}
                    />
                  </div>
                  
                  <div className="flex justify-end space-x-2">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setModerationAction(null);
                        setModerationReason('');
                      }}
                      disabled={isSubmitting}
                    >
                      Cancelar
                    </Button>
                    <Button
                      onClick={handleModeration}
                      disabled={isSubmitting || (moderationAction === 'rejeitar' && !moderationReason.trim())}
                      className={moderationAction === 'aprovar' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'}
                    >
                      {isSubmitting ? (
                        <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                      ) : moderationAction === 'aprovar' ? (
                        <CheckCircle className="w-4 h-4 mr-2" />
                      ) : (
                        <XCircle className="w-4 h-4 mr-2" />
                      )}
                      {moderationAction === 'aprovar' ? 'Aprovar' : 'Rejeitar'}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Mensagem de Erro */}
      {error && (
        <div className="fixed bottom-4 right-4 bg-red-500 text-white p-4 rounded-lg shadow-lg">
          <div className="flex items-center space-x-2">
            <AlertCircle className="w-5 h-5" />
            <span>{error}</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setError(null)}
              className="text-white hover:bg-red-600"
            >
              ×
            </Button>
          </div>
        </div>
      )}
    </div>
  );
} 
