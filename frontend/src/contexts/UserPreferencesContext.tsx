import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { supabase } from '../services/supabase';
import { useApp } from './AppContext';

interface UserPreferences {
  // Configurações de Interface
  tema: 'light' | 'dark' | 'auto';
  corAccent: string;
  tamanhoFonte: 'pequena' | 'media' | 'grande';
  animacoes: boolean;
  densidade: 'compacta' | 'confortavel' | 'espaçosa';
  sidebar: 'sempre' | 'auto' | 'minimizada';
  
  // Configurações de Estudo
  metaDiaria: number;
  horarioPreferido: string;
  dificuldadePreferida: 'facil' | 'medio' | 'dificil' | 'misto';
  tempoMaximoRedacao: number;
  lembreteFrequencia: 'diario' | 'semanal' | 'personalizado';
  estiloCorrecao: 'detalhada' | 'resumida' | 'foco-erros';
  temasPreferidos: string[];
  
  // Configurações de Notificações
  notificacoes: {
    correcaoCompleta: boolean;
    novasAtividades: boolean;
    lembretesDiarios: boolean;
    resumoSemanal: boolean;
    marketing: boolean;
    progresso: boolean;
    gamificacao: boolean;
    sons: boolean;
    push: boolean;
    email: boolean;
    sms: boolean;
  };
  
  // Configurações de Privacidade
  privacidade: {
    perfilPublico: boolean;
    mostrarProgresso: boolean;
    permitirConexoes: boolean;
    compartilharEstatisticas: boolean;
    dadosAnalise: boolean;
    localizacao: boolean;
    historicoPesquisa: boolean;
  };
  
  // Configurações de IA
  ia: {
    nivelPersonalizacao: number;
    usarHistoricoPessoal: boolean;
    sugestoesTemas: boolean;
    analiseComportamento: boolean;
    feedbackInteligente: boolean;
    assistenteVirtual: boolean;
    autoCorrecao: boolean;
  };
  
  // Configurações de Acessibilidade
  acessibilidade: {
    altoContraste: boolean;
    reducaoMovimento: boolean;
    navegacaoTeclado: boolean;
    audioDescrição: boolean;
    legendas: boolean;
    narracaoTela: boolean;
    aumentarCursor: boolean;
  };
  
  // Configurações de Gamificação
  gamificacao: {
    habilitada: boolean;
    mostrarPontuacao: boolean;
    mostrarRanking: boolean;
    mostrarBadges: boolean;
    notificacoesMetas: boolean;
    competicoes: boolean;
    sequencias: boolean;
  };
  
  // Configurações de Dashboard
  dashboard: {
    layout: 'compacto' | 'padrao' | 'expandido';
    widgetsVisiveis: string[];
    ordemWidgets: string[];
    estatisticasRapidas: boolean;
    graficosAvancados: boolean;
    alertasPersonalizados: boolean;
  };
}

interface UserPreferencesContextType {
  preferences: UserPreferences | null;
  isLoading: boolean;
  error: string | null;
  updatePreference: (category: keyof UserPreferences, key: string, value: any) => Promise<void>;
  updatePreferences: (newPreferences: Partial<UserPreferences>) => Promise<void>;
  resetPreferences: () => Promise<void>;
  exportPreferences: () => Promise<string>;
  importPreferences: (preferencesJson: string) => Promise<void>;
}

const UserPreferencesContext = createContext<UserPreferencesContextType | undefined>(undefined);

// Preferências padrão
const defaultPreferences: UserPreferences = {
  tema: 'auto',
  corAccent: '#3b82f6',
  tamanhoFonte: 'media',
  animacoes: true,
  densidade: 'confortavel',
  sidebar: 'auto',
  
  metaDiaria: 1,
  horarioPreferido: '19:00',
  dificuldadePreferida: 'medio',
  tempoMaximoRedacao: 60,
  lembreteFrequencia: 'diario',
  estiloCorrecao: 'detalhada',
  temasPreferidos: [],
  
  notificacoes: {
    correcaoCompleta: true,
    novasAtividades: true,
    lembretesDiarios: false,
    resumoSemanal: true,
    marketing: false,
    progresso: true,
    gamificacao: true,
    sons: true,
    push: true,
    email: true,
    sms: false,
  },
  
  privacidade: {
    perfilPublico: false,
    mostrarProgresso: true,
    permitirConexoes: true,
    compartilharEstatisticas: false,
    dadosAnalise: true,
    localizacao: false,
    historicoPesquisa: true,
  },
  
  ia: {
    nivelPersonalizacao: 7,
    usarHistoricoPessoal: true,
    sugestoesTemas: true,
    analiseComportamento: true,
    feedbackInteligente: true,
    assistenteVirtual: true,
    autoCorrecao: false,
  },
  
  acessibilidade: {
    altoContraste: false,
    reducaoMovimento: false,
    navegacaoTeclado: false,
    audioDescrição: false,
    legendas: false,
    narracaoTela: false,
    aumentarCursor: false,
  },
  
  gamificacao: {
    habilitada: true,
    mostrarPontuacao: true,
    mostrarRanking: true,
    mostrarBadges: true,
    notificacoesMetas: true,
    competicoes: true,
    sequencias: true,
  },
  
  dashboard: {
    layout: 'padrao',
    widgetsVisiveis: ['progress', 'recent-essays', 'goals', 'achievements'],
    ordemWidgets: ['progress', 'recent-essays', 'goals', 'achievements'],
    estatisticasRapidas: true,
    graficosAvancados: true,
    alertasPersonalizados: true,
  },
};

export function UserPreferencesProvider({ children }: { children: ReactNode }) {
  const { user } = useApp();
  const [preferences, setPreferences] = useState<UserPreferences | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      loadPreferences();
    }
  }, [user]);

  const loadPreferences = async () => {
    try {
      setIsLoading(true);
      setError(null);

      const { data: userData, error: userError } = await supabase
        .from('users')
        .select('raw_user_meta_data')
        .eq('id', user?.id)
        .single();

      if (userError) throw userError;

      const savedPreferences = userData?.raw_user_meta_data?.preferences || {};
      
      // Mesclar com preferências padrão
      const mergedPreferences = mergeDeep(defaultPreferences, savedPreferences);
      setPreferences(mergedPreferences);
    } catch (err) {
      console.error('Erro ao carregar preferências:', err);
      setError('Erro ao carregar preferências do usuário');
      setPreferences(defaultPreferences);
    } finally {
      setIsLoading(false);
    }
  };

  const savePreferences = async (newPreferences: UserPreferences) => {
    try {
      const currentMetadata = user ? (user as any).raw_user_meta_data || {} : {};
      const updatedMetadata = Object.assign({}, currentMetadata, { preferences: newPreferences });

      const { error: updateError } = await supabase
        .from('users')
        .update({
          raw_user_meta_data: updatedMetadata,
        })
        .eq('id', user?.id);

      if (updateError) throw updateError;
    } catch (err) {
      console.error('Erro ao salvar preferências:', err);
      throw new Error('Erro ao salvar preferências');
    }
  };

  const updatePreference = async (category: keyof UserPreferences, key: string, value: any) => {
    if (!preferences) return;

    try {
      const updatedPreferences = Object.assign({}, preferences, {
        [category]: Object.assign({}, preferences[category], { [key]: value }),
      });

      setPreferences(updatedPreferences);
      await savePreferences(updatedPreferences);
    } catch (err) {
      console.error('Erro ao atualizar preferência:', err);
      setError('Erro ao atualizar preferência');
    }
  };

  const updatePreferences = async (newPreferences: Partial<UserPreferences>) => {
    if (!preferences) return;

    try {
      const updatedPreferences = mergeDeep(preferences, newPreferences);
      setPreferences(updatedPreferences);
      await savePreferences(updatedPreferences);
    } catch (err) {
      console.error('Erro ao atualizar preferências:', err);
      setError('Erro ao atualizar preferências');
    }
  };

  const resetPreferences = async () => {
    try {
      setPreferences(defaultPreferences);
      await savePreferences(defaultPreferences);
    } catch (err) {
      console.error('Erro ao resetar preferências:', err);
      setError('Erro ao resetar preferências');
    }
  };

  const exportPreferences = async (): Promise<string> => {
    if (!preferences) throw new Error('Nenhuma preferência carregada');
    
    const exportData = {
      preferences,
      exportDate: new Date().toISOString(),
      version: '1.0',
    };
    
    return JSON.stringify(exportData, null, 2);
  };

  const importPreferences = async (preferencesJson: string) => {
    try {
      const importData = JSON.parse(preferencesJson);
      
      if (!importData.preferences) {
        throw new Error('Formato de arquivo inválido');
      }
      
      const importedPreferences = mergeDeep(defaultPreferences, importData.preferences);
      setPreferences(importedPreferences);
      await savePreferences(importedPreferences);
    } catch (err) {
      console.error('Erro ao importar preferências:', err);
      setError('Erro ao importar preferências');
    }
  };

  // Função utilitária para merge profundo
  const mergeDeep = (target: any, source: any): any => {
    if (!source) return target;
    
    const result = { ...target };
    
    Object.keys(source).forEach(key => {
      if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])) {
        result[key] = mergeDeep(result[key] || {}, source[key]);
      } else {
        result[key] = source[key];
      }
    });
    
    return result;
  };

  return (
    <UserPreferencesContext.Provider
      value={{
        preferences,
        isLoading,
        error,
        updatePreference,
        updatePreferences,
        resetPreferences,
        exportPreferences,
        importPreferences,
      }}
    >
      {children}
    </UserPreferencesContext.Provider>
  );
}

export const useUserPreferences = () => {
  const context = useContext(UserPreferencesContext);
  if (context === undefined) {
    throw new Error('useUserPreferences deve ser usado dentro de um UserPreferencesProvider');
  }
  return context;
};

// Hook para preferências específicas por categoria
export const usePreferenceCategory = (category: keyof UserPreferences) => {
  const { preferences, updatePreference } = useUserPreferences();
  
  const categoryPreferences = preferences?.[category];
  
  const updateCategoryPreference = (key: string, value: any) => {
    updatePreference(category, key, value);
  };
  
  return {
    preferences: categoryPreferences,
    updatePreference: updateCategoryPreference,
  };
};

// Hook para preferências de tema
export const useThemePreferences = () => {
  const { preferences, updatePreference } = useUserPreferences();
  
  const applyTheme = (theme: 'light' | 'dark' | 'auto') => {
    updatePreference('tema', 'tema', theme);
    
    // Aplicar tema imediatamente
    if (theme === 'auto') {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      document.documentElement.classList.toggle('dark', prefersDark);
    } else {
      document.documentElement.classList.toggle('dark', theme === 'dark');
    }
  };
  
  const applyAccentColor = (color: string) => {
    updatePreference('corAccent', 'corAccent', color);
    document.documentElement.style.setProperty('--color-accent', color);
  };
  
  const applyFontSize = (size: 'pequena' | 'media' | 'grande') => {
    updatePreference('tamanhoFonte', 'tamanhoFonte', size);
    
    const sizeMap = {
      pequena: '14px',
      media: '16px',
      grande: '18px',
    };
    
    document.documentElement.style.setProperty('--font-size-base', sizeMap[size]);
  };
  
  return {
    tema: preferences?.tema,
    corAccent: preferences?.corAccent,
    tamanhoFonte: preferences?.tamanhoFonte,
    animacoes: preferences?.animacoes,
    applyTheme,
    applyAccentColor,
    applyFontSize,
  };
};

// Hook para preferências de notificações
export const useNotificationPreferences = () => {
  const { preferences, updatePreference } = useUserPreferences();
  
  const canSendNotification = (type: keyof UserPreferences['notificacoes']) => {
    return preferences?.notificacoes?.[type] ?? false;
  };
  
  const requestNotificationPermission = async () => {
    if (!('Notification' in window)) {
      console.warn('Este navegador não suporta notificações');
      return false;
    }
    
    const permission = await Notification.requestPermission();
    return permission === 'granted';
  };
  
  const sendNotification = async (title: string, options: NotificationOptions = {}) => {
    if (!canSendNotification('push')) return;
    
    const hasPermission = await requestNotificationPermission();
    if (!hasPermission) return;
    
    new Notification(title, {
      icon: '/icon-192x192.png',
      badge: '/icon-192x192.png',
      ...options,
    });
  };
  
  return {
    notificacoes: preferences?.notificacoes,
    canSendNotification,
    sendNotification,
    requestNotificationPermission,
  };
};

// Hook para preferências de gamificação
export const useGamificationPreferences = () => {
  const { preferences } = useUserPreferences();
  
  const isGamificationEnabled = () => {
    return preferences?.gamificacao?.habilitada ?? true;
  };
  
  const shouldShowPoints = () => {
    return isGamificationEnabled() && (preferences?.gamificacao?.mostrarPontuacao ?? true);
  };
  
  const shouldShowRanking = () => {
    return isGamificationEnabled() && (preferences?.gamificacao?.mostrarRanking ?? true);
  };
  
  const shouldShowBadges = () => {
    return isGamificationEnabled() && (preferences?.gamificacao?.mostrarBadges ?? true);
  };
  
  const shouldNotifyGoals = () => {
    return isGamificationEnabled() && (preferences?.gamificacao?.notificacoesMetas ?? true);
  };
  
  return {
    gamificacao: preferences?.gamificacao,
    isGamificationEnabled,
    shouldShowPoints,
    shouldShowRanking,
    shouldShowBadges,
    shouldNotifyGoals,
  };
};

export default UserPreferencesProvider; 