import { useState } from 'react';
import { Button } from '../../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card';
import { Input } from '../../ui/input';
import { Label } from '../../ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../ui/select';
import { Separator } from '../../ui/separator';
import { BookOpen, ArrowLeft } from 'lucide-react';
import { useApp, User, UserProfile } from '../../../contexts/AppContext';

export function LoginPage() {
  const { login, navigateTo } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [profile, setProfile] = useState<UserProfile>('aluno');

  const handleLogin = () => {
    // Simular login com dados mock baseado no perfil
    const mockUsers: Record<UserProfile, User> = {
      aluno: {
        id: '1',
        name: 'João Silva',
        email: 'joao.silva@email.com',
        profile: 'aluno',
        plan: 'Premium'
      },
      professor: {
        id: '2',
        name: 'Maria Santos',
        email: 'maria.santos@escola.com',
        profile: 'professor',
        institution: 'Colégio ABC'
      },
      admin: {
        id: '3',
        name: 'Carlos Admin',
        email: 'admin@enem-redacao.com',
        profile: 'admin'
      },
      public: {
        id: '4',
        name: 'Usuário Público',
        email: 'publico@email.com',
        profile: 'public'
      }
    };

    login(mockUsers[profile]);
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
            <h1 className="text-2xl font-bold">ENEM Redação IA</h1>
          </div>
          <p className="text-muted-foreground">Entre em sua conta para continuar</p>
        </div>

        {/* Login Form */}
        <Card>
          <CardHeader>
            <CardTitle>Fazer Login</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">E-mail</Label>
              <Input
                id="email"
                type="email"
                placeholder="seu@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Senha</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="profile">Perfil</Label>
              <Select value={profile} onValueChange={(value) => setProfile(value as UserProfile)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="aluno">Aluno</SelectItem>
                  <SelectItem value="professor">Professor</SelectItem>
                  <SelectItem value="admin">Administrador</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button className="w-full" onClick={handleLogin}>
              Entrar
            </Button>

            <div className="text-center">
              <Button variant="link" className="text-sm">
                Esqueceu sua senha?
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Demo Access */}
        <Card className="bg-muted/50">
          <CardHeader>
            <CardTitle className="text-center">Acesso Demo</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground text-center mb-4">
              Clique em um perfil para acessar a demonstração:
            </p>
            
            {demoUsers.map((user, index) => (
              <Button
                key={index}
                variant="outline"
                className="w-full justify-start h-auto p-3"
                onClick={() => {
                  setProfile(user.profile as UserProfile);
                  login({
                    id: String(index + 1),
                    name: user.name.split(' (')[0],
                    email: user.email,
                    profile: user.profile as UserProfile,
                    ...(user.profile === 'aluno' && { plan: 'Premium' as const }),
                    ...(user.profile === 'professor' && { institution: 'Colégio Demo' })
                  });
                }}
              >
                <div className="text-left">
                  <p className="font-medium text-sm">{user.name}</p>
                  <p className="text-xs text-muted-foreground">{user.email}</p>
                </div>
              </Button>
            ))}
          </CardContent>
        </Card>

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