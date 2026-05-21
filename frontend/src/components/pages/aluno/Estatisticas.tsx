import React, { useState, useEffect } from 'react';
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
  Sparkles,
  Loader2,
  AlertCircle,
  RefreshCw
} from 'lucide-react';
import { useApp } from '../../../contexts/AppContext';
import { supabase } from '../../../services/supabase';
import { Alert, AlertDescription } from '../../ui/alert';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

interface EssayWithCorrections {
  id: string;
  tema: string;
  created_at: string;
  status: 'pendente' | 'processando' | 'concluido' | 'erro';
  essay_corrections?: {
    c1: number;
    c2: number;
    c3: number;
    c4: number;
    c5: number;
    nota_geral: number;
    corrigido_em: string;
    modelo_usado: string;
  }[];
}

interface UserBadge {
  id: string;
  data_conquista: string;
  badges: {
    nome: string;
    descricao: string;
    icone: string;
  };
}

interface EstatisticasData {
  totalRedacoes: number;
  mediaGeral: number;
  mediasPorCompetencia: {
    c1: number;
    c2: number;
    c3: number;
    c4: number;
    c5: number;
  };
  evolucaoTemporal: Array<{
    data: string;
    geral: number;
    c1: number;
    c2: number;
    c3: number;
    c4: number;
    c5: number;
    tema: string;
  }>;
  distribuicaoNotas: Array<{
    range: string;
    quantidade: number;
    cor: string;
  }>;
  badges: UserBadge[];
}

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
  const { user } = useApp();
  const [periodoSelecionado, setPeriodoSelecionado] = useState('30dias');
  const [comparacao, setComparacao] = useState('nacional');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [estatisticas, setEstatisticas] = useState<EstatisticasData | null>(null);

  useEffect(() => {
    if (user?.id) {
      fetchEstatisticas();
    }
  }, [user?.id, periodoSelecionado]);

  const fetchEstatisticas = async () => {
    try {
      setLoading(true);
      setError(null);

      // Calcular período
      const now = new Date();
      let dataInicio = new Date();
      
      switch (periodoSelecionado) {
        case '7dias':
          dataInicio.setDate(now.getDate() - 7);
          break;
        case '30dias':
          dataInicio.setDate(now.getDate() - 30);
          break;
        case '90dias':
          dataInicio.setDate(now.getDate() - 90);
          break;
        case '1ano':
          dataInicio.setFullYear(now.getFullYear() - 1);
          break;
      }

      const { data: essaysRaw, error: essaysError } = await supabase
        .from('essays')
        .select('id, tema, created_at, status')
        .eq('user_id', user!.id)
        .eq('status', 'concluido')
        .gte('created_at', dataInicio.toISOString())
        .order('created_at', { ascending: true });

      if (essaysError) throw essaysError;

      const essayIds = (essaysRaw ?? []).map((e) => e.id);
      let correctionsMap: Record<string, EssayWithCorrections['essay_corrections']> = {};

      if (essayIds.length > 0) {
        const { data: correctionsData, error: correctionsError } = await supabase
          .from('essay_corrections')
          .select('essay_id, c1, c2, c3, c4, c5, nota_geral, corrigido_em, modelo_usado')
          .in('essay_id', essayIds);

        if (correctionsError) throw correctionsError;

        for (const row of correctionsData ?? []) {
          if (!row.essay_id) continue;
          const entry = {
            c1: row.c1,
            c2: row.c2,
            c3: row.c3,
            c4: row.c4,
            c5: row.c5,
            nota_geral: row.nota_geral,
            corrigido_em: row.corrigido_em,
            modelo_usado: row.modelo_usado,
          };
          const existing = correctionsMap[row.essay_id] ?? [];
          correctionsMap[row.essay_id] = [...existing, entry];
        }
      }

      const essays: EssayWithCorrections[] = (essaysRaw ?? []).map((e) => ({
        ...e,
        status: e.status as EssayWithCorrections['status'],
        essay_corrections: correctionsMap[e.id],
      }));

      let userBadges: UserBadge[] = [];
      const { data: badgesData, error: badgesError } = await supabase
        .from('user_badges')
        .select(`
          id,
          data_conquista,
          badges (
            nome,
            descricao,
            icone
          )
        `)
        .eq('user_id', user!.id)
        .order('data_conquista', { ascending: false });

      if (!badgesError && badgesData) {
        userBadges = badgesData as UserBadge[];
      }

      const processedData = processEstatisticas(essays, userBadges);
      setEstatisticas(processedData);

    } catch (err: any) {
      console.error('Erro ao carregar estatísticas:', err);
      setError(err.message || 'Erro ao carregar estatísticas');
    } finally {
      setLoading(false);
    }
  };

  const processEstatisticas = (essays: EssayWithCorrections[], badges: UserBadge[]): EstatisticasData => {
    // Filtrar redações com essay_corrections válidas
    const redacoesComNotas = essays.filter(essay => 
      essay.essay_corrections && essay.essay_corrections.length > 0
    );

    const totalRedacoes = redacoesComNotas.length;

    if (totalRedacoes === 0) {
      return {
        totalRedacoes: 0,
        mediaGeral: 0,
        mediasPorCompetencia: { c1: 0, c2: 0, c3: 0, c4: 0, c5: 0 },
        evolucaoTemporal: [],
        distribuicaoNotas: [
          { range: '0-200', quantidade: 0, cor: '#ef4444' },
          { range: '200-400', quantidade: 0, cor: '#f97316' },
          { range: '400-600', quantidade: 0, cor: '#eab308' },
          { range: '600-800', quantidade: 0, cor: '#22c55e' },
          { range: '800-1000', quantidade: 0, cor: '#3b82f6' }
        ],
        badges
      };
    }

    // Calcular médias por competência
    const somaCompetencias = { c1: 0, c2: 0, c3: 0, c4: 0, c5: 0 };
    const evolucaoTemporal: any[] = [];

    redacoesComNotas.forEach(essay => {
      const correction = essay.essay_corrections![0]; // Pega a primeira (mais recente)
      
      somaCompetencias.c1 += correction.c1 || 0;
      somaCompetencias.c2 += correction.c2 || 0;
      somaCompetencias.c3 += correction.c3 || 0;
      somaCompetencias.c4 += correction.c4 || 0;
      somaCompetencias.c5 += correction.c5 || 0;

      // Preparar evolução temporal
      const notaGeral = correction.nota_geral || (correction.c1 + correction.c2 + correction.c3 + correction.c4 + correction.c5);
      evolucaoTemporal.push({
        data: new Date(essay.created_at).toLocaleDateString('pt-BR', { month: 'short', day: 'numeric' }),
        geral: notaGeral,
        c1: correction.c1,
        c2: correction.c2,
        c3: correction.c3,
        c4: correction.c4,
        c5: correction.c5,
        tema: essay.tema
      });
    });

    const mediasPorCompetencia = {
      c1: Math.round(somaCompetencias.c1 / totalRedacoes),
      c2: Math.round(somaCompetencias.c2 / totalRedacoes),
      c3: Math.round(somaCompetencias.c3 / totalRedacoes),
      c4: Math.round(somaCompetencias.c4 / totalRedacoes),
      c5: Math.round(somaCompetencias.c5 / totalRedacoes)
    };

    const mediaGeral = Object.values(mediasPorCompetencia).reduce((a, b) => a + b, 0);

    // Calcular distribuição de notas
    const distribuicao = {
      '0-200': 0,
      '200-400': 0,
      '400-600': 0,
      '600-800': 0,
      '800-1000': 0
    };

    redacoesComNotas.forEach(essay => {
      const correction = essay.essay_corrections![0];
      const nota = correction.nota_geral || (correction.c1 + correction.c2 + correction.c3 + correction.c4 + correction.c5);

      if (nota <= 200) distribuicao['0-200']++;
      else if (nota <= 400) distribuicao['200-400']++;
      else if (nota <= 600) distribuicao['400-600']++;
      else if (nota <= 800) distribuicao['600-800']++;
      else distribuicao['800-1000']++;
    });

    const distribuicaoNotas = [
      { range: '0-200', quantidade: distribuicao['0-200'], cor: '#ef4444' },
      { range: '200-400', quantidade: distribuicao['200-400'], cor: '#f97316' },
      { range: '400-600', quantidade: distribuicao['400-600'], cor: '#eab308' },
      { range: '600-800', quantidade: distribuicao['600-800'], cor: '#22c55e' },
      { range: '800-1000', quantidade: distribuicao['800-1000'], cor: '#3b82f6' }
    ];

    return {
      totalRedacoes,
      mediaGeral,
      mediasPorCompetencia,
      evolucaoTemporal,
      distribuicaoNotas,
      badges
    };
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center space-y-4">
          <Loader2 className="w-8 h-8 animate-spin mx-auto text-primary" />
          <p className="text-muted-foreground">Calculando suas estatísticas...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <Alert className="border-destructive/50 text-destructive dark:border-destructive [&>svg]:text-destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="flex items-center justify-between">
            <span>Erro ao carregar estatísticas: {error}</span>
            <Button onClick={fetchEstatisticas}>
              <RefreshCw className="w-4 h-4 mr-2" />
              Tentar Novamente
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  if (!estatisticas || estatisticas.totalRedacoes === 0) {
    return (
      <div className="space-y-8">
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
        </div>

        <Card className="border-0 shadow-lg">
          <CardContent className="p-12 text-center">
            <div className="space-y-6">
              <div className="p-6 rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950 dark:to-indigo-950 inline-block">
                <BarChart3 className="w-16 h-16 text-blue-500 mx-auto mb-4" />
                <h3 className="text-xl font-semibold mb-2">Nenhuma redação corrigida ainda</h3>
                <p className="text-muted-foreground">
                  Envie sua primeira redação para começar a acompanhar suas estatísticas
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Preparar dados para gráficos
  const dadosCompetencias = [
    { competencia: 'C1', nota: estatisticas.mediasPorCompetencia.c1, meta: 180, nacional: 145 },
    { competencia: 'C2', nota: estatisticas.mediasPorCompetencia.c2, meta: 170, nacional: 135 },
    { competencia: 'C3', nota: estatisticas.mediasPorCompetencia.c3, meta: 160, nacional: 125 },
    { competencia: 'C4', nota: estatisticas.mediasPorCompetencia.c4, meta: 170, nacional: 140 },
    { competencia: 'C5', nota: estatisticas.mediasPorCompetencia.c5, meta: 180, nacional: 150 }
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

  // Simular ranking baseado na média geral
  const ranking = {
    posicao: Math.max(1, Math.round((1000 - estatisticas.mediaGeral) * 10)),
    percentil: Math.min(95, Math.round((estatisticas.mediaGeral / 1000) * 100)),
    proximoNivel: 1000,
    pontosParaProximo: Math.max(0, 900 - estatisticas.mediaGeral)
  };

  const rankingInfo = getRankingIcon(ranking.percentil);
  const RankingIcon = rankingInfo.icon;

  const ConquistaCard = ({ badge }: { badge: UserBadge }) => (
    <Card className="relative overflow-hidden border-0 shadow-sm hover:shadow-md transition-all duration-300">
      <div className="absolute inset-0 bg-gradient-to-br from-blue-400 to-blue-500 opacity-5"></div>
      <CardContent className="p-4 relative">
        <div className="flex items-start gap-4">
          <div className="p-3 rounded-xl bg-gradient-to-br from-blue-400 to-blue-500 shadow-lg text-2xl flex items-center justify-center">
            {badge.badges.icone || '🏆'}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-semibold truncate">{badge.badges.nome}</h4>
              <Badge className="text-xs bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300 border-0">
                raro
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground mb-2">{badge.badges.descricao}</p>
            <p className="text-xs text-muted-foreground">
              {new Date(badge.data_conquista).toLocaleDateString('pt-BR')}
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
        </div>
      </div>

      {/* Cards de Resumo */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        <Card className="border-0 shadow-lg bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950 dark:to-indigo-950">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-blue-500 rounded-2xl shadow-lg">
                <BarChart3 className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-blue-600 dark:text-blue-400 font-medium">Média Geral</p>
                <p className="text-3xl font-bold text-blue-700 dark:text-blue-300">{estatisticas.mediaGeral}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950 dark:to-emerald-950">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-green-500 rounded-2xl shadow-lg">
                <Target className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-green-600 dark:text-green-400 font-medium">Redações</p>
                <p className="text-3xl font-bold text-green-700 dark:text-green-300">{estatisticas.totalRedacoes}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg bg-gradient-to-br from-orange-50 to-red-50 dark:from-orange-950 dark:to-red-950">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-orange-500 rounded-2xl shadow-lg">
                <RankingIcon className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-orange-600 dark:text-orange-400 font-medium">Ranking</p>
                <p className="text-3xl font-bold text-orange-700 dark:text-orange-300">#{ranking.posicao.toLocaleString()}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-950 dark:to-pink-950">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-purple-500 rounded-2xl shadow-lg">
                <Award className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-purple-600 dark:text-purple-400 font-medium">Conquistas</p>
                <p className="text-3xl font-bold text-purple-700 dark:text-purple-300">{estatisticas.badges.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs de Conteúdo */}
      <Tabs defaultValue="geral" className="space-y-6">
        <TabsList className="grid w-full grid-cols-5 lg:w-auto lg:grid-cols-none lg:flex">
          <TabsTrigger value="geral">Geral</TabsTrigger>
          <TabsTrigger value="evolucao">Evolução</TabsTrigger>
          <TabsTrigger value="conquistas">Conquistas</TabsTrigger>
          <TabsTrigger value="comparacao">Comparação</TabsTrigger>
          <TabsTrigger value="analise">Análise</TabsTrigger>
        </TabsList>

        <TabsContent value="geral" className="space-y-6">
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
                  <LineChart data={estatisticas.evolucaoTemporal}>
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
                      stroke="#3b82f6"
                      strokeWidth={3}
                      dot={{ fill: '#3b82f6', strokeWidth: 2, r: 6 }}
                      activeDot={{ r: 8, stroke: '#3b82f6', strokeWidth: 2 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="conquistas" className="space-y-6">
          {estatisticas.badges.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {estatisticas.badges.map((badge) => (
                <ConquistaCard key={badge.id} badge={badge} />
              ))}
            </div>
          ) : (
            <Card className="border-0 shadow-lg">
              <CardContent className="p-12 text-center">
                <div className="space-y-4">
                  <Award className="w-16 h-16 text-muted-foreground mx-auto" />
                  <h3 className="text-xl font-semibold">Nenhuma conquista ainda</h3>
                  <p className="text-muted-foreground">
                    Continue enviando redações para desbloquear suas primeiras conquistas!
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="comparacao" className="space-y-6">
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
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
                        data={estatisticas.distribuicaoNotas}
                        cx="50%"
                        cy="50%"
                        outerRadius={100}
                        dataKey="quantidade"
                        label={({ range, quantidade }) => quantidade > 0 ? `${range}: ${quantidade}` : ''}
                      >
                        {estatisticas.distribuicaoNotas.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.cor} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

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
                      <span>{Math.max(0, 100 - ranking.pontosParaProximo)}%</span>
                    </div>
                    <Progress value={Math.max(0, 100 - ranking.pontosParaProximo)} className="h-3" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="analise" className="space-y-6">
          {/* Radar de Competências */}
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
                {dadosCompetencias
                  .filter(comp => comp.nota >= comp.nacional)
                  .map(comp => (
                    <div key={comp.competencia} className="flex items-center gap-3">
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                      <span className="text-sm">{comp.competencia}: {comp.nota} pontos (acima da média nacional)</span>
                    </div>
                  ))}
                {dadosCompetencias.filter(comp => comp.nota >= comp.nacional).length === 0 && (
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    <span className="text-sm">Continue praticando para identificar seus pontos fortes!</span>
                  </div>
                )}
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
                {dadosCompetencias
                  .filter(comp => comp.nota < comp.meta)
                  .map(comp => (
                    <div key={comp.competencia} className="flex items-center gap-3">
                      <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
                      <span className="text-sm">{comp.competencia}: Faltam {comp.meta - comp.nota} pontos para a meta</span>
                    </div>
                  ))}
                {dadosCompetencias.filter(comp => comp.nota < comp.meta).length === 0 && (
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
                    <span className="text-sm">Parabéns! Você atingiu todas as metas!</span>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
