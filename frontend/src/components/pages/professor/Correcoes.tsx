import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card';
import { Button } from '../../ui/button';
import { Input } from '../../ui/input';
import { Badge } from '../../ui/badge';
import { Avatar, AvatarFallback } from '../../ui/avatar';
import { Textarea } from '../../ui/textarea';
import { Progress } from '../../ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../../ui/dialog';
import { Alert, AlertDescription } from '../../ui/alert';
import { ScrollArea } from '../../ui/scroll-area';
import { mockRedacoes, Redacao } from '../../../data/mockData';
import {
  CheckCircle,
  XCircle,
  Clock,
  Search,
  Filter,
  Eye,
  MessageSquare,
  Brain,
  User,
  Calendar,
  FileText,
  AlertTriangle,
  ThumbsUp,
  ThumbsDown,
  Send,
  Sparkles
} from 'lucide-react';

export function Correcoes() {
  const [busca, setBusca] = useState('');
  const [filtroStatus, setFiltroStatus] = useState('pendentes');
  const [redacaoSelecionada, setRedacaoSelecionada] = useState<Redacao | null>(null);
  const [comentarioProfessor, setComentarioProfessor] = useState('');
  const [acaoCorrecao, setAcaoCorrecao] = useState<'aprovar' | 'rejeitar' | null>(null);

  // Simular dados com algumas redações pendentes de validação
  const redacoesComValidacao = mockRedacoes.map((redacao, index) => ({
    ...redacao,
    validadaProfessor: index > 2 ? Math.random() > 0.5 : false,
    professorFeedback: index > 2 && Math.random() > 0.5 ? 'Correção validada. Boa análise da IA.' : undefined,
    statusValidacao: index > 2 
      ? (Math.random() > 0.5 ? 'aprovada' : 'rejeitada')
      : 'pendente'
  }));

  const redacoes = redacoesComValidacao.filter(redacao => {
    const matchBusca = busca === '' || 
      redacao.tema.toLowerCase().includes(busca.toLowerCase()) ||
      redacao.alunoNome?.toLowerCase().includes(busca.toLowerCase());
    
    const matchStatus = filtroStatus === 'todas' || 
      (filtroStatus === 'pendentes' && !redacao.validadaProfessor) ||
      (filtroStatus === 'aprovadas' && redacao.statusValidacao === 'aprovada') ||
      (filtroStatus === 'rejeitadas' && redacao.statusValidacao === 'rejeitada');
    
    return matchBusca && matchStatus;
  });

  const estatisticas = {
    pendentes: redacoesComValidacao.filter(r => !r.validadaProfessor).length,
    aprovadas: redacoesComValidacao.filter(r => r.statusValidacao === 'aprovada').length,
    rejeitadas: redacoesComValidacao.filter(r => r.statusValidacao === 'rejeitada').length,
    total: redacoesComValidacao.length
  };

  const handleValidarCorrecao = async (acao: 'aprovar' | 'rejeitar') => {
    if (!redacaoSelecionada) return;

    // Simular validação
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Atualizar status
    const redacaoIndex = redacoesComValidacao.findIndex(r => r.id === redacaoSelecionada.id);
    if (redacaoIndex !== -1) {
      redacoesComValidacao[redacaoIndex].validadaProfessor = true;
      redacoesComValidacao[redacaoIndex].statusValidacao = acao === 'aprovar' ? 'aprovada' : 'rejeitada';
      redacoesComValidacao[redacaoIndex].professorFeedback = comentarioProfessor;
    }

    setRedacaoSelecionada(null);
    setComentarioProfessor('');
    setAcaoCorrecao(null);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pendente': return 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300';
      case 'aprovada': return 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300';
      case 'rejeitada': return 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pendente': return <Clock className="w-3 h-3" />;
      case 'aprovada': return <CheckCircle className="w-3 h-3" />;
      case 'rejeitada': return <XCircle className="w-3 h-3" />;
      default: return <Clock className="w-3 h-3" />;
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-gradient-to-br from-orange-500 to-red-500 shadow-lg">
              <Brain className="w-6 h-6 text-white" />
            </div>
            <h1 className="bg-gradient-to-r from-orange-600 to-red-600 bg-clip-text text-transparent">
              Revisar Correções
            </h1>
          </div>
          <p className="text-muted-foreground">
            Valide as correções realizadas pela IA e forneça feedback adicional
          </p>
        </div>
      </div>

      {/* Estatísticas */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="border-0 shadow-lg bg-gradient-to-br from-yellow-50 to-yellow-100 dark:from-yellow-950 dark:to-yellow-900">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 rounded-xl bg-gradient-to-br from-yellow-500 to-yellow-600 shadow-lg">
                <Clock className="w-5 h-5 text-white" />
              </div>
            </div>
            <div>
              <h3 className="text-2xl font-bold mb-1">{estatisticas.pendentes}</h3>
              <p className="text-sm text-muted-foreground">Pendentes</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg bg-gradient-to-br from-green-50 to-green-100 dark:from-green-950 dark:to-green-900">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 rounded-xl bg-gradient-to-br from-green-500 to-green-600 shadow-lg">
                <CheckCircle className="w-5 h-5 text-white" />
              </div>
            </div>
            <div>
              <h3 className="text-2xl font-bold mb-1">{estatisticas.aprovadas}</h3>
              <p className="text-sm text-muted-foreground">Aprovadas</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg bg-gradient-to-br from-red-50 to-red-100 dark:from-red-950 dark:to-red-900">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 rounded-xl bg-gradient-to-br from-red-500 to-red-600 shadow-lg">
                <XCircle className="w-5 h-5 text-white" />
              </div>
            </div>
            <div>
              <h3 className="text-2xl font-bold mb-1">{estatisticas.rejeitadas}</h3>
              <p className="text-sm text-muted-foreground">Rejeitadas</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-950 dark:to-blue-900">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 shadow-lg">
                <Brain className="w-5 h-5 text-white" />
              </div>
            </div>
            <div>
              <h3 className="text-2xl font-bold mb-1">
                {Math.round((estatisticas.aprovadas / (estatisticas.aprovadas + estatisticas.rejeitadas || 1)) * 100)}%
              </h3>
              <p className="text-sm text-muted-foreground">Taxa de Aprovação IA</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filtros */}
      <Card className="border-0 shadow-lg">
        <CardContent className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por tema ou aluno..."
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                className="pl-10"
              />
            </div>

            <Select value={filtroStatus} onValueChange={setFiltroStatus}>
              <SelectTrigger>
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todas">Todas</SelectItem>
                <SelectItem value="pendentes">Pendentes</SelectItem>
                <SelectItem value="aprovadas">Aprovadas</SelectItem>
                <SelectItem value="rejeitadas">Rejeitadas</SelectItem>
              </SelectContent>
            </Select>

            <Button variant="outline">
              <Filter className="w-4 h-4 mr-2" />
              Filtros Avançados
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Lista de Correções */}
      <div className="grid grid-cols-1 gap-6">
        {redacoes.map((redacao) => (
          <Card key={redacao.id} className="border-0 shadow-lg hover:shadow-xl transition-all interactive-card">
            <CardContent className="p-6">
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <Avatar className="w-8 h-8">
                      <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-500 text-white text-xs">
                        {redacao.alunoNome?.split(' ').map(n => n[0]).join('')}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <h4 className="font-semibold">{redacao.alunoNome}</h4>
                      <p className="text-sm text-muted-foreground">{redacao.tema}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-4 text-sm text-muted-foreground mb-3">
                    <div className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      <span>{new Date(redacao.data).toLocaleDateString('pt-BR')}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <FileText className="w-3 h-3" />
                      <span>{redacao.texto.length} caracteres</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <div className="text-2xl font-bold text-blue-600">{redacao.notas.geral}</div>
                    <div className="text-sm text-muted-foreground">Nota IA</div>
                  </div>
                  <Badge className={`${getStatusColor(redacao.statusValidacao || 'pendente')} flex items-center gap-1`}>
                    {getStatusIcon(redacao.statusValidacao || 'pendente')}
                    {redacao.statusValidacao === 'aprovada' ? 'Aprovada' : 
                     redacao.statusValidacao === 'rejeitada' ? 'Rejeitada' : 'Pendente'}
                  </Badge>
                </div>
              </div>

              {/* Notas por Competência */}
              <div className="grid grid-cols-5 gap-3 mb-4">
                {Object.entries(redacao.notas).filter(([key]) => key !== 'geral').map(([comp, nota]) => (
                  <div key={comp} className="text-center">
                    <div className="text-lg font-bold">{nota}</div>
                    <div className="text-xs text-muted-foreground">{comp.toUpperCase()}</div>
                  </div>
                ))}
              </div>

              {/* Feedback da IA */}
              <div className="bg-muted/50 rounded-lg p-4 mb-4">
                <div className="flex items-center gap-2 mb-2">
                  <Sparkles className="w-4 h-4 text-purple-500" />
                  <span className="text-sm font-medium">Feedback da IA</span>
                </div>
                <p className="text-sm text-muted-foreground line-clamp-3">
                  {redacao.feedback.geral}
                </p>
              </div>

              {/* Feedback do Professor (se existir) */}
              {redacao.professorFeedback && (
                <div className="bg-blue-50 dark:bg-blue-950 rounded-lg p-4 mb-4">
                  <div className="flex items-center gap-2 mb-2">
                    <User className="w-4 h-4 text-blue-500" />
                    <span className="text-sm font-medium">Seu Feedback</span>
                  </div>
                  <p className="text-sm">{redacao.professorFeedback}</p>
                </div>
              )}

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {!redacao.validadaProfessor && (
                    <div className="flex items-center gap-1 text-sm text-orange-600">
                      <AlertTriangle className="w-3 h-3" />
                      <span>Aguardando validação</span>
                    </div>
                  )}
                </div>
                
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setRedacaoSelecionada(redacao)}
                  >
                    <Eye className="w-3 h-3 mr-1" />
                    {!redacao.validadaProfessor ? 'Revisar' : 'Ver Detalhes'}
                  </Button>
                  
                  {!redacao.validadaProfessor && (
                    <>
                      <Button
                        size="sm"
                        className="bg-green-600 hover:bg-green-700"
                        onClick={() => {
                          setRedacaoSelecionada(redacao);
                          setAcaoCorrecao('aprovar');
                        }}
                      >
                        <ThumbsUp className="w-3 h-3 mr-1" />
                        Aprovar
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => {
                          setRedacaoSelecionada(redacao);
                          setAcaoCorrecao('rejeitar');
                        }}
                      >
                        <ThumbsDown className="w-3 h-3 mr-1" />
                        Rejeitar
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Dialog de Revisão */}
      <Dialog open={!!redacaoSelecionada} onOpenChange={() => setRedacaoSelecionada(null)}>
        <DialogContent className="max-w-6xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle>
              {acaoCorrecao ? `${acaoCorrecao === 'aprovar' ? 'Aprovar' : 'Rejeitar'} Correção` : 'Revisar Correção'}
            </DialogTitle>
          </DialogHeader>
          
          {redacaoSelecionada && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 max-h-[70vh] overflow-hidden">
              {/* Texto da Redação */}
              <div className="space-y-4">
                <div>
                  <h4 className="font-semibold mb-2">Texto da Redação</h4>
                  <div className="bg-muted/50 rounded-lg p-4">
                    <h5 className="font-medium mb-2">{redacaoSelecionada.tema}</h5>
                    <ScrollArea className="h-64">
                      <p className="text-sm leading-relaxed whitespace-pre-wrap">
                        {redacaoSelecionada.texto}
                      </p>
                    </ScrollArea>
                  </div>
                </div>

                {/* Notas */}
                <div>
                  <h4 className="font-semibold mb-3">Notas Atribuídas pela IA</h4>
                  <div className="grid grid-cols-3 gap-3 mb-3">
                    {Object.entries(redacaoSelecionada.notas).filter(([key]) => key !== 'geral').map(([comp, nota]) => (
                      <div key={comp} className="text-center p-3 bg-muted/50 rounded-lg">
                        <div className="text-lg font-bold">{nota}</div>
                        <div className="text-sm text-muted-foreground">{comp.toUpperCase()}</div>
                        <Progress value={(nota / 200) * 100} className="h-1 mt-2" />
                      </div>
                    ))}
                  </div>
                  <div className="text-center p-4 bg-blue-50 dark:bg-blue-950 rounded-lg">
                    <div className="text-2xl font-bold text-blue-600">{redacaoSelecionada.notas.geral}</div>
                    <div className="text-sm text-muted-foreground">Nota Final</div>
                  </div>
                </div>
              </div>

              {/* Feedback da IA */}
              <div className="space-y-4">
                <div>
                  <h4 className="font-semibold mb-2">Feedback da IA</h4>
                  <ScrollArea className="h-64">
                    <div className="space-y-3">
                      {Object.entries(redacaoSelecionada.feedback).filter(([key]) => key !== 'geral').map(([comp, feedback]) => (
                        <div key={comp} className="p-3 bg-muted/50 rounded-lg">
                          <h6 className="font-medium text-sm mb-1">Competência {comp.slice(1)}</h6>
                          <p className="text-sm text-muted-foreground">{feedback}</p>
                        </div>
                      ))}
                      <div className="p-3 bg-blue-50 dark:bg-blue-950 rounded-lg">
                        <h6 className="font-medium text-sm mb-1">Feedback Geral</h6>
                        <p className="text-sm">{redacaoSelecionada.feedback.geral}</p>
                      </div>
                    </div>
                  </ScrollArea>
                </div>

                {/* Feedback do Professor */}
                {(acaoCorrecao || redacaoSelecionada.professorFeedback) && (
                  <div>
                    <h4 className="font-semibold mb-2">Seu Feedback</h4>
                    {acaoCorrecao ? (
                      <div className="space-y-3">
                        <Textarea
                          placeholder="Adicione seus comentários sobre a correção da IA..."
                          value={comentarioProfessor}
                          onChange={(e) => setComentarioProfessor(e.target.value)}
                          rows={4}
                        />
                        {acaoCorrecao === 'rejeitar' && (
                          <Alert>
                            <AlertTriangle className="w-4 h-4" />
                            <AlertDescription>
                              Ao rejeitar, explique os motivos para melhorar futuras correções da IA.
                            </AlertDescription>
                          </Alert>
                        )}
                        <div className="flex gap-2">
                          <Button
                            onClick={() => handleValidarCorrecao(acaoCorrecao)}
                            className={acaoCorrecao === 'aprovar' ? 'bg-green-600 hover:bg-green-700' : ''}
                            variant={acaoCorrecao === 'rejeitar' ? 'destructive' : 'default'}
                          >
                            <Send className="w-4 h-4 mr-2" />
                            {acaoCorrecao === 'aprovar' ? 'Aprovar Correção' : 'Rejeitar Correção'}
                          </Button>
                          <Button variant="outline" onClick={() => setAcaoCorrecao(null)}>
                            Cancelar
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="p-4 bg-blue-50 dark:bg-blue-950 rounded-lg">
                        <p className="text-sm">{redacaoSelecionada.professorFeedback}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
