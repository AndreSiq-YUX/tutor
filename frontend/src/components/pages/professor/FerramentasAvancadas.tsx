import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card';
import { Button } from '../../ui/button';
import { Badge } from '../../ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../ui/tabs';
import { Input } from '../../ui/input';
import { Label } from '../../ui/label';
import { Textarea } from '../../ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../ui/select';
import { Switch } from '../../ui/switch';
import { Progress } from '../../ui/progress';
import { Alert, AlertDescription } from '../../ui/alert';
import { Separator } from '../../ui/separator';
import { 
  BarChart, 
  Bar, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis
} from 'recharts';
import {
  Brain,
  Target,
  Users,
  TrendingUp,
  BookOpen,
  MessageSquare,
  Lightbulb,
  Settings,
  Download,
  Filter,
  Eye,
  Star,
  Award,
  Clock,
  Calendar,
  CheckCircle,
  AlertTriangle,
  Zap,
  Sparkles,
  BarChart3,
  PieChart as PieChartIcon,
  LineChart as LineChartIcon,
  Activity,
  FileText,
  Bookmark,
  Send,
  RefreshCw,
  Search,
  ThumbsUp,
  ThumbsDown,
  Plus,
  Edit,
  Trash2,
  Share2
} from 'lucide-react';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

interface AlunoAnalise {
  id: string;
  nome: string;
  turma: string;
  mediaGeral: number;
  tendencia: 'subindo' | 'estavel' | 'descendo';
  pontosFortes: string[];
  pontosAtencao: string[];
  recomendacoes: string[];
  ultimasNotas: number[];
  frequenciaSubmissao: 'alta' | 'media' | 'baixa';
  nivelEngajamento: number;
  tempoMedioEscrita: number;
  melhorias: {
    competencia: string;
    melhoria: number;
  }[];
}

interface FeedbackTemplate {
  id: string;
  nome: string;
  categoria: 'motivacional' | 'tecnico' | 'corretivo' | 'personalizado';
  template: string;
  parametros: string[];
  usos: number;
  efetividade: number;
}

interface PlanoIndividual {
  alunoId: string;
  objetivos: string[];
  estrategias: string[];
  recursos: string[];
  cronograma: {
    semana: number;
    atividades: string[];
    meta: string;
  }[];
  acompanhamento: {
    data: string;
    progresso: number;
    observacoes: string;
  }[];
}

export function FerramentasAvancadas() {
  const [abaAtiva, setAbaAtiva] = useState('analise-alunos');
  const [alunoSelecionado, setAlunoSelecionado] = useState<string>('todos');
  const [turmaFiltro, setTurmaFiltro] = useState<string>('todas');
  const [periodoAnalise, setPeriodoAnalise] = useState<string>('30dias');
  const [templateSelecionado, setTemplateSelecionado] = useState<string>('');
  const [feedbackPersonalizado, setFeedbackPersonalizado] = useState<string>('');

  // Dados mocados para demonstração
  const alunosAnalise: AlunoAnalise[] = [
    {
      id: '1',
      nome: 'Ana Silva',
      turma: '3º A',
      mediaGeral: 850,
      tendencia: 'subindo',
      pontosFortes: ['Argumentação', 'Coesão', 'Domínio da norma'],
      pontosAtencao: ['Proposta de intervenção', 'Repertório sociocultural'],
      recomendacoes: [
        'Praticar mais propostas de intervenção com detalhamento',
        'Incluir exemplos históricos e dados estatísticos',
        'Trabalhar conectivos mais variados'
      ],
      ultimasNotas: [720, 760, 810, 830, 850],
      frequenciaSubmissao: 'alta',
      nivelEngajamento: 90,
      tempoMedioEscrita: 45,
      melhorias: [
        { competencia: 'C1', melhoria: 12 },
        { competencia: 'C2', melhoria: 8 },
        { competencia: 'C3', melhoria: 15 },
        { competencia: 'C4', melhoria: 10 },
        { competencia: 'C5', melhoria: 5 }
      ]
    },
    {
      id: '2',
      nome: 'Carlos Santos',
      turma: '3º B',
      mediaGeral: 680,
      tendencia: 'estavel',
      pontosFortes: ['Compreensão do tema', 'Estrutura textual'],
      pontosAtencao: ['Argumentação', 'Repertório', 'Coesão'],
      recomendacoes: [
        'Fortalecer argumentação com mais exemplos',
        'Estudar repertório atual de diferentes áreas',
        'Praticar uso de conectivos'
      ],
      ultimasNotas: [660, 670, 685, 675, 680],
      frequenciaSubmissao: 'media',
      nivelEngajamento: 65,
      tempoMedioEscrita: 38,
      melhorias: [
        { competencia: 'C1', melhoria: 3 },
        { competencia: 'C2', melhoria: 1 },
        { competencia: 'C3', melhoria: 2 },
        { competencia: 'C4', melhoria: -1 },
        { competencia: 'C5', melhoria: 4 }
      ]
    },
    {
      id: '3',
      nome: 'Mariana Costa',
      turma: '3º A',
      mediaGeral: 920,
      tendencia: 'subindo',
      pontosFortes: ['Repertório sociocultural', 'Argumentação', 'Proposta de intervenção'],
      pontosAtencao: ['Pequenos desvios de norma'],
      recomendacoes: [
        'Revisão ortográfica mais cuidadosa',
        'Atenção aos pequenos detalhes gramaticais'
      ],
      ultimasNotas: [860, 880, 900, 910, 920],
      frequenciaSubmissao: 'alta',
      nivelEngajamento: 95,
      tempoMedioEscrita: 52,
      melhorias: [
        { competencia: 'C1', melhoria: 8 },
        { competencia: 'C2', melhoria: 12 },
        { competencia: 'C3', melhoria: 10 },
        { competencia: 'C4', melhoria: 15 },
        { competencia: 'C5', melhoria: 18 }
      ]
    }
  ];

  const feedbackTemplates: FeedbackTemplate[] = [
    {
      id: '1',
      nome: 'Melhoria na Argumentação',
      categoria: 'tecnico',
      template: 'Parabéns pelo progresso, {nome}! Sua argumentação está se desenvolvendo bem. Para aprimorar ainda mais, sugiro: {sugestoes}. Continue praticando!',
      parametros: ['nome', 'sugestoes'],
      usos: 45,
      efetividade: 8.5
    },
    {
      id: '2',
      nome: 'Motivação para Continuidade',
      categoria: 'motivacional',
      template: 'Excelente trabalho, {nome}! Notei uma evolução significativa em {aspecto}. Sua dedicação está dando frutos. Vamos focar agora em {proximoObjetivo}.',
      parametros: ['nome', 'aspecto', 'proximoObjetivo'],
      usos: 78,
      efetividade: 9.2
    },
    {
      id: '3',
      nome: 'Correção Construtiva',
      categoria: 'corretivo',
      template: 'Olá {nome}, percebi alguns pontos que podemos melhorar em {competencia}. Vamos trabalhar juntos: {orientacoes}. Estou aqui para ajudar!',
      parametros: ['nome', 'competencia', 'orientacoes'],
      usos: 32,
      efetividade: 7.8
    }
  ];

  const dadosDesempenhoTurma = [
    { competencia: 'C1', media: 160, meta: 180 },
    { competencia: 'C2', media: 165, meta: 180 },
    { competencia: 'C3', media: 155, meta: 180 },
    { competencia: 'C4', media: 140, meta: 180 },
    { competencia: 'C5', media: 135, meta: 180 }
  ];

  const dadosEvoluçaoTurma = [
    { mes: 'Jan', mediaGeral: 720, c1: 150, c2: 145, c3: 140, c4: 135, c5: 130 },
    { mes: 'Fev', mediaGeral: 735, c1: 155, c2: 150, c3: 145, c4: 140, c5: 135 },
    { mes: 'Mar', mediaGeral: 750, c1: 160, c2: 155, c3: 150, c4: 145, c5: 140 },
    { mes: 'Abr', mediaGeral: 765, c1: 165, c2: 160, c3: 155, c4: 150, c5: 145 },
    { mes: 'Mai', mediaGeral: 780, c1: 170, c2: 165, c3: 160, c4: 155, c5: 150 }
  ];

  const dadosEngajamento = [
    { categoria: 'Alta Frequência', valor: 35, cor: '#10b981' },
    { categoria: 'Média Frequência', valor: 45, cor: '#f59e0b' },
    { categoria: 'Baixa Frequência', valor: 20, cor: '#ef4444' }
  ];

  const gerarFeedbackIA = async (alunoId: string, templateId: string) => {
    // Simular geração de feedback com IA
    const aluno = alunosAnalise.find(a => a.id === alunoId);
    const template = feedbackTemplates.find(t => t.id === templateId);
    
    if (!aluno || !template) return;

    let feedback = template.template;
    feedback = feedback.replace('{nome}', aluno.nome);
    
    if (template.categoria === 'tecnico') {
      feedback = feedback.replace('{sugestoes}', aluno.recomendacoes.slice(0, 2).join(', '));
    } else if (template.categoria === 'motivacional') {
      feedback = feedback.replace('{aspecto}', aluno.pontosFortes[0]);
      feedback = feedback.replace('{proximoObjetivo}', aluno.pontosAtencao[0]);
    }

    setFeedbackPersonalizado(feedback);
  };

  const exportarRelatorio = () => {
    // Implementar exportação de relatório
    console.log('Exportando relatório...');
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-gradient-to-br from-purple-500 to-indigo-500 shadow-lg">
              <Brain className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent">
              Ferramentas Avançadas
            </h1>
          </div>
          <p className="text-muted-foreground">
            Análises inteligentes e ferramentas pedagógicas para otimizar o ensino
          </p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" onClick={exportarRelatorio}>
            <Download className="w-4 h-4 mr-2" />
            Exportar Relatório
          </Button>
          <Button>
            <Settings className="w-4 h-4 mr-2" />
            Configurações
          </Button>
        </div>
      </div>

      {/* Filtros Globais */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="w-5 h-5" />
            Filtros de Análise
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <Label htmlFor="turma">Turma</Label>
              <Select value={turmaFiltro} onValueChange={setTurmaFiltro}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todas">Todas as Turmas</SelectItem>
                  <SelectItem value="3a">3º Ano A</SelectItem>
                  <SelectItem value="3b">3º Ano B</SelectItem>
                  <SelectItem value="3c">3º Ano C</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="periodo">Período</Label>
              <Select value={periodoAnalise} onValueChange={setPeriodoAnalise}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7dias">7 dias</SelectItem>
                  <SelectItem value="30dias">30 dias</SelectItem>
                  <SelectItem value="90dias">90 dias</SelectItem>
                  <SelectItem value="semestre">Semestre</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="aluno">Aluno Específico</Label>
              <Select value={alunoSelecionado} onValueChange={setAlunoSelecionado}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos os Alunos</SelectItem>
                  {alunosAnalise.map(aluno => (
                    <SelectItem key={aluno.id} value={aluno.id}>
                      {aluno.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end">
              <Button variant="outline" className="w-full">
                <RefreshCw className="w-4 h-4 mr-2" />
                Atualizar
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabs principais */}
      <Tabs defaultValue="analise-alunos" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="analise-alunos">Análise de Alunos</TabsTrigger>
          <TabsTrigger value="feedback-ia">Feedback IA</TabsTrigger>
          <TabsTrigger value="desempenho-turma">Performance</TabsTrigger>
          <TabsTrigger value="planos-individuais">Planos Individuais</TabsTrigger>
        </TabsList>

        <TabsContent value="analise-alunos" className="space-y-6">
          {/* Visão Geral dos Alunos */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Alunos em Progresso</p>
                    <p className="text-2xl font-bold text-green-600">
                      {alunosAnalise.filter(a => a.tendencia === 'subindo').length}
                    </p>
                  </div>
                  <TrendingUp className="w-8 h-8 text-green-500" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Alunos Estáveis</p>
                    <p className="text-2xl font-bold text-yellow-600">
                      {alunosAnalise.filter(a => a.tendencia === 'estavel').length}
                    </p>
                  </div>
                  <Target className="w-8 h-8 text-yellow-500" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Precisam de Atenção</p>
                    <p className="text-2xl font-bold text-red-600">
                      {alunosAnalise.filter(a => a.tendencia === 'descendo').length}
                    </p>
                  </div>
                  <AlertTriangle className="w-8 h-8 text-red-500" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Análise Detalhada dos Alunos */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {alunosAnalise.map((aluno) => (
              <Card key={aluno.id} className="border-0 shadow-lg">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`w-4 h-4 rounded-full ${
                        aluno.tendencia === 'subindo' ? 'bg-green-500' :
                        aluno.tendencia === 'estavel' ? 'bg-yellow-500' : 'bg-red-500'
                      }`} />
                      <CardTitle>{aluno.nome}</CardTitle>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">{aluno.turma}</Badge>
                      <Badge className={
                        aluno.mediaGeral >= 800 ? 'bg-green-100 text-green-800' :
                        aluno.mediaGeral >= 600 ? 'bg-yellow-100 text-yellow-800' :
                        'bg-red-100 text-red-800'
                      }>
                        {aluno.mediaGeral} pts
                      </Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Gráfico de Evolução */}
                  <div className="h-40">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={aluno.ultimasNotas.map((nota, index) => ({ 
                        redacao: index + 1, 
                        nota 
                      }))}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="redacao" />
                        <YAxis domain={[400, 1000]} />
                        <Tooltip />
                        <Line
                          type="monotone"
                          dataKey="nota"
                          stroke={aluno.tendencia === 'subindo' ? '#10b981' : 
                                 aluno.tendencia === 'estavel' ? '#f59e0b' : '#ef4444'}
                          strokeWidth={2}
                          dot={{ r: 4 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Pontos Fortes e Atenção */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <h4 className="font-semibold text-green-600 mb-2 flex items-center gap-1">
                        <CheckCircle className="w-4 h-4" />
                        Pontos Fortes
                      </h4>
                      <ul className="text-sm space-y-1">
                        {aluno.pontosFortes.map((ponto, index) => (
                          <li key={index} className="flex items-center gap-2">
                            <div className="w-1 h-1 bg-green-500 rounded-full" />
                            {ponto}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h4 className="font-semibold text-orange-600 mb-2 flex items-center gap-1">
                        <AlertTriangle className="w-4 h-4" />
                        Pontos de Atenção
                      </h4>
                      <ul className="text-sm space-y-1">
                        {aluno.pontosAtencao.map((ponto, index) => (
                          <li key={index} className="flex items-center gap-2">
                            <div className="w-1 h-1 bg-orange-500 rounded-full" />
                            {ponto}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Métricas de Engajamento */}
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Engajamento</span>
                      <span>{aluno.nivelEngajamento}%</span>
                    </div>
                    <Progress value={aluno.nivelEngajamento} className="h-2" />
                  </div>

                  {/* Recomendações */}
                  <div>
                    <h4 className="font-semibold text-blue-600 mb-2 flex items-center gap-1">
                      <Lightbulb className="w-4 h-4" />
                      Recomendações IA
                    </h4>
                    <ul className="text-sm space-y-1">
                      {aluno.recomendacoes.slice(0, 2).map((rec, index) => (
                        <li key={index} className="flex items-start gap-2">
                          <div className="w-1 h-1 bg-blue-500 rounded-full mt-2 flex-shrink-0" />
                          {rec}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" className="flex-1">
                      <Eye className="w-3 h-3 mr-1" />
                      Ver Detalhes
                    </Button>
                    <Button variant="outline" size="sm" className="flex-1">
                      <MessageSquare className="w-3 h-3 mr-1" />
                      Feedback
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="feedback-ia" className="space-y-6">
          {/* Gerador de Feedback Inteligente */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Zap className="w-5 h-5" />
                  Gerador de Feedback IA
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="aluno-feedback">Selecionar Aluno</Label>
                  <Select>
                    <SelectTrigger>
                      <SelectValue placeholder="Escolha um aluno" />
                    </SelectTrigger>
                    <SelectContent>
                      {alunosAnalise.map(aluno => (
                        <SelectItem key={aluno.id} value={aluno.id}>
                          {aluno.nome} - {aluno.turma}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="template-feedback">Template de Feedback</Label>
                  <Select value={templateSelecionado} onValueChange={setTemplateSelecionado}>
                    <SelectTrigger>
                      <SelectValue placeholder="Escolha um template" />
                    </SelectTrigger>
                    <SelectContent>
                      {feedbackTemplates.map(template => (
                        <SelectItem key={template.id} value={template.id}>
                          <div className="flex items-center justify-between w-full">
                            <span>{template.nome}</span>
                            <Badge variant="outline" className="ml-2">
                              {template.categoria}
                            </Badge>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <Button 
                  className="w-full" 
                  onClick={() => gerarFeedbackIA('1', templateSelecionado)}
                  disabled={!templateSelecionado}
                >
                  <Sparkles className="w-4 h-4 mr-2" />
                  Gerar Feedback Inteligente
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MessageSquare className="w-5 h-5" />
                  Feedback Personalizado
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Textarea
                  placeholder="O feedback gerado aparecerá aqui ou escreva um personalizado..."
                  value={feedbackPersonalizado}
                  onChange={(e) => setFeedbackPersonalizado(e.target.value)}
                  rows={6}
                />
                <div className="flex gap-2">
                  <Button variant="outline" className="flex-1">
                    <Edit className="w-4 h-4 mr-2" />
                    Editar
                  </Button>
                  <Button className="flex-1">
                    <Send className="w-4 h-4 mr-2" />
                    Enviar
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Templates Disponíveis */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="w-5 h-5" />
                Templates de Feedback
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {feedbackTemplates.map((template) => (
                  <div key={template.id} className="border rounded-lg p-4 hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-semibold">{template.nome}</h3>
                      <Badge variant="outline" className={
                        template.categoria === 'motivacional' ? 'border-green-300 text-green-700' :
                        template.categoria === 'tecnico' ? 'border-blue-300 text-blue-700' :
                        template.categoria === 'corretivo' ? 'border-orange-300 text-orange-700' :
                        'border-purple-300 text-purple-700'
                      }>
                        {template.categoria}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                      {template.template.substring(0, 100)}...
                    </p>
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>{template.usos} usos</span>
                      <div className="flex items-center gap-1">
                        <Star className="w-3 h-3 text-yellow-500" />
                        <span>{template.efetividade}/10</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="desempenho-turma" className="space-y-6">
          {/* Performance por Competência */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5" />
                Desempenho por Competência
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dadosDesempenhoTurma}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="competencia" />
                    <YAxis domain={[100, 200]} />
                    <Tooltip />
                    <Bar dataKey="media" fill="#3b82f6" name="Média Atual" />
                    <Bar dataKey="meta" fill="#10b981" name="Meta" fillOpacity={0.6} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Evolução Temporal */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <LineChartIcon className="w-5 h-5" />
                Evolução das Competências
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={dadosEvoluçaoTurma}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="mes" />
                    <YAxis domain={[120, 180]} />
                    <Tooltip />
                    {['c1', 'c2', 'c3', 'c4', 'c5'].map((comp, index) => (
                      <Line
                        key={comp}
                        type="monotone"
                        dataKey={comp}
                        stroke={COLORS[index]}
                        strokeWidth={2}
                        name={`Competência ${index + 1}`}
                      />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Distribuição de Engajamento */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <PieChartIcon className="w-5 h-5" />
                  Distribuição de Engajamento
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={dadosEngajamento}
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        dataKey="valor"
                        label={({ categoria, valor }) => `${categoria}: ${valor}%`}
                      >
                        {dadosEngajamento.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.cor} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="w-5 h-5" />
                  Insights da Turma
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Alert>
                  <CheckCircle className="w-4 h-4" />
                  <AlertDescription>
                    <strong>Ponto Forte:</strong> A turma está se destacando na Competência 1 (Compreensão do tema)
                  </AlertDescription>
                </Alert>
                <Alert>
                  <AlertTriangle className="w-4 h-4" />
                  <AlertDescription>
                    <strong>Atenção:</strong> Competência 5 precisa de reforço - considere atividades específicas
                  </AlertDescription>
                </Alert>
                <Alert>
                  <Lightbulb className="w-4 h-4" />
                  <AlertDescription>
                    <strong>Sugestão:</strong> Implementar workshops de proposta de intervenção
                  </AlertDescription>
                </Alert>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="planos-individuais" className="space-y-6">
          <div className="text-center py-12">
            <div className="max-w-md mx-auto space-y-4">
              <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto">
                <Target className="w-8 h-8 text-purple-600" />
              </div>
              <h3 className="text-xl font-semibold">Planos Individuais</h3>
              <p className="text-muted-foreground">
                Esta funcionalidade permitirá criar planos de estudo personalizados para cada aluno com base em sua performance e necessidades específicas.
              </p>
              <Button className="mt-4">
                <Plus className="w-4 h-4 mr-2" />
                Criar Primeiro Plano
              </Button>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default FerramentasAvancadas; 
