import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { useUserPreferences } from './UserPreferencesContext';
import { useApp } from './AppContext';

interface NotificationData {
  id: string;
  title: string;
  message: string;
  type: 'success' | 'error' | 'warning' | 'info';
  category: 'correcao' | 'atividade' | 'lembrete' | 'progresso' | 'gamificacao' | 'sistema';
  timestamp: Date;
  read: boolean;
  priority: 'low' | 'medium' | 'high';
  actionUrl?: string;
  actionText?: string;
  persistent?: boolean;
  autoClose?: boolean;
  closeAfter?: number;
  soundEnabled?: boolean;
  image?: string;
}

interface NotificationContextType {
  notifications: NotificationData[];
  unreadCount: number;
  showNotification: (notification: Omit<NotificationData, 'id' | 'timestamp' | 'read'>) => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  removeNotification: (id: string) => void;
  clearAllNotifications: () => void;
  isNotificationEnabled: (category: NotificationData['category']) => boolean;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export function NotificationProvider({ children }: { children: ReactNode }) {
  const { preferences } = useUserPreferences();
  const { user } = useApp();
  const [notifications, setNotifications] = useState<NotificationData[]>([]);

  // Carregar notificações persistentes do localStorage
  useEffect(() => {
    if (user) {
      const savedNotifications = localStorage.getItem(`notifications_${user.id}`);
      if (savedNotifications) {
        try {
          const parsed = JSON.parse(savedNotifications);
          setNotifications(parsed.map((n: any) => ({
            ...n,
            timestamp: new Date(n.timestamp),
          })));
        } catch (error) {
          console.error('Erro ao carregar notificações:', error);
        }
      }
    }
  }, [user]);

  // Salvar notificações no localStorage
  useEffect(() => {
    if (user) {
      localStorage.setItem(`notifications_${user.id}`, JSON.stringify(notifications));
    }
  }, [notifications, user]);

  const isNotificationEnabled = useCallback((category: NotificationData['category']) => {
    if (!preferences?.notificacoes) return true;

    const categoryMap = {
      correcao: 'correcaoCompleta',
      atividade: 'novasAtividades',
      lembrete: 'lembretesDiarios',
      progresso: 'progresso',
      gamificacao: 'gamificacao',
      sistema: 'push',
    };

    const prefKey = categoryMap[category] as keyof typeof preferences.notificacoes;
    return preferences.notificacoes[prefKey] ?? true;
  }, [preferences]);

  const playNotificationSound = useCallback(() => {
    if (preferences?.notificacoes?.sons) {
      // Criar um som simples usando Web Audio API
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      oscillator.frequency.value = 800;
      oscillator.type = 'sine';
      
      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
      
      oscillator.start();
      oscillator.stop(audioContext.currentTime + 0.5);
    }
  }, [preferences]);

  const sendBrowserNotification = useCallback(async (notification: NotificationData) => {
    if (!preferences?.notificacoes?.push) return;

    if ('Notification' in window) {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        const browserNotification = new Notification(notification.title, {
          body: notification.message,
          icon: '/icon-192x192.png',
          badge: '/icon-192x192.png',
          tag: notification.id,
          requireInteraction: notification.priority === 'high',
        });

        browserNotification.onclick = () => {
          window.focus();
          if (notification.actionUrl) {
            // Navegar para a URL da ação
            window.location.href = notification.actionUrl;
          }
          browserNotification.close();
        };

        // Auto-close após um tempo
        if (notification.autoClose !== false) {
          setTimeout(() => {
            browserNotification.close();
          }, notification.closeAfter || 5000);
        }
      }
    }
  }, [preferences]);

  const showNotification = useCallback((notificationData: Omit<NotificationData, 'id' | 'timestamp' | 'read'>) => {
    // Verificar se a categoria está habilitada
    if (!isNotificationEnabled(notificationData.category)) {
      return;
    }

    const notification: NotificationData = {
      ...notificationData,
      id: `notification_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date(),
      read: false,
    };

    setNotifications(prev => [notification, ...prev]);

    // Tocar som se habilitado
    if (notification.soundEnabled !== false) {
      playNotificationSound();
    }

    // Enviar notificação do navegador
    sendBrowserNotification(notification);

    // Auto-remove após um tempo se não for persistente
    if (!notification.persistent && notification.autoClose !== false) {
      setTimeout(() => {
        removeNotification(notification.id);
      }, notification.closeAfter || 10000);
    }
  }, [isNotificationEnabled, playNotificationSound, sendBrowserNotification]);

  const markAsRead = useCallback((id: string) => {
    setNotifications(prev => 
      prev.map(notification => 
        notification.id === id 
          ? { ...notification, read: true }
          : notification
      )
    );
  }, []);

  const markAllAsRead = useCallback(() => {
    setNotifications(prev => 
      prev.map(notification => ({ ...notification, read: true }))
    );
  }, []);

  const removeNotification = useCallback((id: string) => {
    setNotifications(prev => prev.filter(notification => notification.id !== id));
  }, []);

  const clearAllNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        showNotification,
        markAsRead,
        markAllAsRead,
        removeNotification,
        clearAllNotifications,
        isNotificationEnabled,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (context === undefined) {
    throw new Error('useNotifications deve ser usado dentro de um NotificationProvider');
  }
  return context;
};

// Hook para notificações específicas por categoria
export const useNotificationsByCategory = (category: NotificationData['category']) => {
  const { notifications } = useNotifications();
  return notifications.filter(n => n.category === category);
};

// Hook para notificações não lidas
export const useUnreadNotifications = () => {
  const { notifications } = useNotifications();
  return notifications.filter(n => !n.read);
};

// Hook para sistema de lembretes
export const useReminders = () => {
  const { showNotification } = useNotifications();
  const { preferences } = useUserPreferences();

  const scheduleReminder = useCallback((
    title: string,
    message: string,
    scheduledTime: Date,
    priority: 'low' | 'medium' | 'high' = 'medium'
  ) => {
    const now = new Date();
    const delay = scheduledTime.getTime() - now.getTime();

    if (delay > 0) {
      setTimeout(() => {
        showNotification({
          title,
          message,
          type: 'info',
          category: 'lembrete',
          priority,
          persistent: true,
          autoClose: false,
        });
      }, delay);
    }
  }, [showNotification]);

  const scheduleDailyReminder = useCallback(() => {
    if (!preferences?.horarioPreferido) return;

    const [hours, minutes] = preferences.horarioPreferido.split(':');
    const now = new Date();
    const scheduledTime = new Date();
    scheduledTime.setHours(parseInt(hours), parseInt(minutes), 0, 0);

    // Se já passou do horário hoje, agendar para amanhã
    if (scheduledTime < now) {
      scheduledTime.setDate(scheduledTime.getDate() + 1);
    }

    scheduleReminder(
      'Hora de estudar! 📚',
      'Que tal escrever uma redação hoje? Mantenha sua sequência de estudos!',
      scheduledTime,
      'medium'
    );
  }, [preferences, scheduleReminder]);

  const scheduleWeeklyReport = useCallback(() => {
    // Agendar para domingo às 18h
    const now = new Date();
    const scheduledTime = new Date();
    scheduledTime.setDate(now.getDate() + (7 - now.getDay()));
    scheduledTime.setHours(18, 0, 0, 0);

    scheduleReminder(
      'Relatório Semanal Disponível 📊',
      'Seu relatório de progresso da semana está pronto! Confira suas conquistas.',
      scheduledTime,
      'low'
    );
  }, [scheduleReminder]);

  return {
    scheduleReminder,
    scheduleDailyReminder,
    scheduleWeeklyReport,
  };
};

// Hook para notificações de progresso
export const useProgressNotifications = () => {
  const { showNotification } = useNotifications();

  const notifyEssayCompleted = useCallback((essayData: any) => {
    showNotification({
      title: '🎉 Redação Concluída!',
      message: `Parabéns! Você terminou mais uma redação. Continue assim!`,
      type: 'success',
      category: 'progresso',
      priority: 'medium',
      actionUrl: `/aluno/historico/${essayData.id}`,
      actionText: 'Ver Redação',
    });
  }, [showNotification]);

  const notifyCorrection = useCallback((correctionData: any) => {
    showNotification({
      title: '✅ Correção Disponível!',
      message: `Sua redação "${correctionData.title}" foi corrigida. Nota: ${correctionData.grade}/1000`,
      type: 'info',
      category: 'correcao',
      priority: 'high',
      actionUrl: `/aluno/historico/${correctionData.id}`,
      actionText: 'Ver Correção',
      persistent: true,
    });
  }, [showNotification]);

  const notifyGoalAchieved = useCallback((goalData: any) => {
    showNotification({
      title: '🎯 Meta Alcançada!',
      message: `Você alcançou sua meta de ${goalData.target} redações! Parabéns!`,
      type: 'success',
      category: 'progresso',
      priority: 'high',
      persistent: true,
      soundEnabled: true,
    });
  }, [showNotification]);

  const notifyStreakMilestone = useCallback((streakDays: number) => {
    showNotification({
      title: '🔥 Sequência Incrível!',
      message: `Você manteve ${streakDays} dias consecutivos de estudo! Continue assim!`,
      type: 'success',
      category: 'progresso',
      priority: 'high',
      persistent: true,
      soundEnabled: true,
    });
  }, [showNotification]);

  return {
    notifyEssayCompleted,
    notifyCorrection,
    notifyGoalAchieved,
    notifyStreakMilestone,
  };
};

// Hook para notificações de gamificação
export const useGamificationNotifications = () => {
  const { showNotification } = useNotifications();

  const notifyBadgeEarned = useCallback((badgeData: any) => {
    showNotification({
      title: '🏆 Novo Badge Conquistado!',
      message: `Você conquistou o badge "${badgeData.name}"! ${badgeData.description}`,
      type: 'success',
      category: 'gamificacao',
      priority: 'high',
      persistent: true,
      soundEnabled: true,
      image: badgeData.image,
    });
  }, [showNotification]);

  const notifyLevelUp = useCallback((levelData: any) => {
    showNotification({
      title: '⭐ Subiu de Nível!',
      message: `Parabéns! Você alcançou o nível ${levelData.level}! Novas funcionalidades desbloqueadas.`,
      type: 'success',
      category: 'gamificacao',
      priority: 'high',
      persistent: true,
      soundEnabled: true,
    });
  }, [showNotification]);

  const notifyRankingPosition = useCallback((rankingData: any) => {
    showNotification({
      title: '📊 Posição no Ranking',
      message: `Você está na ${rankingData.position}ª posição no ranking! ${rankingData.change > 0 ? 'Subiu' : 'Desceu'} ${Math.abs(rankingData.change)} posições.`,
      type: rankingData.change > 0 ? 'success' : 'info',
      category: 'gamificacao',
      priority: 'medium',
      actionUrl: '/aluno/ranking',
      actionText: 'Ver Ranking',
    });
  }, [showNotification]);

  return {
    notifyBadgeEarned,
    notifyLevelUp,
    notifyRankingPosition,
  };
};

// Hook para notificações de atividades
export const useActivityNotifications = () => {
  const { showNotification } = useNotifications();

  const notifyNewTheme = useCallback((themeData: any) => {
    showNotification({
      title: '📝 Novo Tema Disponível!',
      message: `O tema "${themeData.title}" está disponível. Dificuldade: ${themeData.difficulty}`,
      type: 'info',
      category: 'atividade',
      priority: 'medium',
      actionUrl: '/aluno/temas',
      actionText: 'Ver Temas',
    });
  }, [showNotification]);

  const notifyNewFeature = useCallback((featureData: any) => {
    showNotification({
      title: '🆕 Nova Funcionalidade!',
      message: `Confira a nova funcionalidade: ${featureData.name}. ${featureData.description}`,
      type: 'info',
      category: 'atividade',
      priority: 'medium',
      persistent: true,
      actionUrl: featureData.url,
      actionText: 'Descobrir',
    });
  }, [showNotification]);

  const notifySystemMaintenance = useCallback((maintenanceData: any) => {
    showNotification({
      title: '⚠️ Manutenção Programada',
      message: `Manutenção programada para ${maintenanceData.date}. Duração estimada: ${maintenanceData.duration}`,
      type: 'warning',
      category: 'sistema',
      priority: 'high',
      persistent: true,
    });
  }, [showNotification]);

  return {
    notifyNewTheme,
    notifyNewFeature,
    notifySystemMaintenance,
  };
};

export default NotificationProvider; 