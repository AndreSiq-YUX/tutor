import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card';
import { Button } from '../../ui/button';
import { Badge } from '../../ui/badge';
import { Progress } from '../../ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../ui/select';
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
import { mockEstatisticasDetalhadas, mockProgressoTemporal, mockConquistas, Conquista } from '../../../data/mockData';
import { 
  BarChart3, 
  TrendingUp, 
  Users, 
  Clock, 
  Target,
  Award,
  ArrowUp,
  ArrowDown,
  Minus,
  Trophy,
  Medal,
  Crown,
  Star,
  Flame,
  Calendar,
  ChevronRight,
  Sparkles
} from 'lucide-react';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

const raridadeColors = {
  'comum': 'from-gray-400 to-gray-500',
  'raro': 'from-blue-400 to-blue-500',
  'epico': 'from-purple-400 to-purple-500',
  'lendario': 'from-yellow-400 to-orange-500'
};

const raridadeBadgeColors = {
  'comum': 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
  'raro': 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300',
  'epico': 'bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300',
  'lendario': 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300'
};

export function Estatisticas() {
  const [periodoSelecionado, setPeriodoSelecionado] = useState('30dias');
  const [comparacao, setComparacao] = useState('nacional');

  const estatisticas = mockEstatisticasDetalhadas[0]; // Últimos 30 dias
  const dadosProgresso = mockProgressoTemporal;
  const conquistas = mockConquistas.sort((a, b) => new Date(b.dataConquista).getTime() - new Date(a.dataConquista).getTime());

  // Preparar dados para gráficos
  const dadosCompetencias = [
    { competencia: 'C1', nota: estatisticas.mediasPorCompetencia.c1, meta: 180, nacional: 145 },
    { competencia: 'C2', nota: estatisticas.mediasPorCompetencia.c2, meta: 170, nacional: 135 },
    { competencia: 'C3', nota: estatisticas.mediasPorCompetencia.c3, meta: 160, nacional: 125 },
    { competencia: 'C4', nota: estatisticas.mediasPorCompetencia.c4, meta: 170, nacional: 140 },
    { competencia: 'C5', nota: estatisticas.mediasPorCompetencia.c5, meta: 180, nacional: 150 }
  ];

  const dadosDistribuicao = [
    { range: '0-200', quantidade: 0, cor: '#ef4444' },
    { range: '200-400', quantidade: 0, cor: '#f97316' },
    { range: '400-600', quantidade: 1, cor: '#eab308' },
    { range: '600-800', quantidade: 2, cor: '#22c55e' },
    { range: '800-1000', quantidade: 1, cor: '#3b82f6' }
  ];

  const dadosEvolucaoSemanal = [
    { semana: 'Sem 1', media: 720, redacoes: 1 },
    { semana: 'Sem 2', media: 750, redacoes: 1 },
    { semana: 'Sem 3', media: 770, redacoes: 1 },
    { semana: 'Sem 4', media: 820, redacoes: 1 }
  ];

  const dadosComparacao = {
    voce: estatisticas.mediaGeral,
    turma: 742,
    escola: 728,
    estado: 695,
    nacional: 680
  };

  const ranking = {
    posicao: estatisticas.rankingNacional,
    percentil: estatisticas.percentilNacional,
    proximoNivel: 1000,
    pontosParaProximo: 100
  };

  const temposPorCompetencia = [
    { competencia: 'C1', tempo: 180, erro: 15 },
    { competencia: 'C2', tempo: 240, erro: 30 },
    { competencia: 'C3', tempo: 360, erro: 45 },
    { competencia: 'C4', tempo: 120, erro: 20 },
    { competencia: 'C5', tempo: 300, erro: 40 }
  ];

  const getTendencia = (atual: number, meta: number) => {
    const diferenca = atual - meta;
    if (diferenca >= 0) return { icon: ArrowUp, color: 'text-green-500', valor: `+${diferenca}` };
    return { icon: ArrowDown, color: 'text-red-500', valor: `${diferenca}` };
  };

  const getRankingIcon = (percentil: number) => {
    if (percentil >= 95) return { icon: Crown, color: 'text-yellow-500', label: 'Elite' };
    if (percentil >= 80) return { icon: Trophy, color: 'text-orange-500', label: 'Avançado' };
    if (percentil >= 60) return { icon: Medal, color: 'text-blue-500', label: 'Intermediário' };
    return { icon: Star, color: 'text-gray-500', label: 'Iniciante' };
  };

  const rankingInfo = getRankingIcon(ranking.percentil);
  const RankingIcon = rankingInfo.icon;

  // Preparar dados para gráfico de evolução temporal
  const dadosEvolucaoTemporal = dadosProgresso.map(d => ({
    data: new Date(d.data).toLocaleDateString('pt-BR', { month: 'short', day: 'numeric' }),
    dataCompleta: d.data,
    geral: d.geral,
    c1: d.c1,
    c2: d.c2,
    c3: d.c3,
    c4: d.c4,
    c5: d.c5,
    tema: d.tema
  }));

  const ConquistaCard = ({ conquista }: { conquista: Conquista }) => (
    <Card className="relative overflow-hidden border-0 shadow-sm hover:shadow-md transition-all duration-300">
      <div className={`absolute inset-0 bg-gradient-to-br ${raridadeColors[conquista.raridade]} opacity-5`}></div>
      <CardContent className="p-4 relative">
        <div className="flex items-start gap-4">
          <div className={`p-3 rounded-xl bg-gradient-to-br ${raridadeColors[conquista.raridade]} shadow-lg text-2xl flex items-center justify-center`}>
            {conquista.icone}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-semibold truncate">{conquista.titulo}</h4>
              <Badge className={`text-xs ${raridadeBadgeColors[conquista.raridade]} border-0`}>
                {conquista.raridade}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground mb-2">{conquista.descricao}</p>
            <p className="text-xs text-muted-foreground">
              {new Date(conquista.dataConquista).toLocaleDateString('pt-BR')}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-gradient-to-br from-purple-500 to-pink-500 shadow-lg">
              <BarChart3 className="w-6 h-6 text-white" />
            </div>
            <h1 className="bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
              Estatísticas e Progresso
            </h1>
          </div>
          <p className="text-muted-foreground">
            Análise completa do seu desempenho, evolução e conquistas
          </p>
        </div>
        <div className="flex gap-3">
          <Select value={periodoSelecionado} onValueChange={setPeriodoSelecionado}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7dias">7 dias</SelectItem>
              <SelectItem value="30dias">30 dias</SelectItem>
              <SelectItem value="90dias">90 dias</SelectItem>
              <SelectItem value="1ano">1 ano</SelectItem>
            </SelectContent>
          </Select>
          <Select value={comparacao} onValueChange={setComparacao}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="nacional">Nacional</SelectItem>
              <SelectItem value="estado">Estado</SelectItem>
              <SelectItem value="escola">Escola</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* KPIs Principais */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
        <Card className="border-0 shadow-lg bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-950 dark:to-blue-900">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 shadow-lg">
                <Target className="w-5 h-5 text-white" />
              </div>
              <div className="text-right">
                <Badge className="bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300">
                  Top {ranking.percentil}%
                </Badge>
              </div>
            </div>
            <div>
              <h3 className="text-2xl font-bold mb-1">{estatisticas.mediaGeral}</h3>
              <p className="text-sm text-muted-foreground">Média Geral</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg bg-gradient-to-br from-green-50 to-green-100 dark:from-green-950 dark:to-green-900">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 rounded-xl bg-gradient-to-br from-green-500 to-green-600 shadow-lg">
                <Trophy className="w-5 h-5 text-white" />
              </div>
            </div>
            <div>
              <h3 className="text-2xl font-bold mb-1">{estatisticas.melhorNota}</h3>
              <p className="text-sm text-muted-foreground">Melhor Nota</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-950 dark:to-purple-900">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 rounded-xl bg-gradient-to-br from-purple-500 to-purple-600 shadow-lg">
                <Users className="w-5 h-5 text-white" />
              </div>
              <RankingIcon className={`w-5 h-5 ${rankingInfo.color}`} />
            </div>
            <div>
              <h3 className="text-2xl font-bold mb-1">#{ranking.posicao.toLocaleString()}</h3>
              <p className="text-sm text-muted-foreground">Ranking Nacional</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-950 dark:to-orange-900">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 rounded-xl bg-gradient-to-br from-orange-500 to-orange-600 shadow-lg">
                <Clock className="w-5 h-5 text-white" />
              </div>
            </div>
            <div>
              <h3 className="text-2xl font-bold mb-1">{estatisticas.tempoMedioCorrecao}</h3>
              <p className="text-sm text-muted-foreground">Tempo Médio</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg bg-gradient-to-br from-pink-50 to-pink-100 dark:from-pink-950 dark:to-pink-900">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 rounded-xl bg-gradient-to-br from-pink-500 to-pink-600 shadow-lg">
                <Flame className="w-5 h-5 text-white" />
              </div>
            </div>
            <div>
              <h3 className="text-2xl font-bold mb-1">7</h3>
              <p className="text-sm text-muted-foreground">Dias Sequência</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="desempenho" className="space-y-6">
        <TabsList className="bg-muted/50">
          <TabsTrigger value="desempenho">Desempenho</TabsTrigger>
          <TabsTrigger value="evolucao">Evolução Temporal</TabsTrigger>
          <TabsTrigger value="conquistas">Conquistas</TabsTrigger>
          <TabsTrigger value="comparacao">Comparações</TabsTrigger>
          <TabsTrigger value="analise">Análise Avançada</TabsTrigger>
        </TabsList>

        <TabsContent value="desempenho" className="space-y-6">
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            {/* Gráfico de Competências */}
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-blue-500" />
                  Desempenho por Competência
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={dadosCompetencias}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis dataKey="competencia" className="text-sm fill-muted-foreground" />
                      <YAxis domain={[0, 200]} className="text-sm fill-muted-foreground" />
                      <Tooltip 
                        contentStyle={{
                          backgroundColor: 'hsl(var(--card))',
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '8px'
                        }}
                      />
                      <Bar dataKey="nota" fill="#3b82f6" name="Sua Nota" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="meta" fill="#94a3b8" name="Meta" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="nacional" fill="#e2e8f0" name="Média Nacional" radius={[4, 4, 0, 0]} />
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
                      <XAxis dataKey="semana" className="text-sm fill-muted-foreground" />
                      <YAxis domain={[600, 900]} className="text-sm fill-muted-foreground" />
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
                        activeDot={{ r: 8 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Progresso por Competência Detalhado */}
          <Card className="border-0 shadow-lg">
            <CardHeader>
              <CardTitle>Análise Detalhada por Competência</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {dadosCompetencias.map((comp) => {
                  const tendencia = getTendencia(comp.nota, comp.meta);
                  const TendenciaIcon = tendencia.icon;
                  const percentual = (comp.nota / 200) * 100;
                  
                  return (
                    <div key={comp.competencia} className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <span className="font-medium text-lg">{comp.competencia}</span>
                          <div className={`flex items-center gap-1 ${tendencia.color}`}>
                            <TendenciaIcon className="w-4 h-4" />
                            <span className="text-sm font-medium">{tendencia.valor}</span>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="text-2xl font-bold">{comp.nota}</span>
                          <span className="text-sm text-muted-foreground">/200</span>
                        </div>
                      </div>
                      <Progress value={percentual} className="h-3" />
                      <div className="flex justify-between text-sm text-muted-foreground">
                        <span>Sua nota: {comp.nota}</span>
                        <span>Meta: {comp.meta}</span>
                        <span>Nacional: {comp.nacional}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="evolucao" className="space-y-6">
          <Card className="border-0 shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-blue-500" />
                Evolução das Notas ao Longo do Tempo
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={dadosEvolucaoTemporal}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis 
                      dataKey="data" 
                      className="text-xs fill-muted-foreground"
                    />
                    <YAxis 
                      domain={[0, 1000]}
                      className="text-xs fill-muted-foreground"
                    />
                    <Tooltip 
                      contentStyle={{
                        backgroundColor: 'hsl(var(--card))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px'
                      }}
                      formatter={(value: any, name: string) => [
                        `${value} pontos`,
                        name === 'geral' ? 'Nota Geral' : name.toUpperCase()
                      ]}
                      labelFormatter={(label, payload) => {
                        const item = payload?.[0]?.payload;
                        return item ? `${label} - ${item.tema}` : label;
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="geral"
                      stroke="url(#gradientGeral)"
                      strokeWidth={3}
                      dot={{ fill: '#3b82f6', strokeWidth: 2, r: 6 }}
                      activeDot={{ r: 8, stroke: '#3b82f6', strokeWidth: 2 }}
                    />
                    <defs>
                      <linearGradient id="gradientGeral" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#3b82f6" />
                        <stop offset="100%" stopColor="#8b5cf6" />
                      </linearGradient>
                    </defs>
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="conquistas" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {conquistas.map((conquista) => (
              <ConquistaCard key={conquista.id} conquista={conquista} />
            ))}
          </div>

          <Card className="border-0 bg-gradient-to-r from-yellow-50 via-orange-50 to-red-50 dark:from-yellow-950 dark:via-orange-950 dark:to-red-950 shadow-lg">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="p-4 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-2xl shadow-lg">
                  <Sparkles className="w-8 h-8 text-white" />
                </div>
                <div className="flex-1">
                  <h4 className="font-semibold mb-1">Próxima Conquista: Mestre da Argumentação 🎯</h4>
                  <p className="text-muted-foreground mb-3">
                    Alcance 160+ pontos na Competência 3 em duas redações consecutivas
                  </p>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Progresso</span>
                      <span>1/2 redações</span>
                    </div>
                    <Progress value={50} className="h-2" />
                  </div>
                </div>
                <Button variant="outline" className="shrink-0">
                  Ver Todas
                  <ChevronRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="comparacao" className="space-y-6">
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            {/* Comparação Geral */}
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="w-5 h-5 text-purple-500" />
                  Comparação Geral
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {Object.entries(dadosComparacao).map(([grupo, nota], index) => {
                    const isVoce = grupo === 'voce';
                    const percentual = (nota / 1000) * 100;
                    
                    return (
                      <div key={grupo} className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className={`capitalize ${isVoce ? 'font-semibold text-primary' : ''}`}>
                            {grupo === 'voce' ? 'Você' : grupo}
                          </span>
                          <span className={`font-medium ${isVoce ? 'text-primary' : ''}`}>
                            {nota}
                          </span>
                        </div>
                        <Progress 
                          value={percentual} 
                          className={`h-2 ${isVoce ? '[&>div]:bg-primary' : ''}`}
                        />
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {/* Distribuição de Notas */}
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-orange-500" />
                  Distribuição de Notas
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={dadosDistribuicao}
                        cx="50%"
                        cy="50%"
                        outerRadius={100}
                        dataKey="quantidade"
                        label={({ range, quantidade }) => quantidade > 0 ? `${range}: ${quantidade}` : ''}
                      >
                        {dadosDistribuicao.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.cor} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Ranking e Posição */}
          <Card className="border-0 shadow-lg bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-950 dark:to-pink-950">
            <CardContent className="p-8">
              <div className="text-center space-y-6">
                <div className="flex items-center justify-center gap-4">
                  <RankingIcon className={`w-12 h-12 ${rankingInfo.color}`} />
                  <div>
                    <h3 className="text-3xl font-bold">#{ranking.posicao.toLocaleString()}</h3>
                    <p className="text-muted-foreground">Posição Nacional</p>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-primary">{ranking.percentil}%</div>
                    <div className="text-sm text-muted-foreground">Percentil</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-orange-500">{rankingInfo.label}</div>
                    <div className="text-sm text-muted-foreground">Nível</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-500">{ranking.pontosParaProximo}</div>
                    <div className="text-sm text-muted-foreground">Pontos para Elite</div>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Progresso para Elite</span>
                    <span>{100 - ranking.pontosParaProximo}%</span>
                  </div>
                  <Progress value={100 - ranking.pontosParaProximo} className="h-3" />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="analise" className="space-y-6">
          {/* Radar de Competências vs Nacional */}
          <Card className="border-0 shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="w-5 h-5 text-green-500" />
                Perfil de Competências
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-96">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={dadosCompetencias}>
                    <PolarGrid gridType="polygon" className="stroke-muted" />
                    <PolarAngleAxis dataKey="competencia" className="text-sm fill-muted-foreground" />
                    <PolarRadiusAxis 
                      angle={270} 
                      domain={[0, 200]} 
                      tickCount={5}
                      className="text-xs fill-muted-foreground"
                    />
                    <Radar
                      name="Você"
                      dataKey="nota"
                      stroke="#3b82f6"
                      fill="#3b82f6"
                      fillOpacity={0.2}
                      strokeWidth={2}
                    />
                    <Radar
                      name="Média Nacional"
                      dataKey="nacional"
                      stroke="#94a3b8"
                      fill="#94a3b8"
                      fillOpacity={0.1}
                      strokeWidth={2}
                      strokeDasharray="5 5"
                    />
                    <Tooltip />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Insights e Recomendações */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="border-0 shadow-lg bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950 dark:to-emerald-950">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-green-700 dark:text-green-300">
                  <TrendingUp className="w-5 h-5" />
                  Pontos Fortes
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span className="text-sm">Competência 1: Excelente domínio da norma culta</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span className="text-sm">Competência 5: Propostas de intervenção bem estruturadas</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span className="text-sm">Consistência na evolução das notas</span>
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-lg bg-gradient-to-br from-orange-50 to-red-50 dark:from-orange-950 dark:to-red-950">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-orange-700 dark:text-orange-300">
                  <Target className="w-5 h-5" />
                  Áreas de Melhoria
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
                  <span className="text-sm">Competência 3: Desenvolver melhor a argumentação</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
                  <span className="text-sm">Repertório sociocultural mais diversificado</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
                  <span className="text-sm">Conectivos de articulação mais variados</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}