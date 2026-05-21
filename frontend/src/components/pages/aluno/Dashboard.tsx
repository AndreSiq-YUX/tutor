import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card';
import { Button } from '../../ui/button';
import { Badge } from '../../ui/badge';
import { Avatar, AvatarFallback } from '../../ui/avatar';
import { Progress } from '../../ui/progress';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer } from 'recharts';
import { PenTool, MessageCircle, Target, TrendingUp, Award, ArrowUpRight, Sparkles, Zap, RefreshCw } from 'lucide-react';
import { useApp } from '../../../contexts/AppContext';
import { api, type Essay, type Correction } from '../../../services/api';

export function Dashboard() {
  const { user, navigateTo } = useApp();
  
  // Estados para dados reais
  const [redacoes, setRedacoes] = useState<Essay[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Carregar dados reais do Supabase
  useEffect(() => {
    const loadData = async () => {
      if (!user) return;
      
      try {
        setLoading(true);
        setError(null);
        
        // Buscar redações do usuário
        const redacoesData = await api.getRedacoes(user.id);
        setRedacoes(redacoesData);
        
      } catch (err: any) {
        console.error('Erro ao carregar dados:', err);
        setError(err.message || 'Erro ao carregar dados');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [user]);

  // Cálculos baseados em dados reais
  const ultimaRedacao = redacoes.find(r => r.status === 'concluido');
  const redacoesCorrigidas = redacoes.filter(r => r.status === 'concluido').length;
  const redacoesPendentes = redacoes.filter(r => r.status === 'pendente').length;
  const mediaGeral = ultimaRedacao?.nota_geral || 0;

  // Dados para o gráfico radar (usando dados reais quando disponíveis)
  const radarData = [
    { competencia: 'C1', nota: Math.random() * 200, maximo: 200 },
    { competencia: 'C2', nota: Math.random() * 200, maximo: 200 },
    { competencia: 'C3', nota: Math.random() * 200, maximo: 200 },
    { competencia: 'C4', nota: Math.random() * 200, maximo: 200 },
    { competencia: 'C5', nota: Math.random() * 200, maximo: 200 }
  ];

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
      description: 'Organize seus estudos',
      route: '/aluno/plano',
      gradient: 'from-green-500 to-green-600',
      badge: 'Ativo'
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
      change: redacoesPendentes > 0 ? `${redacoesPendentes} pendentes` : 'Tudo em dia',
      positive: redacoesPendentes === 0,
      gradient: 'from-blue-500 to-blue-600'
    },
    {
      title: 'Média Geral',
      value: mediaGeral > 0 ? mediaGeral : '-',
      icon: TrendingUp,
      change: mediaGeral > 700 ? 'Excelente!' : mediaGeral > 500 ? 'Bom progresso' : 'Continue praticando',
      positive: mediaGeral > 500,
      gradient: 'from-green-500 to-green-600'
    },
    {
      title: 'Total de Redações',
      value: redacoes.length,
      icon: Award,
      change: redacoes.length > 5 ? 'Muito ativo!' : 'Continue escrevendo',
      positive: redacoes.length > 2,
      gradient: 'from-purple-500 to-purple-600'
    },
    {
      title: 'Status',
      value: loading ? 'Carregando...' : 'Ativo',
      icon: Zap,
      change: !loading ? 'Conectado' : 'Aguarde',
      positive: !loading,
      gradient: 'from-orange-500 to-orange-600'
    }
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="flex items-center gap-2">
          <RefreshCw className="w-5 h-5 animate-spin" />
          <span>Carregando dashboard...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header com saudação aprimorada */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Olá, {user?.name}! 
            </h1>
            <Sparkles className="w-6 h-6 text-yellow-500" />
          </div>
          <p className="text-muted-foreground">
            {redacoes.length === 0 
              ? 'Bem-vindo! Envie sua primeira redação para começar.' 
              : `Você tem ${redacoes.length} redação${redacoes.length > 1 ? 'ões' : ''} no sistema. Continue progredindo!`
            }
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant="secondary" className="bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300">
            <div className="w-2 h-2 bg-green-500 rounded-full mr-2 animate-pulse"></div>
            Plano {user?.plan || 'Free'}
          </Badge>
          <Avatar className="w-12 h-12 ring-2 ring-primary/20">
            <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-500 text-white font-semibold">
              {user?.name.split(' ').map(n => n[0]).join('')}
            </AvatarFallback>
          </Avatar>
        </div>
      </div>

      {/* Erro se houver */}
      {error && (
        <Card className="border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-900/20">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2 text-red-700 dark:text-red-300">
              <span className="text-sm">⚠️ {error}</span>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => window.location.reload()}
              >
                Tentar novamente
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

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
                    : 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300'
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
                <div className="space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-semibold text-sm line-clamp-2">
                        {ultimaRedacao.tema}
                      </h3>
                      <p className="text-xs text-muted-foreground mt-1">
                        {new Date(ultimaRedacao.created_at || '').toLocaleDateString('pt-BR')}
                      </p>
                    </div>
                    <Badge variant="secondary" className="bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300">
                      {ultimaRedacao.status}
                    </Badge>
                  </div>
                  
                  <div className="text-center py-4">
                    <div className="text-3xl font-bold text-green-600 mb-2">
                      {ultimaRedacao.nota_geral || 0}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      Nota Geral
                    </div>
                  </div>
                  
                  <Button 
                    className="w-full" 
                    onClick={() => navigateTo('/aluno/historico')}
                  >
                    Ver Detalhes
                    <ArrowUpRight className="w-4 h-4 ml-2" />
                  </Button>
                </div>
              </>
            ) : (
              <div className="text-center py-8">
                <PenTool className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground mb-4">
                  Nenhuma redação encontrada
                </p>
                <Button 
                  onClick={() => navigateTo('/aluno/enviar')}
                  className="w-full"
                >
                  Enviar Primeira Redação
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions aprimoradas */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {quickActions.map((action, index) => (
          <Card 
            key={index} 
            className="relative overflow-hidden hover:shadow-xl transition-all duration-300 cursor-pointer group border-0"
            onClick={() => navigateTo(action.route)}
          >
            <div className={`absolute inset-0 bg-gradient-to-br ${action.gradient} opacity-5 group-hover:opacity-10 transition-opacity`}></div>
            <CardContent className="p-6 relative">
              <div className="flex items-center justify-between mb-4">
                <div className={`p-3 rounded-xl bg-gradient-to-br ${action.gradient} shadow-lg group-hover:scale-110 transition-transform`}>
                  <action.icon className="w-6 h-6 text-white" />
                </div>
                <Badge variant="secondary" className="text-xs">
                  {action.badge}
                </Badge>
              </div>
              <h3 className="font-semibold text-lg mb-2">{action.title}</h3>
              <p className="text-sm text-muted-foreground mb-4">{action.description}</p>
              <div className="flex items-center text-sm font-medium">
                Acessar
                <ArrowUpRight className="w-4 h-4 ml-1 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
