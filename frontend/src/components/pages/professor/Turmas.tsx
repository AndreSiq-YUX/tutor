import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card';
import { Button } from '../../ui/button';
import { Input } from '../../ui/input';
import { Badge } from '../../ui/badge';
import { Avatar, AvatarFallback } from '../../ui/avatar';
import { Progress } from '../../ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../../ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../../ui/dropdown-menu';
import { mockTurmas, mockAlunosTurma, AlunoTurma, Turma } from '../../../data/mockData';
import {
  Users,
  Search,
  Plus,
  MoreVertical,
  UserPlus,
  Settings,
  TrendingUp,
  Calendar,
  BookOpen,
  Award,
  ChevronRight,
  Mail,
  Eye,
  Edit,
  Trash2,
  FileText,
  Clock,
  Target
} from 'lucide-react';

export function Turmas() {
  const [buscaTurma, setBuscaTurma] = useState('');
  const [buscaAluno, setBuscaAluno] = useState('');
  const [turmaSelecionada, setTurmaSelecionada] = useState<string>('todas');
  const [alunoDetalhes, setAlunoDetalhes] = useState<AlunoTurma | null>(null);
  const [turmaDetalhes, setTurmaDetalhes] = useState<Turma | null>(null);

  const turmas = mockTurmas.filter(turma => 
    buscaTurma === '' || turma.nome.toLowerCase().includes(buscaTurma.toLowerCase())
  );

  const alunos = mockAlunosTurma.filter(aluno => {
    const matchBusca = buscaAluno === '' || 
      aluno.nome.toLowerCase().includes(buscaAluno.toLowerCase()) ||
      aluno.email.toLowerCase().includes(buscaAluno.toLowerCase());
    
    const matchTurma = turmaSelecionada === 'todas' || aluno.turmaId === turmaSelecionada;
    
    return matchBusca && matchTurma;
  });

  const getTurmaById = (id: string) => turmas.find(t => t.id === id);

  const calcularEstatisticasTurma = (turmaId: string) => {
    const alunosTurma = mockAlunosTurma.filter(a => a.turmaId === turmaId);
    const totalRedacoes = alunosTurma.reduce((acc, aluno) => acc + aluno.totalRedacoes, 0);
    const mediaGeral = alunosTurma.length > 0 
      ? Math.round(alunosTurma.reduce((acc, aluno) => acc + aluno.mediaGeral, 0) / alunosTurma.length)
      : 0;
    
    return { totalRedacoes, mediaGeral };
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-gradient-to-br from-purple-500 to-pink-500 shadow-lg">
              <Users className="w-6 h-6 text-white" />
            </div>
            <h1 className="bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
              Gerenciar Turmas
            </h1>
          </div>
          <p className="text-muted-foreground">
            Gerencie suas turmas e acompanhe o progresso dos alunos
          </p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline">
            <Settings className="w-4 h-4 mr-2" />
            Configurações
          </Button>
          <Button>
            <Plus className="w-4 h-4 mr-2" />
            Nova Turma
          </Button>
        </div>
      </div>

      {/* Estatísticas Gerais */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="border-0 shadow-lg bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-950 dark:to-blue-900">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 shadow-lg">
                <Users className="w-5 h-5 text-white" />
              </div>
            </div>
            <div>
              <h3 className="text-2xl font-bold mb-1">{turmas.length}</h3>
              <p className="text-sm text-muted-foreground">Turmas Ativas</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg bg-gradient-to-br from-green-50 to-green-100 dark:from-green-950 dark:to-green-900">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 rounded-xl bg-gradient-to-br from-green-500 to-green-600 shadow-lg">
                <UserPlus className="w-5 h-5 text-white" />
              </div>
            </div>
            <div>
              <h3 className="text-2xl font-bold mb-1">
                {turmas.reduce((acc, turma) => acc + turma.totalAlunos, 0)}
              </h3>
              <p className="text-sm text-muted-foreground">Total de Alunos</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-950 dark:to-orange-900">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 rounded-xl bg-gradient-to-br from-orange-500 to-orange-600 shadow-lg">
                <TrendingUp className="w-5 h-5 text-white" />
              </div>
            </div>
            <div>
              <h3 className="text-2xl font-bold mb-1">
                {Math.round(turmas.reduce((acc, turma) => acc + turma.mediaGeral, 0) / turmas.length) || 0}
              </h3>
              <p className="text-sm text-muted-foreground">Média Geral</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-950 dark:to-purple-900">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 rounded-xl bg-gradient-to-br from-purple-500 to-purple-600 shadow-lg">
                <Award className="w-5 h-5 text-white" />
              </div>
            </div>
            <div>
              <h3 className="text-2xl font-bold mb-1">
                {Math.round((turmas.reduce((acc, turma) => acc + turma.alunosAtivos, 0) / 
                  turmas.reduce((acc, turma) => acc + turma.totalAlunos, 0)) * 100) || 0}%
              </h3>
              <p className="text-sm text-muted-foreground">Engajamento</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="turmas" className="space-y-6">
        <TabsList className="bg-muted/50">
          <TabsTrigger value="turmas">Minhas Turmas</TabsTrigger>
          <TabsTrigger value="alunos">Todos os Alunos</TabsTrigger>
        </TabsList>

        <TabsContent value="turmas" className="space-y-6">
          {/* Filtros para Turmas */}
          <Card className="border-0 shadow-lg">
            <CardContent className="p-6">
              <div className="flex gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="Buscar turmas..."
                    value={buscaTurma}
                    onChange={(e) => setBuscaTurma(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <Button variant="outline">
                  <Plus className="w-4 h-4 mr-2" />
                  Adicionar Turma
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Grid de Turmas */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {turmas.map((turma) => {
              const stats = calcularEstatisticasTurma(turma.id);
              return (
                <Card key={turma.id} className="border-0 shadow-lg hover:shadow-xl transition-all interactive-card">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="flex items-center gap-2">
                        <BookOpen className="w-5 h-5 text-purple-500" />
                        {turma.nome}
                      </CardTitle>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreVertical className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => setTurmaDetalhes(turma)}>
                            <Eye className="w-4 h-4 mr-2" />
                            Ver Detalhes
                          </DropdownMenuItem>
                          <DropdownMenuItem>
                            <Edit className="w-4 h-4 mr-2" />
                            Editar
                          </DropdownMenuItem>
                          <DropdownMenuItem>
                            <UserPlus className="w-4 h-4 mr-2" />
                            Adicionar Aluno
                          </DropdownMenuItem>
                          <DropdownMenuItem className="text-red-600">
                            <Trash2 className="w-4 h-4 mr-2" />
                            Excluir
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                    <p className="text-sm text-muted-foreground">{turma.descricao}</p>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-3 gap-4 text-center">
                      <div>
                        <div className="text-lg font-bold">{turma.totalAlunos}</div>
                        <div className="text-xs text-muted-foreground">Alunos</div>
                      </div>
                      <div>
                        <div className="text-lg font-bold text-green-600">{stats.totalRedacoes}</div>
                        <div className="text-xs text-muted-foreground">Redações</div>
                      </div>
                      <div>
                        <div className="text-lg font-bold text-blue-600">{turma.mediaGeral}</div>
                        <div className="text-xs text-muted-foreground">Média</div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Engajamento</span>
                        <span>{Math.round((turma.alunosAtivos / turma.totalAlunos) * 100)}%</span>
                      </div>
                      <Progress value={(turma.alunosAtivos / turma.totalAlunos) * 100} className="h-2" />
                    </div>

                    <div className="flex items-center justify-between pt-2">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Calendar className="w-3 h-3" />
                        <span>Criada em {new Date(turma.dataCriacao).toLocaleDateString('pt-BR')}</span>
                      </div>
                      <Button variant="outline" size="sm" onClick={() => setTurmaSelecionada(turma.id)}>
                        <ChevronRight className="w-3 h-3 mr-1" />
                        Ver Alunos
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="alunos" className="space-y-6">
          {/* Filtros para Alunos */}
          <Card className="border-0 shadow-lg">
            <CardContent className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="Buscar alunos..."
                    value={buscaAluno}
                    onChange={(e) => setBuscaAluno(e.target.value)}
                    className="pl-10"
                  />
                </div>

                <Select value={turmaSelecionada} onValueChange={setTurmaSelecionada}>
                  <SelectTrigger>
                    <SelectValue placeholder="Filtrar por turma" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todas">Todas as turmas</SelectItem>
                    {turmas.map(turma => (
                      <SelectItem key={turma.id} value={turma.id}>{turma.nome}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Button variant="outline">
                  <UserPlus className="w-4 h-4 mr-2" />
                  Adicionar Aluno
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Tabela de Alunos */}
          <Card className="border-0 shadow-lg">
            <CardHeader>
              <CardTitle>Lista de Alunos ({alunos.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Aluno</TableHead>
                    <TableHead>Turma</TableHead>
                    <TableHead>Redações</TableHead>
                    <TableHead>Média Geral</TableHead>
                    <TableHead>Última Atividade</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {alunos.map((aluno) => {
                    const turmaAluno = getTurmaById(aluno.turmaId);
                    return (
                      <TableRow key={aluno.id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Avatar className="w-8 h-8">
                              <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-500 text-white text-xs">
                                {aluno.nome.split(' ').map(n => n[0]).join('')}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <div className="font-medium">{aluno.nome}</div>
                              <div className="text-sm text-muted-foreground">{aluno.email}</div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm font-medium">
                            {turmaAluno?.nome.split(' - ')[0]}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <FileText className="w-3 h-3 text-muted-foreground" />
                            <span className="font-medium">{aluno.totalRedacoes}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <div className="text-lg font-bold">{aluno.mediaGeral}</div>
                            <Badge className={
                              aluno.mediaGeral >= 800 ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300' :
                              aluno.mediaGeral >= 600 ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300' :
                              'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300'
                            }>
                              {aluno.mediaGeral >= 800 ? 'Excelente' : aluno.mediaGeral >= 600 ? 'Bom' : 'Precisa Melhorar'}
                            </Badge>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1 text-sm text-muted-foreground">
                            <Clock className="w-3 h-3" />
                            <span>{new Date(aluno.ultimaRedacao).toLocaleDateString('pt-BR')}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge className={
                            aluno.status === 'ativo' 
                              ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300'
                              : 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'
                          }>
                            {aluno.status === 'ativo' ? 'Ativo' : 'Inativo'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon">
                                <MoreVertical className="w-4 h-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => setAlunoDetalhes(aluno)}>
                                <Eye className="w-4 h-4 mr-2" />
                                Ver Perfil
                              </DropdownMenuItem>
                              <DropdownMenuItem>
                                <Mail className="w-4 h-4 mr-2" />
                                Enviar Email
                              </DropdownMenuItem>
                              <DropdownMenuItem>
                                <Target className="w-4 h-4 mr-2" />
                                Definir Meta
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Dialog de Detalhes do Aluno */}
      <Dialog open={!!alunoDetalhes} onOpenChange={() => setAlunoDetalhes(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Perfil do Aluno</DialogTitle>
          </DialogHeader>
          {alunoDetalhes && (
            <div className="space-y-6">
              <div className="flex items-center gap-4">
                <Avatar className="w-16 h-16">
                  <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-500 text-white">
                    {alunoDetalhes.nome.split(' ').map(n => n[0]).join('')}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h3 className="text-xl font-semibold">{alunoDetalhes.nome}</h3>
                  <p className="text-muted-foreground">{alunoDetalhes.email}</p>
                  <div className="flex gap-2 mt-2">
                    <Badge className="bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300">
                      {getTurmaById(alunoDetalhes.turmaId)?.nome}
                    </Badge>
                    <Badge className={
                      alunoDetalhes.status === 'ativo' 
                        ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300'
                        : 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'
                    }>
                      {alunoDetalhes.status}
                    </Badge>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Total de Redações</label>
                  <div className="text-2xl font-bold mt-1">{alunoDetalhes.totalRedacoes}</div>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Média Geral</label>
                  <div className="text-2xl font-bold mt-1 text-blue-600">{alunoDetalhes.mediaGeral}</div>
                </div>
              </div>

              <div>
                <h4 className="font-medium mb-4">Progresso por Competência</h4>
                <div className="space-y-3">
                  {Object.entries(alunoDetalhes.progresso).map(([comp, nota]) => (
                    <div key={comp}>
                      <div className="flex justify-between text-sm mb-1">
                        <span>Competência {comp.slice(1)}</span>
                        <span className="font-medium">{nota}/200</span>
                      </div>
                      <Progress value={(nota / 200) * 100} className="h-2" />
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex gap-3">
                <Button variant="outline" className="flex-1">
                  <Mail className="w-4 h-4 mr-2" />
                  Enviar Email
                </Button>
                <Button variant="outline" className="flex-1">
                  <Target className="w-4 h-4 mr-2" />
                  Definir Meta
                </Button>
                <Button className="flex-1">
                  <Eye className="w-4 h-4 mr-2" />
                  Ver Redações
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Dialog de Detalhes da Turma */}
      <Dialog open={!!turmaDetalhes} onOpenChange={() => setTurmaDetalhes(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Detalhes da Turma</DialogTitle>
          </DialogHeader>
          {turmaDetalhes && (
            <div className="space-y-6">
              <div className="space-y-2">
                <h3 className="text-xl font-semibold">{turmaDetalhes.nome}</h3>
                <p className="text-muted-foreground">{turmaDetalhes.descricao}</p>
                <div className="flex gap-2">
                  <Badge className="bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300">
                    {turmaDetalhes.ano}
                  </Badge>
                  <Badge className="bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300">
                    {turmaDetalhes.instituicao}
                  </Badge>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-4 text-center">
                <div>
                  <div className="text-2xl font-bold text-blue-600">{turmaDetalhes.totalAlunos}</div>
                  <div className="text-sm text-muted-foreground">Total de Alunos</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-green-600">{turmaDetalhes.alunosAtivos}</div>
                  <div className="text-sm text-muted-foreground">Alunos Ativos</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-purple-600">{turmaDetalhes.mediaGeral}</div>
                  <div className="text-sm text-muted-foreground">Média Geral</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-orange-600">
                    {Math.round((turmaDetalhes.alunosAtivos / turmaDetalhes.totalAlunos) * 100)}%
                  </div>
                  <div className="text-sm text-muted-foreground">Engajamento</div>
                </div>
              </div>

              <div className="flex gap-3">
                <Button variant="outline" className="flex-1">
                  <Edit className="w-4 h-4 mr-2" />
                  Editar Turma
                </Button>
                <Button variant="outline" className="flex-1">
                  <UserPlus className="w-4 h-4 mr-2" />
                  Adicionar Aluno
                </Button>
                <Button className="flex-1">
                  <Eye className="w-4 h-4 mr-2" />
                  Ver Relatório
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
