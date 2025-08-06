import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card';
import { Button } from '../../ui/button';
import { Badge } from '../../ui/badge';
import { Progress } from '../../ui/progress';
import { Separator } from '../../ui/separator';
import { Alert, AlertDescription } from '../../ui/alert';
import { ArrowLeft, BookOpen, Lightbulb, TrendingUp, Loader2, AlertCircle, RefreshCw, Bot } from 'lucide-react';
import { useApp } from '../../../contexts/AppContext';
import { supabase } from '../../../services/supabase';

interface EssayDetails {
  id: string;
  tema: string;
  texto: string;
  status: 'pendente' | 'processando' | 'concluido' | 'erro';
  created_at: string;
  nota_geral: number | null;
  essay_versions: {
    c1: number;
    c2: number;
    c3: number;
    c4: number;
    c5: number;
    feedback_geral: string;
    feedback_c1: string;
    feedback_c2: string;
    feedback_c3: string;
    feedback_c4: string;
    feedback_c5: string;
    modelo_usado: string;
    corrigido_em: string;
  }[];
}

export function DetalhesCorrecao() {
  const { currentRoute, navigateTo } = useApp();
  const [essay, setEssay] = useState<EssayDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Extrair ID da rota
  const redacaoId = currentRoute.split('/').pop();

  useEffect(() => {
    if (redacaoId) {
      fetchEssayDetails();
    }
  }, [redacaoId]);

  const fetchEssayDetails = async () => {
    try {
      setLoading(true);
      setError(null);

      // Buscar dados da redação
      const { data: essayData, error: essayError } = await supabase
        .from('essays')
        .select('id, tema, texto, status, created_at')
        .eq('id', redacaoId)
        .single();

      if (essayError) throw essayError;

      // Buscar correção separadamente
      const { data: correctionData, error: correctionError } = await supabase
        .from('essay_corrections')
        .select(`
          c1,
          c2,
          c3,
          c4,
          c5,
          nota_geral,
          feedback_geral,
          feedback_c1,
          feedback_c2,
          feedback_c3,
          feedback_c4,
          feedback_c5,
          modelo_usado,
          corrigido_em
        `)
        .eq('essay_id', redacaoId)
        .single();

      // Combinar dados (correção pode não existir ainda)
      const data = {
        ...essayData,
        nota_geral: correctionData?.nota_geral || null,
        essay_versions: correctionData ? [correctionData] : []
      };

      if (!data) {
        setError('Redação não encontrada');
        return;
      }

      setEssay(data);
    } catch (err: any) {
      console.error('Erro ao carregar detalhes da redação:', err);
      setError(err.message || 'Erro ao carregar detalhes da redação');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center space-y-4">
          <Loader2 className="w-8 h-8 animate-spin mx-auto text-primary" />
          <p className="text-muted-foreground">Carregando correção...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Button onClick={() => navigateTo('/aluno/historico')}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Voltar
          </Button>
          <div>
            <h1>Erro ao Carregar Correção</h1>
          </div>
        </div>
        
        <Alert className="border-destructive/50 text-destructive dark:border-destructive [&>svg]:text-destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="flex items-center justify-between">
            <span>{error}</span>
            <Button onClick={fetchEssayDetails}>
              <RefreshCw className="w-4 h-4 mr-2" />
              Tentar Novamente
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  if (!essay || essay.status !== 'concluido' || !essay.essay_versions?.length) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Button onClick={() => navigateTo('/aluno/historico')}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Voltar
          </Button>
          <div>
            <h1>Redação Não Disponível</h1>
          </div>
        </div>
        
        <Card className="border-0 shadow-lg">
          <CardContent className="p-12 text-center">
            <div className="space-y-4">
              <AlertCircle className="w-16 h-16 text-muted-foreground mx-auto" />
              <h3 className="text-xl font-semibold">Correção não disponível</h3>
              <p className="text-muted-foreground">
                Esta redação ainda não foi corrigida ou ocorreu um erro durante o processamento
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Usar a versão mais recente (primeira no array)
  const correction = essay.essay_versions[0];

  const competencias = [
    { 
      id: 'c1', 
      nome: 'Competência 1', 
      descricao: 'Domínio da modalidade escrita formal da língua portuguesa',
      nota: correction.c1,
      feedback: correction.feedback_c1
    },
    { 
      id: 'c2', 
      nome: 'Competência 2', 
      descricao: 'Compreender a proposta de redação e aplicar conceitos das várias áreas de conhecimento',
      nota: correction.c2,
      feedback: correction.feedback_c2
    },
    { 
      id: 'c3', 
      nome: 'Competência 3', 
      descricao: 'Selecionar, relacionar, organizar e interpretar informações em defesa de um ponto de vista',
      nota: correction.c3,
      feedback: correction.feedback_c3
    },
    { 
      id: 'c4', 
      nome: 'Competência 4', 
      descricao: 'Demonstrar conhecimento dos mecanismos linguísticos necessários para a construção da argumentação',
      nota: correction.c4,
      feedback: correction.feedback_c4
    },
    { 
      id: 'c5', 
      nome: 'Competência 5', 
      descricao: 'Elaborar proposta de intervenção respeitando os direitos humanos',
      nota: correction.c5,
      feedback: correction.feedback_c5
    }
  ];

  const notaTotal = correction.c1 + correction.c2 + correction.c3 + correction.c4 + correction.c5;

  const getNotaColor = (nota: number) => {
    if (nota >= 160) return 'text-green-600';
    if (nota >= 120) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getProgressColor = (nota: number) => {
    if (nota >= 160) return 'bg-green-500';
    if (nota >= 120) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  const getBadgeVariant = (nota: number) => {
    if (nota >= 160) return 'default';
    if (nota >= 120) return 'secondary';
    return 'destructive';
  };

  const getSugestoesMelhoria = () => {
    const sugestoes: string[] = [];
    
    // Sugestões baseadas nas notas mais baixas
    const competenciasOrdenadas = [...competencias].sort((a, b) => a.nota - b.nota);
    
    if (competenciasOrdenadas[0].nota < 160) {
      switch (competenciasOrdenadas[0].id) {
        case 'c1':
          sugestoes.push('Revise regras de concordância, regência e ortografia para melhorar o domínio da norma culta');
          break;
        case 'c2':
          sugestoes.push('Diversifique seu repertório sociocultural com referências de diferentes áreas do conhecimento');
          break;
        case 'c3':
          sugestoes.push('Pratique a construção de argumentos mais sólidos e organizados para defender seu ponto de vista');
          break;
        case 'c4':
          sugestoes.push('Utilize conectivos mais variados para melhorar a coesão e articulação entre as ideias');
          break;
        case 'c5':
          sugestoes.push('Detalhe mais sua proposta de intervenção com agentes específicos e meios de execução');
          break;
      }
    }
    
    if (competenciasOrdenadas[1].nota < 140) {
      switch (competenciasOrdenadas[1].id) {
        case 'c1':
          sugestoes.push('Pratique mais exercícios de gramática e revisão textual');
          break;
        case 'c2':
          sugestoes.push('Leia mais sobre temas contemporâneos e construa um banco de repertórios');
          break;
        case 'c3':
          sugestoes.push('Exercite a estruturação de parágrafos argumentativos com tese clara');
          break;
        case 'c4':
          sugestoes.push('Estude operadores argumentativos e elementos de coesão textual');
          break;
        case 'c5':
          sugestoes.push('Analise propostas de intervenção de redações nota 1000 como modelo');
          break;
      }
    }
    
    // Sugestão geral
    sugestoes.push('Continue praticando regularmente para manter a consistência no desempenho');
    
    return sugestoes.slice(0, 3); // Máximo 3 sugestões
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button onClick={() => navigateTo('/aluno/historico')}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Voltar
        </Button>
        <div>
          <h1 className="text-2xl font-bold">Correção Detalhada</h1>
          <p className="text-muted-foreground">{essay.tema}</p>
        </div>
      </div>

      {/* Resumo da Nota */}
      <Card className="border-0 shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Resumo da Avaliação</span>
            <Badge className={`text-lg px-3 py-1 ${notaTotal >= 800 ? 'bg-green-100 text-green-700' : notaTotal >= 600 ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'}`}>
              {notaTotal}/1000
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {competencias.map((comp) => (
              <div key={comp.id} className="text-center">
                <div className={`text-2xl font-bold ${getNotaColor(comp.nota)}`}>
                  {comp.nota}
                </div>
                <div className="text-sm text-muted-foreground">{comp.id.toUpperCase()}</div>
                <Progress 
                  value={(comp.nota / 200) * 100} 
                  className="mt-2 h-2"
                />
              </div>
            ))}
          </div>
          
          <Separator className="my-6" />
          
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950 dark:to-indigo-950 p-6 rounded-lg">
            <h4 className="flex items-center gap-2 mb-3 font-semibold">
              <Bot className="w-5 h-5 text-blue-500" />
              Feedback da IA
            </h4>
            <p className="text-sm leading-relaxed">{correction.feedback_geral}</p>
          </div>
        </CardContent>
      </Card>

      {/* Texto Original */}
      <Card className="border-0 shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BookOpen className="w-5 h-5" />
            Texto Original
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="bg-muted p-6 rounded-lg">
            <h4 className="mb-4 font-semibold text-primary">Tema: {essay.tema}</h4>
            <div className="whitespace-pre-wrap leading-relaxed text-sm">
              {essay.texto}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Análise por Competência */}
      <div className="space-y-6">
        <h2 className="text-xl font-semibold">Análise Detalhada por Competência</h2>
        {competencias.map((comp, index) => (
          <Card key={comp.id} className="border-0 shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div>
                  <span className="text-lg">{comp.nome}</span>
                  <p className="text-sm font-normal text-muted-foreground mt-1">
                    {comp.descricao}
                  </p>
                </div>
                <Badge className={`${getNotaColor(comp.nota).replace('text-', 'bg-').replace('-600', '-100')} ${getNotaColor(comp.nota).replace('text-', 'text-').replace('-600', '-700')}`}>
                  {comp.nota}/200
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center gap-4">
                  <Progress 
                    value={(comp.nota / 200) * 100} 
                    className="flex-1"
                  />
                  <span className={`font-medium ${getNotaColor(comp.nota)}`}>
                    {Math.round((comp.nota / 200) * 100)}%
                  </span>
                </div>
                
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950 dark:to-indigo-950 p-4 rounded-lg border-l-4 border-l-blue-500">
                  <h5 className="font-medium mb-2 text-blue-700 dark:text-blue-300">Análise da IA</h5>
                  <p className="text-sm leading-relaxed">{comp.feedback}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Sugestões de Melhoria */}
      <Card className="border-0 shadow-lg bg-gradient-to-r from-yellow-50 to-orange-50 dark:from-yellow-950 dark:to-orange-950 border-yellow-200 dark:border-yellow-800">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-yellow-700 dark:text-yellow-300">
            <Lightbulb className="w-5 h-5" />
            Sugestões para Próximas Redações
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {getSugestoesMelhoria().map((sugestao, index) => (
              <div key={index} className="flex items-start gap-3">
                <div className="w-2 h-2 bg-yellow-500 rounded-full mt-2 flex-shrink-0"></div>
                <p className="text-sm">{sugestao}</p>
              </div>
            ))}
          </div>
          
          <Separator className="my-6" />
          
          <div className="flex flex-wrap gap-3">
            <Button onClick={() => navigateTo('/aluno/plano')}>
              Ver Plano de Estudos
            </Button>
            <Button onClick={() => navigateTo('/aluno/chat')}>
              Conversar com IA
            </Button>
            <Button onClick={() => navigateTo('/aluno/enviar')}>
              Enviar Nova Redação
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Informações Técnicas */}
      <Card className="border-0 shadow-sm">
        <CardContent className="pt-6">
          <div className="flex flex-wrap justify-between gap-4 text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <Bot className="w-4 h-4" />
              <span>Modelo: {correction.modelo_usado}</span>
            </div>
            <span>Corrigida em: {new Date(correction.corrigido_em).toLocaleString('pt-BR')}</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
