import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { supabase } from '../services/supabase';
import { useApp } from './AppContext';
import { useNotifications } from './NotificationContext';
// import { useGamificationPreferences } from './UserPreferencesContext';

// Implementação temporária das preferências de gamificação
const useGamificationPreferences = () => ({
  isGamificationEnabled: () => true,
  shouldShowPoints: () => true,
  shouldShowBadges: () => true,
  shouldShowRanking: () => true,
});

interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  category: 'writing' | 'progress' | 'streak' | 'quality' | 'social' | 'special';
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  criteria: {
    type: 'essays_count' | 'streak_days' | 'score_average' | 'improvement' | 'special_event';
    value: number;
    description: string;
  };
  points: number;
  unlocked: boolean;
  unlockedAt?: Date;
  progress?: number;
  maxProgress?: number;
}

interface Achievement {
  id: string;
  badgeId: string;
  userId: string;
  unlockedAt: Date;
  progress: number;
  completed: boolean;
}

interface Level {
  level: number;
  name: string;
  description: string;
  requiredXP: number;
  rewards: {
    features?: string[];
    badges?: string[];
    title?: string;
  };
  color: string;
  icon: string;
}

interface UserStats {
  totalPoints: number;
  currentLevel: number;
  currentXP: number;
  nextLevelXP: number;
  essaysWritten: number;
  averageScore: number;
  currentStreak: number;
  maxStreak: number;
  improvementRate: number;
  badgesEarned: number;
  totalBadges: number;
  ranking: {
    position: number;
    totalUsers: number;
    percentile: number;
  };
  weeklyStats: {
    points: number;
    essays: number;
    streak: number;
  };
  monthlyStats: {
    points: number;
    essays: number;
    bestScore: number;
  };
}

interface LeaderboardEntry {
  userId: string;
  userName: string;
  userAvatar?: string;
  points: number;
  level: number;
  streak: number;
  badgeCount: number;
  position: number;
  change: number; // +1, -1, 0 para mudança de posição
}

interface GamificationContextType {
  userStats: UserStats | null;
  badges: Badge[];
  achievements: Achievement[];
  levels: Level[];
  leaderboard: LeaderboardEntry[];
  isLoading: boolean;
  error: string | null;
  
  // Actions
  awardPoints: (points: number, reason: string) => Promise<void>;
  checkBadgeProgress: (badgeId: string) => Promise<void>;
  updateStreak: () => Promise<void>;
  completeEssay: (essayData: any) => Promise<void>;
  getProgressToNextLevel: () => number;
  getUserRank: () => Promise<number>;
  refreshStats: () => Promise<void>;
  
  // Badge & Achievement methods
  unlockBadge: (badgeId: string) => Promise<void>;
  getBadgeProgress: (badgeId: string) => number;
  getAvailableBadges: () => Badge[];
  getUnlockedBadges: () => Badge[];
  
  // Social features
  getLeaderboard: (period: 'week' | 'month' | 'all') => Promise<LeaderboardEntry[]>;
  compareWithFriends: (friendIds: string[]) => Promise<LeaderboardEntry[]>;
}

const GamificationContext = createContext<GamificationContextType | undefined>(undefined);

// Configuração de níveis
const LEVELS: Level[] = [
  { level: 1, name: 'Iniciante', description: 'Primeiros passos na escrita', requiredXP: 0, rewards: {}, color: '#64748b', icon: '📝' },
  { level: 2, name: 'Escrevente', description: 'Começando a praticar', requiredXP: 100, rewards: { features: ['chat_ia'] }, color: '#06b6d4', icon: '✍️' },
  { level: 3, name: 'Redator', description: 'Desenvolvendо habilidades', requiredXP: 300, rewards: { features: ['advanced_stats'] }, color: '#0ea5e9', icon: '📖' },
  { level: 4, name: 'Escritor', description: 'Progresso consistente', requiredXP: 600, rewards: { features: ['themes_preview'] }, color: '#3b82f6', icon: '🖋️' },
  { level: 5, name: 'Autor', description: 'Qualidade reconhecida', requiredXP: 1000, rewards: { features: ['custom_themes'] }, color: '#6366f1', icon: '📚' },
  { level: 6, name: 'Literato', description: 'Excelência na escrita', requiredXP: 1500, rewards: { features: ['mentor_access'] }, color: '#8b5cf6', icon: '🎓' },
  { level: 7, name: 'Mestre', description: 'Domínio da arte', requiredXP: 2200, rewards: { features: ['premium_features'] }, color: '#a855f7', icon: '👑' },
  { level: 8, name: 'Virtuoso', description: 'Habilidade excepcional', requiredXP: 3000, rewards: { title: 'Virtuoso da Escrita' }, color: '#c084fc', icon: '⭐' },
  { level: 9, name: 'Lenda', description: 'Entre os melhores', requiredXP: 4000, rewards: { title: 'Lenda da Redação' }, color: '#d946ef', icon: '🌟' },
  { level: 10, name: 'Imortal', description: 'Transcendeu a escrita', requiredXP: 5500, rewards: { title: 'Imortal das Palavras' }, color: '#f59e0b', icon: '💫' }
];

// Configuração de badges
const BADGES_CONFIG: Omit<Badge, 'unlocked' | 'unlockedAt' | 'progress' | 'maxProgress'>[] = [
  // Badges de Escrita
  {
    id: 'first_essay',
    name: 'Primeira Redação',
    description: 'Escreveu sua primeira redação',
    icon: '🎯',
    color: '#10b981',
    category: 'writing',
    rarity: 'common',
    criteria: { type: 'essays_count', value: 1, description: 'Escrever 1 redação' },
    points: 50
  },
  {
    id: 'essay_writer',
    name: 'Escritor Dedicado',
    description: 'Escreveu 10 redações',
    icon: '📝',
    color: '#3b82f6',
    category: 'writing',
    rarity: 'common',
    criteria: { type: 'essays_count', value: 10, description: 'Escrever 10 redações' },
    points: 200
  },
  {
    id: 'essay_master',
    name: 'Mestre da Redação',
    description: 'Escreveu 50 redações',
    icon: '🏆',
    color: '#f59e0b',
    category: 'writing',
    rarity: 'rare',
    criteria: { type: 'essays_count', value: 50, description: 'Escrever 50 redações' },
    points: 500
  },
  {
    id: 'essay_legend',
    name: 'Lenda da Escrita',
    description: 'Escreveu 100 redações',
    icon: '👑',
    color: '#8b5cf6',
    category: 'writing',
    rarity: 'epic',
    criteria: { type: 'essays_count', value: 100, description: 'Escrever 100 redações' },
    points: 1000
  },
  
  // Badges de Sequência
  {
    id: 'streak_3',
    name: 'Consistente',
    description: '3 dias consecutivos',
    icon: '🔥',
    color: '#ef4444',
    category: 'streak',
    rarity: 'common',
    criteria: { type: 'streak_days', value: 3, description: 'Manter sequência de 3 dias' },
    points: 100
  },
  {
    id: 'streak_7',
    name: 'Disciplinado',
    description: '7 dias consecutivos',
    icon: '⚡',
    color: '#f97316',
    category: 'streak',
    rarity: 'common',
    criteria: { type: 'streak_days', value: 7, description: 'Manter sequência de 7 dias' },
    points: 250
  },
  {
    id: 'streak_30',
    name: 'Inabalável',
    description: '30 dias consecutivos',
    icon: '💪',
    color: '#dc2626',
    category: 'streak',
    rarity: 'rare',
    criteria: { type: 'streak_days', value: 30, description: 'Manter sequência de 30 dias' },
    points: 750
  },
  {
    id: 'streak_100',
    name: 'Incansável',
    description: '100 dias consecutivos',
    icon: '🚀',
    color: '#991b1b',
    category: 'streak',
    rarity: 'legendary',
    criteria: { type: 'streak_days', value: 100, description: 'Manter sequência de 100 dias' },
    points: 2000
  },
  
  // Badges de Qualidade
  {
    id: 'high_score',
    name: 'Nota Alta',
    description: 'Primeira nota acima de 800',
    icon: '⭐',
    color: '#fbbf24',
    category: 'quality',
    rarity: 'common',
    criteria: { type: 'score_average', value: 800, description: 'Conseguir nota acima de 800' },
    points: 150
  },
  {
    id: 'excellent_score',
    name: 'Excelência',
    description: 'Primeira nota acima de 900',
    icon: '🌟',
    color: '#f59e0b',
    category: 'quality',
    rarity: 'rare',
    criteria: { type: 'score_average', value: 900, description: 'Conseguir nota acima de 900' },
    points: 400
  },
  {
    id: 'perfect_score',
    name: 'Perfeição',
    description: 'Nota 1000!',
    icon: '💎',
    color: '#06b6d4',
    category: 'quality',
    rarity: 'legendary',
    criteria: { type: 'score_average', value: 1000, description: 'Conseguir nota 1000' },
    points: 1500
  },
  
  // Badges de Progresso
  {
    id: 'improving',
    name: 'Em Evolução',
    description: 'Melhorou 100 pontos na média',
    icon: '📈',
    color: '#10b981',
    category: 'progress',
    rarity: 'common',
    criteria: { type: 'improvement', value: 100, description: 'Melhorar 100 pontos na média' },
    points: 200
  },
  {
    id: 'rapid_growth',
    name: 'Crescimento Rápido',
    description: 'Melhorou 200 pontos na média',
    icon: '🚀',
    color: '#059669',
    category: 'progress',
    rarity: 'rare',
    criteria: { type: 'improvement', value: 200, description: 'Melhorar 200 pontos na média' },
    points: 500
  }
];

export function GamificationProvider({ children }: { children: ReactNode }) {
  const { user } = useApp();
  const { showNotification } = useNotifications();
  const { isGamificationEnabled, shouldShowPoints, shouldShowBadges } = useGamificationPreferences();
  
  const [userStats, setUserStats] = useState<UserStats | null>(null);
  const [badges, setBadges] = useState<Badge[]>([]);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user && isGamificationEnabled()) {
      loadGamificationData();
    }
  }, [user, isGamificationEnabled]);

  const loadGamificationData = async () => {
    try {
      setIsLoading(true);
      setError(null);

      await Promise.all([
        loadUserStats(),
        loadBadges(),
        loadAchievements(),
      ]);
    } catch (err) {
      console.error('Erro ao carregar dados de gamificação:', err);
      setError('Erro ao carregar dados de gamificação');
    } finally {
      setIsLoading(false);
    }
  };

  const loadUserStats = async () => {
    // Simular carregamento de estatísticas do usuário
    // Em produção, isso viria do Supabase
    const stats: UserStats = {
      totalPoints: 1250,
      currentLevel: 3,
      currentXP: 650,
      nextLevelXP: 1000,
      essaysWritten: 15,
      averageScore: 720,
      currentStreak: 5,
      maxStreak: 12,
      improvementRate: 8.5,
      badgesEarned: 6,
      totalBadges: BADGES_CONFIG.length,
      ranking: {
        position: 142,
        totalUsers: 2847,
        percentile: 95
      },
      weeklyStats: {
        points: 180,
        essays: 3,
        streak: 5
      },
      monthlyStats: {
        points: 680,
        essays: 12,
        bestScore: 865
      }
    };

    setUserStats(stats);
  };

  const loadBadges = async () => {
    // Simular carregamento de badges do usuário
    const userBadges: Badge[] = BADGES_CONFIG.map(badge => ({
      ...badge,
      unlocked: Math.random() > 0.7, // 30% dos badges desbloqueados
      unlockedAt: Math.random() > 0.7 ? new Date() : undefined,
      progress: Math.floor(Math.random() * badge.criteria.value),
      maxProgress: badge.criteria.value
    }));

    setBadges(userBadges);
  };

  const loadAchievements = async () => {
    // Simular carregamento de conquistas
    const userAchievements: Achievement[] = [];
    setAchievements(userAchievements);
  };

  const awardPoints = useCallback(async (points: number, reason: string) => {
    if (!isGamificationEnabled() || !userStats) return;

    try {
      const newStats = {
        ...userStats,
        totalPoints: userStats.totalPoints + points,
        currentXP: userStats.currentXP + points,
      };

      // Verificar se subiu de nível
      const currentLevel = getCurrentLevel(newStats.currentXP);
      if (currentLevel > userStats.currentLevel) {
        newStats.currentLevel = currentLevel;
        newStats.nextLevelXP = getNextLevelXP(currentLevel);
        
        if (shouldShowPoints()) {
          showNotification({
            title: '⭐ Subiu de Nível!',
            message: `Parabéns! Você alcançou o nível ${currentLevel}: ${LEVELS[currentLevel - 1]?.name}!`,
            type: 'success',
            category: 'gamificacao',
            priority: 'high',
            persistent: true,
            soundEnabled: true,
          });
        }
      }

      setUserStats(newStats);

      // Mostrar notificação de pontos
      if (shouldShowPoints()) {
        showNotification({
          title: '🎯 Pontos Ganhos!',
          message: `+${points} pontos por ${reason}`,
          type: 'success',
          category: 'gamificacao',
          priority: 'low',
          autoClose: true,
          closeAfter: 3000,
        });
      }

      // Salvar no banco de dados
      await saveUserStats(newStats);
    } catch (err) {
      console.error('Erro ao conceder pontos:', err);
    }
  }, [userStats, isGamificationEnabled, shouldShowPoints, showNotification]);

  const unlockBadge = useCallback(async (badgeId: string) => {
    if (!isGamificationEnabled() || !shouldShowBadges()) return;

    try {
      const badge = badges.find(b => b.id === badgeId);
      if (!badge || badge.unlocked) return;

      const updatedBadges = badges.map(b =>
        b.id === badgeId
          ? { ...b, unlocked: true, unlockedAt: new Date() }
          : b
      );

      setBadges(updatedBadges);

      // Conceder pontos do badge
      await awardPoints(badge.points, `desbloquear badge "${badge.name}"`);

      // Mostrar notificação
      showNotification({
        title: '🏆 Novo Badge Conquistado!',
        message: `Você conquistou o badge "${badge.name}"! +${badge.points} pontos`,
        type: 'success',
        category: 'gamificacao',
        priority: 'high',
        persistent: true,
        soundEnabled: true,
      });

      // Salvar no banco de dados
      await saveBadgeUnlock(badgeId);
    } catch (err) {
      console.error('Erro ao desbloquear badge:', err);
    }
  }, [badges, isGamificationEnabled, shouldShowBadges, awardPoints, showNotification]);

  const checkBadgeProgress = useCallback(async (badgeId: string) => {
    if (!isGamificationEnabled() || !userStats) return;

    const badge = badges.find(b => b.id === badgeId);
    if (!badge || badge.unlocked) return;

    let currentProgress = 0;

    switch (badge.criteria.type) {
      case 'essays_count':
        currentProgress = userStats.essaysWritten;
        break;
      case 'streak_days':
        currentProgress = userStats.currentStreak;
        break;
      case 'score_average':
        currentProgress = userStats.averageScore;
        break;
      case 'improvement':
        currentProgress = userStats.improvementRate * 10; // Converter para escala de 100
        break;
    }

    // Atualizar progresso do badge
    const updatedBadges = badges.map(b =>
      b.id === badgeId
        ? { ...b, progress: currentProgress, maxProgress: badge.criteria.value }
        : b
    );
    setBadges(updatedBadges);

    // Verificar se deve desbloquear
    if (currentProgress >= badge.criteria.value) {
      await unlockBadge(badgeId);
    }
  }, [badges, userStats, isGamificationEnabled, unlockBadge]);

  const completeEssay = useCallback(async (essayData: any) => {
    if (!isGamificationEnabled()) return;

    try {
      // Atualizar estatísticas
      if (userStats) {
        const newStats = {
          ...userStats,
          essaysWritten: userStats.essaysWritten + 1,
          averageScore: Math.round((userStats.averageScore * userStats.essaysWritten + essayData.score) / (userStats.essaysWritten + 1)),
        };
        setUserStats(newStats);
      }

      // Conceder pontos baseados na nota
      const basePoints = Math.floor(essayData.score / 10); // 1 ponto a cada 10 pontos de nota
      await awardPoints(basePoints, 'completar redação');

      // Verificar progresso de badges
      await Promise.all([
        checkBadgeProgress('first_essay'),
        checkBadgeProgress('essay_writer'),
        checkBadgeProgress('essay_master'),
        checkBadgeProgress('essay_legend'),
        checkBadgeProgress('high_score'),
        checkBadgeProgress('excellent_score'),
        checkBadgeProgress('perfect_score'),
      ]);
    } catch (err) {
      console.error('Erro ao processar conclusão de redação:', err);
    }
  }, [userStats, isGamificationEnabled, awardPoints, checkBadgeProgress]);

  const updateStreak = useCallback(async () => {
    if (!isGamificationEnabled()) return;

    // Lógica para atualizar sequência baseada na última atividade
    // Em produção, isso seria mais complexo com dados reais
    const newStreak = (userStats?.currentStreak || 0) + 1;
    
    if (userStats) {
      const newStats = {
        ...userStats,
        currentStreak: newStreak,
        maxStreak: Math.max(newStreak, userStats.maxStreak),
      };
      setUserStats(newStats);
    }

    // Verificar badges de sequência
    await Promise.all([
      checkBadgeProgress('streak_3'),
      checkBadgeProgress('streak_7'),
      checkBadgeProgress('streak_30'),
      checkBadgeProgress('streak_100'),
    ]);
  }, [userStats, isGamificationEnabled, checkBadgeProgress]);

  const getCurrentLevel = (xp: number): number => {
    for (let i = LEVELS.length - 1; i >= 0; i--) {
      if (xp >= LEVELS[i].requiredXP) {
        return i + 1;
      }
    }
    return 1;
  };

  const getNextLevelXP = (currentLevel: number): number => {
    return LEVELS[currentLevel]?.requiredXP || LEVELS[LEVELS.length - 1].requiredXP;
  };

  const getProgressToNextLevel = (): number => {
    if (!userStats) return 0;
    
    const currentLevelXP = LEVELS[userStats.currentLevel - 1]?.requiredXP || 0;
    const nextLevelXP = getNextLevelXP(userStats.currentLevel);
    const progressXP = userStats.currentXP - currentLevelXP;
    const requiredXP = nextLevelXP - currentLevelXP;
    
    return Math.round((progressXP / requiredXP) * 100);
  };

  const getBadgeProgress = (badgeId: string): number => {
    const badge = badges.find(b => b.id === badgeId);
    if (!badge || badge.unlocked) return 100;
    return Math.round(((badge.progress || 0) / (badge.maxProgress || 1)) * 100);
  };

  const getAvailableBadges = (): Badge[] => {
    return badges.filter(b => !b.unlocked);
  };

  const getUnlockedBadges = (): Badge[] => {
    return badges.filter(b => b.unlocked);
  };

  const getLeaderboard = async (period: 'week' | 'month' | 'all'): Promise<LeaderboardEntry[]> => {
    // Simular dados de leaderboard
    const mockLeaderboard: LeaderboardEntry[] = Array.from({ length: 10 }, (_, i) => ({
      userId: `user_${i + 1}`,
      userName: `Usuário ${i + 1}`,
      points: 2000 - (i * 150),
      level: Math.max(1, 8 - Math.floor(i / 2)),
      streak: Math.max(0, 20 - (i * 2)),
      badgeCount: Math.max(1, 12 - i),
      position: i + 1,
      change: Math.floor(Math.random() * 3) - 1, // -1, 0, 1
    }));

    setLeaderboard(mockLeaderboard);
    return mockLeaderboard;
  };

  const compareWithFriends = async (friendIds: string[]): Promise<LeaderboardEntry[]> => {
    // Implementar comparação com amigos
    return [];
  };

  const getUserRank = async (): Promise<number> => {
    return userStats?.ranking.position || 0;
  };

  const refreshStats = async () => {
    await loadGamificationData();
  };

  // Funções auxiliares para salvar no banco de dados
  const saveUserStats = async (stats: UserStats) => {
    // Implementar salvamento no Supabase
    console.log('Salvando estatísticas do usuário:', stats);
  };

  const saveBadgeUnlock = async (badgeId: string) => {
    // Implementar salvamento no Supabase
    console.log('Salvando desbloqueio de badge:', badgeId);
  };

  const levels = LEVELS;

  return (
    <GamificationContext.Provider
      value={{
        userStats,
        badges,
        achievements,
        levels,
        leaderboard,
        isLoading,
        error,
        awardPoints,
        checkBadgeProgress,
        updateStreak,
        completeEssay,
        getProgressToNextLevel,
        getUserRank,
        refreshStats,
        unlockBadge,
        getBadgeProgress,
        getAvailableBadges,
        getUnlockedBadges,
        getLeaderboard,
        compareWithFriends,
      }}
    >
      {children}
    </GamificationContext.Provider>
  );
}

export const useGamification = () => {
  const context = useContext(GamificationContext);
  if (context === undefined) {
    throw new Error('useGamification deve ser usado dentro de um GamificationProvider');
  }
  return context;
};

// Hooks especializados
export const useUserLevel = () => {
  const { userStats, levels, getProgressToNextLevel } = useGamification();
  
  const currentLevel = levels.find(l => l.level === userStats?.currentLevel);
  const nextLevel = levels.find(l => l.level === (userStats?.currentLevel || 0) + 1);
  
  return {
    currentLevel,
    nextLevel,
    progress: getProgressToNextLevel(),
    currentXP: userStats?.currentXP || 0,
    nextLevelXP: userStats?.nextLevelXP || 0,
  };
};

export const useBadges = () => {
  const { badges, getBadgeProgress, getAvailableBadges, getUnlockedBadges } = useGamification();
  
  return {
    allBadges: badges,
    availableBadges: getAvailableBadges(),
    unlockedBadges: getUnlockedBadges(),
    getBadgeProgress,
  };
};

export const useLeaderboard = () => {
  const { leaderboard, getLeaderboard, getUserRank } = useGamification();
  
  return {
    leaderboard,
    getLeaderboard,
    getUserRank,
  };
};

export default GamificationProvider; 