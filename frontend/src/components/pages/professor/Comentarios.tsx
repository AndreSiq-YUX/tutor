import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card';
import { Button } from '../../ui/button';
import { Input } from '../../ui/input';
import { Badge } from '../../ui/badge';
import { Avatar, AvatarFallback } from '../../ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../ui/select';
import { Calendar } from '../../ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '../../ui/popover';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../../ui/dialog';
import { ScrollArea } from '../../ui/scroll-area';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { mockComentariosProfessor, ComentarioProfessor } from '../../../data/mockData';
import {
  MessageSquare,
  Search,
  Filter,
  Calendar as CalendarIcon,
  TrendingUp,
  User,
  Clock,
  Hash,
  Eye,
  Edit,
  Trash2,
  Plus,
  BarChart3,
  Award,
  Target
} from 'lucide-react';

// Expandir dados mock para demonstração
const comentariosExpandidos: ComentarioProfessor[] = [
  ...mockComentariosProfessor,
  {
    id: 'com3',
    redacaoId: '3',
    alunoNome: 'Pedro Oliveira',
    comentario: 'Excelente uso de repertório sociocultural! A citação de Pierre Lévy fortaleceu muito sua argumentação.',
    data: '2024-12-12 16:45',
    tipo: 'competencia',
    competencia: 'C2',
    nota: 180
  },
  {
    id: 'com4',
    redacaoId: '4',
    alunoNome: 'Ana Costa',
    comentario: 'Atenção à estrutura dos parágrafos. Tente desenvolver melhor as ideias antes de partir para a próxima.',
    data: '2024-12-11 14:20',
    tipo: 'competencia',
    competencia: 'C3',
    nota: 140
  },
  {
    id: 'com5',
    redacaoId: '5',
    alunoNome: 'Lucas Silva',
    comentario: 'Proposta de intervenção muito bem elaborada! Parabéns pela especificidade dos agentes envolvidos.',
    data: '2024-12-10 13:30',
    tipo: 'competencia',
    competencia: 'C5',
    nota: 200
  },
  {
    id: 'com6',
    redacaoId: '6',
    alunoNome: 'Mariana Souza',
    comentario: 'Continue praticando a escrita. Seu progresso tem sido consistente!',
    data: '2024-12-09 11:15',
    tipo: 'geral'
  },
  {
    id: 'com7',
    redacaoId: '7',
    alunoNome: 'Rafael Lima',
    comentario: 'Cuidado com desvios da norma culta. Revise especialmente o uso de vírgulas.',
    data: '2024-12-08 15:45',
    tipo: 'competencia',
    competencia: 'C1',
    nota: 120
  }
];

export function Comentarios() {
  const [busca, setBusca] = useState('');
  const [filtroTipo, setFiltroTipo] = useState('todos');
  const [filtroCompetencia, setFiltroCompetencia] = useState('todas');
  const [dataSelecionada, setDataSelecionada] = useState<Date>();
  const [comentarioDetalhes, setComentarioDetalhes] = useState<ComentarioProfessor | null>(null);

  const formatarData = (data: Date) => {
    return data.toLocaleDateString('pt-BR');
  };

  const formatarDataHora = (dataString: string) => {
    return new Date(dataString).toLocaleString('pt-BR');
  };

  const comentarios = comentariosExpandidos.filter(comentario => {
    const matchBusca = busca === '' || 
      comentario.alunoNome.toLowerCase().includes(busca.toLowerCase()) ||
      comentario.comentario.toLowerCase().includes(busca.toLowerCase());
    
    const matchTipo = filtroTipo === 'todos' || comentario.tipo === filtroTipo;
    
    const matchCompetencia = filtroCompetencia === 'todas' || 
      comentario.competencia === filtroCompetencia;
    
    const matchData = !dataSelecionada || 
      new Date(comentario.data).toDateString() === dataSelecionada.toDateString();
    
    return matchBusca && matchTipo && matchCompetencia && matchData;
  });

  // Estatísticas
  const estatisticas = {
    total: comentariosExpandidos.length,
    gerais: comentariosExpandidos.filter(c => c.tipo === 'geral').length,
    competencias: comentariosExpandidos.filter(c => c.tipo === 'competencia').length,
    mediaNota: Math.round(
      comentariosExpandidos
        .filter(c => c.nota)
        .reduce((acc, c) => acc + (c.nota || 0), 0) / 
      comentariosExpandidos.filter(c => c.nota).length
    ) || 0
  };

  // Dados para gráficos
  const dadosComentariosPorDia = [
    { data: '05/12', quantidade: 2 },
    { data: '08/12', quantidade: 1 },
    { data: '09/12', quantidade: 1 },
    { data: '10/12', quantidade: 1 },
    { data: '11/12', quantidade: 1 },
    { data: '12/12', quantidade: 1 }
  ];

  const dadosComentariosPorCompetencia = [
    { competencia: 'C1', quantidade: 1, mediaNota: 120 },
    { competencia: 'C2', quantidade: 1, mediaNota: 180 },
    { competencia: 'C3', quantidade: 2, mediaNota: 135 },
    { competencia: 'C4', quantidade: 1, mediaNota: 150 },
    { competencia: 'C5', quantidade: 1, mediaNota: 200 }
  ];

  const getCompetenciaColor = (competencia: string) => {
    const colors = {
      'C1': 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300',
      'C2': 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300',
      'C3': 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300',
      'C4': 'bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300',
      'C5': 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300'
    };
    return colors[competencia as keyof typeof colors] || 'bg-gray-100 text-gray-700';
  };

  const getTipoIcon = (tipo: string) => {
    return tipo === 'geral' ? <MessageSquare className="w-3 h-3" /> : <Target className="w-3 h-3" />;
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-gradient-to-br from-green-500 to-blue-500 shadow-lg">
              <MessageSquare className="w-6 h-6 text-white" />
            </div>
            <h1 className="bg-gradient-to-r from-green-600 to-blue-600 bg-clip-text text-transparent">
              Histórico de Comentários
            </h1>
          </div>
          <p className="text-muted-foreground">
            Acompanhe todos os feedbacks que você forneceu aos seus alunos
          </p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline">
            <BarChart3 className="w-4 h-4 mr-2" />
            Relatório
          </Button>
          <Button>
            <Plus className="w-4 h-4 mr-2" />
            Novo Comentário
          </Button>
        </div>
      </div>

      {/* Estatísticas */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="border-0 shadow-lg bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-950 dark:to-blue-900">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 shadow-lg">
                <MessageSquare className="w-5 h-5 text-white" />
              </div>
            </div>
            <div>
              <h3 className="text-2xl font-bold mb-1">{estatisticas.total}</h3>
              <p className="text-sm text-muted-foreground">Total de Comentários</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg bg-gradient-to-br from-green-50 to-green-100 dark:from-green-950 dark:to-green-900">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 rounded-xl bg-gradient-to-br from-green-500 to-green-600 shadow-lg">
                <User className="w-5 h-5 text-white" />
              </div>
            </div>
            <div>
              <h3 className="text-2xl font-bold mb-1">{estatisticas.gerais}</h3>
              <p className="text-sm text-muted-foreground">Comentários Gerais</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-950 dark:to-purple-900">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 rounded-xl bg-gradient-to-br from-purple-500 to-purple-600 shadow-lg">
                <Target className="w-5 h-5 text-white" />
              </div>
            </div>
            <div>
              <h3 className="text-2xl font-bold mb-1">{estatisticas.competencias}</h3>
              <p className="text-sm text-muted-foreground">Por Competência</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-950 dark:to-orange-900">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 rounded-xl bg-gradient-to-br from-orange-500 to-orange-600 shadow-lg">
                <Award className="w-5 h-5 text-white" />
              </div>
            </div>
            <div>
              <h3 className="text-2xl font-bold mb-1">{estatisticas.mediaNota}</h3>
              <p className="text-sm text-muted-foreground">Média das Notas</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="lista" className="space-y-6">
        <TabsList className="bg-muted/50">
          <TabsTrigger value="lista">Lista de Comentários</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
        </TabsList>

        <TabsContent value="lista" className="space-y-6">
          {/* Filtros */}
          <Card className="border-0 shadow-lg">
            <CardContent className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="Buscar comentários..."
                    value={busca}
                    onChange={(e) => setBusca(e.target.value)}
                    className="pl-10"
                  />
                </div>

                <Select value={filtroTipo} onValueChange={setFiltroTipo}>
                  <SelectTrigger>
                    <SelectValue placeholder="Tipo" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todos os tipos</SelectItem>
                    <SelectItem value="geral">Geral</SelectItem>
                    <SelectItem value="competencia">Por Competência</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={filtroCompetencia} onValueChange={setFiltroCompetencia}>
                  <SelectTrigger>
                    <SelectValue placeholder="Competência" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todas">Todas</SelectItem>
                    <SelectItem value="C1">Competência 1</SelectItem>
                    <SelectItem value="C2">Competência 2</SelectItem>
                    <SelectItem value="C3">Competência 3</SelectItem>
                    <SelectItem value="C4">Competência 4</SelectItem>
                    <SelectItem value="C5">Competência 5</SelectItem>
                  </SelectContent>
                </Select>

                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="justify-start">
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {dataSelecionada ? formatarData(dataSelecionada) : 'Data'}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <Calendar
                      mode="single"
                      selected={dataSelecionada}
                      onSelect={setDataSelecionada}
                    />
                  </PopoverContent>
                </Popover>

                <Button variant="outline" onClick={() => {
                  setBusca('');
                  setFiltroTipo('todos');
                  setFiltroCompetencia('todas');
                  setDataSelecionada(undefined);
                }}>
                  <Filter className="w-4 h-4 mr-2" />
                  Limpar
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Lista de Comentários */}
          <div className="space-y-4">
            {comentarios.map((comentario) => (
              <Card key={comentario.id} className="border-0 shadow-lg hover:shadow-xl transition-all interactive-card">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <Avatar className="w-10 h-10">
                        <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-500 text-white">
                          {comentario.alunoNome.split(' ').map(n => n[0]).join('')}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <h4 className="font-semibold">{comentario.alunoNome}</h4>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Clock className="w-3 h-3" />
                          <span>{formatarDataHora(comentario.data)}</span>
                          <Hash className="w-3 h-3" />
                          <span>Redação #{comentario.redacaoId}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {comentario.nota && (
                        <div className="text-right mr-3">
                          <div className="text-lg font-bold text-blue-600">{comentario.nota}</div>
                          <div className="text-xs text-muted-foreground">pts</div>
                        </div>
                      )}
                      
                      <Badge className={`flex items-center gap-1 ${
                        comentario.tipo === 'geral' 
                          ? 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'
                          : getCompetenciaColor(comentario.competencia || '')
                      }`}>
                        {getTipoIcon(comentario.tipo)}
                        {comentario.tipo === 'geral' 
                          ? 'Geral' 
                          : comentario.competencia
                        }
                      </Badge>
                    </div>
                  </div>

                  <div className="bg-muted/50 rounded-lg p-4 mb-4">
                    <p className="text-sm leading-relaxed">{comentario.comentario}</p>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <span>ID: {comentario.redacaoId}</span>
                      {comentario.nota && (
                        <span>Nota: {comentario.nota}/200</span>
                      )}
                    </div>
                    
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setComentarioDetalhes(comentario)}
                      >
                        <Eye className="w-3 h-3 mr-1" />
                        Ver Detalhes
                      </Button>
                      <Button variant="outline" size="sm">
                        <Edit className="w-3 h-3 mr-1" />
                        Editar
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {comentarios.length === 0 && (
            <Card className="border-0 shadow-lg">
              <CardContent className="p-12 text-center">
                <MessageSquare className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">Nenhum comentário encontrado</h3>
                <p className="text-muted-foreground">
                  Tente ajustar os filtros ou comece a comentar nas redações dos seus alunos.
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="analytics" className="space-y-6">
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            {/* Comentários por Dia */}
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-blue-500" />
                  Comentários por Dia
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={dadosComentariosPorDia}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis dataKey="data" className="text-xs fill-muted-foreground" />
                      <YAxis className="text-xs fill-muted-foreground" />
                      <Tooltip 
                        contentStyle={{
                          backgroundColor: 'hsl(var(--card))',
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '8px'
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="quantidade"
                        stroke="#3b82f6"
                        strokeWidth={3}
                        dot={{ fill: '#3b82f6', strokeWidth: 2, r: 6 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Comentários por Competência */}
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-green-500" />
                  Comentários por Competência
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={dadosComentariosPorCompetencia}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis dataKey="competencia" className="text-xs fill-muted-foreground" />
                      <YAxis className="text-xs fill-muted-foreground" />
                      <Tooltip 
                        contentStyle={{
                          backgroundColor: 'hsl(var(--card))',
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '8px'
                        }}
                      />
                      <Bar dataKey="quantidade" fill="#10b981" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Resumo Mensal */}
          <Card className="border-0 shadow-lg">
            <CardHeader>
              <CardTitle>Resumo do Mês</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="text-center">
                  <div className="text-3xl font-bold text-blue-600 mb-2">{estatisticas.total}</div>
                  <div className="text-sm text-muted-foreground">Total de Comentários</div>
                  <div className="text-xs text-green-600 mt-1">+12% vs mês anterior</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-green-600 mb-2">
                    {Math.round((estatisticas.competencias / estatisticas.total) * 100)}%
                  </div>
                  <div className="text-sm text-muted-foreground">Focados em Competências</div>
                  <div className="text-xs text-blue-600 mt-1">Padrão recomendado: 70%</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-purple-600 mb-2">{estatisticas.mediaNota}</div>
                  <div className="text-sm text-muted-foreground">Média das Notas</div>
                  <div className="text-xs text-green-600 mt-1">+5 pts vs mês anterior</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Dialog de Detalhes do Comentário */}
      <Dialog open={!!comentarioDetalhes} onOpenChange={() => setComentarioDetalhes(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Detalhes do Comentário</DialogTitle>
          </DialogHeader>
          {comentarioDetalhes && (
            <div className="space-y-6">
              <div className="flex items-center gap-4">
                <Avatar className="w-12 h-12">
                  <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-500 text-white">
                    {comentarioDetalhes.alunoNome.split(' ').map(n => n[0]).join('')}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h3 className="text-lg font-semibold">{comentarioDetalhes.alunoNome}</h3>
                  <p className="text-muted-foreground">
                    {formatarDataHora(comentarioDetalhes.data)}
                  </p>
                  <div className="flex gap-2 mt-2">
                    <Badge className={
                      comentarioDetalhes.tipo === 'geral' 
                        ? 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'
                        : getCompetenciaColor(comentarioDetalhes.competencia || '')
                    }>
                      {comentarioDetalhes.tipo === 'geral' 
                        ? 'Comentário Geral' 
                        : `Competência ${comentarioDetalhes.competencia}`
                      }
                    </Badge>
                    {comentarioDetalhes.nota && (
                      <Badge className="bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300">
                        {comentarioDetalhes.nota} pontos
                      </Badge>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <h4 className="font-medium mb-3">Comentário</h4>
                <div className="bg-muted/50 rounded-lg p-4">
                  <p className="leading-relaxed">{comentarioDetalhes.comentario}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground">ID da Redação:</span>
                  <span className="ml-2 font-medium">#{comentarioDetalhes.redacaoId}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Data:</span>
                  <span className="ml-2 font-medium">
                    {formatarData(new Date(comentarioDetalhes.data))}
                  </span>
                </div>
              </div>

              <div className="flex gap-3">
                <Button variant="outline" className="flex-1">
                  <Edit className="w-4 h-4 mr-2" />
                  Editar Comentário
                </Button>
                <Button variant="outline" className="flex-1">
                  <Eye className="w-4 h-4 mr-2" />
                  Ver Redação
                </Button>
                <Button variant="destructive" className="flex-1">
                  <Trash2 className="w-4 h-4 mr-2" />
                  Excluir
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
