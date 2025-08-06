import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card';
import { Button } from '../../ui/button';
import { Badge } from '../../ui/badge';
import { Avatar, AvatarFallback } from '../../ui/avatar';
import { Progress } from '../../ui/progress';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer } from 'recharts';
import { mockRedacoes, mockEstatiticas } from '../../../data/mockData';
import { PenTool, MessageCircle, Target, TrendingUp, Award, ArrowUpRight, Sparkles, Zap } from 'lucide-react';
import { useApp } from '../../../contexts/AppContext';

export function Dashboard() {
  const { user, navigateTo } = useApp();
  
  const ultimaRedacao = mockRedacoes.find(r => r.status === 'corrigida');
  const redacoesCorrigidas = mockRedacoes.filter(r => r.status === 'corrigida').length;
  const mediaGeral = ultimaRedacao ? ultimaRedacao.notas.geral : 0;

  const radarData = mockEstatiticas.mediasPorCompetencia.map(item => ({
    competencia: item.competencia,
    nota: item.media,
    maximo: 200
  }));

  const quickActions = [
    {
      icon: PenTool,
      title: 'Enviar Redação',
      description: 'Escreva uma nova redação',
      route: '/aluno/enviar',
      gradient: 'from-blue-500 to-blue-600',
      badge: 'Novo'
    },
    {
      icon: Target,
      title: 'Plano de Estudos',
      description: '4 atividades pendentes',
      route: '/aluno/plano',
      gradient: 'from-green-500 to-green-600',
      badge: 'Urgente'
    },
    {
      icon: MessageCircle,
      title: 'Chat com IA',
      description: 'Tire suas dúvidas',
      route: '/aluno/chat',
      gradient: 'from-purple-500 to-purple-600',
      badge: 'Online'
    }
  ];

  const stats = [
    {
      title: 'Redações Corrigidas',
      value: redacoesCorrigidas,
      icon: PenTool,
      change: '+2 esta semana',
      positive: true,
      gradient: 'from-blue-500 to-blue-600'
    },
    {
      title: 'Média Geral',
      value: mediaGeral,
      icon: TrendingUp,
      change: '+40 pontos',
      positive: true,
      gradient: 'from-green-500 to-green-600'
    },
    {
      title: 'Ranking',
      value: 'Top 15%',
      icon: Award,
      change: '+5 posições',
      positive: true,
      gradient: 'from-purple-500 to-purple-600'
    },
    {
      title: 'Sequência',
      value: '7 dias',
      icon: Zap,
      change: 'Novo recorde!',
      positive: true,
      gradient: 'from-orange-500 to-orange-600'
    }
  ];

  return (
    <div className="space-y-8">
      {/* Header com saudação aprimorada */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <h1 className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Olá, {user?.name}! 
            </h1>
            <Sparkles className="w-6 h-6 text-yellow-500" />
          </div>
          <p className="text-muted-foreground">
            Você está progredindo bem! Continue assim e alcance seus objetivos.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant="secondary" className="bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300">
            <div className="w-2 h-2 bg-green-500 rounded-full mr-2 animate-pulse"></div>
            Plano {user?.plan}
          </Badge>
          <Avatar className="w-12 h-12 ring-2 ring-primary/20">
            <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-500 text-white font-semibold">
              {user?.name.split(' ').map(n => n[0]).join('')}
            </AvatarFallback>
          </Avatar>
        </div>
      </div>

      {/* Stats Cards aprimorados */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, index) => (
          <Card key={index} className="relative overflow-hidden hover:shadow-lg transition-all duration-300 border-0 bg-gradient-to-br from-white to-gray-50 dark:from-gray-900 dark:to-gray-800">
            <div className={`absolute inset-0 bg-gradient-to-br ${stat.gradient} opacity-5`}></div>
            <CardContent className="p-6 relative">
              <div className="flex items-center justify-between mb-4">
                <div className={`p-3 rounded-xl bg-gradient-to-br ${stat.gradient} shadow-lg`}>
                  <stat.icon className="w-5 h-5 text-white" />
                </div>
                <div className={`text-xs px-2 py-1 rounded-full ${
                  stat.positive 
                    ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300' 
                    : 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300'
                }`}>
                  {stat.change}
                </div>
              </div>
              <div>
                <h3 className="text-2xl font-bold mb-1">{stat.value}</h3>
                <p className="text-sm text-muted-foreground">{stat.title}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        {/* Radar Chart aprimorado */}
        <Card className="xl:col-span-2 border-0 shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <div className="p-2 rounded-lg bg-gradient-to-br from-blue-500 to-purple-500">
                <TrendingUp className="w-4 h-4 text-white" />
              </div>
              Desempenho por Competência
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData}>
                  <PolarGrid gridType="polygon" className="stroke-muted" />
                  <PolarAngleAxis 
                    dataKey="competencia" 
                    className="text-sm fill-muted-foreground"
                  />
                  <PolarRadiusAxis 
                    angle={270} 
                    domain={[0, 200]} 
                    tickCount={5}
                    className="text-xs fill-muted-foreground"
                  />
                  <Radar
                    name="Sua Nota"
                    dataKey="nota"
                    stroke="url(#gradient1)"
                    fill="url(#gradient1)"
                    fillOpacity={0.2}
                    strokeWidth={3}
                    dot={{ fill: '#3b82f6', strokeWidth: 2, r: 4 }}
                  />
                  <defs>
                    <linearGradient id="gradient1" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#3b82f6" />
                      <stop offset="100%" stopColor="#8b5cf6" />
                    </linearGradient>
                  </defs>
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Latest Essay aprimorado */}
        <Card className="border-0 shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <div className="p-2 rounded-lg bg-gradient-to-br from-green-500 to-teal-500">
                <PenTool className="w-4 h-4 text-white" />
              </div>
              Última Redação
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {ultimaRedacao ? (
              <>
                <div className="p-4 rounded-xl bg-gradient-to-br from-blue-50 to-purple-50 dark:from-blue-950 dark:to-purple-950 border border-blue-200 dark:border-blue-800">
                  <h4 className="font-medium mb-1">{ultimaRedacao.tema}</h4>
                  <p className="text-sm text-muted-foreground">
                    Corrigida em {new Date(ultimaRedacao.data).toLocaleDateString('pt-BR')}
                  </p>
                </div>
                
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-medium">Nota Geral</span>
                    <Badge 
                      variant={ultimaRedacao.notas.geral >= 800 ? 'default' : 'secondary'}
                      className={ultimaRedacao.notas.geral >= 800 ? 'bg-green-500 hover:bg-green-600' : ''}
                    >
                      {ultimaRedacao.notas.geral}/1000
                    </Badge>
                  </div>

                  <div className="space-y-2">
                    {Object.entries(ultimaRedacao.notas).filter(([key]) => key !== 'geral').map(([comp, nota]) => (
                      <div key={comp} className="space-y-1">
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-medium">{comp.toUpperCase()}</span>
                          <span className="text-muted-foreground">{nota}/200</span>
                        </div>
                        <Progress 
                          value={(nota / 200) * 100} 
                          className="h-2"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <Button 
                  className="w-full bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600"
                  onClick={() => navigateTo(`/aluno/historico/${ultimaRedacao.id}`)}
                >
                  Ver Correção Completa
                  <ArrowUpRight className="w-4 h-4 ml-2" />
                </Button>
              </>
            ) : (
              <div className="text-center py-8">
                <div className="w-16 h-16 bg-gradient-to-br from-blue-100 to-purple-100 dark:from-blue-900 dark:to-purple-900 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <PenTool className="w-8 h-8 text-blue-500" />
                </div>
                <h4 className="font-medium mb-2">Primeira redação</h4>
                <p className="text-sm text-muted-foreground mb-4">
                  Envie sua primeira redação para começar
                </p>
                <Button 
                  className="bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600"
                  onClick={() => navigateTo('/aluno/enviar')}
                >
                  Enviar Redação
                  <ArrowUpRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions aprimorado */}
      <Card className="border-0 shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-orange-500" />
            Ações Rápidas
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {quickActions.map((action, index) => (
              <Card
                key={index}
                className="relative overflow-hidden border-0 bg-gradient-to-br from-white to-gray-50 dark:from-gray-900 dark:to-gray-800 hover:shadow-lg transition-all duration-300 cursor-pointer group"
                onClick={() => navigateTo(action.route)}
              >
                <div className={`absolute inset-0 bg-gradient-to-br ${action.gradient} opacity-5 group-hover:opacity-10 transition-opacity`}></div>
                <CardContent className="p-6 relative">
                  <div className="flex items-start justify-between mb-4">
                    <div className={`p-3 rounded-xl bg-gradient-to-br ${action.gradient} shadow-lg`}>
                      <action.icon className="w-6 h-6 text-white" />
                    </div>
                    <Badge variant="secondary" className="text-xs">
                      {action.badge}
                    </Badge>
                  </div>
                  <div>
                    <h4 className="font-semibold mb-2">{action.title}</h4>
                    <p className="text-sm text-muted-foreground">{action.description}</p>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-muted-foreground group-hover:text-foreground transition-colors absolute top-6 right-6" />
                </CardContent>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Achievement aprimorado */}
      <Card className="border-0 bg-gradient-to-r from-yellow-50 via-orange-50 to-red-50 dark:from-yellow-950 dark:via-orange-950 dark:to-red-950 shadow-lg">
        <CardContent className="p-6">
          <div className="flex items-center gap-4">
            <div className="p-4 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-2xl shadow-lg">
              <Award className="w-8 h-8 text-white" />
            </div>
            <div className="flex-1">
              <h4 className="font-semibold mb-1">Parabéns! 🎉</h4>
              <p className="text-muted-foreground">
                Você completou 3 atividades esta semana e melhorou 40 pontos em C3! 
                Continue assim para alcançar seus objetivos no ENEM.
              </p>
            </div>
            <Button variant="outline" className="shrink-0">
              Ver Conquistas
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}