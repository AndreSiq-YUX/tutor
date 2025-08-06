import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export type UserProfile = 'aluno' | 'professor' | 'admin' | 'public';

export interface User {
  id: string;
  name: string;
  email: string;
  profile: UserProfile;
  institution?: string;
  plan?: 'Free' | 'Premium' | 'Institucional';
}

export type Theme = 'light' | 'dark';

export interface AppContextType {
  user: User | null;
  currentRoute: string;
  theme: Theme;
  sidebarCollapsed: boolean;
  navigateTo: (route: string) => void;
  login: (user: User) => void;
  logout: () => void;
  toggleTheme: () => void;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  // Iniciar com usuário deslogado (null) para mostrar a landing page
  const [user, setUser] = useState<User | null>(null);
  
  // Iniciar na página pública (landing page)
  const [currentRoute, setCurrentRoute] = useState('/');
  const [theme, setTheme] = useState<Theme>('light');
  const [sidebarCollapsed, setSidebarCollapsedState] = useState(false);

  // Carregar tema do localStorage na inicialização
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') as Theme;
    if (savedTheme) {
      setTheme(savedTheme);
    }
  }, []);

  // Aplicar tema ao documento
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  // Auto-colapsar sidebar em telas menores
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 1024) {
        setSidebarCollapsedState(true);
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const navigateTo = (route: string) => {
    setCurrentRoute(route);
  };

  const login = (userData: User) => {
    setUser(userData);
    setCurrentRoute(`/${userData.profile}/dashboard`);
  };

  const logout = () => {
    setUser(null);
    setCurrentRoute('/');
  };

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  const toggleSidebar = () => {
    setSidebarCollapsedState(prev => !prev);
  };

  const setSidebarCollapsed = (collapsed: boolean) => {
    setSidebarCollapsedState(collapsed);
  };

  // Função de desenvolvimento para facilitar testes
  const quickLogin = (profile: UserProfile) => {
    const mockUsers = {
      aluno: {
        id: '1',
        name: 'João Silva',
        email: 'joao.silva@email.com',
        profile: 'aluno' as UserProfile,
        plan: 'Premium' as const
      },
      professor: {
        id: '2',
        name: 'Maria Santos',
        email: 'maria.santos@escola.com',
        profile: 'professor' as UserProfile,
        institution: 'Colégio São José'
      },
      admin: {
        id: '3',
        name: 'Carlos Admin',
        email: 'admin@sistema.com',
        profile: 'admin' as UserProfile
      }
    };

    if (profile !== 'public') {
      login(mockUsers[profile]);
    }
  };

  // Adicionar função de login rápido ao contexto em desenvolvimento
  const contextValue = {
    user,
    currentRoute,
    theme,
    sidebarCollapsed,
    navigateTo,
    login,
    logout,
    toggleTheme,
    toggleSidebar,
    setSidebarCollapsed,
    // Função auxiliar para desenvolvimento
    quickLogin: process.env.NODE_ENV === 'development' ? quickLogin : undefined
  };

  return (
    <AppContext.Provider value={contextValue}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}