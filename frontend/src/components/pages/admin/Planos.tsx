import React, { useState, useEffect } from 'react';
import { 
  Card, 
  CardHeader, 
  CardTitle, 
  CardContent 
} from '../../ui/card';
import { 
  Button 
} from '../../ui/button';
import { 
  Input 
} from '../../ui/input';
import { 
  Label 
} from '../../ui/label';
import { 
  Textarea 
} from '../../ui/textarea';
import { 
  Switch 
} from '../../ui/switch';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '../../ui/select';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription 
} from '../../ui/dialog';
import { 
  Badge 
} from '../../ui/badge';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '../../ui/table';
import { 
  AlertDialog, 
  AlertDialogAction, 
  AlertDialogCancel, 
  AlertDialogContent, 
  AlertDialogDescription, 
  AlertDialogFooter, 
  AlertDialogHeader, 
  AlertDialogTitle, 
  AlertDialogTrigger 
} from '../../ui/alert-dialog';
import { 
  Tabs, 
  TabsContent, 
  TabsList, 
  TabsTrigger 
} from '../../ui/tabs';
import { 
  Plus, 
  Edit, 
  Trash2, 
  TrendingUp, 
  Users, 
  DollarSign, 
  Star, 
  Eye, 
  EyeOff, 
  ArrowUpDown,
  Crown,
  Settings
} from 'lucide-react';
import { 
  getAllPlans, 
  createPlan, 
  updatePlan, 
  deletePlan, 
  getPlanStats, 
  getAllSubscriptions,
  SubscriptionPlan, 
  PlanStats,
  UserSubscription
} from '../../../services/api';

interface PlanFormData {
  nome: string;
  descricao: string;
  preco_mensal: number;
  moeda: string;
  limite_correcoes_mes: number | null;
  limite_chats_mes: number | null;
  limite_uploads_mes: number | null;
  acesso_premium: boolean;
  acesso_modelos_avancados: boolean;
  acesso_estatisticas_avancadas: boolean;
  acesso_export_dados: boolean;
  suporte_prioritario: boolean;
  is_ativo: boolean;
  is_destacado: boolean;
  ordem_exibicao: number;
}

const initialFormData: PlanFormData = {
  nome: '',
  descricao: '',
  preco_mensal: 0,
  moeda: 'BRL',
  limite_correcoes_mes: null,
  limite_chats_mes: null,
  limite_uploads_mes: null,
  acesso_premium: false,
  acesso_modelos_avancados: false,
  acesso_estatisticas_avancadas: false,
  acesso_export_dados: false,
  suporte_prioritario: false,
  is_ativo: true,
  is_destacado: false,
  ordem_exibicao: 0
};

export function Planos() {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [stats, setStats] = useState<PlanStats | null>(null);
  const [subscriptions, setSubscriptions] = useState<UserSubscription[]>([]);
  const [loading, setLoading] = useState(true);
  const [showPlanDialog, setShowPlanDialog] = useState(false);
  const [editingPlan, setEditingPlan] = useState<SubscriptionPlan | null>(null);
  const [formData, setFormData] = useState<PlanFormData>(initialFormData);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('overview');

  const loadData = async () => {
    try {
      setLoading(true);
      
      // Buscar planos
      const plansData = await getAllPlans();
      setPlans(plansData);
      
      // Buscar assinaturas
      console.log('Tentando buscar assinaturas...');
      const subscriptionsData = await getAllSubscriptions();
      console.log('Assinaturas carregadas:', subscriptionsData);
      setSubscriptions(subscriptionsData);
      
      // Buscar estatísticas
      const statsData = await getPlanStats();
      setStats(statsData);
      
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openPlanDialog = (plan?: SubscriptionPlan) => {
    if (plan) {
      setEditingPlan(plan);
      setFormData({
        nome: plan.nome,
        descricao: plan.descricao || '',
        preco_mensal: plan.preco_mensal,
        moeda: plan.moeda,
        limite_correcoes_mes: plan.limite_correcoes_mes ?? null,
        limite_chats_mes: plan.limite_chats_mes ?? null,
        limite_uploads_mes: plan.limite_uploads_mes ?? null,
        acesso_premium: plan.acesso_premium,
        acesso_modelos_avancados: plan.acesso_modelos_avancados,
        acesso_estatisticas_avancadas: plan.acesso_estatisticas_avancadas,
        acesso_export_dados: plan.acesso_export_dados,
        suporte_prioritario: plan.suporte_prioritario,
        is_ativo: plan.is_ativo,
        is_destacado: plan.is_destacado,
        ordem_exibicao: plan.ordem_exibicao
      });
    } else {
      setEditingPlan(null);
      setFormData(initialFormData);
    }
    setShowPlanDialog(true);
  };

  const handleInputChange = (field: keyof PlanFormData, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.nome.trim()) {
      setError('Nome do plano é obrigatório');
      return;
    }

    try {
      setSaving(true);
      setError(null);

      if (editingPlan) {
        await updatePlan(editingPlan.id, formData);
      } else {
        await createPlan(formData);
      }

      setShowPlanDialog(false);
      await loadData();
    } catch (err: any) {
      console.error('Erro ao salvar plano:', err);
      setError(err.message || 'Erro ao salvar plano');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (planId: string) => {
    try {
      await deletePlan(planId);
      await loadData();
    } catch (err: any) {
      console.error('Erro ao deletar plano:', err);
      setError(err.message || 'Erro ao deletar plano');
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(price);
  };

  const formatLimitText = (limit: number | null) => {
    return limit === null ? 'Ilimitado' : limit.toString();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-2 text-gray-600">Carregando planos...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Configuração de Planos</h1>
        <Button onClick={() => openPlanDialog()} className="bg-blue-600 hover:bg-blue-700">
          <Plus className="h-4 w-4 mr-2" />
          Novo Plano
        </Button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4">
          <p className="text-red-800">{error}</p>
        </div>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="overview">Visão Geral</TabsTrigger>
          <TabsTrigger value="plans">Gerenciar Planos</TabsTrigger>
          <TabsTrigger value="subscriptions">Assinaturas</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          {/* Estatísticas Gerais */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <Settings className="h-6 w-6 text-blue-600" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Total de Planos</p>
                    <p className="text-2xl font-bold">{stats?.total_planos || 0}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center">
                  <div className="p-2 bg-green-100 rounded-lg">
                    <Users className="h-6 w-6 text-green-600" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Usuários Premium</p>
                    <p className="text-2xl font-bold">{stats?.total_usuarios_premium || 0}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center">
                  <div className="p-2 bg-yellow-100 rounded-lg">
                    <DollarSign className="h-6 w-6 text-yellow-600" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Receita Mensal</p>
                    <p className="text-2xl font-bold">{formatPrice(stats?.receita_mensal_estimada || 0)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center">
                  <div className="p-2 bg-purple-100 rounded-lg">
                    <Crown className="h-6 w-6 text-purple-600" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Mais Popular</p>
                    <p className="text-lg font-bold">{stats?.plano_mais_popular.nome || 'N/A'}</p>
                    <p className="text-sm text-gray-500">{stats?.plano_mais_popular.usuarios || 0} usuários</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Distribuição por Plano */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <TrendingUp className="h-5 w-5 mr-2" />
                Distribuição por Plano
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {stats?.distribuicao_por_plano.map((item) => (
                  <div key={item.plano_id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <div>
                      <h3 className="font-medium">{item.nome}</h3>
                      <p className="text-sm text-gray-600">{item.usuarios} usuários</p>
                    </div>
                    <div className="text-right">
                      <p className="font-medium">{formatPrice(item.receita)}</p>
                      <p className="text-sm text-gray-600">receita mensal</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="plans" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Planos Disponíveis</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {plans.map((plan) => (
                  <div key={plan.id} className="border rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3">
                          <h3 className="text-lg font-medium">{plan.nome}</h3>
                          {plan.is_destacado && (
                            <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">
                              <Star className="h-3 w-3 mr-1" />
                              Destaque
                            </Badge>
                          )}
                          <Badge variant={plan.is_ativo ? "default" : "secondary"}>
                            {plan.is_ativo ? (
                              <><Eye className="h-3 w-3 mr-1" />Ativo</>
                            ) : (
                              <><EyeOff className="h-3 w-3 mr-1" />Inativo</>
                            )}
                          </Badge>
                        </div>
                        <p className="text-gray-600 mt-1">{plan.descricao}</p>
                        <div className="flex items-center space-x-6 mt-2 text-sm">
                          <span className="font-medium">{formatPrice(plan.preco_mensal)}/mês</span>
                          <span>Correções: {formatLimitText(plan.limite_correcoes_mes)}</span>
                          <span>Chats: {formatLimitText(plan.limite_chats_mes)}</span>
                          <span>Uploads: {formatLimitText(plan.limite_uploads_mes)}</span>
                        </div>
                        <div className="flex items-center space-x-4 mt-2">
                          {plan.acesso_premium && <Badge variant="outline">Premium</Badge>}
                          {plan.acesso_modelos_avancados && <Badge variant="outline">Modelos Avançados</Badge>}
                          {plan.suporte_prioritario && <Badge variant="outline">Suporte Prioritário</Badge>}
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openPlanDialog(plan)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="outline" size="sm">
                              <Trash2 className="h-4 w-4 text-red-500" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Confirmar Exclusão</AlertDialogTitle>
                              <AlertDialogDescription>
                                Tem certeza que deseja excluir o plano "{plan.nome}"? Esta ação não pode ser desfeita.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancelar</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => handleDelete(plan.id)}
                                className="bg-red-600 hover:bg-red-700"
                              >
                                Excluir
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="subscriptions" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Assinaturas Ativas</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Usuário</TableHead>
                    <TableHead>Plano</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Início</TableHead>
                    <TableHead>Valor</TableHead>
                    <TableHead>Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {subscriptions.map((subscription) => (
                    <TableRow key={subscription.id}>
                      <TableCell>
                        <div>
                          <p className="font-medium">{subscription.user?.nome_completo || 'N/A'}</p>
                          <p className="text-sm text-gray-600">{subscription.user?.email || 'N/A'}</p>
                        </div>
                      </TableCell>
                      <TableCell>{subscription.plan?.nome || 'N/A'}</TableCell>
                      <TableCell>
                        <Badge variant={
                          subscription.status === 'ativa' ? 'default' : 
                          subscription.status === 'cancelada' ? 'destructive' : 'secondary'
                        }>
                          {subscription.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {new Date(subscription.data_inicio).toLocaleDateString('pt-BR')}
                      </TableCell>
                      <TableCell>
                        {subscription.valor_pago ? formatPrice(subscription.valor_pago) : 'N/A'}
                      </TableCell>
                      <TableCell>
                        <Button variant="outline" size="sm">
                          <ArrowUpDown className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Dialog para Criar/Editar Plano */}
      <Dialog open={showPlanDialog} onOpenChange={setShowPlanDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editingPlan ? 'Editar Plano' : 'Novo Plano'}
            </DialogTitle>
            <DialogDescription>
              Configure os detalhes do plano de assinatura
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="nome">Nome do Plano *</Label>
                <Input
                  id="nome"
                  value={formData.nome}
                  onChange={(e) => handleInputChange('nome', e.target.value)}
                  placeholder="ex: Premium"
                  required
                />
              </div>
              <div>
                <Label htmlFor="preco">Preço Mensal *</Label>
                <Input
                  id="preco"
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.preco_mensal}
                  onChange={(e) => handleInputChange('preco_mensal', parseFloat(e.target.value) || 0)}
                  placeholder="0.00"
                  required
                />
              </div>
            </div>

            <div>
              <Label htmlFor="descricao">Descrição</Label>
              <Textarea
                id="descricao"
                value={formData.descricao}
                onChange={(e) => handleInputChange('descricao', e.target.value)}
                placeholder="Descrição do plano"
                rows={3}
              />
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label htmlFor="limite_correcoes">Limite de Correções</Label>
                <Input
                  id="limite_correcoes"
                  type="number"
                  min="0"
                  value={formData.limite_correcoes_mes || ''}
                  onChange={(e) => handleInputChange('limite_correcoes_mes', e.target.value ? parseInt(e.target.value) ?? null : null)}
                  placeholder="Ilimitado"
                />
              </div>
              <div>
                <Label htmlFor="limite_chats">Limite de Chats</Label>
                <Input
                  id="limite_chats"
                  type="number"
                  min="0"
                  value={formData.limite_chats_mes || ''}
                  onChange={(e) => handleInputChange('limite_chats_mes', e.target.value ? parseInt(e.target.value) ?? null : null)}
                  placeholder="Ilimitado"
                />
              </div>
              <div>
                <Label htmlFor="limite_uploads">Limite de Uploads</Label>
                <Input
                  id="limite_uploads"
                  type="number"
                  min="0"
                  value={formData.limite_uploads_mes || ''}
                  onChange={(e) => handleInputChange('limite_uploads_mes', e.target.value ? parseInt(e.target.value) ?? null : null)}
                  placeholder="Ilimitado"
                />
              </div>
            </div>

            <div className="space-y-3">
              <Label>Recursos Inclusos</Label>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex items-center space-x-2">
                  <Switch
                    id="acesso_premium"
                    checked={formData.acesso_premium}
                    onCheckedChange={(checked) => handleInputChange('acesso_premium', checked)}
                  />
                  <Label htmlFor="acesso_premium">Acesso Premium</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Switch
                    id="modelos_avancados"
                    checked={formData.acesso_modelos_avancados}
                    onCheckedChange={(checked) => handleInputChange('acesso_modelos_avancados', checked)}
                  />
                  <Label htmlFor="modelos_avancados">Modelos Avançados</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Switch
                    id="estatisticas_avancadas"
                    checked={formData.acesso_estatisticas_avancadas}
                    onCheckedChange={(checked) => handleInputChange('acesso_estatisticas_avancadas', checked)}
                  />
                  <Label htmlFor="estatisticas_avancadas">Estatísticas Avançadas</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Switch
                    id="export_dados"
                    checked={formData.acesso_export_dados}
                    onCheckedChange={(checked) => handleInputChange('acesso_export_dados', checked)}
                  />
                  <Label htmlFor="export_dados">Export de Dados</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Switch
                    id="suporte_prioritario"
                    checked={formData.suporte_prioritario}
                    onCheckedChange={(checked) => handleInputChange('suporte_prioritario', checked)}
                  />
                  <Label htmlFor="suporte_prioritario">Suporte Prioritário</Label>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="flex items-center space-x-2">
                <Switch
                  id="is_ativo"
                  checked={formData.is_ativo}
                  onCheckedChange={(checked) => handleInputChange('is_ativo', checked)}
                />
                <Label htmlFor="is_ativo">Plano Ativo</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Switch
                  id="is_destacado"
                  checked={formData.is_destacado}
                  onCheckedChange={(checked) => handleInputChange('is_destacado', checked)}
                />
                <Label htmlFor="is_destacado">Plano Destacado</Label>
              </div>
              <div>
                <Label htmlFor="ordem_exibicao">Ordem de Exibição</Label>
                <Input
                  id="ordem_exibicao"
                  type="number"
                  min="0"
                  value={formData.ordem_exibicao}
                  onChange={(e) => handleInputChange('ordem_exibicao', parseInt(e.target.value) || 0)}
                />
              </div>
            </div>

            <div className="flex justify-end space-x-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowPlanDialog(false)}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={saving}
                className="bg-blue-600 hover:bg-blue-700"
              >
                {saving ? 'Salvando...' : (editingPlan ? 'Atualizar' : 'Criar')}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
} 
