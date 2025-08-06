import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card';
import { Button } from '../../ui/button';
import { Badge } from '../../ui/badge';
import { Avatar, AvatarFallback } from '../../ui/avatar';
import { Progress } from '../../ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../ui/select';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { mockTurmas, mockAlunosTurma, mockRedacoes } from '../../../data/mockData';
import {
  Users,
  GraduationCap,
  TrendingUp,
  Clock,
  BookOpen,
  CheckCircle,
  AlertCircle,
  Star,
  ChevronRight,
  Calendar,
  Award,
  Activity
} from 'lucide-react';

export function Dashboard() {
  const [turmaFiltro, setTurmaFiltro] = useState('todas');
  const [periodoFiltro, setPeriodoFiltro] = useState('30dias');

  const turmas = mockTurmas;
  const alunos = mockAlunosTurma;
  const redacoes = mockRedacoes;

  // Calcular estatísticas gerais
  const totalAlunos = turmas.reduce((acc, turma) => acc + turma.totalAlunos, 0);
  const alunosAtivos = turmas.reduce((acc, turma) => acc + turma.alunosAtivos, 0);
  const mediaGeral = Math.round(turmas.reduce((acc, turma) => acc + turma.mediaGeral, 0) / turmas.length);
  const redacoesPendentes = redacoes.filter(r => !r.validadaProfessor).length;

  // Dados para gráficos
  const dadosDesempenhoTurmas = turmas.map(turma => ({
    nome: turma.nome.split(' - ')[0],
    media: turma.mediaGeral,
    alunos: turma.totalAlunos
  }));

  const dadosEvolucaoSemanal = [
    { semana: 'Sem 1', redacoes: 15, media: 720 },
    { semana: 'Sem 2', redacoes: 22, media: 735 },
    { semana: 'Sem 3', redacoes: 18, media: 750 },
    { semana: 'Sem 4', redacoes: 25, media: 742 }
  ];

  const alunosRecentes = alunos
    .sort((a, b) => new Date(b.ultimaRedacao).getTime() - new Date(a.ultimaRedacao).getTime())
    .slice(0, 5);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-gradient-to-br from-green-500 to-teal-500 shadow-lg">
              <GraduationCap className="w-6 h-6 text-white" />
            </div>
            <h1 className="bg-gradient-to-r from-green-600 to-teal-600 bg-clip-text text-transparent">
              Dashboard Professor
            </h1>
          </div>
          <p className="text-muted-foreground">
            Acompanhe o desempenho das suas turmas e alunos
          </p>
        </div>
        <div className="flex gap-3">
          <Select value={turmaFiltro} onValueChange={setTurmaFiltro}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todas">Todas as turmas</SelectItem>
              {turmas.map(turma => (
                <SelectItem key={turma.id} value={turma.id}>{turma.nome}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={periodoFiltro} onValueChange={setPeriodoFiltro}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7dias">7 dias</SelectItem>
              <SelectItem value="30dias">30 dias</SelectItem>
              <SelectItem value="90dias">90 dias</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* KPIs Principais */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="border-0 shadow-lg bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-950 dark:to-blue-900">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 shadow-lg">
                <Users className="w-5 h-5 text-white" />
              </div>
            </div>
            <div>
              <h3 className="text-2xl font-bold mb-1">{totalAlunos}</h3>
              <p className="text-sm text-muted-foreground">Total de Alunos</p>
              <div className="flex items-center gap-1 mt-2 text-xs">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span className="text-green-600">{alunosAtivos} ativos</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg bg-gradient-to-br from-green-50 to-green-100 dark:from-green-950 dark:to-green-900">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 rounded-xl bg-gradient-to-br from-green-500 to-green-600 shadow-lg">
                <TrendingUp className="w-5 h-5 text-white" />
              </div>
            </div>
            <div>
              <h3 className="text-2xl font-bold mb-1">{mediaGeral}</h3>
              <p className="text-sm text-muted-foreground">Média Geral</p>
              <div className="flex items-center gap-1 mt-2 text-xs text-green-600">
                <TrendingUp className="w-3 h-3" />
                <span>+12 pontos</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-950 dark:to-orange-900">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 rounded-xl bg-gradient-to-br from-orange-500 to-orange-600 shadow-lg">
                <Clock className="w-5 h-5 text-white" />
              </div>
              {redacoesPendentes > 0 && (
                <Badge className="bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300">
                  Pendente
                </Badge>
              )}
            </div>
            <div>
              <h3 className="text-2xl font-bold mb-1">{redacoesPendentes}</h3>
              <p className="text-sm text-muted-foreground">Correções Pendentes</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-950 dark:to-purple-900">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 rounded-xl bg-gradient-to-br from-purple-500 to-purple-600 shadow-lg">
                <BookOpen className="w-5 h-5 text-white" />
              </div>
            </div>
            <div>
              <h3 className="text-2xl font-bold mb-1">{turmas.length}</h3>
              <p className="text-sm text-muted-foreground">Turmas Ativas</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="visao-geral" className="space-y-6">
        <TabsList className="bg-muted/50">
          <TabsTrigger value="visao-geral">Visão Geral</TabsTrigger>
          <TabsTrigger value="turmas">Turmas</TabsTrigger>
          <TabsTrigger value="atividade-recente">Atividade Recente</TabsTrigger>
        </TabsList>

        <TabsContent value="visao-geral" className="space-y-6">
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            {/* Desempenho por Turma */}
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart className="w-5 h-5 text-blue-500" />
                  Desempenho por Turma
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={dadosDesempenhoTurmas}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis dataKey="nome" className="text-xs fill-muted-foreground" />
                      <YAxis domain={[500, 900]} className="text-xs fill-muted-foreground" />
                      <Tooltip 
                        contentStyle={{
                          backgroundColor: 'hsl(var(--card))',
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '8px'
                        }}
                      />
                      <Bar dataKey="media" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Evolução Semanal */}
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-green-500" />
                  Evolução Semanal
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={dadosEvolucaoSemanal}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis dataKey="semana" className="text-xs fill-muted-foreground" />
                      <YAxis domain={[700, 800]} className="text-xs fill-muted-foreground" />
                      <Tooltip 
                        contentStyle={{
                          backgroundColor: 'hsl(var(--card))',
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '8px'
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="media"
                        stroke="#10b981"
                        strokeWidth={3}
                        dot={{ fill: '#10b981', strokeWidth: 2, r: 6 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Alunos em Destaque */}
          <Card className="border-0 shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Star className="w-5 h-5 text-yellow-500" />
                Alunos em Destaque
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {alunosRecentes.map((aluno, index) => (
                  <div key={aluno.id} className="flex items-center gap-4 p-4 rounded-lg border bg-card">
                    <div className="relative">
                      <Avatar className="w-12 h-12">
                        <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-500 text-white">
                          {aluno.nome.split(' ').map(n => n[0]).join('')}
                        </AvatarFallback>
                      </Avatar>
                      {index === 0 && (
                        <div className="absolute -top-1 -right-1 w-5 h-5 bg-yellow-500 rounded-full flex items-center justify-center">
                          <Star className="w-2 h-2 text-white" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-semibold">{aluno.nome}</h4>
                        <div className="flex items-center gap-2">
                          <Badge className="bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300">
                            {aluno.mediaGeral} pts
                          </Badge>
                          <span className="text-sm text-muted-foreground">
                            {aluno.totalRedacoes} redações
                          </span>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        {Object.entries(aluno.progresso).map(([comp, nota]) => (
                          <div key={comp} className="flex-1">
                            <div className="flex justify-between text-xs mb-1">
                              <span>{comp.toUpperCase()}</span>
                              <span>{nota}</span>
                            </div>
                            <Progress value={(nota / 200) * 100} className="h-1" />
                          </div>
                        ))}
                      </div>
                    </div>
                    <Button variant="ghost" size="icon">
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="turmas" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {turmas.map((turma) => (
              <Card key={turma.id} className="border-0 shadow-lg hover:shadow-xl transition-shadow">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>{turma.nome}</CardTitle>
                    <Badge className="bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300">
                      {turma.ano}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">{turma.descricao}</p>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-3 gap-4 text-center">
                    <div>
                      <div className="text-lg font-bold">{turma.totalAlunos}</div>
                      <div className="text-xs text-muted-foreground">Total</div>
                    </div>
                    <div>
                      <div className="text-lg font-bold text-green-600">{turma.alunosAtivos}</div>
                      <div className="text-xs text-muted-foreground">Ativos</div>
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

                  <div className="flex items-center gap-2">
                    <div className="flex -space-x-2">
                      {turma.corAvatares.slice(0, 4).map((cor, index) => (
                        <div key={index} className={`w-6 h-6 ${cor} rounded-full border-2 border-white dark:border-gray-800`}></div>
                      ))}
                      {turma.totalAlunos > 4 && (
                        <div className="w-6 h-6 bg-muted rounded-full border-2 border-white dark:border-gray-800 flex items-center justify-center text-xs">
                          +{turma.totalAlunos - 4}
                        </div>
                      )}
                    </div>
                    <Button variant="outline" size="sm" className="ml-auto">
                      <ChevronRight className="w-3 h-3 mr-1" />
                      Ver Turma
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="atividade-recente" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Redações Recentes */}
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="w-5 h-5 text-purple-500" />
                  Redações Recentes
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {redacoes.slice(0, 5).map((redacao) => (
                  <div key={redacao.id} className="flex items-center gap-4 p-3 rounded-lg border bg-card">
                    <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center text-white font-bold">
                      {redacao.notas.geral}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{redacao.alunoNome}</p>
                      <p className="text-sm text-muted-foreground truncate">{redacao.tema}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <Calendar className="w-3 h-3 text-muted-foreground" />
                        <span className="text-xs text-muted-foreground">
                          {new Date(redacao.data).toLocaleDateString('pt-BR')}
                        </span>
                        {redacao.validadaProfessor ? (
                          <CheckCircle className="w-3 h-3 text-green-500" />
                        ) : (
                          <AlertCircle className="w-3 h-3 text-orange-500" />
                        )}
                      </div>
                    </div>
                    <Button variant="ghost" size="icon">
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Próximas Ações */}
            <Card className="border-0 shadow-lg bg-gradient-to-br from-orange-50 to-red-50 dark:from-orange-950 dark:to-red-950">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Award className="w-5 h-5 text-orange-500" />
                  Próximas Ações
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-2 h-2 bg-red-500 rounded-full mt-2 flex-shrink-0"></div>
                  <div>
                    <p className="font-medium">Revisar 3 correções pendentes</p>
                    <p className="text-sm text-muted-foreground">Redações aguardando validação</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-2 h-2 bg-orange-500 rounded-full mt-2 flex-shrink-0"></div>
                  <div>
                    <p className="font-medium">Reunião de planejamento</p>
                    <p className="text-sm text-muted-foreground">Amanhã às 14:00</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 flex-shrink-0"></div>
                  <div>
                    <p className="font-medium">Análise mensal de desempenho</p>
                    <p className="text-sm text-muted-foreground">Relatório para coordenação</p>
                  </div>
                </div>
                <Button className="w-full mt-4">
                  Ver Todas as Tarefas
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
