import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card';
import { Button } from '../../ui/button';
import { Badge } from '../../ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../ui/select';
import { Input } from '../../ui/input';
import { Label } from '../../ui/label';
import { Textarea } from '../../ui/textarea';
import { Progress } from '../../ui/progress';
import { Switch } from '../../ui/switch';
import { Separator } from '../../ui/separator';
import { Alert, AlertDescription } from '../../ui/alert';
import { 
  BarChart, 
  Bar, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell,
  ScatterChart,
  Scatter,
  Area,
  AreaChart
} from 'recharts';
import {
  Target,
  TrendingUp,
  Calendar,
  Brain,
  Users,
  DollarSign,
  AlertTriangle,
  CheckCircle,
  Clock,
  Zap,
  BarChart3,
  LineChart as LineChartIcon,
  Settings,
  Filter,
  Download,
  Plus,
  Edit,
  Trash2,
  Play,
  Pause,
  RotateCcw,
  Eye,
  EyeOff,
  Star,
  TrendingDown,
  Activity,
  Rocket,
  Flag,
  Timer,
  MapPin,
  PieChart as PieChartIcon
} from 'lucide-react';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#f97316'];

interface Meta {
  id: string;
  titulo: string;
  descricao: string;
  valor: number;
  valorAtual: number;
  unidade: string;
  prazo: string;
  status: 'em-andamento' | 'concluida' | 'atrasada' | 'pausada';
  categoria: 'receita' | 'usuarios' | 'engajamento' | 'qualidade' | 'infraestrutura';
  prioridade: 'baixa' | 'media' | 'alta' | 'critica';
  responsavel: string;
  departamento: string;
  progresso: number;
  createdAt: string;
  updatedAt: string;
}

interface Cenario {
  id: string;
  nome: string;
  descricao: string;
  probabilidade: number;
  impacto: 'baixo' | 'medio' | 'alto';
  estrategia: string;
  acoes: string[];
  metricas: {
    usuarios: number;
    receita: number;
    custos: number;
    crescimento: number;
  };
  riscos: string[];
  oportunidades: string[];
  status: 'ativo' | 'inativo' | 'em-analise';
}

export function Planejamento() {
  const [periodoAnalise, setPeriodoAnalise] = useState('6meses');
  const [tipoVisualizacao, setTipoVisualizacao] = useState('todos');
  const [filtroDepartamento, setFiltroDepartamento] = useState('todos');
  const [showDetalhes, setShowDetalhes] = useState(false);
  const [metaSelecionada, setMetaSelecionada] = useState<string | null>(null);
  const [cenarioSelecionado, setCenarioSelecionado] = useState<string | null>(null);

  // Dados mocados para demonstração
  const metas: Meta[] = [
    {
      id: '1',
      titulo: 'Crescimento de Usuários',
      descricao: 'Alcançar 25.000 usuários ativos até junho',
      valor: 25000,
      valorAtual: 15420,
      unidade: 'usuários',
      prazo: '2024-06-30',
      status: 'em-andamento',
      categoria: 'usuarios',
      prioridade: 'alta',
      responsavel: 'Ana Silva',
      departamento: 'Marketing',
      progresso: 62,
      createdAt: '2024-01-15',
      updatedAt: '2024-01-06'
    },
    {
      id: '2',
      titulo: 'Receita Mensal Recorrente',
      descricao: 'Atingir R$ 150.000 em MRR',
      valor: 150000,
      valorAtual: 89500,
      unidade: 'R$',
      prazo: '2024-05-31',
      status: 'em-andamento',
      categoria: 'receita',
      prioridade: 'critica',
      responsavel: 'Carlos Santos',
      departamento: 'Vendas',
      progresso: 60,
      createdAt: '2024-01-10',
      updatedAt: '2024-01-05'
    },
    {
      id: '3',
      titulo: 'Redução de Churn',
      descricao: 'Reduzir taxa de cancelamento para menos de 5%',
      valor: 5,
      valorAtual: 7.2,
      unidade: '%',
      prazo: '2024-04-30',
      status: 'atrasada',
      categoria: 'engajamento',
      prioridade: 'alta',
      responsavel: 'Maria Costa',
      departamento: 'Produto',
      progresso: 35,
      createdAt: '2024-01-20',
      updatedAt: '2024-01-05'
    },
    {
      id: '4',
      titulo: 'Melhoria na Qualidade das Correções',
      descricao: 'Aumentar satisfação para 95%',
      valor: 95,
      valorAtual: 87,
      unidade: '%',
      prazo: '2024-07-31',
      status: 'em-andamento',
      categoria: 'qualidade',
      prioridade: 'media',
      responsavel: 'Pedro Lima',
      departamento: 'Tecnologia',
      progresso: 70,
      createdAt: '2024-01-25',
      updatedAt: '2024-01-06'
    }
  ];

  const cenarios: Cenario[] = [
    {
      id: '1',
      nome: 'Crescimento Conservador',
      descricao: 'Cenário base com crescimento orgânico estável',
      probabilidade: 70,
      impacto: 'medio',
      estrategia: 'Focar em retenção e otimização dos processos atuais',
      acoes: [
        'Melhorar onboarding',
        'Implementar programa de fidelidade',
        'Otimizar custos operacionais'
      ],
      metricas: {
        usuarios: 20000,
        receita: 120000,
        custos: 80000,
        crescimento: 15
      },
      riscos: ['Concorrência', 'Estagnação do mercado'],
      oportunidades: ['Parcerias estratégicas', 'Expansão para B2B'],
      status: 'ativo'
    },
    {
      id: '2',
      nome: 'Expansão Agressiva',
      descricao: 'Investimento pesado em marketing e desenvolvimento',
      probabilidade: 30,
      impacto: 'alto',
      estrategia: 'Acelerar crescimento através de investimentos em marketing e produto',
      acoes: [
        'Dobrar investimento em marketing',
        'Contratar time de desenvolvimento',
        'Lançar novos produtos',
        'Expandir para novos mercados'
      ],
      metricas: {
        usuarios: 45000,
        receita: 280000,
        custos: 180000,
        crescimento: 45
      },
      riscos: ['Alto burn rate', 'Pressão de investidores', 'Dificuldades operacionais'],
      oportunidades: ['Liderança de mercado', 'Economia de escala', 'Aquisições'],
      status: 'em-analise'
    },
    {
      id: '3',
      nome: 'Otimização e Lucratividade',
      descricao: 'Foco em eficiência e rentabilidade',
      probabilidade: 50,
      impacto: 'medio',
      estrategia: 'Maximizar lucros através de eficiência operacional',
      acoes: [
        'Automatizar processos',
        'Reduzir custos operacionais',
        'Aumentar preços estrategicamente',
        'Focar em clientes de alto valor'
      ],
      metricas: {
        usuarios: 18000,
        receita: 140000,
        custos: 60000,
        crescimento: 8
      },
      riscos: ['Perda de competitividade', 'Redução de inovação'],
      oportunidades: ['Alta margem', 'Sustentabilidade financeira', 'Dividendos'],
      status: 'ativo'
    }
  ];

  // Dados para gráficos de tendência
  const dadosProjecao = [
    { mes: 'Jan', atual: 15420, conservador: 16500, agressivo: 18000, otimizado: 15800 },
    { mes: 'Fev', atual: 16200, conservador: 17200, agressivo: 20500, otimizado: 16100 },
    { mes: 'Mar', atual: 16800, conservador: 17800, agressivo: 23800, otimizado: 16400 },
    { mes: 'Abr', atual: 17500, conservador: 18500, agressivo: 27500, otimizado: 16700 },
    { mes: 'Mai', atual: 18200, conservador: 19200, agressivo: 32000, otimizado: 17000 },
    { mes: 'Jun', atual: 18900, conservador: 20000, agressivo: 37200, otimizado: 17300 },
    { mes: 'Jul', atual: 19600, conservador: 20800, agressivo: 42800, otimizado: 17600 },
    { mes: 'Ago', atual: 20300, conservador: 21600, agressivo: 48500, otimizado: 17900 }
  ];

  const dadosReceita = [
    { mes: 'Jan', atual: 89500, conservador: 95000, agressivo: 110000, otimizado: 105000 },
    { mes: 'Fev', atual: 92300, conservador: 98000, agressivo: 125000, otimizado: 112000 },
    { mes: 'Mar', atual: 95100, conservador: 101000, agressivo: 142000, otimizado: 119000 },
    { mes: 'Abr', atual: 97800, conservador: 105000, agressivo: 162000, otimizado: 126000 },
    { mes: 'Mai', atual: 100500, conservador: 109000, agressivo: 185000, otimizado: 133000 },
    { mes: 'Jun', atual: 103200, conservador: 113000, agressivo: 212000, otimizado: 140000 },
    { mes: 'Jul', atual: 105900, conservador: 118000, agressivo: 242000, otimizado: 147000 },
    { mes: 'Ago', atual: 108600, conservador: 123000, agressivo: 275000, otimizado: 154000 }
  ];

  const dadosRiscoOportunidade = [
    { categoria: 'Mercado', risco: 30, oportunidade: 70 },
    { categoria: 'Tecnologia', risco: 20, oportunidade: 80 },
    { categoria: 'Financeiro', risco: 45, oportunidade: 55 },
    { categoria: 'Operacional', risco: 25, oportunidade: 75 },
    { categoria: 'Regulatório', risco: 35, oportunidade: 65 }
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'concluida': return 'bg-green-100 text-green-800';
      case 'em-andamento': return 'bg-blue-100 text-blue-800';
      case 'atrasada': return 'bg-red-100 text-red-800';
      case 'pausada': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getPrioridadeColor = (prioridade: string) => {
    switch (prioridade) {
      case 'critica': return 'bg-red-100 text-red-800';
      case 'alta': return 'bg-orange-100 text-orange-800';
      case 'media': return 'bg-yellow-100 text-yellow-800';
      case 'baixa': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getImpactoColor = (impacto: string) => {
    switch (impacto) {
      case 'alto': return 'text-red-600';
      case 'medio': return 'text-yellow-600';
      case 'baixo': return 'text-green-600';
      default: return 'text-gray-600';
    }
  };

  const metasFiltradas = metas.filter(meta => {
    if (filtroDepartamento !== 'todos' && meta.departamento !== filtroDepartamento) return false;
    if (tipoVisualizacao !== 'todos' && meta.categoria !== tipoVisualizacao) return false;
    return true;
  });

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-gradient-to-br from-blue-500 to-purple-500 shadow-lg">
              <Target className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Planejamento Estratégico
            </h1>
          </div>
          <p className="text-muted-foreground">
            Análise de cenários, metas e projeções para tomada de decisões estratégicas
          </p>
        </div>
        <div className="flex gap-3">
          <Select value={periodoAnalise} onValueChange={setPeriodoAnalise}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="3meses">3 meses</SelectItem>
              <SelectItem value="6meses">6 meses</SelectItem>
              <SelectItem value="1ano">1 ano</SelectItem>
              <SelectItem value="2anos">2 anos</SelectItem>
            </SelectContent>
          </Select>
          <Button>
            <Download className="w-4 h-4 mr-2" />
            Exportar
          </Button>
        </div>
      </div>

      {/* Filtros */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="w-5 h-5" />
            Filtros de Análise
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="tipo">Tipo de Visualização</Label>
              <Select value={tipoVisualizacao} onValueChange={setTipoVisualizacao}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos</SelectItem>
                  <SelectItem value="receita">Receita</SelectItem>
                  <SelectItem value="usuarios">Usuários</SelectItem>
                  <SelectItem value="engajamento">Engajamento</SelectItem>
                  <SelectItem value="qualidade">Qualidade</SelectItem>
                  <SelectItem value="infraestrutura">Infraestrutura</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="departamento">Departamento</Label>
              <Select value={filtroDepartamento} onValueChange={setFiltroDepartamento}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos</SelectItem>
                  <SelectItem value="Marketing">Marketing</SelectItem>
                  <SelectItem value="Vendas">Vendas</SelectItem>
                  <SelectItem value="Produto">Produto</SelectItem>
                  <SelectItem value="Tecnologia">Tecnologia</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end">
              <Button variant="outline" onClick={() => setShowDetalhes(!showDetalhes)}>
                {showDetalhes ? <EyeOff className="w-4 h-4 mr-2" /> : <Eye className="w-4 h-4 mr-2" />}
                {showDetalhes ? 'Ocultar' : 'Mostrar'} Detalhes
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabs principais */}
      <Tabs defaultValue="metas" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="metas">Metas & KPIs</TabsTrigger>
          <TabsTrigger value="cenarios">Cenários</TabsTrigger>
          <TabsTrigger value="projecoes">Projeções</TabsTrigger>
          <TabsTrigger value="riscos">Riscos & Oportunidades</TabsTrigger>
        </TabsList>

        <TabsContent value="metas" className="space-y-6">
          {/* Resumo das Metas */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Total de Metas</p>
                    <p className="text-2xl font-bold">{metas.length}</p>
                  </div>
                  <Target className="w-8 h-8 text-blue-500" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Em Andamento</p>
                    <p className="text-2xl font-bold text-blue-600">
                      {metas.filter(m => m.status === 'em-andamento').length}
                    </p>
                  </div>
                  <Clock className="w-8 h-8 text-blue-500" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Concluídas</p>
                    <p className="text-2xl font-bold text-green-600">
                      {metas.filter(m => m.status === 'concluida').length}
                    </p>
                  </div>
                  <CheckCircle className="w-8 h-8 text-green-500" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Atrasadas</p>
                    <p className="text-2xl font-bold text-red-600">
                      {metas.filter(m => m.status === 'atrasada').length}
                    </p>
                  </div>
                  <AlertTriangle className="w-8 h-8 text-red-500" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Lista de Metas */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {metasFiltradas.map((meta) => (
              <Card key={meta.id} className="cursor-pointer hover:shadow-lg transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-lg">{meta.titulo}</CardTitle>
                      <p className="text-sm text-muted-foreground mt-1">{meta.descricao}</p>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <Badge className={getStatusColor(meta.status)}>
                        {meta.status}
                      </Badge>
                      <Badge variant="outline" className={getPrioridadeColor(meta.prioridade)}>
                        {meta.prioridade}
                      </Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">Progresso</span>
                      <span className="text-sm font-medium">{meta.progresso}%</span>
                    </div>
                    <Progress value={meta.progresso} className="h-2" />
                    
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-muted-foreground">Atual:</span>
                        <span className="font-medium ml-2">
                          {meta.unidade === 'R$' ? 'R$ ' : ''}{meta.valorAtual.toLocaleString()}
                          {meta.unidade !== 'R$' ? ` ${meta.unidade}` : ''}
                        </span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Meta:</span>
                        <span className="font-medium ml-2">
                          {meta.unidade === 'R$' ? 'R$ ' : ''}{meta.valor.toLocaleString()}
                          {meta.unidade !== 'R$' ? ` ${meta.unidade}` : ''}
                        </span>
                      </div>
                    </div>
                    
                    <div className="flex justify-between items-center pt-2 border-t">
                      <div className="text-sm">
                        <span className="text-muted-foreground">Responsável:</span>
                        <span className="font-medium ml-2">{meta.responsavel}</span>
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {new Date(meta.prazo).toLocaleDateString('pt-BR')}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="cenarios" className="space-y-6">
          {/* Comparação de Cenários */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5" />
                Comparação de Cenários
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={[
                    { 
                      cenario: 'Conservador', 
                      usuarios: 20000, 
                      receita: 120000, 
                      custos: 80000,
                      lucro: 40000
                    },
                    { 
                      cenario: 'Agressivo', 
                      usuarios: 45000, 
                      receita: 280000, 
                      custos: 180000,
                      lucro: 100000
                    },
                    { 
                      cenario: 'Otimizado', 
                      usuarios: 18000, 
                      receita: 140000, 
                      custos: 60000,
                      lucro: 80000
                    }
                  ]}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="cenario" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="receita" fill="#3b82f6" name="Receita" />
                    <Bar dataKey="custos" fill="#ef4444" name="Custos" />
                    <Bar dataKey="lucro" fill="#10b981" name="Lucro" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Detalhes dos Cenários */}
          <div className="space-y-4">
            {cenarios.map((cenario) => (
              <Card key={cenario.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`w-3 h-3 rounded-full ${
                        cenario.status === 'ativo' ? 'bg-green-500' : 
                        cenario.status === 'em-analise' ? 'bg-yellow-500' : 'bg-gray-500'
                      }`} />
                      <CardTitle>{cenario.nome}</CardTitle>
                      <Badge variant="outline" className={getImpactoColor(cenario.impacto)}>
                        Impacto {cenario.impacto}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-muted-foreground">Probabilidade:</span>
                      <Badge>{cenario.probabilidade}%</Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <p className="text-muted-foreground">{cenario.descricao}</p>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <h4 className="font-medium mb-2">Estratégia</h4>
                        <p className="text-sm text-muted-foreground">{cenario.estrategia}</p>
                        
                        <h4 className="font-medium mb-2 mt-4">Ações Principais</h4>
                        <ul className="text-sm space-y-1">
                          {cenario.acoes.map((acao, index) => (
                            <li key={index} className="flex items-center gap-2">
                              <CheckCircle className="w-3 h-3 text-green-500" />
                              {acao}
                            </li>
                          ))}
                        </ul>
                      </div>
                      
                      <div>
                        <h4 className="font-medium mb-2">Métricas Projetadas</h4>
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <span className="text-muted-foreground">Usuários:</span>
                            <span className="font-medium ml-2">{cenario.metricas.usuarios.toLocaleString()}</span>
                          </div>
                          <div>
                            <span className="text-muted-foreground">Receita:</span>
                            <span className="font-medium ml-2">R$ {cenario.metricas.receita.toLocaleString()}</span>
                          </div>
                          <div>
                            <span className="text-muted-foreground">Custos:</span>
                            <span className="font-medium ml-2">R$ {cenario.metricas.custos.toLocaleString()}</span>
                          </div>
                          <div>
                            <span className="text-muted-foreground">Crescimento:</span>
                            <span className="font-medium ml-2">{cenario.metricas.crescimento}%</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="projecoes" className="space-y-6">
          {/* Projeções de Usuários */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5" />
                Projeção de Crescimento de Usuários
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={dadosProjecao}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="mes" />
                    <YAxis />
                    <Tooltip />
                    <Line type="monotone" dataKey="atual" stroke="#8884d8" name="Atual" strokeWidth={3} />
                    <Line type="monotone" dataKey="conservador" stroke="#82ca9d" name="Conservador" strokeDasharray="5 5" />
                    <Line type="monotone" dataKey="agressivo" stroke="#ffc658" name="Agressivo" strokeDasharray="5 5" />
                    <Line type="monotone" dataKey="otimizado" stroke="#ff7300" name="Otimizado" strokeDasharray="5 5" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Projeções de Receita */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <DollarSign className="w-5 h-5" />
                Projeção de Receita
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={dadosReceita}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="mes" />
                    <YAxis />
                    <Tooltip />
                    <Area type="monotone" dataKey="atual" stackId="1" stroke="#8884d8" fill="#8884d8" name="Atual" />
                    <Area type="monotone" dataKey="conservador" stackId="2" stroke="#82ca9d" fill="#82ca9d" fillOpacity={0.6} name="Conservador" />
                    <Area type="monotone" dataKey="agressivo" stackId="3" stroke="#ffc658" fill="#ffc658" fillOpacity={0.6} name="Agressivo" />
                    <Area type="monotone" dataKey="otimizado" stackId="4" stroke="#ff7300" fill="#ff7300" fillOpacity={0.6} name="Otimizado" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="riscos" className="space-y-6">
          {/* Matriz de Riscos vs Oportunidades */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5" />
                Matriz de Riscos vs Oportunidades
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dadosRiscoOportunidade}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="categoria" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="risco" fill="#ef4444" name="Risco %" />
                    <Bar dataKey="oportunidade" fill="#10b981" name="Oportunidade %" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Alertas e Recomendações */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-red-500" />
                  Principais Riscos
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <Alert>
                    <AlertTriangle className="w-4 h-4" />
                    <AlertDescription>
                      <strong>Alta dependência de IA:</strong> Falhas na API podem impactar 80% das funcionalidades
                    </AlertDescription>
                  </Alert>
                  <Alert>
                    <AlertTriangle className="w-4 h-4" />
                    <AlertDescription>
                      <strong>Concentração de clientes:</strong> 30% da receita vem de 5 instituições
                    </AlertDescription>
                  </Alert>
                  <Alert>
                    <AlertTriangle className="w-4 h-4" />
                    <AlertDescription>
                      <strong>Sazonalidade:</strong> Queda de 40% no uso durante férias escolares
                    </AlertDescription>
                  </Alert>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Rocket className="w-5 h-5 text-green-500" />
                  Principais Oportunidades
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <Alert>
                    <CheckCircle className="w-4 h-4" />
                    <AlertDescription>
                      <strong>Expansão B2B:</strong> Mercado de corporações pode gerar 150% mais receita
                    </AlertDescription>
                  </Alert>
                  <Alert>
                    <CheckCircle className="w-4 h-4" />
                    <AlertDescription>
                      <strong>Parcerias educacionais:</strong> Integração com LMS pode dobrar a base de usuários
                    </AlertDescription>
                  </Alert>
                  <Alert>
                    <CheckCircle className="w-4 h-4" />
                    <AlertDescription>
                      <strong>Novos produtos:</strong> Videoaulas e simulados podem aumentar LTV em 80%
                    </AlertDescription>
                  </Alert>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default Planejamento; 
