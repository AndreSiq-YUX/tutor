import React, { useState, useEffect } from 'react';
import { Button } from '../../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card';
import { Input } from '../../ui/input';
import { Label } from '../../ui/label';
import { BookOpen, ArrowLeft, AlertCircle, CheckCircle } from 'lucide-react';
import { useApp } from '../../../contexts/AppContext';
import { supabase } from '../../../services/supabase';

export function ResetPasswordPage() {
  const { navigateTo } = useApp();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [validToken, setValidToken] = useState(false);
  const [checkingToken, setCheckingToken] = useState(true);

  useEffect(() => {
    const checkRecoveryToken = async () => {
      try {
        setCheckingToken(true);
        
        // Verificar parâmetros na URL
        const urlParams = new URLSearchParams(window.location.search);
        const hashParams = new URLSearchParams(window.location.hash.substring(1));
        
        const hasRecoveryType = urlParams.get('type') === 'recovery' || hashParams.get('type') === 'recovery';
        const hasAccessToken = hashParams.has('access_token');
        const hasRefreshToken = hashParams.has('refresh_token');
        
        console.log('Verificando token de recuperação:', {
          hasRecoveryType,
          hasAccessToken,
          hasRefreshToken,
          url: window.location.href,
          search: window.location.search,
          hash: window.location.hash
        });

        // Se há indicadores de recuperação de senha, considerar válido
        if (hasRecoveryType || hasAccessToken || hasRefreshToken) {
          console.log('Token de recuperação detectado nos parâmetros');
          setValidToken(true);
          setCheckingToken(false);
          return;
        }

        // Verificar se há uma sessão válida (pode indicar que o usuário veio de um link de recuperação)
        const { data: { session }, error } = await supabase.auth.getSession();
        
        if (error) {
          console.error('Erro ao verificar sessão:', error);
          setError('Link de recuperação inválido ou expirado. Solicite um novo link.');
          setValidToken(false);
        } else if (session) {
          console.log('Sessão válida encontrada, permitindo reset de senha');
          setValidToken(true);
        } else {
          console.log('Nenhuma sessão ou token de recuperação encontrado');
          setError('Link de recuperação inválido ou expirado. Solicite um novo link.');
          setValidToken(false);
        }
        
      } catch (error) {
        console.error('Erro ao verificar token:', error);
        setError('Erro ao verificar link de recuperação. Tente novamente.');
        setValidToken(false);
      } finally {
        setCheckingToken(false);
      }
    };

    checkRecoveryToken();

    // Escutar mudanças de autenticação para capturar recuperação de senha
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      console.log('Auth state change na página de reset:', event, session ? 'com sessão' : 'sem sessão');
      
      if (event === 'PASSWORD_RECOVERY' || (event === 'SIGNED_IN' && session)) {
        console.log('Evento de recuperação detectado, habilitando reset');
        setValidToken(true);
        setCheckingToken(false);
        setError(null);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const handlePasswordReset = async () => {
    try {
      setError(null);
      setIsLoading(true);
      
      if (!password || !confirmPassword) {
        setError('Por favor, preencha todos os campos');
        return;
      }

      if (password.length < 6) {
        setError('A senha deve ter pelo menos 6 caracteres');
        return;
      }

      if (password !== confirmPassword) {
        setError('As senhas não coincidem');
        return;
      }

      console.log('Tentando atualizar senha...');
      const { error } = await supabase.auth.updateUser({
        password: password
      });

      if (error) {
        console.error('Erro ao atualizar senha:', error);
        throw error;
      }

      console.log('Senha atualizada com sucesso');
      setSuccess(true);
      
      // Fazer logout para forçar novo login com nova senha
      setTimeout(async () => {
        await supabase.auth.signOut();
        navigateTo('/login');
      }, 3000);
      
    } catch (error: any) {
      console.error('Erro ao resetar senha:', error);
      setError(error.message || 'Erro ao resetar senha. Tente novamente.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handlePasswordReset();
    }
  };

  // Estado de carregamento inicial
  if (checkingToken) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <div className="text-center space-y-4">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              </div>
              <div>
                <h2 className="text-xl font-semibold text-blue-700">Verificando Link</h2>
                <p className="text-gray-600 mt-2">
                  Validando seu link de recuperação de senha...
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Estado de sucesso
  if (success) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <div className="text-center space-y-4">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                <CheckCircle className="w-8 h-8 text-green-600" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-green-700">Senha Alterada com Sucesso!</h2>
                <p className="text-gray-600 mt-2">
                  Sua senha foi atualizada. Você será redirecionado para a página de login em alguns segundos.
                </p>
              </div>
              <Button 
                onClick={() => navigateTo('/login')}
                className="w-full"
              >
                Ir para Login
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Estado de erro/token inválido
  if (!validToken && error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <div className="text-center space-y-4">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto">
                <AlertCircle className="w-8 h-8 text-red-600" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-red-700">Link Inválido</h2>
                <p className="text-gray-600 mt-2">{error}</p>
              </div>
              <div className="space-y-2">
                <Button 
                  onClick={() => navigateTo('/login')}
                  className="w-full"
                >
                  Voltar ao Login
                </Button>
                <Button 
                  variant="outline"
                  onClick={() => {
                    // Permitir tentar novamente
                    setError(null);
                    window.location.reload();
                  }}
                  className="w-full"
                >
                  Tentar Novamente
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Formulário de reset de senha
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        {/* Header */}
        <div className="text-center">
          <Button 
            variant="ghost" 
            className="mb-4"
            onClick={() => navigateTo('/login')}
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Voltar ao Login
          </Button>
          <div className="flex items-center justify-center gap-3 mb-6">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
              <BookOpen className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-2xl font-bold">Tutor1000</h1>
          </div>
          <p className="text-muted-foreground">Defina sua nova senha</p>
        </div>

        {/* Reset Password Form */}
        <Card>
          <CardHeader>
            <CardTitle>Nova Senha</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {error && (
              <div className="p-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-md">
                {error}
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="password">Nova Senha</Label>
              <Input
                id="password"
                type="password"
                placeholder="Digite sua nova senha"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyPress={handleKeyPress}
                disabled={isLoading}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirmar Nova Senha</Label>
              <Input
                id="confirmPassword"
                type="password"
                placeholder="Confirme sua nova senha"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                onKeyPress={handleKeyPress}
                disabled={isLoading}
              />
            </div>

            <Button 
              onClick={handlePasswordReset}
              className="w-full" 
              disabled={isLoading}
            >
              {isLoading ? 'Atualizando...' : 'Redefinir Senha'}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
} 
