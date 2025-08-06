import { useState } from 'react';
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
import { mockPerfilUsuario, PerfilUsuario } from '../../../data/mockData';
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
  Flame
} from 'lucide-react';
import { useApp } from '../../../contexts/AppContext';

export function Perfil() {
  const { theme, toggleTheme } = useApp();
  const [perfil, setPerfil] = useState<PerfilUsuario>(mockPerfilUsuario);
  const [isEditing, setIsEditing] = useState(false);
  const [senhaAtual, setSenhaAtual] = useState('');
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [showSuccessAlert, setShowSuccessAlert] = useState(false);

  const handleSalvarPerfil = () => {
    setIsEditing(false);
    setShowSuccessAlert(true);
    setTimeout(() => setShowSuccessAlert(false), 3000);
  };

  const handleAlterarSenha = () => {
    if (novaSenha !== confirmarSenha) {
      alert('As senhas não coincidem');
      return;
    }
    // Lógica para alterar senha
    setSenhaAtual('');
    setNovaSenha('');
    setConfirmarSenha('');
    setShowSuccessAlert(true);
    setTimeout(() => setShowSuccessAlert(false), 3000);
  };

  const updateNotificacao = (key: keyof typeof perfil.configuracoes.notificacoes, value: boolean) => {
    setPerfil(prev => ({
      ...prev,
      configuracoes: {
        ...prev.configuracoes,
        notificacoes: {
          ...prev.configuracoes.notificacoes,
          [key]: value
        }
      }
    }));
  };

  const updatePrivacidade = (key: keyof typeof perfil.configuracoes.privacidade, value: boolean) => {
    setPerfil(prev => ({
      ...prev,
      configuracoes: {
        ...prev.configuracoes,
        privacidade: {
          ...prev.configuracoes.privacidade,
          [key]: value
        }
      }
    }));
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-gradient-to-br from-blue-500 to-purple-500 shadow-lg">
              <User className="w-6 h-6 text-white" />
            </div>
            <h1 className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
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
      </div>

      {/* Profile Summary */}
      <Card className="border-0 shadow-lg bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-950 dark:to-purple-950">
        <CardContent className="p-8">
          <div className="flex flex-col md:flex-row items-center gap-6">
            <div className="relative">
              <Avatar className="w-24 h-24 ring-4 ring-white shadow-lg">
                <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-500 text-white text-2xl">
                  {perfil.nome.split(' ').map(n => n[0]).join('')}
                </AvatarFallback>
              </Avatar>
              <Button 
                size="icon" 
                className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full shadow-lg"
              >
                <Camera className="w-4 h-4" />
              </Button>
            </div>
            <div className="flex-1 text-center md:text-left">
              <h2 className="text-2xl font-bold mb-2">{perfil.nome}</h2>
              <p className="text-muted-foreground mb-4">{perfil.email}</p>
              <div className="flex flex-wrap justify-center md:justify-start gap-3">
                <Badge className="bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300">
                  {perfil.escola}
                </Badge>
                <Badge className="bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300">
                  {perfil.serie}
                </Badge>
                <Badge className="bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300">
                  Meta: {perfil.metaEnem} pontos
                </Badge>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4 text-center">
              <div>
                <div className="text-2xl font-bold text-blue-600">{perfil.estatisticas.totalRedacoes}</div>
                <div className="text-sm text-muted-foreground">Redações</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-green-600">{perfil.estatisticas.sequenciaAtual}</div>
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
                  variant={isEditing ? "default" : "outline"}
                  onClick={() => setIsEditing(!isEditing)}
                >
                  {isEditing ? (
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
                    value={perfil.nome}
                    onChange={(e) => setPerfil(prev => ({ ...prev, nome: e.target.value }))}
                    disabled={!isEditing}
                    className={!isEditing ? 'bg-muted' : ''}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">E-mail</Label>
                  <Input
                    id="email"
                    type="email"
                    value={perfil.email}
                    onChange={(e) => setPerfil(prev => ({ ...prev, email: e.target.value }))}
                    disabled={!isEditing}
                    className={!isEditing ? 'bg-muted' : ''}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="telefone">Telefone</Label>
                  <Input
                    id="telefone"
                    value={perfil.telefone}
                    onChange={(e) => setPerfil(prev => ({ ...prev, telefone: e.target.value }))}
                    disabled={!isEditing}
                    className={!isEditing ? 'bg-muted' : ''}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="nascimento">Data de Nascimento</Label>
                  <Input
                    id="nascimento"
                    type="date"
                    value={perfil.dataNascimento}
                    onChange={(e) => setPerfil(prev => ({ ...prev, dataNascimento: e.target.value }))}
                    disabled={!isEditing}
                    className={!isEditing ? 'bg-muted' : ''}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="escola">Escola</Label>
                  <Input
                    id="escola"
                    value={perfil.escola}
                    onChange={(e) => setPerfil(prev => ({ ...prev, escola: e.target.value }))}
                    disabled={!isEditing}
                    className={!isEditing ? 'bg-muted' : ''}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="serie">Série</Label>
                  <Select 
                    value={perfil.serie} 
                    onValueChange={(value) => setPerfil(prev => ({ ...prev, serie: value }))}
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
                    value={perfil.cidade}
                    onChange={(e) => setPerfil(prev => ({ ...prev, cidade: e.target.value }))}
                    disabled={!isEditing}
                    className={!isEditing ? 'bg-muted' : ''}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="meta">Meta ENEM</Label>
                  <Input
                    id="meta"
                    type="number"
                    value={perfil.metaEnem}
                    onChange={(e) => setPerfil(prev => ({ ...prev, metaEnem: Number(e.target.value) }))}
                    disabled={!isEditing}
                    className={!isEditing ? 'bg-muted' : ''}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="biografia">Biografia</Label>
                <Textarea
                  id="biografia"
                  value={perfil.biografia}
                  onChange={(e) => setPerfil(prev => ({ ...prev, biografia: e.target.value }))}
                  disabled={!isEditing}
                  className={!isEditing ? 'bg-muted' : ''}
                  rows={3}
                />
              </div>

              {isEditing && (
                <div className="flex gap-3">
                  <Button onClick={handleSalvarPerfil} className="flex-1">
                    <Save className="w-4 h-4 mr-2" />
                    Salvar Alterações
                  </Button>
                  <Button 
                    variant="outline" 
                    onClick={() => setIsEditing(false)}
                    className="flex-1"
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
                    checked={perfil.configuracoes.notificacoes.correcaoCompleta}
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
                    checked={perfil.configuracoes.notificacoes.novasAtividades}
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
                    checked={perfil.configuracoes.notificacoes.lembretesDiarios}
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
                    checked={perfil.configuracoes.notificacoes.resumoSemanal}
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
                    checked={perfil.configuracoes.notificacoes.marketing}
                    onCheckedChange={(checked) => updateNotificacao('marketing', checked)}
                  />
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
                    <p className="text-sm text-muted-foreground">Outros usuários podem ver seu perfil</p>
                  </div>
                  <Switch
                    checked={perfil.configuracoes.privacidade.perfilPublico}
                    onCheckedChange={(checked) => updatePrivacidade('perfilPublico', checked)}
                  />
                </div>

                <Separator />

                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Mostrar Progresso</p>
                    <p className="text-sm text-muted-foreground">Exibir seu progresso nos rankings</p>
                  </div>
                  <Switch
                    checked={perfil.configuracoes.privacidade.mostrarProgresso}
                    onCheckedChange={(checked) => updatePrivacidade('mostrarProgresso', checked)}
                  />
                </div>

                <Separator />

                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Mostrar Ranking</p>
                    <p className="text-sm text-muted-foreground">Aparecer nos rankings públicos</p>
                  </div>
                  <Switch
                    checked={perfil.configuracoes.privacidade.mostrarRanking}
                    onCheckedChange={(checked) => updatePrivacidade('mostrarRanking', checked)}
                  />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Preferências do Sistema */}
          <Card className="border-0 shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Palette className="w-5 h-5 text-purple-500" />
                Preferências do Sistema
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label>Tema</Label>
                  <div className="flex items-center gap-4">
                    <Button
                      variant={theme === 'light' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => theme !== 'light' && toggleTheme()}
                    >
                      Claro
                    </Button>
                    <Button
                      variant={theme === 'dark' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => theme !== 'dark' && toggleTheme()}
                    >
                      Escuro
                    </Button>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Idioma</Label>
                  <Select value={perfil.configuracoes.idioma}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pt-BR">Português (Brasil)</SelectItem>
                      <SelectItem value="en-US">English (US)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>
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
                <Label htmlFor="senhaAtual">Senha Atual</Label>
                <div className="relative">
                  <Input
                    id="senhaAtual"
                    type={mostrarSenha ? 'text' : 'password'}
                    value={senhaAtual}
                    onChange={(e) => setSenhaAtual(e.target.value)}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-2 top-1/2 -translate-y-1/2"
                    onClick={() => setMostrarSenha(!mostrarSenha)}
                  >
                    {mostrarSenha ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="novaSenha">Nova Senha</Label>
                <Input
                  id="novaSenha"
                  type={mostrarSenha ? 'text' : 'password'}
                  value={novaSenha}
                  onChange={(e) => setNovaSenha(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmarSenha">Confirmar Nova Senha</Label>
                <Input
                  id="confirmarSenha"
                  type={mostrarSenha ? 'text' : 'password'}
                  value={confirmarSenha}
                  onChange={(e) => setConfirmarSenha(e.target.value)}
                />
              </div>

              <Alert>
                <AlertCircle className="w-4 h-4" />
                <AlertDescription>
                  Sua senha deve ter pelo menos 8 caracteres, incluindo uma letra maiúscula, uma minúscula e um número.
                </AlertDescription>
              </Alert>

              <Button 
                onClick={handleAlterarSenha}
                disabled={!senhaAtual || !novaSenha || !confirmarSenha}
                className="w-full md:w-auto"
              >
                Alterar Senha
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="atividade" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card className="border-0 shadow-lg bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-950 dark:to-blue-900">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="p-3 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 shadow-lg">
                    <Activity className="w-5 h-5 text-white" />
                  </div>
                </div>
                <div>
                  <h3 className="text-2xl font-bold mb-1">{perfil.estatisticas.diasAtivos}</h3>
                  <p className="text-sm text-muted-foreground">Dias Ativos</p>
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-lg bg-gradient-to-br from-green-50 to-green-100 dark:from-green-950 dark:to-green-900">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="p-3 rounded-xl bg-gradient-to-br from-green-500 to-green-600 shadow-lg">
                    <Clock className="w-5 h-5 text-white" />
                  </div>
                </div>
                <div>
                  <h3 className="text-2xl font-bold mb-1">
                    {Math.floor((Date.now() - new Date(perfil.estatisticas.dataInscricao).getTime()) / (1000 * 60 * 60 * 24))}
                  </h3>
                  <p className="text-sm text-muted-foreground">Dias na Plataforma</p>
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-lg bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-950 dark:to-orange-900">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="p-3 rounded-xl bg-gradient-to-br from-orange-500 to-orange-600 shadow-lg">
                    <Flame className="w-5 h-5 text-white" />
                  </div>
                </div>
                <div>
                  <h3 className="text-2xl font-bold mb-1">{perfil.estatisticas.maiorSequencia}</h3>
                  <p className="text-sm text-muted-foreground">Maior Sequência</p>
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-lg bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-950 dark:to-purple-900">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="p-3 rounded-xl bg-gradient-to-br from-purple-500 to-purple-600 shadow-lg">
                    <Trophy className="w-5 h-5 text-white" />
                  </div>
                </div>
                <div>
                  <h3 className="text-2xl font-bold mb-1">{perfil.estatisticas.totalRedacoes}</h3>
                  <p className="text-sm text-muted-foreground">Total de Redações</p>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="border-0 shadow-lg">
            <CardHeader>
              <CardTitle>Informações da Conta</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Data de Inscrição</Label>
                  <p className="font-medium">
                    {new Date(perfil.estatisticas.dataInscricao).toLocaleDateString('pt-BR')}
                  </p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Último Acesso</Label>
                  <p className="font-medium">
                    {new Date(perfil.estatisticas.ultimoAcesso).toLocaleString('pt-BR')}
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