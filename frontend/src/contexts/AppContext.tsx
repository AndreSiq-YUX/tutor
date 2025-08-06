import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { api } from '../services/api';
import { supabase } from '../services/supabase';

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
  routeParams: Record<string, string>; // Adicionado para os parâmetros da rota
  theme: Theme;
  sidebarCollapsed: boolean;
  loading: boolean;
  navigateTo: (route: string) => void;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  toggleTheme: () => void;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  quickLogin?: (profile: UserProfile) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [currentRoute, setCurrentRoute] = useState('/');
  const [routeParams, setRouteParams] = useState<Record<string, string>>({}); // Estado para os parâmetros
  const [theme, setTheme] = useState<Theme>('light');
  const [sidebarCollapsedState, setSidebarCollapsedState] = useState(false);
  const [loading, setLoading] = useState(true);
  const [authSubscription, setAuthSubscription] = useState<any>(null);

  const isPasswordRecovery = () => {
    const urlParams = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(window.location.hash.substring(1));
    
    return urlParams.get('type') === 'recovery' || 
           hashParams.get('type') === 'recovery' ||
           hashParams.has('access_token');
  };

  const setupAuthListener = () => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        
        if (event === 'PASSWORD_RECOVERY') {
          setCurrentRoute('/reset-password');
          return;
        }
        
        if (event === 'SIGNED_OUT') {
          setUser(null);
          setCurrentRoute('/');
          setLoading(false);
        }
        
        // Para SIGNED_IN, não fazer nada - deixar o login manual processar
      }
    );
    
    setAuthSubscription(subscription);
    return subscription;
  };

  useEffect(() => {
    const checkAuth = async () => {
      try {
        setLoading(true);
        
        // Primeiro verificar se é um fluxo de recuperação de senha
        const isRecovery = isPasswordRecovery();
        
        // Se é recuperação de senha, redirecionar imediatamente
        if (isRecovery) {
          setCurrentRoute('/reset-password');
          setLoading(false);
          return;
        }

        const { data: { session } } = await supabase.auth.getSession();
        
        if (session) {
          const userData = await api.getCurrentUser();
          if (userData) {
            setUser({
              id: userData.id,
              name: userData.nome_completo,
              email: userData.email,
              profile: userData.role as UserProfile,
              institution: userData.instituicao_id || undefined
            });
            
            setCurrentRoute(`/${userData.role}/dashboard`);
          }
        }
      } catch (error) {
        console.error('Erro ao verificar autenticação:', error);
      } finally {
        setLoading(false);
      }
    };

    checkAuth();

    // Escutar mudanças na autenticação
    setupAuthListener();

    return () => {
      if (authSubscription) {
        authSubscription.unsubscribe();
      }
    };
  }, []);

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
    const [path, queryString] = route.split('?');
    const params = new URLSearchParams(queryString);
    
    const paramsObject: Record<string, string> = {};
    for (const [key, value] of params.entries()) {
      paramsObject[key] = value;
    }
    
    setRouteParams(paramsObject);

    // Rotas protegidas que requerem autenticação
    const protectedRoutes = ['/aluno/', '/professor/', '/admin/'];
    const isProtectedRoute = protectedRoutes.some(protectedPath => path.startsWith(protectedPath));
    
    // Se é uma rota protegida e não há usuário autenticado, redirecionar para login
    if (isProtectedRoute && !user) {
      setCurrentRoute('/login');
      setRouteParams({});
      return;
    }
    
    // Permitir acesso à página de redefinição de senha mesmo com usuário logado
    if (path === '/reset-password') {
      setCurrentRoute(path);
      return;
    }
    
    // Se usuário está logado mas tenta acessar rota pública, redirecionar para dashboard
    if (user && (path === '/' || path === '/login' || path === '/cadastro')) {
      setCurrentRoute(`/${user.profile}/dashboard`);
      setRouteParams({});
      return;
    }
    
    setCurrentRoute(path);
  };

  const login = async (email: string, password: string) => {
    try {
      setLoading(true);
      
      // DESABILITAR LISTENER COMPLETAMENTE DURANTE LOGIN
      if (authSubscription) {
        authSubscription.unsubscribe();
        setAuthSubscription(null);
      }
      
      const result = await api.login(email, password);
      
      if (!result || !result.user) {
        throw new Error('Resposta inválida do servidor');
      }
      
      // PROCESSAR TUDO AQUI, SEM DEPENDER DO LISTENER
      const { user: userData } = result;
      
      const userObj = {
        id: userData.id,
        name: userData.nome_completo,
        email: userData.email,
        profile: userData.role as UserProfile,
        institution: userData.instituicao_id || undefined
      };
      
      setUser(userObj);
      const targetRoute = `/${userData.role}/dashboard`;
      setCurrentRoute(targetRoute);
      
      // REABILITAR LISTENER APÓS SUCESSO
      setupAuthListener();
      
    } catch (error) {
      console.error('Erro no login:', error);
      // REABILITAR LISTENER EM CASO DE ERRO
      setupAuthListener();
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      setLoading(true);
      await api.logout();
      setUser(null);
      setCurrentRoute('/');
    } catch (error) {
      console.error('Erro ao fazer logout:', error);
    } finally {
      setLoading(false);
    }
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

  // Função quickLogin removida por segurança - usar apenas autenticação real

      const contextValue: AppContextType = {
      user,
      currentRoute,
      routeParams, // Expor os parâmetros no contexto
      theme,
      sidebarCollapsed: sidebarCollapsedState,
      loading,
      navigateTo,
      login,
      logout,
      toggleTheme,
      toggleSidebar,
      setSidebarCollapsed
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