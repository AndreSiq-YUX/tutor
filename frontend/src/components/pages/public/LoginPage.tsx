import React, { useState } from 'react';
import { Button } from '../../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card';
import { Input } from '../../ui/input';
import { Label } from '../../ui/label';
import { BookOpen, ArrowLeft, AlertCircle } from 'lucide-react';
import { useApp, UserProfile } from '../../../contexts/AppContext';

export function LoginPage() {
  const { login, navigateTo } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [profile, setProfile] = useState<UserProfile>('aluno');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isResetMode, setIsResetMode] = useState(false);
  const [resetMessage, setResetMessage] = useState<string | null>(null);

  const handleLogin = async () => {
    try {
      setError(null);
      setIsLoading(true);
      
      if (!email || !password) {
        setError('Por favor, preencha todos os campos');
        return;
      }

      await login(email, password);
    } catch (error: any) {
      console.error('Erro no login:', error);
      setError(error.message || 'Erro ao fazer login. Verifique suas credenciais.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      if (isResetMode) {
        handlePasswordReset();
      } else {
        handleLogin();
      }
    }
  };

  const handlePasswordReset = async () => {
    try {
      setError(null);
      setResetMessage(null);
      setIsLoading(true);
      
      if (!email) {
        setError('Por favor, digite seu e-mail');
        return;
      }

      // Adicionar a importação do supabase se necessário
      const { supabase } = await import('../../../services/supabase');
      
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });

      if (error) {
        throw error;
      }

      setResetMessage(`Um link de recuperação foi enviado para ${email}. Verifique sua caixa de entrada.`);
      
    } catch (error: any) {
      console.error('Erro ao enviar recuperação:', error);
      setError(error.message || 'Erro ao enviar e-mail de recuperação. Tente novamente.');
    } finally {
      setIsLoading(false);
    }
  };

  const demoUsers = [
    { profile: 'aluno', name: 'João Silva (Aluno Premium)', email: 'joao@email.com' },
    { profile: 'professor', name: 'Maria Santos (Professora)', email: 'maria@escola.com' },
    { profile: 'admin', name: 'Carlos Admin (Administrador)', email: 'admin@enem.com' }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        {/* Header */}
        <div className="text-center">
          <Button 
            variant="ghost" 
            className="mb-4"
            onClick={() => navigateTo('/')}
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Voltar
          </Button>
          <div className="flex items-center justify-center gap-3 mb-6">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
              <BookOpen className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-2xl font-bold">Tutor1000</h1>
          </div>
          <p className="text-muted-foreground">Entre em sua conta para continuar</p>
        </div>

        {/* Login Form */}
        <Card>
          <CardHeader>
            <CardTitle>{isResetMode ? 'Recuperar Senha' : 'Fazer Login'}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {error && (
              <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700">
                <AlertCircle className="w-4 h-4" />
                <span className="text-sm">{error}</span>
              </div>
            )}

            {resetMessage && (
              <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg text-green-700">
                <AlertCircle className="w-4 h-4" />
                <span className="text-sm">{resetMessage}</span>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="email">E-mail</Label>
              <Input
                id="email"
                type="email"
                placeholder="seu@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onKeyPress={handleKeyPress}
                disabled={isLoading}
              />
            </div>

            {!isResetMode && (
              <div className="space-y-2">
                <Label htmlFor="password">Senha</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyPress={handleKeyPress}
                  disabled={isLoading}
                />
              </div>
            )}

            {isResetMode ? (
              <div className="space-y-3">
                <Button 
                  className="w-full" 
                  onClick={handlePasswordReset}
                  disabled={isLoading}
                >
                  {isLoading ? 'Enviando...' : 'Enviar Link de Recuperação'}
                </Button>
                <Button 
                  variant="outline" 
                  className="w-full"
                  onClick={() => {
                    setIsResetMode(false);
                    setError(null);
                    setResetMessage(null);
                  }}
                  disabled={isLoading}
                >
                  Voltar ao Login
                </Button>
              </div>
            ) : (
              <>
                <Button 
                  className="w-full" 
                  onClick={handleLogin}
                  disabled={isLoading}
                >
                  {isLoading ? 'Entrando...' : 'Entrar'}
                </Button>

                <div className="text-center">
                  <Button 
                    variant="link" 
                    className="text-sm"
                    onClick={() => {
                      setIsResetMode(true);
                      setError(null);
                      setPassword('');
                    }}
                  >
                    Esqueceu sua senha?
                  </Button>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Login Demo Removido - Sistema de autenticação real ativo */}

        {/* Cadastro */}
        <div className="text-center">
          <p className="text-sm text-muted-foreground">
            Não tem uma conta?{' '}
            <Button 
              variant="link" 
              className="p-0 h-auto"
              onClick={() => navigateTo('/cadastro')}
            >
              Cadastre-se aqui
            </Button>
          </p>
        </div>
      </div>
    </div>
  );
}
