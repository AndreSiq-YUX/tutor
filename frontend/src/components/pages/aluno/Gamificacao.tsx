import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card';
import { Button } from '../../ui/button';
import { Badge } from '../../ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../ui/tabs';
import { Progress } from '../../ui/progress';
import { Separator } from '../../ui/separator';
import { Alert, AlertDescription } from '../../ui/alert';
import { useGamification, useUserLevel, useBadges, useLeaderboard } from '../../../contexts/GamificationContext';
import { 
  Trophy, 
  Star, 
  TrendingUp, 
  Target, 
  Crown, 
  Medal, 
  Award,
  Flame,
  Zap,
  Users,
  Gift,
  Calendar,
  BarChart3,
  Rocket,
  Diamond,
  Heart,
  Sparkles,
  ChevronRight,
  Lock,
  CheckCircle,
  Clock,
  ArrowUp,
  ArrowDown,
  Minus,
  RefreshCw,
  Share2,
  Settings
} from 'lucide-react';

interface BadgeDisplayProps {
  badge: any;
  size?: 'sm' | 'md' | 'lg';
  showProgress?: boolean;
}

const BadgeDisplay: React.FC<BadgeDisplayProps> = ({ badge, size = 'md', showProgress = false }) => {
  const { getBadgeProgress } = useBadges();
  const progress = getBadgeProgress(badge.id);
  
  const sizeClasses = {
    sm: 'w-12 h-12 text-2xl',
    md: 'w-16 h-16 text-3xl',
    lg: 'w-20 h-20 text-4xl'
  };

  const getRarityColor = (rarity: string) => {
    switch (rarity) {
      case 'common': return 'border-gray-300 bg-gray-50';
      case 'rare': return 'border-blue-300 bg-blue-50';
      case 'epic': return 'border-purple-300 bg-purple-50';
      case 'legendary': return 'border-yellow-300 bg-yellow-50';
      default: return 'border-gray-300 bg-gray-50';
    }
  };

  return (
    <div className="relative">
      <div className={`
        ${sizeClasses[size]} 
        ${getRarityColor(badge.rarity)}
        rounded-2xl border-2 flex items-center justify-center
        ${badge.unlocked ? 'opacity-100' : 'opacity-40 grayscale'}
        transition-all duration-300 hover:scale-105
      `}>
        <span className="text-center leading-none">{badge.icon}</span>
        {!badge.unlocked && (
          <div className="absolute inset-0 bg-black bg-opacity-20 rounded-2xl flex items-center justify-center">
            <Lock className="w-6 h-6 text-white" />
          </div>
        )}
      </div>
      
      {showProgress && !badge.unlocked && (
        <div className="mt-2">
          <Progress value={progress} className="h-1" />
          <p className="text-xs text-muted-foreground mt-1">
            {badge.progress || 0}/{badge.maxProgress || 0}
          </p>
        </div>
      )}
    </div>
  );
};

export function Gamificacao() {
  const { userStats, isLoading, error, refreshStats } = useGamification();
  const { currentLevel, nextLevel, progress, currentXP, nextLevelXP } = useUserLevel();
  const { allBadges, availableBadges, unlockedBadges } = useBadges();
  const { leaderboard, getLeaderboard, getUserRank } = useLeaderboard();
  const [selectedPeriod, setSelectedPeriod] = useState<'week' | 'month' | 'all'>('all');
  const [selectedBadgeCategory, setSelectedBadgeCategory] = useState<string>('all');

  useEffect(() => {
    getLeaderboard(selectedPeriod);
  }, [selectedPeriod, getLeaderboard]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="text-center space-y-4">
          <RefreshCw className="w-8 h-8 animate-spin mx-auto text-blue-500" />
          <p className="text-muted-foreground">Carregando seu progresso...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <Alert>
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  const badgeCategories = [
    { id: 'all', name: 'Todos', icon: Award },
    { id: 'writing', name: 'Escrita', icon: Trophy },
    { id: 'streak', name: 'Sequência', icon: Flame },
    { id: 'quality', name: 'Qualidade', icon: Star },
    { id: 'progress', name: 'Progresso', icon: TrendingUp },
    { id: 'social', name: 'Social', icon: Users },
    { id: 'special', name: 'Especiais', icon: Sparkles }
  ];

  const filteredBadges = selectedBadgeCategory === 'all' 
    ? allBadges 
    : allBadges.filter(badge => badge.category === selectedBadgeCategory);

  const getPositionChange = (change: number) => {
    if (change > 0) return <ArrowUp className="w-4 h-4 text-green-500" />;
    if (change < 0) return <ArrowDown className="w-4 h-4 text-red-500" />;
    return <Minus className="w-4 h-4 text-gray-500" />;
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-gradient-to-br from-purple-500 to-pink-500 shadow-lg">
              <Trophy className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
              Gamificação
            </h1>
          </div>
          <p className="text-muted-foreground">
            Acompanhe seu progresso, conquiste badges e suba no ranking
          </p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" onClick={refreshStats}>
            <RefreshCw className="w-4 h-4 mr-2" />
            Atualizar
          </Button>
          <Button variant="outline">
            <Share2 className="w-4 h-4 mr-2" />
            Compartilhar
          </Button>
        </div>
      </div>

      {/* Estatísticas Principais */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="border-0 shadow-lg bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-950 dark:to-blue-900">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 shadow-lg">
                <Star className="w-5 h-5 text-white" />
              </div>
              <div className="text-right">
                <p className="text-sm text-muted-foreground">Nível</p>
                <p className="text-2xl font-bold">{currentLevel?.level}</p>
              </div>
            </div>
            <div>
              <h3 className="text-lg font-semibold mb-1">{currentLevel?.name}</h3>
              <p className="text-xs text-muted-foreground mb-3">{currentLevel?.description}</p>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>XP: {currentXP.toLocaleString()}</span>
                  <span>Próximo: {nextLevelXP.toLocaleString()}</span>
                </div>
                <Progress value={progress} className="h-2" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg bg-gradient-to-br from-green-50 to-green-100 dark:from-green-950 dark:to-green-900">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 rounded-xl bg-gradient-to-br from-green-500 to-green-600 shadow-lg">
                <Target className="w-5 h-5 text-white" />
              </div>
              <div className="text-right">
                <p className="text-sm text-muted-foreground">Pontos</p>
                <p className="text-2xl font-bold">{userStats?.totalPoints.toLocaleString()}</p>
              </div>
            </div>
            <div>
              <h3 className="text-lg font-semibold mb-1">Pontuação Total</h3>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <div className="flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  <span>Esta semana: {userStats?.weeklyStats.points}</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-950 dark:to-orange-900">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 rounded-xl bg-gradient-to-br from-orange-500 to-orange-600 shadow-lg">
                <Flame className="w-5 h-5 text-white" />
              </div>
              <div className="text-right">
                <p className="text-sm text-muted-foreground">Sequência</p>
                <p className="text-2xl font-bold">{userStats?.currentStreak}</p>
              </div>
            </div>
            <div>
              <h3 className="text-lg font-semibold mb-1">Dias Consecutivos</h3>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <div className="flex items-center gap-1">
                  <Crown className="w-3 h-3" />
                  <span>Recorde: {userStats?.maxStreak} dias</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-950 dark:to-purple-900">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 rounded-xl bg-gradient-to-br from-purple-500 to-purple-600 shadow-lg">
                <Award className="w-5 h-5 text-white" />
              </div>
              <div className="text-right">
                <p className="text-sm text-muted-foreground">Badges</p>
                <p className="text-2xl font-bold">{userStats?.badgesEarned}</p>
              </div>
            </div>
            <div>
              <h3 className="text-lg font-semibold mb-1">Conquistas</h3>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <div className="flex items-center gap-1">
                  <Trophy className="w-3 h-3" />
                  <span>de {userStats?.totalBadges} disponíveis</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs principais */}
      <Tabs defaultValue="badges" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="badges">Badges</TabsTrigger>
          <TabsTrigger value="ranking">Ranking</TabsTrigger>
          <TabsTrigger value="estatisticas">Estatísticas</TabsTrigger>
        </TabsList>

        <TabsContent value="badges" className="space-y-6">
          {/* Filtro de Categorias */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Filtrar por Categoria</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {badgeCategories.map((category) => (
                  <Button
                    key={category.id}
                    variant={selectedBadgeCategory === category.id ? "default" : "outline"}
                    size="sm"
                    onClick={() => setSelectedBadgeCategory(category.id)}
                    className="flex items-center gap-2"
                  >
                    <category.icon className="w-4 h-4" />
                    {category.name}
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Badges Desbloqueados */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-green-500" />
                Badges Conquistados ({unlockedBadges.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {unlockedBadges.length > 0 ? (
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-4">
                  {unlockedBadges.map((badge) => (
                    <div key={badge.id} className="text-center space-y-2">
                      <BadgeDisplay badge={badge} size="md" />
                      <div>
                        <p className="text-sm font-medium">{badge.name}</p>
                        <p className="text-xs text-muted-foreground">{badge.description}</p>
                        <Badge variant="secondary" className="mt-1">
                          +{badge.points} pts
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Award className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>Nenhum badge conquistado ainda</p>
                  <p className="text-sm">Continue escrevendo para desbloquear suas primeiras conquistas!</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Badges Disponíveis */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Lock className="w-5 h-5 text-orange-500" />
                Badges Disponíveis ({availableBadges.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {availableBadges.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {availableBadges.map((badge) => (
                    <div key={badge.id} className="border rounded-lg p-4 hover:shadow-md transition-shadow">
                      <div className="flex items-start gap-4">
                        <BadgeDisplay badge={badge} size="md" showProgress />
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <h3 className="font-semibold">{badge.name}</h3>
                            <Badge variant="outline" className={
                              badge.rarity === 'legendary' ? 'border-yellow-300 text-yellow-700' :
                              badge.rarity === 'epic' ? 'border-purple-300 text-purple-700' :
                              badge.rarity === 'rare' ? 'border-blue-300 text-blue-700' :
                              'border-gray-300 text-gray-700'
                            }>
                              {badge.rarity}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground mb-2">{badge.description}</p>
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-medium text-green-600">+{badge.points} pontos</span>
                            <div className="text-xs text-muted-foreground">
                              {badge.criteria.description}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Sparkles className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>Parabéns! Você desbloqueou todos os badges disponíveis!</p>
                  <p className="text-sm">Fique atento para novos badges que serão adicionados.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="ranking" className="space-y-6">
          {/* Sua Posição */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Crown className="w-5 h-5 text-yellow-500" />
                Sua Posição no Ranking
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="text-center">
                  <div className="text-3xl font-bold text-blue-600 mb-2">#{userStats?.ranking.position}</div>
                  <p className="text-sm text-muted-foreground">Posição Global</p>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-green-600 mb-2">{userStats?.ranking.percentile}%</div>
                  <p className="text-sm text-muted-foreground">Percentil</p>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-purple-600 mb-2">{userStats?.ranking.totalUsers.toLocaleString()}</div>
                  <p className="text-sm text-muted-foreground">Total de Usuários</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Filtro de Período */}
          <Card>
            <CardHeader>
              <CardTitle>Período do Ranking</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex gap-2">
                {[
                  { value: 'week', label: 'Esta Semana' },
                  { value: 'month', label: 'Este Mês' },
                  { value: 'all', label: 'Todo o Tempo' }
                ].map((period) => (
                  <Button
                    key={period.value}
                    variant={selectedPeriod === period.value ? "default" : "outline"}
                    size="sm"
                    onClick={() => setSelectedPeriod(period.value as 'week' | 'month' | 'all')}
                  >
                    {period.label}
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Leaderboard */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5" />
                Top 10 Usuários
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {leaderboard.map((user, index) => (
                  <div key={user.userId} className="flex items-center gap-4 p-4 rounded-lg border hover:bg-muted/50 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className={`
                        w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm
                        ${index === 0 ? 'bg-yellow-500 text-white' : 
                          index === 1 ? 'bg-gray-400 text-white' : 
                          index === 2 ? 'bg-orange-500 text-white' : 
                          'bg-muted text-muted-foreground'}
                      `}>
                        {index + 1}
                      </div>
                      {getPositionChange(user.change)}
                    </div>
                    
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold">{user.userName}</h3>
                        <Badge variant="outline">Nível {user.level}</Badge>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Target className="w-3 h-3" />
                          <span>{user.points.toLocaleString()} pts</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Flame className="w-3 h-3" />
                          <span>{user.streak} dias</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Award className="w-3 h-3" />
                          <span>{user.badgeCount} badges</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="estatisticas" className="space-y-6">
          {/* Estatísticas Detalhadas */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="w-5 h-5" />
                  Estatísticas de Escrita
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Redações Escritas</span>
                  <span className="font-semibold">{userStats?.essaysWritten}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Nota Média</span>
                  <span className="font-semibold">{userStats?.averageScore}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Taxa de Melhoria</span>
                  <span className="font-semibold text-green-600">+{userStats?.improvementRate}%</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Sequência Atual</span>
                  <span className="font-semibold">{userStats?.currentStreak} dias</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Recorde de Sequência</span>
                  <span className="font-semibold">{userStats?.maxStreak} dias</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="w-5 h-5" />
                  Atividade Recente
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h4 className="font-semibold mb-2">Esta Semana</h4>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Pontos</span>
                      <span className="font-semibold">{userStats?.weeklyStats.points}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Redações</span>
                      <span className="font-semibold">{userStats?.weeklyStats.essays}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Sequência</span>
                      <span className="font-semibold">{userStats?.weeklyStats.streak} dias</span>
                    </div>
                  </div>
                </div>
                
                <Separator />
                
                <div>
                  <h4 className="font-semibold mb-2">Este Mês</h4>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Pontos</span>
                      <span className="font-semibold">{userStats?.monthlyStats.points}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Redações</span>
                      <span className="font-semibold">{userStats?.monthlyStats.essays}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Melhor Nota</span>
                      <span className="font-semibold">{userStats?.monthlyStats.bestScore}</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Próximos Objetivos */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="w-5 h-5" />
                Próximos Objetivos
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="border rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Star className="w-5 h-5 text-yellow-500" />
                    <h3 className="font-semibold">Próximo Nível</h3>
                  </div>
                  <p className="text-sm text-muted-foreground mb-2">
                    Faltam {(nextLevelXP || 0) - (currentXP || 0)} XP para o nível {nextLevel?.level}
                  </p>
                  <Progress value={progress} className="h-2" />
                </div>
                
                <div className="border rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Flame className="w-5 h-5 text-orange-500" />
                    <h3 className="font-semibold">Manter Sequência</h3>
                  </div>
                  <p className="text-sm text-muted-foreground mb-2">
                    {userStats?.currentStreak} dias consecutivos
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Continue escrevendo para manter sua sequência!
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default Gamificacao; 
