import React, { useEffect } from 'react';
import { useApp } from '../contexts/AppContext';
import { Loader2 } from 'lucide-react';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredProfile?: 'aluno' | 'professor' | 'admin';
  fallbackRoute?: string;
}

export function ProtectedRoute({ 
  children, 
  requiredProfile, 
  fallbackRoute = '/login' 
}: ProtectedRouteProps) {
  const { user, loading, navigateTo } = useApp();

  useEffect(() => {
    if (!loading) {
      // Se não há usuário autenticado, redirecionar para login
      if (!user) {
        console.log('Usuário não autenticado, redirecionando para login');
        navigateTo(fallbackRoute);
        return;
      }

      // Se há perfil requerido e não corresponde ao usuário atual
      if (requiredProfile && user.profile !== requiredProfile) {
        console.log(`Perfil ${user.profile} não autorizado. Requerido: ${requiredProfile}`);
        navigateTo(`/${user.profile}/dashboard`);
        return;
      }
    }
  }, [user, loading, requiredProfile, navigateTo, fallbackRoute]);

  // Mostrar loading enquanto verifica autenticação
  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-sm text-muted-foreground">Verificando autenticação...</p>
        </div>
      </div>
    );
  }

  // Se não há usuário ou perfil não corresponde, não renderizar nada
  // (o redirecionamento já foi feito no useEffect)
  if (!user || (requiredProfile && user.profile !== requiredProfile)) {
    return null;
  }

  // Se tudo ok, renderizar o conteúdo protegido
  return <>{children}</>;
} 
