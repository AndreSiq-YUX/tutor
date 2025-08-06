import { useState, useEffect } from 'react';
import { useApp } from '../../../contexts/AppContext';
import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card';
import { Button } from '../../ui/button';
import { Input } from '../../ui/input';
import { Label } from '../../ui/label';
import { Badge } from '../../ui/badge';
import { Avatar, AvatarFallback } from '../../ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../ui/select';
import { Textarea } from '../../ui/textarea';
import { Switch } from '../../ui/switch';
import { Separator } from '../../ui/separator';
import { Alert, AlertDescription } from '../../ui/alert';
import {
  ArrowLeft,
  User,
  Mail,
  Calendar,
  Building,
  Activity,
  CreditCard,
  Settings,
  Eye,
  EyeOff,
  Save,
  Trash2,
  AlertTriangle,
  BarChart3,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  BookOpen,
  MessageSquare,
  DollarSign
} from 'lucide-react';
import { getUserById, updateUser, changeUserPassword, deleteUser, getInstitutions, getUserDetailedStats } from '../../../services/api';

interface Usuario {
  id: string;
  email: string;
  nome_completo: string;
  role: string;
  status: string;
  instituicao_id?: string;
  created_at: string;
  atualizado_em?: string;
  institutions?: {
    id: string;
    nome: string;
  };
}

interface Institution {
  id: string;
  nome: string;
}

interface UserStats {
  totalRedacoes: number;
  redacoesCorrigidas: number;
  redacoesPendentes: number;
  mediaNotas: number;
  mediaCompetencias: {
    c1: number;
    c2: number;
    c3: number;
    c4: number;
    c5: number;
  };
  ultimaRedacao: string | null;
  ultimaCorrecao: string | null;
  chatSessoes: number;
  chatMensagens: number;
  tempoPlataformaDias: number;
  planoAtual: string;
  instituicaoNome: string;
  totalTokens: number;
  totalCusto: number;
  ultimaAtividade: string | null;
  ehPagante: boolean;
  totalPagoBRL: number;
  dataSeTornouPagante: string | null;
  diasComoPagante: number;
}

export function UsuarioDetalhes() {
  const { currentRoute, navigateTo } = useApp();
  
  // Extrair ID da URL (formato: /admin/usuarios/:id)
  const id = currentRoute.split('/admin/usuarios/')[1];
  
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [stats, setStats] = useState<UserStats | null>(null);
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  
  const [formData, setFormData] = useState({
    nome_completo: '',
    role: '',
    status: '',
    instituicao_id: 'none'
  });
  
  const [passwordData, setPasswordData] = useState({
    newPassword: '',
    confirmPassword: ''
  });
  
  const [deleteConfirm, setDeleteConfirm] = useState('');

  useEffect(() => {
    if (id) {
      loadUserData();
      loadInstitutions();
    }
  }, [id]);

  const loadUserData = async () => {
    try {
      setLoading(true);
      const userData = await getUserById(id!);
      setUsuario(userData);
      
      setFormData({
        nome_completo: userData.nome_completo || '',
        role: userData.role || '',
        status: userData.status || '',
        instituicao_id: userData.instituicao_id || 'none'
      });

      // Buscar estatísticas reais do usuário
      const statsData = await getUserDetailedStats(id!);
      if (statsData) {
        setStats({
          totalRedacoes: statsData.redacoes.total,
          redacoesCorrigidas: statsData.redacoes.corrigidas,
          redacoesPendentes: statsData.redacoes.pendentes,
          mediaNotas: statsData.redacoes.media_notas,
          mediaCompetencias: {
            c1: statsData.competencias.c1,
            c2: statsData.competencias.c2,
            c3: statsData.competencias.c3,
            c4: statsData.competencias.c4,
            c5: statsData.competencias.c5
          },
          ultimaRedacao: statsData.redacoes.ultima_redacao,
          ultimaCorrecao: statsData.competencias.ultima_correcao,
          chatSessoes: statsData.chat.total_sessoes,
          chatMensagens: statsData.chat.total_mensagens,
          tempoPlataformaDias: statsData.usuario.tempo_na_plataforma_dias,
          planoAtual: statsData.instituicao.plano,
          instituicaoNome: statsData.instituicao.nome,
          totalTokens: statsData.uso.total_tokens,
          totalCusto: statsData.uso.total_custo_usd,
          ultimaAtividade: statsData.chat.ultima_atividade,
          ehPagante: statsData.pagamento.eh_pagante,
          totalPagoBRL: statsData.pagamento.total_pago_brl,
          dataSeTornouPagante: statsData.pagamento.data_se_tornou_pagante,
          diasComoPagante: statsData.pagamento.dias_como_pagante
        });
      } else {
        // Fallback para dados vazios se não houver estatísticas
        setStats({
          totalRedacoes: 0,
          redacoesCorrigidas: 0,
          redacoesPendentes: 0,
          mediaNotas: 0,
          mediaCompetencias: { c1: 0, c2: 0, c3: 0, c4: 0, c5: 0 },
          ultimaRedacao: null,
          ultimaCorrecao: null,
          chatSessoes: 0,
          chatMensagens: 0,
          tempoPlataformaDias: 0,
          planoAtual: 'gratuito',
          instituicaoNome: 'Nenhuma',
          totalTokens: 0,
          totalCusto: 0,
          ultimaAtividade: null,
          ehPagante: false,
          totalPagoBRL: 0,
          dataSeTornouPagante: null,
          diasComoPagante: 0
        });
      }

    } catch (error) {
      console.error('Erro ao carregar dados do usuário:', error);
      alert('Erro ao carregar dados do usuário');
    } finally {
      setLoading(false);
    }
  };

  const loadInstitutions = async () => {
    try {
      const data = await getInstitutions();
      setInstitutions(data);
    } catch (error) {
      console.error('Erro ao carregar instituições:', error);
    }
  };

  const handleUpdateUser = async () => {
    if (!usuario) return;

    setSaving(true);
    try {
      await updateUser(usuario.id, {
        nome_completo: formData.nome_completo,
        role: formData.role,
        status: formData.status,
        instituicao_id: formData.instituicao_id === 'none' ? undefined : formData.instituicao_id
      });

      alert('Usuário atualizado com sucesso!');
      loadUserData(); // Recarregar dados
    } catch (error: any) {
      console.error('Erro ao atualizar usuário:', error);
      alert(error.message || 'Erro ao atualizar usuário');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async () => {
    if (!usuario) return;

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      alert('As senhas não coincidem!');
      return;
    }

    if (passwordData.newPassword.length < 6) {
      alert('A senha deve ter pelo menos 6 caracteres!');
      return;
    }

    setSaving(true);
    try {
      await changeUserPassword(usuario.id, passwordData.newPassword);
      alert('Senha alterada com sucesso!');
      setPasswordData({ newPassword: '', confirmPassword: '' });
      setShowPassword(false);
    } catch (error: any) {
      console.error('Erro ao alterar senha:', error);
      alert(error.message || 'Erro ao alterar senha');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteUser = async () => {
    if (!usuario || deleteConfirm !== 'DELETAR') return;

    setSaving(true);
    try {
      await deleteUser(usuario.id);
      alert('Usuário deletado com sucesso!');
      navigateTo('/admin/usuarios');
    } catch (error: any) {
      console.error('Erro ao deletar usuário:', error);
      alert(error.message || 'Erro ao deletar usuário');
    } finally {
      setSaving(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ativo': return 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300';
      case 'inativo': return 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300';
      case 'suspenso': return 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'ativo': return <CheckCircle className="w-4 h-4" />;
      case 'inativo': return <XCircle className="w-4 h-4" />;
      case 'suspenso': return <AlertCircle className="w-4 h-4" />;
      default: return <XCircle className="w-4 h-4" />;
    }
  };

  const getPerfilColor = (perfil: string) => {
    switch (perfil) {
      case 'aluno': return 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300';
      case 'professor': return 'bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300';
      case 'admin': return 'bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getInitials = (nome: string) => {
    return nome
      ?.split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) || '??';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Carregando dados do usuário...</p>
        </div>
      </div>
    );
  }

  if (!usuario) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <AlertTriangle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold mb-2">Usuário não encontrado</h2>
          <p className="text-muted-foreground mb-4">O usuário solicitado não foi encontrado no sistema.</p>
          <Button onClick={() => navigateTo('/admin/usuarios')}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Voltar para Lista
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="outline" onClick={() => navigateTo('/admin/usuarios')}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Voltar
          </Button>
          <div className="flex items-center gap-3">
            <Avatar className="w-12 h-12">
              <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-500 text-white text-lg">
                {getInitials(usuario.nome_completo)}
              </AvatarFallback>
            </Avatar>
            <div>
              <h1 className="text-2xl font-bold">{usuario.nome_completo}</h1>
              <p className="text-muted-foreground">{usuario.email}</p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge className={`${getPerfilColor(usuario.role)} flex items-center gap-1`}>
            <User className="w-3 h-3" />
            {usuario.role.charAt(0).toUpperCase() + usuario.role.slice(1)}
          </Badge>
          <Badge className={`${getStatusColor(usuario.status)} flex items-center gap-1`}>
            {getStatusIcon(usuario.status)}
            {usuario.status.charAt(0).toUpperCase() + usuario.status.slice(1)}
          </Badge>
        </div>
      </div>

      <Tabs defaultValue="info" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="info" className="flex items-center gap-2">
            <User className="w-4 h-4" />
            Informações
          </TabsTrigger>
          <TabsTrigger value="stats" className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4" />
            Estatísticas
          </TabsTrigger>
          <TabsTrigger value="security" className="flex items-center gap-2">
            <Settings className="w-4 h-4" />
            Segurança
          </TabsTrigger>
          <TabsTrigger value="danger" className="flex items-center gap-2 text-red-600">
            <Trash2 className="w-4 h-4" />
            Zona Perigosa
          </TabsTrigger>
        </TabsList>

        {/* Aba Informações */}
        <TabsContent value="info" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Informações Pessoais */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="w-5 h-5" />
                  Informações Pessoais
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="nome_completo">Nome Completo</Label>
                    <Input
                      id="nome_completo"
                      value={formData.nome_completo}
                      onChange={(e) => setFormData(prev => ({ ...prev, nome_completo: e.target.value }))}
                      placeholder="Nome completo do usuário"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email">Email (somente leitura)</Label>
                    <Input
                      id="email"
                      value={usuario.email}
                      disabled
                      className="bg-gray-50 dark:bg-gray-800"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="role">Perfil</Label>
                    <Select value={formData.role} onValueChange={(value) => setFormData(prev => ({ ...prev, role: value }))}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione o perfil" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="aluno">Aluno</SelectItem>
                        <SelectItem value="professor">Professor</SelectItem>
                        <SelectItem value="admin">Administrador</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="status">Status</Label>
                    <Select value={formData.status} onValueChange={(value) => setFormData(prev => ({ ...prev, status: value }))}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione o status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ativo">Ativo</SelectItem>
                        <SelectItem value="inativo">Inativo</SelectItem>
                        <SelectItem value="suspenso">Suspenso</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="instituicao">Instituição</Label>
                    <Select value={formData.instituicao_id} onValueChange={(value) => setFormData(prev => ({ ...prev, instituicao_id: value }))}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione a instituição" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Nenhuma instituição</SelectItem>
                        {institutions.map((inst) => (
                          <SelectItem key={inst.id} value={inst.id}>
                            {inst.nome}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="flex justify-end">
                  <Button onClick={handleUpdateUser} disabled={saving}>
                    <Save className="w-4 h-4 mr-2" />
                    {saving ? 'Salvando...' : 'Salvar Alterações'}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Informações do Sistema */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="w-5 h-5" />
                  Informações do Sistema
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">ID do Usuário:</span>
                    <span className="font-mono text-xs">{usuario.id.slice(0, 8)}...</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Criado em:</span>
                    <span>{new Date(usuario.created_at).toLocaleDateString('pt-BR')}</span>
                  </div>
                  {usuario.atualizado_em && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Atualizado em:</span>
                      <span>{new Date(usuario.atualizado_em).toLocaleDateString('pt-BR')}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Instituição:</span>
                    <span>{usuario.institutions?.nome || 'Nenhuma'}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Aba Estatísticas */}
        <TabsContent value="stats" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card>
              <CardContent className="p-6 text-center">
                <div className="text-2xl font-bold text-blue-600">{stats?.totalRedacoes || 0}</div>
                <div className="text-sm text-muted-foreground">Redações Enviadas</div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-6 text-center">
                <div className="text-2xl font-bold text-green-600">{stats?.redacoesCorrigidas || 0}</div>
                <div className="text-sm text-muted-foreground">Redações Corrigidas</div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-6 text-center">
                <div className="text-2xl font-bold text-purple-600">{stats?.mediaNotas?.toFixed(1) || '0.0'}</div>
                <div className="text-sm text-muted-foreground">Média de Notas</div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-6 text-center">
                                    <div className="text-2xl font-bold text-orange-600">{stats?.tempoPlataformaDias ? `${stats.tempoPlataformaDias} dias` : 'N/A'}</div>
                <div className="text-sm text-muted-foreground">Tempo na Plataforma</div>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CreditCard className="w-5 h-5" />
                  Informações de Plano
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Instituição:</span>
                    <span className="font-medium">{stats?.instituicaoNome || 'Nenhuma'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Plano:</span>
                                    <Badge variant="outline" className={stats?.ehPagante ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}>
                  {stats?.planoAtual || 'gratuito'}
                </Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Tipo de Usuário:</span>
                                    <Badge className={stats?.ehPagante ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}>
                  {stats?.ehPagante ? 'Pago' : 'Gratuito'}
                </Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Usuário desde:</span>
                    <span>{usuario?.created_at ? new Date(usuario.created_at).toLocaleDateString('pt-BR') : 'N/A'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Status do plano:</span>
                    <Badge className={stats?.ehPagante ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}>
                      {stats?.ehPagante ? 'Pagante' : 'Gratuito'}
                    </Badge>
                  </div>
                  {stats?.ehPagante && stats?.dataSeTornouPagante && (
                    <>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Pagante desde:</span>
                        <span>{new Date(stats.dataSeTornouPagante).toLocaleDateString('pt-BR')}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Dias como pagante:</span>
                        <span className="font-medium">{stats.diasComoPagante} dias</span>
                      </div>
                    </>
                  )}
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Total pago:</span>
                    <span className="font-medium text-green-600">
                      R$ {stats?.totalPagoBRL?.toFixed(2) || '0,00'}
                    </span>
                  </div>
                  {(stats?.totalCusto && stats.totalCusto > 0) ? (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Custo atual:</span>
                      <span className="text-sm text-muted-foreground">
                        ${stats.totalCusto.toFixed(4)} USD
                      </span>
                    </div>
                  ) : null}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="w-5 h-5" />
                  Desempenho por Competências
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {['c1', 'c2', 'c3', 'c4', 'c5'].map((competencia) => (
                  <div key={competencia} className="flex justify-between items-center">
                    <span className="text-muted-foreground font-medium">{competencia.toUpperCase()}:</span>
                    <div className="flex items-center gap-2">
                      <div className="bg-gray-200 rounded-full h-2 w-20">
                        <div 
                          className="bg-blue-600 h-2 rounded-full transition-all"
                          style={{ 
                            width: `${(stats?.mediaCompetencias?.[competencia as keyof typeof stats.mediaCompetencias] || 0) * 10}%` 
                          }}
                        />
                      </div>
                      <span className="text-sm font-medium w-8">
                        {stats?.mediaCompetencias?.[competencia as keyof typeof stats.mediaCompetencias]?.toFixed(1) || '0.0'}
                      </span>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BookOpen className="w-5 h-5" />
                  Atividade de Redações
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Pendentes:</span>
                  <span className="font-medium text-orange-600">{stats?.redacoesPendentes || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Última redação:</span>
                  <span className="text-sm">
                    {stats?.ultimaRedacao ? new Date(stats.ultimaRedacao).toLocaleDateString('pt-BR') : 'Nunca'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Última correção:</span>
                  <span className="text-sm">
                    {stats?.ultimaCorrecao ? new Date(stats.ultimaCorrecao).toLocaleDateString('pt-BR') : 'Nunca'}
                  </span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MessageSquare className="w-5 h-5" />
                  Uso do Chat IA
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Sessões:</span>
                  <span className="font-medium">{stats?.chatSessoes || '-'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Mensagens:</span>
                  <span className="font-medium">{stats?.chatMensagens || '-'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Última atividade:</span>
                  <span className="text-sm">
                    {stats?.ultimaAtividade ? new Date(stats.ultimaAtividade).toLocaleDateString('pt-BR') : 'Nunca'}
                  </span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <DollarSign className="w-5 h-5" />
                  Uso de Recursos
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Tokens usados:</span>
                  <span className="font-medium">{stats?.totalTokens?.toLocaleString() || '-'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Custo estimado:</span>
                  <span className="font-medium text-green-600">
                    {stats?.totalCusto && stats.totalCusto > 0 ? `$${stats.totalCusto.toFixed(4)}` : '-'}
                  </span>
                </div>
                <div className="text-xs text-muted-foreground">
                  *Valores em USD baseados no uso de IA
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Aba Segurança */}
        <TabsContent value="security" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="w-5 h-5" />
                Alterar Senha
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="newPassword">Nova Senha</Label>
                  <div className="relative">
                    <Input
                      id="newPassword"
                      type={showPassword ? 'text' : 'password'}
                      value={passwordData.newPassword}
                      onChange={(e) => setPasswordData(prev => ({ ...prev, newPassword: e.target.value }))}
                      placeholder="Digite a nova senha"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">Confirmar Senha</Label>
                  <Input
                    id="confirmPassword"
                    type={showPassword ? 'text' : 'password'}
                    value={passwordData.confirmPassword}
                    onChange={(e) => setPasswordData(prev => ({ ...prev, confirmPassword: e.target.value }))}
                    placeholder="Confirme a nova senha"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <Button 
                  onClick={handleChangePassword} 
                  disabled={saving || !passwordData.newPassword || !passwordData.confirmPassword}
                >
                  <Save className="w-4 h-4 mr-2" />
                  {saving ? 'Alterando...' : 'Alterar Senha'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Aba Zona Perigosa */}
        <TabsContent value="danger" className="space-y-6">
          <Card className="border-red-200 dark:border-red-800">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-red-600">
                <AlertTriangle className="w-5 h-5" />
                Zona Perigosa
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Alert className="border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-950">
                <AlertTriangle className="h-4 w-4 text-red-600" />
                <AlertDescription className="text-red-800 dark:text-red-200">
                  <strong>Atenção:</strong> Esta ação não pode ser desfeita. O usuário será removido permanentemente do sistema,
                  incluindo todos os dados associados (redações, correções, histórico, etc.).
                </AlertDescription>
              </Alert>

              {!showDeleteConfirm ? (
                <Button 
                  variant="destructive" 
                  onClick={() => setShowDeleteConfirm(true)}
                  className="w-full"
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Deletar Usuário Permanentemente
                </Button>
              ) : (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="deleteConfirm">
                      Para confirmar, digite <strong className="text-red-600">DELETAR</strong> no campo abaixo:
                    </Label>
                    <Input
                      id="deleteConfirm"
                      value={deleteConfirm}
                      onChange={(e) => setDeleteConfirm(e.target.value)}
                      placeholder="Digite DELETAR para confirmar"
                      className="border-red-300 focus:border-red-500"
                    />
                  </div>

                  <div className="flex gap-2">
                    <Button 
                      variant="destructive" 
                      onClick={handleDeleteUser}
                      disabled={saving || deleteConfirm !== 'DELETAR'}
                      className="flex-1"
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      {saving ? 'Deletando...' : 'Confirmar Exclusão'}
                    </Button>
                    <Button 
                      variant="outline" 
                      onClick={() => {
                        setShowDeleteConfirm(false);
                        setDeleteConfirm('');
                      }}
                      className="flex-1"
                    >
                      Cancelar
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
} 
