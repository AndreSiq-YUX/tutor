import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card';
import { Button } from '../../ui/button';
import { Badge } from '../../ui/badge';
import { Progress } from '../../ui/progress';
import { Checkbox } from '../../ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../ui/tabs';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '../../ui/collapsible';
import { Separator } from '../../ui/separator';
import { mockAtividades, AtividadePlano } from '../../../data/mockData';
import { 
  Target, 
  Clock, 
  Award, 
  Filter, 
  RefreshCw, 
  ChevronDown, 
  BookOpen, 
  PenTool, 
  Brain, 
  CheckCircle2,
  Calendar,
  Zap
} from 'lucide-react';
import { useApp } from '../../../contexts/AppContext';

const competenciaColors = {
  'C1': 'bg-blue-100 text-blue-800 border-blue-200',
  'C2': 'bg-green-100 text-green-800 border-green-200',
  'C3': 'bg-purple-100 text-purple-800 border-purple-200',
  'C4': 'bg-orange-100 text-orange-800 border-orange-200',
  'C5': 'bg-pink-100 text-pink-800 border-pink-200'
};

const tipoIcons = {
  'reescrita': PenTool,
  'leitura': BookOpen,
  'reflexao': Brain,
  'exercicio': Target
};

const dificuldadeColors = {
  'Fácil': 'bg-green-100 text-green-700',
  'Médio': 'bg-yellow-100 text-yellow-700',
  'Difícil': 'bg-red-100 text-red-700'
};

export function PlanoEstudos() {
  const { navigateTo } = useApp();
  const [atividades, setAtividades] = useState<AtividadePlano[]>(mockAtividades);
  const [filtroCompetencia, setFiltroCompetencia] = useState('todas');
  const [filtroTipo, setFiltroTipo] = useState('todos');
  const [isRegeneratingPlan, setIsRegeneratingPlan] = useState(false);
  const [showConcluidas, setShowConcluidas] = useState(false);

  const toggleAtividade = (id: string) => {
    setAtividades(prev => 
      prev.map(atividade => 
        atividade.id === id 
          ? { ...atividade, concluida: !atividade.concluida }
          : atividade
      )
    );
  };

  const regenerarPlano = () => {
    setIsRegeneratingPlan(true);
    
    // Simular regeneração do plano
    setTimeout(() => {
      setIsRegeneratingPlan(false);
      // Aqui você adicionaria novas atividades baseadas no progresso
    }, 2000);
  };

  const atividadesFiltradas = atividades.filter(atividade => {
    const matchCompetencia = filtroCompetencia === 'todas' || atividade.competencia === filtroCompetencia;
    const matchTipo = filtroTipo === 'todos' || atividade.tipo === filtroTipo;
    return matchCompetencia && matchTipo;
  });

  const atividadesPendentes = atividadesFiltradas.filter(a => !a.concluida);
  const atividadesConcluidas = atividadesFiltradas.filter(a => a.concluida);
  
  const progressoGeral = Math.round((atividadesConcluidas.length / atividadesFiltradas.length) * 100) || 0;
  const pontosGanhos = atividadesConcluidas.reduce((total, atividade) => total + atividade.pontuacao, 0);
  const pontosTotal = atividadesFiltradas.reduce((total, atividade) => total + atividade.pontuacao, 0);

  const getTempoRestante = (dataVencimento?: string) => {
    if (!dataVencimento) return null;
    
    const hoje = new Date();
    const vencimento = new Date(dataVencimento);
    const diffTime = vencimento.getTime() - hoje.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) return 'Vencida';
    if (diffDays === 0) return 'Vence hoje';
    if (diffDays === 1) return '1 dia restante';
    return `${diffDays} dias restantes`;
  };

  const AtividadeCard = ({ atividade }: { atividade: AtividadePlano }) => {
    const IconeTipo = tipoIcons[atividade.tipo];
    const tempoRestante = getTempoRestante(atividade.dataVencimento);
    
    return (
      <Card className={`transition-all duration-200 ${atividade.concluida ? 'opacity-60 bg-muted/30' : 'hover:shadow-md'}`}>
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <Checkbox
              checked={atividade.concluida}
              onCheckedChange={() => toggleAtividade(atividade.id)}
              className="mt-1"
            />
            
            <div className="flex-1 space-y-3">
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <h4 className={atividade.concluida ? 'line-through text-muted-foreground' : ''}>
                    {atividade.titulo}
                  </h4>
                  <p className="text-sm text-muted-foreground">
                    {atividade.descricao}
                  </p>
                </div>
                
                <div className="flex items-center gap-2 ml-4">
                  <Badge className={competenciaColors[atividade.competencia]}>
                    {atividade.competencia}
                  </Badge>
                  <div className="w-8 h-8 bg-muted rounded-lg flex items-center justify-center">
                    <IconeTipo className="w-4 h-4" />
                  </div>
                </div>
              </div>
              
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-1 text-muted-foreground">
                    <Clock className="w-4 h-4" />
                    {atividade.tempoEstimado}
                  </div>
                  
                  <Badge 
                    variant="secondary" 
                    className={dificuldadeColors[atividade.dificuldade]}
                  >
                    {atividade.dificuldade}
                  </Badge>
                  
                  <div className="flex items-center gap-1 text-muted-foreground">
                    <Award className="w-4 h-4" />
                    {atividade.pontuacao} pts
                  </div>
                </div>
                
                {tempoRestante && (
                  <div className={`flex items-center gap-1 text-xs ${
                    tempoRestante === 'Vencida' || tempoRestante === 'Vence hoje' 
                      ? 'text-red-600' 
                      : 'text-muted-foreground'
                  }`}>
                    <Calendar className="w-3 h-3" />
                    {tempoRestante}
                  </div>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1>Plano de Estudos</h1>
          <p className="text-muted-foreground">
            Atividades personalizadas baseadas nas suas correções
          </p>
        </div>
        <Button 
          onClick={regenerarPlano}
          disabled={isRegeneratingPlan}
        >
          {isRegeneratingPlan ? (
            <>
              <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
              Regenerando...
            </>
          ) : (
            <>
              <Zap className="w-4 h-4 mr-2" />
              Regenerar Plano
            </>
          )}
        </Button>
      </div>

      {/* Resumo do Progresso */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Progresso Geral</p>
                <h3>{progressoGeral}%</h3>
              </div>
              <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                <Target className="w-4 h-4 text-blue-600" />
              </div>
            </div>
            <Progress value={progressoGeral} className="mt-2" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Atividades Concluídas</p>
                <h3>{atividadesConcluidas.length}/{atividadesFiltradas.length}</h3>
              </div>
              <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                <CheckCircle2 className="w-4 h-4 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Pontos Ganhos</p>
                <h3>{pontosGanhos}/{pontosTotal}</h3>
              </div>
              <div className="w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center">
                <Award className="w-4 h-4 text-orange-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Sequência</p>
                <h3>7 dias</h3>
              </div>
              <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center">
                <Calendar className="w-4 h-4 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filtros */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="w-5 h-5" />
            Filtros
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Competência</label>
              <Select value={filtroCompetencia} onValueChange={setFiltroCompetencia}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todas">Todas as Competências</SelectItem>
                  <SelectItem value="C1">C1 - Domínio da Língua</SelectItem>
                  <SelectItem value="C2">C2 - Compreensão do Tema</SelectItem>
                  <SelectItem value="C3">C3 - Argumentação</SelectItem>
                  <SelectItem value="C4">C4 - Coesão</SelectItem>
                  <SelectItem value="C5">C5 - Intervenção</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Tipo de Atividade</label>
              <Select value={filtroTipo} onValueChange={setFiltroTipo}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos os Tipos</SelectItem>
                  <SelectItem value="reescrita">Reescrita</SelectItem>
                  <SelectItem value="leitura">Leitura</SelectItem>
                  <SelectItem value="reflexao">Reflexão</SelectItem>
                  <SelectItem value="exercicio">Exercício</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Atividades */}
      <Tabs defaultValue="pendentes" className="space-y-4">
        <TabsList>
          <TabsTrigger value="pendentes">
            Pendentes ({atividadesPendentes.length})
          </TabsTrigger>
          <TabsTrigger value="concluidas">
            Concluídas ({atividadesConcluidas.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="pendentes" className="space-y-4">
          {atividadesPendentes.length > 0 ? (
            atividadesPendentes.map(atividade => (
              <AtividadeCard key={atividade.id} atividade={atividade} />
            ))
          ) : (
            <Card>
              <CardContent className="p-8 text-center">
                <CheckCircle2 className="w-12 h-12 text-green-500 mx-auto mb-4" />
                <h3>Parabéns! 🎉</h3>
                <p className="text-muted-foreground mb-4">
                  Você concluiu todas as atividades pendentes
                </p>
                <Button onClick={regenerarPlano}>
                  <Zap className="w-4 h-4 mr-2" />
                  Gerar Novas Atividades
                </Button>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="concluidas" className="space-y-4">
          {atividadesConcluidas.length > 0 ? (
            atividadesConcluidas.map(atividade => (
              <AtividadeCard key={atividade.id} atividade={atividade} />
            ))
          ) : (
            <Card>
              <CardContent className="p-8 text-center">
                <Target className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <h3>Nenhuma atividade concluída ainda</h3>
                <p className="text-muted-foreground">
                  Complete algumas atividades para vê-las aqui
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* Ações Rápidas */}
      <Card className="bg-gradient-to-r from-blue-50 to-purple-50 border-blue-200">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <h4>Precisa de ajuda com alguma atividade?</h4>
              <p className="text-sm text-muted-foreground">
                Nossa IA pode esclarecer dúvidas e dar dicas personalizadas
              </p>
            </div>
            <Button onClick={() => navigateTo('/aluno/chat')}>
              Conversar com IA
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}