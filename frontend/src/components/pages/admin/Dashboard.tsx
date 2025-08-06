import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card';
import { Button } from '../../ui/button';
import { Badge } from '../../ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../ui/select';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { mockMetricasPlataforma, mockUsuarios, mockInstituicoes } from '../../../data/mockData';
import {
  Shield,
  Users,
  DollarSign,
  TrendingUp,
  Server,
  AlertTriangle,
  Activity,
  Building,
  Brain,
  FileText,
  Clock,
  CheckCircle,
  XCircle,
  ArrowUp,
  ArrowDown
} from 'lucide-react';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

export function Dashboard() {
  const [periodoFiltro, setPeriodoFiltro] = useState('30dias');
  
  const metricas = mockMetricasPlataforma;
  const usuarios = mockUsuarios;
  const instituicoes = mockInstituicoes;

  // Dados para gráficos
  const dadosUsuarios = [
    { mes: 'Ago', total: 12500, ativos: 7200, novos: 890 },
    { mes: 'Set', total: 13200, ativos: 7800, novos: 950 },
    { mes: 'Out', total: 14100, ativos: 8200, novos: 1100 },
    { mes: 'Nov', total: 14800, ativos: 8600, novos: 980 },
    { mes: 'Dez', total: 15420, ativos: 8950, novos: 1240 }
  ];

  const dadosReceita = [
    { mes: 'Ago', receita: 72000, mrr: 72000 },
    { mes: 'Set', receita: 78500, mrr: 78500 },
    { mes: 'Out', receita: 82300, mrr: 82300 },
    { mes: 'Nov', receita: 86700, mrr: 86700 },
    { mes: 'Dez', receita: 89500, mrr: 89500 }
  ];

  const dadosPlanos = [
    { nome: 'Gratuito', valor: 8500 },
    { nome: 'Premium', valor: 5200 },
    { nome: 'Institucional', valor: 1720 }
  ];

  const dadosStatus = [
    { nome: 'Ativos', valor: metricas.usuarios.ativos, cor: '#10b981' },
    { nome: 'Inativos', valor: metricas.usuarios.total - metricas.usuarios.ativos, cor: '#6b7280' }
  ];

  // Alertas do sistema
  const alertas = [
    { tipo: 'warning', titulo: 'Alto uso de CPU', descricao: 'Servidor de IA em 85% de utilização', tempo: '5 min' },
    { tipo: 'error', titulo: 'Falha na correção', descricao: '3 correções falharam na última hora', tempo: '12 min' },
    { tipo: 'info', titulo: 'Backup concluído', descricao: 'Backup automático realizado com sucesso', tempo: '30 min' }
  ];

  const getAlertIcon = (tipo: string) => {
    switch (tipo) {
      case 'error': return <XCircle className="w-4 h-4 text-red-500" />;
      case 'warning': return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
      default: return <CheckCircle className="w-4 h-4 text-blue-500" />;
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-gradient-to-br from-purple-500 to-pink-500 shadow-lg">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <h1 className="bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
              Dashboard Administrativo
            </h1>
          </div>
          <p className="text-muted-foreground">
            Visão global da plataforma e métricas de negócio
          </p>
        </div>
        <div className="flex gap-3">
          <Select value={periodoFiltro} onValueChange={setPeriodoFiltro}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7dias">7 dias</SelectItem>
              <SelectItem value="30dias">30 dias</SelectItem>
              <SelectItem value="90dias">90 dias</SelectItem>
              <SelectItem value="1ano">1 ano</SelectItem>
            </SelectContent>
          </Select>
          <Button>
            <FileText className="w-4 h-4 mr-2" />
            Exportar Relatório
          </Button>
        </div>
      </div>

      {/* KPIs Principais */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="border-0 shadow-lg bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-950 dark:to-blue-900">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 shadow-lg">
                <Users className="w-5 h-5 text-white" />
              </div>
              <div className="text-right">
                <div className="flex items-center gap-1 text-sm text-green-600">
                  <ArrowUp className="w-3 h-3" />
                  +8.5%
                </div>
              </div>
            </div>
            <div>
              <h3 className="text-2xl font-bold mb-1">{metricas.usuarios.total.toLocaleString()}</h3>
              <p className="text-sm text-muted-foreground">Usuários Totais</p>
              <div className="flex items-center gap-1 mt-2 text-xs">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span className="text-green-600">{metricas.usuarios.novos} novos este mês</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg bg-gradient-to-br from-green-50 to-green-100 dark:from-green-950 dark:to-green-900">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 rounded-xl bg-gradient-to-br from-green-500 to-green-600 shadow-lg">
                <DollarSign className="w-5 h-5 text-white" />
              </div>
              <div className="text-right">
                <div className="flex items-center gap-1 text-sm text-green-600">
                  <ArrowUp className="w-3 h-3" />
                  +12.3%
                </div>
              </div>
            </div>
            <div>
              <h3 className="text-2xl font-bold mb-1">R$ {metricas.receita.mrr.toLocaleString()}</h3>
              <p className="text-sm text-muted-foreground">Receita Mensal</p>
              <div className="flex items-center gap-1 mt-2 text-xs text-green-600">
                <TrendingUp className="w-3 h-3" />
                <span>LTV: R$ {metricas.receita.ltv}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-950 dark:to-orange-900">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 rounded-xl bg-gradient-to-br from-orange-500 to-orange-600 shadow-lg">
                <FileText className="w-5 h-5 text-white" />
              </div>
            </div>
            <div>
              <h3 className="text-2xl font-bold mb-1">{metricas.uso.redacoesCorrigidas.toLocaleString()}</h3>
              <p className="text-sm text-muted-foreground">Redações Corrigidas</p>
              <div className="flex items-center gap-1 mt-2 text-xs text-muted-foreground">
                <Clock className="w-3 h-3" />
                <span>Este mês</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-950 dark:to-purple-900">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 rounded-xl bg-gradient-to-br from-purple-500 to-purple-600 shadow-lg">
                <Building className="w-5 h-5 text-white" />
              </div>
            </div>
            <div>
              <h3 className="text-2xl font-bold mb-1">{instituicoes.length}</h3>
              <p className="text-sm text-muted-foreground">Instituições</p>
              <div className="flex items-center gap-1 mt-2 text-xs">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span className="text-green-600">Todas ativas</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="metricas" className="space-y-6">
        <TabsList className="bg-muted/50">
          <TabsTrigger value="metricas">Métricas</TabsTrigger>
          <TabsTrigger value="sistema">Sistema</TabsTrigger>
          <TabsTrigger value="usuarios">Usuários</TabsTrigger>
          <TabsTrigger value="financeiro">Financeiro</TabsTrigger>
        </TabsList>

        <TabsContent value="metricas" className="space-y-6">
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            {/* Crescimento de Usuários */}
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-blue-500" />
                  Crescimento de Usuários
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={dadosUsuarios}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis dataKey="mes" className="text-xs fill-muted-foreground" />
                      <YAxis className="text-xs fill-muted-foreground" />
                      <Tooltip 
                        contentStyle={{
                          backgroundColor: 'hsl(var(--card))',
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '8px'
                        }}
                      />
                      <Line type="monotone" dataKey="total" stroke="#3b82f6" strokeWidth={3} name="Total" />
                      <Line type="monotone" dataKey="ativos" stroke="#10b981" strokeWidth={2} name="Ativos" />
                      <Line type="monotone" dataKey="novos" stroke="#f59e0b" strokeWidth={2} name="Novos" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Receita Mensal */}
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <DollarSign className="w-5 h-5 text-green-500" />
                  Evolução da Receita
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={dadosReceita}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis dataKey="mes" className="text-xs fill-muted-foreground" />
                      <YAxis className="text-xs fill-muted-foreground" />
                      <Tooltip 
                        contentStyle={{
                          backgroundColor: 'hsl(var(--card))',
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '8px'
                        }}
                        formatter={(value: any) => [`R$ ${value.toLocaleString()}`, 'Receita']}
                      />
                      <Bar dataKey="receita" fill="#10b981" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Distribuição de Planos */}
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <CardTitle>Distribuição de Planos</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={dadosPlanos}
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        dataKey="valor"
                        label={({ nome, percent }) => `${nome}: ${(percent * 100).toFixed(0)}%`}
                      >
                        {dadosPlanos.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value: any) => [value.toLocaleString(), 'Usuários']} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Status dos Usuários */}
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <CardTitle>Status dos Usuários</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {dadosStatus.map((item, index) => (
                    <div key={index} className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>{item.nome}</span>
                        <span className="font-medium">{item.valor.toLocaleString()}</span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-2">
                        <div 
                          className="h-2 rounded-full" 
                          style={{ 
                            width: `${(item.valor / metricas.usuarios.total) * 100}%`,
                            backgroundColor: item.cor
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-6 p-4 bg-muted/50 rounded-lg">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-600">
                      {Math.round((metricas.usuarios.ativos / metricas.usuarios.total) * 100)}%
                    </div>
                    <div className="text-sm text-muted-foreground">Taxa de Engajamento</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="sistema" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Status do Sistema */}
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Server className="w-5 h-5 text-green-500" />
                  Status do Sistema
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between p-3 rounded-lg bg-green-50 dark:bg-green-950">
                  <div className="flex items-center gap-3">
                    <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                    <span className="font-medium">API Principal</span>
                  </div>
                  <Badge className="bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300">
                    Online
                  </Badge>
                </div>
                
                <div className="flex items-center justify-between p-3 rounded-lg bg-yellow-50 dark:bg-yellow-950">
                  <div className="flex items-center gap-3">
                    <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                    <span className="font-medium">Servidor IA</span>
                  </div>
                  <Badge className="bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300">
                    Alto Uso
                  </Badge>
                </div>
                
                <div className="flex items-center justify-between p-3 rounded-lg bg-green-50 dark:bg-green-950">
                  <div className="flex items-center gap-3">
                    <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                    <span className="font-medium">Base de Dados</span>
                  </div>
                  <Badge className="bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300">
                    Online
                  </Badge>
                </div>

                <div className="space-y-3 pt-4 border-t">
                  <div className="flex justify-between text-sm">
                    <span>CPU</span>
                    <span>68%</span>
                  </div>
                  <div className="w-full bg-muted rounded-full h-2">
                    <div className="bg-blue-500 h-2 rounded-full" style={{ width: '68%' }} />
                  </div>
                  
                  <div className="flex justify-between text-sm">
                    <span>Memória</span>
                    <span>52%</span>
                  </div>
                  <div className="w-full bg-muted rounded-full h-2">
                    <div className="bg-green-500 h-2 rounded-full" style={{ width: '52%' }} />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Alertas Recentes */}
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-orange-500" />
                  Alertas Recentes
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {alertas.map((alerta, index) => (
                  <div key={index} className="flex items-start gap-3 p-3 rounded-lg border">
                    {getAlertIcon(alerta.tipo)}
                    <div className="flex-1">
                      <h4 className="font-medium">{alerta.titulo}</h4>
                      <p className="text-sm text-muted-foreground">{alerta.descricao}</p>
                      <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground">
                        <Clock className="w-3 h-3" />
                        <span>há {alerta.tempo}</span>
                      </div>
                    </div>
                  </div>
                ))}
                <Button variant="outline" className="w-full">
                  Ver Todos os Logs
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* IA Performance */}
          <Card className="border-0 shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Brain className="w-5 h-5 text-purple-500" />
                Performance da IA
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">98.5%</div>
                  <div className="text-sm text-muted-foreground">Uptime</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-600">2.3s</div>
                  <div className="text-sm text-muted-foreground">Tempo Médio</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-purple-600">15.4k</div>
                  <div className="text-sm text-muted-foreground">Correções Hoje</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-orange-600">94.2%</div>
                  <div className="text-sm text-muted-foreground">Precisão</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="usuarios" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Novos Usuários */}
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="text-base">Novos Usuários (30d)</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-blue-600 mb-2">
                  {metricas.usuarios.novos.toLocaleString()}
                </div>
                <div className="flex items-center gap-1 text-sm text-green-600">
                  <ArrowUp className="w-3 h-3" />
                  <span>+15.3% vs mês anterior</span>
                </div>
              </CardContent>
            </Card>

            {/* Churn Rate */}
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="text-base">Taxa de Churn</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-red-600 mb-2">
                  {metricas.receita.churn}%
                </div>
                <div className="flex items-center gap-1 text-sm text-green-600">
                  <ArrowDown className="w-3 h-3" />
                  <span>-0.8% vs mês anterior</span>
                </div>
              </CardContent>
            </Card>

            {/* Tempo Médio de Sessão */}
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="text-base">Tempo Médio de Sessão</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-purple-600 mb-2">
                  {metricas.uso.tempoMedioSessao}min
                </div>
                <div className="flex items-center gap-1 text-sm text-green-600">
                  <ArrowUp className="w-3 h-3" />
                  <span>+5.2% vs mês anterior</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="financeiro" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-4 gap-6">
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="text-base">MRR Atual</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-green-600 mb-2">
                  R$ {metricas.receita.mrr.toLocaleString()}
                </div>
                <div className="flex items-center gap-1 text-sm text-green-600">
                  <ArrowUp className="w-3 h-3" />
                  <span>+12.3%</span>
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="text-base">LTV Médio</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-blue-600 mb-2">
                  R$ {metricas.receita.ltv}
                </div>
                <div className="text-sm text-muted-foreground">
                  Por usuário
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="text-base">CAC</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-orange-600 mb-2">
                  R$ 85
                </div>
                <div className="text-sm text-muted-foreground">
                  Custo por aquisição
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="text-base">ROI Marketing</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-purple-600 mb-2">
                  4.2x
                </div>
                <div className="text-sm text-muted-foreground">
                  Retorno sobre investimento
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
