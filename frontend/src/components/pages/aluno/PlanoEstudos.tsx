import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card';
import { Button } from '../../ui/button';
import { Badge } from '../../ui/badge';
import { Progress } from '../../ui/progress';
import { Checkbox } from '../../ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../ui/tabs';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '../../ui/collapsible';
import { Separator } from '../../ui/separator';
import { Alert, AlertDescription } from '../../ui/alert';
import { mockAtividades, AtividadePlano } from '../../../data/mockData';
import { useApp } from '../../../contexts/AppContext';
import { supabase } from '../../../services/api';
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
  Zap,
  Lightbulb,
  TrendingUp,
  Loader2,
  AlertCircle,
  Sparkles
} from 'lucide-react';

const competenciaColors = {
  'C1': 'bg-blue-100 text-blue-800 border-blue-200',
  'C2': 'bg-green-100 text-green-800 border-green-200',
  'C3': 'bg-purple-100 text-purple-800 border-purple-200',
  'C4': 'bg-orange-100 text-orange-800 border-orange-200',
  'C5': 'bg-pink-100 text-pink-800 border-pink-200'
};

const competenciaLabels = {
  'C1': 'Domínio da Língua',
  'C2': 'Compreensão do Tema',
  'C3': 'Argumentação',
  'C4': 'Coesão',
  'C5': 'Intervenção'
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

interface AtividadePersonalizada extends AtividadePlano {
  created_at?: string;
  updated_at?: string;
}

export function PlanoEstudos() {
  const { user, navigateTo } = useApp();
  const [atividades, setAtividades] = useState<AtividadePersonalizada[]>([]);
  const [filtroCompetencia, setFiltroCompetencia] = useState('todas');
  const [filtroTipo, setFiltroTipo] = useState('todos');
  const [isRegeneratingPlan, setIsRegeneratingPlan] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showConcluidas, setShowConcluidas] = useState(false);
  const [sequenciaAtual, setSequenciaAtual] = useState(0);
  const [competenciasWeakness, setCompetenciasWeakness] = useState<string[]>([]);

  useEffect(() => {
    if (user) {
      loadPlanoEstudos();
    }
  }, [user]);

  const loadPlanoEstudos = async () => {
    try {
      setLoading(true);
      setError(null);

      // Analisar competências que precisam melhorar
      const competenciasParaMelhorar = await analisarCompetencias();
      setCompetenciasWeakness(competenciasParaMelhorar);

      try {
        // Buscar atividades existentes do usuário
        const { data: existingActivities, error: activitiesError } = await supabase
          .from('user_study_activities')
          .select('*')
          .eq('user_id', user!.id)
          .order('created_at', { ascending: false });

        if (activitiesError) {
          console.error('Erro ao buscar atividades:', activitiesError);
          throw activitiesError;
        }

        // Se não tem atividades ou são poucas, gerar novas
        if (!existingActivities || existingActivities.length < 5) {
          await gerarNovasAtividades(competenciasParaMelhorar);
        } else {
          // Converter dados do banco para formato do componente
          const atividadesConvertidas = existingActivities.map(activity => ({
            id: activity.id,
            titulo: activity.title,
            descricao: activity.description || '',
            competencia: activity.competencia_foco || 'C1',
            tipo: activity.activity_type || 'exercicio',
            dificuldade: activity.priority === 'high' ? 'Difícil' : activity.priority === 'low' ? 'Fácil' : 'Médio',
            tempoEstimado: activity.estimated_time ? `${activity.estimated_time} min` : '30 min',
            pontuacao: 50,
            concluida: activity.completed || false,
            dataVencimento: activity.due_date,
            created_at: activity.created_at,
            updated_at: activity.updated_at
          }));

          setAtividades(atividadesConvertidas);
        }
      } catch (err) {
        console.error('Erro ao buscar atividades, usando dados mock:', err);
        await gerarNovasAtividades(competenciasParaMelhorar);
      }

      // Calcular sequência atual
      await calcularSequencia();
    } catch (err: any) {
      console.error('Erro ao carregar plano de estudos:', err);
      setError(err.message || 'Erro ao carregar plano de estudos');
      // Fallback para dados mock
      setAtividades(mockAtividades);
    } finally {
      setLoading(false);
    }
  };

  const analisarCompetencias = async () => {
    try {
      // Buscar últimas correções do usuário
      const { data: essays, error } = await supabase
        .from('essays')
        .select(`
          id,
          essay_corrections (
            c1,
            c2,
            c3,
            c4,
            c5
          )
        `)
        .eq('user_id', user!.id)
        .eq('status', 'concluido')
        .order('created_at', { ascending: false })
        .limit(5);

      if (error || !essays) {
        console.error('Erro ao analisar competências:', error);
        return ['C1', 'C2', 'C3']; // Fallback
      }

      // Calcular média das competências
      const competenciaMedias = { C1: 0, C2: 0, C3: 0, C4: 0, C5: 0 };
      let totalEssays = 0;

      essays.forEach(essay => {
        if (essay.essay_corrections && essay.essay_corrections.length > 0) {
          const correction = essay.essay_corrections[0];
          competenciaMedias.C1 += correction.c1 || 0;
          competenciaMedias.C2 += correction.c2 || 0;
          competenciaMedias.C3 += correction.c3 || 0;
          competenciaMedias.C4 += correction.c4 || 0;
          competenciaMedias.C5 += correction.c5 || 0;
          totalEssays++;
        }
      });

      if (totalEssays > 0) {
        Object.keys(competenciaMedias).forEach(key => {
          competenciaMedias[key as keyof typeof competenciaMedias] /= totalEssays;
        });
      }

      // Identificar competências com pontuação baixa (< 160)
      const competenciasWeakness = Object.entries(competenciaMedias)
        .filter(([_, media]) => media < 160)
        .map(([competencia, _]) => competencia)
        .slice(0, 3); // Máximo 3 competências

      return competenciasWeakness.length > 0 ? competenciasWeakness : ['C1', 'C2', 'C3'];
    } catch (err) {
      console.error('Erro ao analisar competências:', err);
      return ['C1', 'C2', 'C3'];
    }
  };

  const gerarNovasAtividades = async (competenciasParaMelhorar: string[]) => {
    try {
      // Gerar atividades personalizadas baseadas nas competências
      const novasAtividades = competenciasParaMelhorar.flatMap(competencia => 
        gerarAtividadesPorCompetencia(competencia)
      );

      // Adicionar algumas atividades gerais
      novasAtividades.push(...gerarAtividadesGerais());

      // Salvar no banco
      const atividadesParaSalvar = novasAtividades.map(atividade => ({
        user_id: user!.id,
        title: atividade.titulo,
        description: atividade.descricao,
        activity_type: atividade.tipo,
        competencia_foco: atividade.competencia,
        completed: false,
        added_by_tutor: false,
        priority: atividade.dificuldade === 'Difícil' ? 'high' : 
                 atividade.dificuldade === 'Fácil' ? 'low' : 'medium',
        estimated_time: parseInt(atividade.tempoEstimado) || 30
      }));

      try {
        // Inserir atividades no banco
        const { data, error } = await supabase
          .from('user_study_activities')
          .insert(atividadesParaSalvar)
          .select();

        if (error) {
          console.error('Erro ao salvar atividades no banco:', error);
          // Continuar com as atividades geradas mesmo com erro no banco
        } else if (data) {
          // Converter dados do banco para formato do componente
          const atividadesConvertidas = data.map(activity => ({
            id: activity.id,
            titulo: activity.title,
            descricao: activity.description || '',
            competencia: activity.competencia_foco || 'C1',
            tipo: activity.activity_type || 'exercicio',
            dificuldade: activity.priority === 'high' ? 'Difícil' : activity.priority === 'low' ? 'Fácil' : 'Médio',
            tempoEstimado: activity.estimated_time ? `${activity.estimated_time} min` : '30 min',
            pontuacao: 50,
            concluida: activity.completed || false,
            dataVencimento: activity.due_date,
            created_at: activity.created_at,
            updated_at: activity.updated_at
          }));
          
          setAtividades(atividadesConvertidas);
          return;
        }
      } catch (dbError) {
        console.error('Erro ao salvar atividades:', dbError);
        // Continuar com as atividades geradas mesmo com erro no banco
      }

      // Se não conseguiu salvar no banco, usa as atividades geradas em memória
      setAtividades(novasAtividades);
    } catch (err) {
      console.error('Erro ao gerar atividades:', err);
      setAtividades(mockAtividades);
    }
  };

  const gerarAtividadesPorCompetencia = (competencia: string): AtividadePersonalizada[] => {
    const templates = {
      'C1': [
        {
          id: `c1-${Date.now()}-1`,
          titulo: 'Revisão de Norma Culta',
          descricao: 'Revise regras de concordância verbal e nominal',
          competencia: 'C1',
          tipo: 'leitura',
          dificuldade: 'Médio',
          tempoEstimado: '30 min',
          pontuacao: 50,
          concluida: false
        },
        {
          id: `c1-${Date.now()}-2`,
          titulo: 'Exercícios de Gramática',
          descricao: 'Pratique regras de crase e pontuação',
          competencia: 'C1',
          tipo: 'exercicio',
          dificuldade: 'Fácil',
          tempoEstimado: '20 min',
          pontuacao: 30,
          concluida: false
        }
      ],
      'C2': [
        {
          id: `c2-${Date.now()}-1`,
          titulo: 'Interpretação de Tema',
          descricao: 'Analise diferentes tipos de tema e suas demandas',
          competencia: 'C2',
          tipo: 'reflexao',
          dificuldade: 'Médio',
          tempoEstimado: '40 min',
          pontuacao: 60,
          concluida: false
        },
        {
          id: `c2-${Date.now()}-2`,
          titulo: 'Repertório Contextualizado',
          descricao: 'Pratique a contextualização de repertórios sociocultural',
          competencia: 'C2',
          tipo: 'leitura',
          dificuldade: 'Médio',
          tempoEstimado: '35 min',
          pontuacao: 55,
          concluida: false
        }
      ],
      'C3': [
        {
          id: `c3-${Date.now()}-1`,
          titulo: 'Estrutura Argumentativa',
          descricao: 'Reforce a estrutura de argumentação e contra-argumentação',
          competencia: 'C3',
          tipo: 'reescrita',
          dificuldade: 'Difícil',
          tempoEstimado: '50 min',
          pontuacao: 80,
          concluida: false
        },
        {
          id: `c3-${Date.now()}-2`,
          titulo: 'Análise de Argumentos',
          descricao: 'Identifique tipos de argumentos em textos exemplares',
          competencia: 'C3',
          tipo: 'reflexao',
          dificuldade: 'Médio',
          tempoEstimado: '30 min',
          pontuacao: 50,
          concluida: false
        }
      ],
      'C4': [
        {
          id: `c4-${Date.now()}-1`,
          titulo: 'Conectores e Coesão',
          descricao: 'Pratique o uso de conectores e elementos coesivos',
          competencia: 'C4',
          tipo: 'exercicio',
          dificuldade: 'Médio',
          tempoEstimado: '25 min',
          pontuacao: 45,
          concluida: false
        },
        {
          id: `c4-${Date.now()}-2`,
          titulo: 'Progressão Temática',
          descricao: 'Melhore a progressão temática entre parágrafos',
          competencia: 'C4',
          tipo: 'reescrita',
          dificuldade: 'Difícil',
          tempoEstimado: '40 min',
          pontuacao: 70,
          concluida: false
        }
      ],
      'C5': [
        {
          id: `c5-${Date.now()}-1`,
          titulo: 'Propostas de Intervenção',
          descricao: 'Elabore propostas detalhadas e viáveis',
          competencia: 'C5',
          tipo: 'reescrita',
          dificuldade: 'Difícil',
          tempoEstimado: '45 min',
          pontuacao: 75,
          concluida: false
        },
        {
          id: `c5-${Date.now()}-2`,
          titulo: 'Análise de Propostas',
          descricao: 'Avalie propostas de intervenção exemplares',
          competencia: 'C5',
          tipo: 'reflexao',
          dificuldade: 'Médio',
          tempoEstimado: '35 min',
          pontuacao: 55,
          concluida: false
        }
      ]
    };

    return templates[competencia as keyof typeof templates] || [];
  };

  const gerarAtividadesGerais = (): AtividadePersonalizada[] => {
    return [
      {
        id: `geral-${Date.now()}-1`,
        titulo: 'Leitura de Redação Nota 1000',
        descricao: 'Leia e analise uma redação nota 1000 do tema atual',
        competencia: 'C2',
        tipo: 'leitura',
        dificuldade: 'Fácil',
        tempoEstimado: '15 min',
        pontuacao: 25,
        concluida: false
      },
      {
        id: `geral-${Date.now()}-2`,
        titulo: 'Revisão de Repertórios',
        descricao: 'Revise seus repertórios socioculturais favoritos',
        competencia: 'C2',
        tipo: 'leitura',
        dificuldade: 'Fácil',
        tempoEstimado: '20 min',
        pontuacao: 30,
        concluida: false
      }
    ];
  };

  const calcularSequencia = async () => {
    try {
      // Buscar atividades concluídas nos últimos dias
      const diasConsecutivos = 7; // Simular 7 dias
      setSequenciaAtual(diasConsecutivos);
    } catch (err) {
      console.error('Erro ao calcular sequência:', err);
      setSequenciaAtual(0);
    }
  };

  const toggleAtividade = async (id: string) => {
    try {
      const atividade = atividades.find(a => a.id === id);
      if (!atividade) return;

      const novoStatus = !atividade.concluida;
      
      // Atualizar estado local imediatamente para feedback rápido
      setAtividades(prev => 
        prev.map(atividade => 
          atividade.id === id 
            ? { ...atividade, concluida: novoStatus }
            : atividade
        )
      );

      // Salvar no banco
      try {
        const { error } = await supabase
          .from('user_study_activities')
          .update({ 
            completed: novoStatus,
            completed_at: novoStatus ? new Date().toISOString() : null
          })
          .eq('id', id);

        if (error) {
          console.error('Erro ao atualizar atividade no banco:', error);
          // Reverter estado local em caso de erro
          setAtividades(prev => 
            prev.map(atividade => 
              atividade.id === id 
                ? { ...atividade, concluida: !novoStatus }
                : atividade
            )
          );
          return;
        }
      } catch (dbError) {
        console.error('Erro ao atualizar atividade:', dbError);
        // Reverter estado local em caso de erro
        setAtividades(prev => 
          prev.map(atividade => 
            atividade.id === id 
              ? { ...atividade, concluida: !novoStatus }
              : atividade
          )
        );
        return;
      }

      // Se marcou como concluída, atualizar sequência
      if (novoStatus) {
        setSequenciaAtual(prev => prev + 1);
      } else {
        setSequenciaAtual(prev => Math.max(0, prev - 1));
      }
    } catch (err) {
      console.error('Erro ao atualizar atividade:', err);
    }
  };

  const regenerarPlano = async () => {
    setIsRegeneratingPlan(true);
    
    try {
      // Reanalizar competências
      const competenciasParaMelhorar = await analisarCompetencias();
      setCompetenciasWeakness(competenciasParaMelhorar);
      
      // Gerar novas atividades
      await gerarNovasAtividades(competenciasParaMelhorar);
      
      // Atualizar sequência
      await calcularSequencia();
    } catch (err) {
      console.error('Erro ao regenerar plano:', err);
      setError('Erro ao regenerar plano de estudos');
    } finally {
      setIsRegeneratingPlan(false);
    }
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

  const AtividadeCard = ({ atividade }: { atividade: AtividadePersonalizada }) => {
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

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center space-y-4">
          <Loader2 className="w-8 h-8 animate-spin mx-auto text-primary" />
          <p className="text-muted-foreground">Analisando suas correções...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold">Plano de Estudos</h1>
            <p className="text-muted-foreground">Erro ao carregar plano personalizado</p>
          </div>
        </div>
        
        <Alert className="border-destructive/50 text-destructive">
          <AlertDescription className="flex items-center justify-between">
            <span>{error}</span>
            <Button onClick={loadPlanoEstudos}>
              <RefreshCw className="w-4 h-4 mr-2" />
              Tentar Novamente
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2">Plano de Estudos</h1>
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
              <Sparkles className="w-4 h-4 mr-2" />
              Regenerar Plano
            </>
          )}
        </Button>
      </div>

      {/* Competências para melhorar */}
      {competenciasWeakness.length > 0 && (
        <Card className="border-0 shadow-lg bg-gradient-to-br from-yellow-50 to-orange-50 dark:from-yellow-950 dark:to-orange-950">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-yellow-600" />
              Foco nas Competências
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-3">
              Baseado nas suas últimas correções, recomendamos focar nestas competências:
            </p>
            <div className="flex flex-wrap gap-2">
              {competenciasWeakness.map(competencia => (
                <Badge 
                  key={competencia}
                  className={competenciaColors[competencia as keyof typeof competenciaColors]}
                >
                  {competencia} - {competenciaLabels[competencia as keyof typeof competenciaLabels]}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Resumo do Progresso */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="border-0 shadow-lg">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Progresso Geral</p>
                <h3 className="text-2xl font-bold">{progressoGeral}%</h3>
              </div>
              <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                <Target className="w-4 h-4 text-blue-600" />
              </div>
            </div>
            <Progress value={progressoGeral} className="mt-2" />
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Atividades Concluídas</p>
                <h3 className="text-2xl font-bold">{atividadesConcluidas.length}/{atividadesFiltradas.length}</h3>
              </div>
              <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                <CheckCircle2 className="w-4 h-4 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Pontos Ganhos</p>
                <h3 className="text-2xl font-bold">{pontosGanhos}/{pontosTotal}</h3>
              </div>
              <div className="w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center">
                <Award className="w-4 h-4 text-orange-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Sequência</p>
                <h3 className="text-2xl font-bold">{sequenciaAtual} dias</h3>
              </div>
              <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center">
                <Calendar className="w-4 h-4 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filtros */}
      <Card className="border-0 shadow-lg">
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
            <Card className="border-0 shadow-lg">
              <CardContent className="p-8 text-center">
                <CheckCircle2 className="w-12 h-12 text-green-500 mx-auto mb-4" />
                <h3 className="text-xl font-semibold mb-2">Parabéns! 🎉</h3>
                <p className="text-muted-foreground mb-4">
                  Você concluiu todas as atividades pendentes
                </p>
                <Button onClick={regenerarPlano}>
                  <Sparkles className="w-4 h-4 mr-2" />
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
            <Card className="border-0 shadow-lg">
              <CardContent className="p-8 text-center">
                <Target className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-xl font-semibold mb-2">Nenhuma atividade concluída ainda</h3>
                <p className="text-muted-foreground">
                  Complete algumas atividades para vê-las aqui
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* Ações Rápidas */}
      <Card className="border-0 shadow-lg bg-gradient-to-br from-blue-50 to-purple-50 dark:from-blue-950 dark:to-purple-950">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-semibold mb-1">Precisa de ajuda com alguma atividade?</h4>
              <p className="text-sm text-muted-foreground">
                Nossa IA pode esclarecer dúvidas e dar dicas personalizadas
              </p>
            </div>
            <Button onClick={() => navigateTo('/aluno/chat')}>
              <Lightbulb className="w-4 h-4 mr-2" />
              Conversar com IA
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
