import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card';
import { Button } from '../../ui/button';
import { Input } from '../../ui/input';
import { Label } from '../../ui/label';
import { Textarea } from '../../ui/textarea';
import { Switch } from '../../ui/switch';
import { Badge } from '../../ui/badge';
import { Avatar, AvatarFallback } from '../../ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../ui/select';
import { Separator } from '../../ui/separator';
import { Alert, AlertDescription } from '../../ui/alert';
import { 
  User, 
  Mail, 
  Phone, 
  Calendar, 
  MapPin, 
  GraduationCap,
  Target,
  Bell,
  Shield,
  Palette,
  Globe,
  Camera,
  Save,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  Activity,
  Clock,
  Trophy,
  Flame,
  Loader2
} from 'lucide-react';
import { useApp } from '../../../contexts/AppContext';
import { supabase } from '../../../services/supabase';

interface UserProfile {
  id: string;
  nome_completo: string;
  email: string;
  phone?: string;
  dataNascimento?: string;
  escola?: string;
  serie?: string;
  cidade?: string;
  metaEnem?: number;
  biografia?: string;
  created_at: string;
  configuracoes: {
    notificacoes: {
      correcaoCompleta: boolean;
      novasAtividades: boolean;
      lembretesDiarios: boolean;
      resumoSemanal: boolean;
      marketing: boolean;
    };
    privacidade: {
      perfilPublico: boolean;
      mostrarProgresso: boolean;
      permitirConexoes: boolean;
    };
    tema: 'light' | 'dark' | 'auto';
  };
  estatisticas: {
    totalRedacoes: number;
    sequenciaAtual: number;
    medalhas: number;
    pontuacaoTotal: number;
  };
}

export function Perfil() {
  const { user, theme, toggleTheme } = useApp();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showSuccessAlert, setShowSuccessAlert] = useState(false);
  const [senhaAtual, setSenhaAtual] = useState('');
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);

  useEffect(() => {
    if (user) {
      fetchUserProfile();
    }
  }, [user]);

  const fetchUserProfile = async () => {
    try {
      setIsLoading(true);
      setError(null);

      // Buscar dados do usuário
      const { data: userData, error: userError } = await supabase
        .from('users')
        .select('*')
        .eq('id', user?.id)
        .single();

      if (userError) throw userError;

      // Buscar estatísticas de redações
      const { data: essaysData, error: essaysError } = await supabase
        .from('essays')
        .select('id, status, nota_geral')
        .eq('user_id', user?.id);

      if (essaysError) throw essaysError;

      // Calcular estatísticas
      const totalRedacoes = essaysData?.length || 0;
      const redacoesCorrigidas = essaysData?.filter(essay => essay.status === 'corrigida') || [];
      const sequenciaAtual = calculateStreak(essaysData || []);
      const pontuacaoTotal = redacoesCorrigidas.reduce((acc, essay) => acc + (essay.nota_geral || 0), 0);

      // Construir perfil
      const userProfile: UserProfile = {
        id: userData.id,
        nome_completo: userData.nome_completo || '',
        email: userData.email || '',
        phone: userData.phone || '',
        dataNascimento: userData.raw_user_meta_data?.dataNascimento || '',
        escola: userData.raw_user_meta_data?.escola || '',
        serie: userData.raw_user_meta_data?.serie || '',
        cidade: userData.raw_user_meta_data?.cidade || '',
        metaEnem: userData.raw_user_meta_data?.metaEnem || 750,
        biografia: userData.raw_user_meta_data?.biografia || '',
        created_at: userData.created_at,
        configuracoes: {
          notificacoes: {
            correcaoCompleta: userData.raw_user_meta_data?.notificacoes?.correcaoCompleta ?? true,
            novasAtividades: userData.raw_user_meta_data?.notificacoes?.novasAtividades ?? true,
            lembretesDiarios: userData.raw_user_meta_data?.notificacoes?.lembretesDiarios ?? false,
            resumoSemanal: userData.raw_user_meta_data?.notificacoes?.resumoSemanal ?? true,
            marketing: userData.raw_user_meta_data?.notificacoes?.marketing ?? false,
          },
          privacidade: {
            perfilPublico: userData.raw_user_meta_data?.privacidade?.perfilPublico ?? false,
            mostrarProgresso: userData.raw_user_meta_data?.privacidade?.mostrarProgresso ?? true,
            permitirConexoes: userData.raw_user_meta_data?.privacidade?.permitirConexoes ?? true,
          },
          tema: userData.raw_user_meta_data?.tema || 'auto',
        },
        estatisticas: {
          totalRedacoes,
          sequenciaAtual,
          medalhas: userData.raw_user_meta_data?.medalhas || 0,
          pontuacaoTotal,
        },
      };

      setProfile(userProfile);
    } catch (err) {
      console.error('Erro ao carregar perfil:', err);
      setError('Erro ao carregar dados do perfil. Tente novamente.');
    } finally {
      setIsLoading(false);
    }
  };

  const calculateStreak = (essays: any[]) => {
    // Lógica simplificada para calcular sequência
    const sortedEssays = essays
      .filter(essay => essay.status === 'corrigida')
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    
    return Math.min(sortedEssays.length, 7); // Máximo de 7 dias
  };

  const handleSalvarPerfil = async () => {
    if (!profile) return;

    try {
      setIsSaving(true);
      setError(null);

      // Atualizar dados do usuário
      const { error: updateError } = await supabase
        .from('users')
        .update({
          nome_completo: profile.nome_completo,
          phone: profile.phone,
          raw_user_meta_data: {
            dataNascimento: profile.dataNascimento,
            escola: profile.escola,
            serie: profile.serie,
            cidade: profile.cidade,
            metaEnem: profile.metaEnem,
            biografia: profile.biografia,
            notificacoes: profile.configuracoes.notificacoes,
            privacidade: profile.configuracoes.privacidade,
            tema: profile.configuracoes.tema,
            medalhas: profile.estatisticas.medalhas,
          },
        })
        .eq('id', user?.id);

      if (updateError) throw updateError;

      setIsEditing(false);
      setShowSuccessAlert(true);
      setTimeout(() => setShowSuccessAlert(false), 3000);

    } catch (err) {
      console.error('Erro ao salvar perfil:', err);
      setError('Erro ao salvar alterações. Tente novamente.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleAlterarSenha = async () => {
    if (novaSenha !== confirmarSenha) {
      setError('As senhas não coincidem');
      return;
    }

    try {
      setIsSaving(true);
      setError(null);

      const { error } = await supabase.auth.updateUser({
        password: novaSenha
      });

      if (error) throw error;

      setSenhaAtual('');
      setNovaSenha('');
      setConfirmarSenha('');
      setShowSuccessAlert(true);
      setTimeout(() => setShowSuccessAlert(false), 3000);

    } catch (err) {
      console.error('Erro ao alterar senha:', err);
      setError('Erro ao alterar senha. Tente novamente.');
    } finally {
      setIsSaving(false);
    }
  };

  const updateNotificacao = (key: keyof UserProfile['configuracoes']['notificacoes'], value: boolean) => {
    if (!profile) return;
    setProfile(prev => ({
      ...prev!,
      configuracoes: {
        ...prev!.configuracoes,
        notificacoes: {
          ...prev!.configuracoes.notificacoes,
          [key]: value
        }
      }
    }));
  };

  const updatePrivacidade = (key: keyof UserProfile['configuracoes']['privacidade'], value: boolean) => {
    if (!profile) return;
    setProfile(prev => ({
      ...prev!,
      configuracoes: {
        ...prev!.configuracoes,
        privacidade: {
          ...prev!.configuracoes.privacidade,
          [key]: value
        }
      }
    }));
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Carregando perfil...</p>
        </div>
      </div>
    );
  }

  if (error && !profile) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Card className="w-full max-w-md">
          <CardContent className="p-6 text-center">
            <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">Erro ao carregar perfil</h3>
            <p className="text-muted-foreground mb-4">{error}</p>
            <Button onClick={fetchUserProfile}>
              Tentar Novamente
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!profile) return null;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-gradient-to-br from-blue-500 to-purple-500 shadow-lg">
              <User className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Meu Perfil
            </h1>
          </div>
          <p className="text-muted-foreground">
            Gerencie suas informações pessoais e configurações
          </p>
        </div>

        {showSuccessAlert && (
          <Alert className="max-w-md bg-green-50 border-green-200 dark:bg-green-950 dark:border-green-800">
            <CheckCircle2 className="w-4 h-4 text-green-600" />
            <AlertDescription className="text-green-800 dark:text-green-200">
              Alterações salvas com sucesso!
            </AlertDescription>
          </Alert>
        )}

        {error && (
          <Alert className="max-w-md bg-red-50 border-red-200 dark:bg-red-950 dark:border-red-800">
            <AlertCircle className="w-4 h-4 text-red-600" />
            <AlertDescription className="text-red-800 dark:text-red-200">
              {error}
            </AlertDescription>
          </Alert>
        )}
      </div>

      {/* Profile Summary */}
      <Card className="border-0 shadow-lg bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-950 dark:to-purple-950">
        <CardContent className="p-8">
          <div className="flex flex-col md:flex-row items-center gap-6">
            <div className="relative">
              <Avatar className="w-24 h-24 ring-4 ring-white shadow-lg">
                <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-500 text-white text-2xl">
                  {profile.nome_completo.split(' ').map(n => n[0]).join('')}
                </AvatarFallback>
              </Avatar>
              <Button 
                className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full shadow-lg"
                disabled
              >
                <Camera className="w-4 h-4" />
              </Button>
            </div>
            <div className="flex-1 text-center md:text-left">
              <h2 className="text-2xl font-bold mb-2">{profile.nome_completo}</h2>
              <p className="text-muted-foreground mb-4">{profile.email}</p>
              <div className="flex flex-wrap justify-center md:justify-start gap-3">
                {profile.escola && (
                  <Badge className="bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300">
                    {profile.escola}
                  </Badge>
                )}
                {profile.serie && (
                  <Badge className="bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300">
                    {profile.serie}
                  </Badge>
                )}
                <Badge className="bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300">
                  Meta: {profile.metaEnem} pontos
                </Badge>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4 text-center">
              <div>
                <div className="text-2xl font-bold text-blue-600">{profile.estatisticas.totalRedacoes}</div>
                <div className="text-sm text-muted-foreground">Redações</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-green-600">{profile.estatisticas.sequenciaAtual}</div>
                <div className="text-sm text-muted-foreground">Sequência</div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="pessoais" className="space-y-6">
        <TabsList className="bg-muted/50">
          <TabsTrigger value="pessoais">Informações Pessoais</TabsTrigger>
          <TabsTrigger value="configuracoes">Configurações</TabsTrigger>
          <TabsTrigger value="seguranca">Segurança</TabsTrigger>
          <TabsTrigger value="atividade">Atividade</TabsTrigger>
        </TabsList>

        <TabsContent value="pessoais" className="space-y-6">
          <Card className="border-0 shadow-lg">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <User className="w-5 h-5 text-blue-500" />
                  Dados Pessoais
                </CardTitle>
                <Button
                  onClick={() => isEditing ? handleSalvarPerfil() : setIsEditing(true)}
                  disabled={isSaving}
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Salvando...
                    </>
                  ) : isEditing ? (
                    <>
                      <Save className="w-4 h-4 mr-2" />
                      Salvar
                    </>
                  ) : (
                    'Editar'
                  )}
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="nome">Nome Completo</Label>
                  <Input
                    id="nome"
                    value={profile.nome_completo}
                    onChange={(e) => setProfile(prev => ({ ...prev!, nome_completo: e.target.value }))}
                    disabled={!isEditing}
                    className={!isEditing ? 'bg-muted' : ''}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">E-mail</Label>
                  <Input
                    id="email"
                    type="email"
                    value={profile.email}
                    disabled
                    className="bg-muted"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="telefone">Telefone</Label>
                  <Input
                    id="telefone"
                    value={profile.phone || ''}
                    onChange={(e) => setProfile(prev => ({ ...prev!, phone: e.target.value }))}
                    disabled={!isEditing}
                    className={!isEditing ? 'bg-muted' : ''}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="nascimento">Data de Nascimento</Label>
                  <Input
                    id="nascimento"
                    type="date"
                    value={profile.dataNascimento || ''}
                    onChange={(e) => setProfile(prev => ({ ...prev!, dataNascimento: e.target.value }))}
                    disabled={!isEditing}
                    className={!isEditing ? 'bg-muted' : ''}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="escola">Escola</Label>
                  <Input
                    id="escola"
                    value={profile.escola || ''}
                    onChange={(e) => setProfile(prev => ({ ...prev!, escola: e.target.value }))}
                    disabled={!isEditing}
                    className={!isEditing ? 'bg-muted' : ''}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="serie">Série</Label>
                  <Select 
                    value={profile.serie || ''} 
                    onValueChange={(value) => setProfile(prev => ({ ...prev!, serie: value }))}
                    disabled={!isEditing}
                  >
                    <SelectTrigger className={!isEditing ? 'bg-muted' : ''}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1º Ano">1º Ano</SelectItem>
                      <SelectItem value="2º Ano">2º Ano</SelectItem>
                      <SelectItem value="3º Ano">3º Ano</SelectItem>
                      <SelectItem value="Pré-vestibular">Pré-vestibular</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="cidade">Cidade</Label>
                  <Input
                    id="cidade"
                    value={profile.cidade || ''}
                    onChange={(e) => setProfile(prev => ({ ...prev!, cidade: e.target.value }))}
                    disabled={!isEditing}
                    className={!isEditing ? 'bg-muted' : ''}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="meta">Meta ENEM</Label>
                  <Input
                    id="meta"
                    type="number"
                    value={profile.metaEnem || ''}
                    onChange={(e) => setProfile(prev => ({ ...prev!, metaEnem: Number(e.target.value) }))}
                    disabled={!isEditing}
                    className={!isEditing ? 'bg-muted' : ''}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="biografia">Biografia</Label>
                <Textarea
                  id="biografia"
                  value={profile.biografia || ''}
                  onChange={(e) => setProfile(prev => ({ ...prev!, biografia: e.target.value }))}
                  disabled={!isEditing}
                  className={!isEditing ? 'bg-muted' : ''}
                  rows={3}
                />
              </div>

              {isEditing && (
                <div className="flex gap-3">
                  <Button onClick={handleSalvarPerfil} className="flex-1" disabled={isSaving}>
                    {isSaving ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Salvando...
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4 mr-2" />
                        Salvar Alterações
                      </>
                    )}
                  </Button>
                  <Button 
                    onClick={() => setIsEditing(false)}
                    className="flex-1"
                    disabled={isSaving}
                  >
                    Cancelar
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="configuracoes" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Notificações */}
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Bell className="w-5 h-5 text-orange-500" />
                  Notificações
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Correção Completa</p>
                    <p className="text-sm text-muted-foreground">Quando sua redação for corrigida</p>
                  </div>
                  <Switch
                    checked={profile.configuracoes.notificacoes.correcaoCompleta}
                    onCheckedChange={(checked) => updateNotificacao('correcaoCompleta', checked)}
                  />
                </div>

                <Separator />

                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Novas Atividades</p>
                    <p className="text-sm text-muted-foreground">Atividades adicionadas ao seu plano</p>
                  </div>
                  <Switch
                    checked={profile.configuracoes.notificacoes.novasAtividades}
                    onCheckedChange={(checked) => updateNotificacao('novasAtividades', checked)}
                  />
                </div>

                <Separator />

                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Lembretes Diários</p>
                    <p className="text-sm text-muted-foreground">Lembrete para estudar todos os dias</p>
                  </div>
                  <Switch
                    checked={profile.configuracoes.notificacoes.lembretesDiarios}
                    onCheckedChange={(checked) => updateNotificacao('lembretesDiarios', checked)}
                  />
                </div>

                <Separator />

                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Resumo Semanal</p>
                    <p className="text-sm text-muted-foreground">Relatório do seu progresso</p>
                  </div>
                  <Switch
                    checked={profile.configuracoes.notificacoes.resumoSemanal}
                    onCheckedChange={(checked) => updateNotificacao('resumoSemanal', checked)}
                  />
                </div>

                <Separator />

                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">E-mails de Marketing</p>
                    <p className="text-sm text-muted-foreground">Novidades e promoções</p>
                  </div>
                  <Switch
                    checked={profile.configuracoes.notificacoes.marketing}
                    onCheckedChange={(checked) => updateNotificacao('marketing', checked)}
                  />
                </div>

                <div className="pt-4">
                  <Button onClick={handleSalvarPerfil} className="w-full" disabled={isSaving}>
                    {isSaving ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Salvando...
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4 mr-2" />
                        Salvar Configurações
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Privacidade */}
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="w-5 h-5 text-green-500" />
                  Privacidade
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Perfil Público</p>
                    <p className="text-sm text-muted-foreground">Permitir que outros vejam seu perfil</p>
                  </div>
                  <Switch
                    checked={profile.configuracoes.privacidade.perfilPublico}
                    onCheckedChange={(checked) => updatePrivacidade('perfilPublico', checked)}
                  />
                </div>

                <Separator />

                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Mostrar Progresso</p>
                    <p className="text-sm text-muted-foreground">Exibir estatísticas no perfil</p>
                  </div>
                  <Switch
                    checked={profile.configuracoes.privacidade.mostrarProgresso}
                    onCheckedChange={(checked) => updatePrivacidade('mostrarProgresso', checked)}
                  />
                </div>

                <Separator />

                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Permitir Conexões</p>
                    <p className="text-sm text-muted-foreground">Outros estudantes podem se conectar</p>
                  </div>
                  <Switch
                    checked={profile.configuracoes.privacidade.permitirConexoes}
                    onCheckedChange={(checked) => updatePrivacidade('permitirConexoes', checked)}
                  />
                </div>

                <div className="pt-4">
                  <Button onClick={handleSalvarPerfil} className="w-full" disabled={isSaving}>
                    {isSaving ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Salvando...
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4 mr-2" />
                        Salvar Configurações
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="seguranca" className="space-y-6">
          <Card className="border-0 shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-red-500" />
                Alterar Senha
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="senha-atual">Senha Atual</Label>
                <div className="relative">
                  <Input
                    id="senha-atual"
                    type={mostrarSenha ? 'text' : 'password'}
                    value={senhaAtual}
                    onChange={(e) => setSenhaAtual(e.target.value)}
                    placeholder="Digite sua senha atual"
                  />
                  <Button
                    type="button"
                    className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8"
                    onClick={() => setMostrarSenha(!mostrarSenha)}
                  >
                    {mostrarSenha ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="nova-senha">Nova Senha</Label>
                <Input
                  id="nova-senha"
                  type={mostrarSenha ? 'text' : 'password'}
                  value={novaSenha}
                  onChange={(e) => setNovaSenha(e.target.value)}
                  placeholder="Digite a nova senha"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmar-senha">Confirmar Nova Senha</Label>
                <Input
                  id="confirmar-senha"
                  type={mostrarSenha ? 'text' : 'password'}
                  value={confirmarSenha}
                  onChange={(e) => setConfirmarSenha(e.target.value)}
                  placeholder="Confirme a nova senha"
                />
              </div>

              <Button 
                onClick={handleAlterarSenha}
                className="w-full"
                disabled={!senhaAtual || !novaSenha || !confirmarSenha || isSaving}
              >
                {isSaving ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Alterando...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 mr-2" />
                    Alterar Senha
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="atividade" className="space-y-6">
          <Card className="border-0 shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="w-5 h-5 text-blue-500" />
                Atividade da Conta
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 bg-blue-50 dark:bg-blue-950 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <Calendar className="w-4 h-4 text-blue-600" />
                    <p className="font-medium">Conta Criada</p>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {new Date(profile.created_at).toLocaleDateString('pt-BR')}
                  </p>
                </div>

                <div className="p-4 bg-green-50 dark:bg-green-950 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <Trophy className="w-4 h-4 text-green-600" />
                    <p className="font-medium">Total de Pontos</p>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {profile.estatisticas.pontuacaoTotal} pontos
                  </p>
                </div>

                <div className="p-4 bg-purple-50 dark:bg-purple-950 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <Flame className="w-4 h-4 text-purple-600" />
                    <p className="font-medium">Sequência Atual</p>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {profile.estatisticas.sequenciaAtual} dias
                  </p>
                </div>

                <div className="p-4 bg-orange-50 dark:bg-orange-950 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <Clock className="w-4 h-4 text-orange-600" />
                    <p className="font-medium">Último Acesso</p>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Agora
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
