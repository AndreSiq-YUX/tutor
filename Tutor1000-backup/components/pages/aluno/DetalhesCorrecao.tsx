import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card';
import { Button } from '../../ui/button';
import { Badge } from '../../ui/badge';
import { Progress } from '../../ui/progress';
import { Separator } from '../../ui/separator';
import { mockRedacoes } from '../../../data/mockData';
import { ArrowLeft, BookOpen, Lightbulb, TrendingUp } from 'lucide-react';
import { useApp } from '../../../contexts/AppContext';

export function DetalhesCorrecao() {
  const { currentRoute, navigateTo } = useApp();
  
  // Extrair ID da rota (simulado)
  const redacaoId = currentRoute.split('/').pop();
  const redacao = mockRedacoes.find(r => r.id === redacaoId);

  if (!redacao || redacao.status !== 'corrigida') {
    return (
      <div className="text-center py-12">
        <h2>Redação não encontrada ou ainda não corrigida</h2>
        <Button 
          className="mt-4"
          onClick={() => navigateTo('/aluno/historico')}
        >
          Voltar ao Histórico
        </Button>
      </div>
    );
  }

  const competencias = [
    { 
      id: 'c1', 
      nome: 'Competência 1', 
      descricao: 'Domínio da modalidade escrita formal da língua portuguesa',
      nota: redacao.notas.c1,
      feedback: redacao.feedback.c1
    },
    { 
      id: 'c2', 
      nome: 'Competência 2', 
      descricao: 'Compreender a proposta de redação e aplicar conceitos das várias áreas de conhecimento',
      nota: redacao.notas.c2,
      feedback: redacao.feedback.c2
    },
    { 
      id: 'c3', 
      nome: 'Competência 3', 
      descricao: 'Selecionar, relacionar, organizar e interpretar informações em defesa de um ponto de vista',
      nota: redacao.notas.c3,
      feedback: redacao.feedback.c3
    },
    { 
      id: 'c4', 
      nome: 'Competência 4', 
      descricao: 'Demonstrar conhecimento dos mecanismos linguísticos necessários para a construção da argumentação',
      nota: redacao.notas.c4,
      feedback: redacao.feedback.c4
    },
    { 
      id: 'c5', 
      nome: 'Competência 5', 
      descricao: 'Elaborar proposta de intervenção respeitando os direitos humanos',
      nota: redacao.notas.c5,
      feedback: redacao.feedback.c5
    }
  ];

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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button 
          variant="outline" 
          onClick={() => navigateTo('/aluno/historico')}
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Voltar
        </Button>
        <div>
          <h1>Correção Detalhada</h1>
          <p className="text-muted-foreground">{redacao.tema}</p>
        </div>
      </div>

      {/* Resumo da Nota */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Resumo da Avaliação</span>
            <Badge variant={redacao.notas.geral >= 800 ? 'default' : 'secondary'} className="text-lg px-3 py-1">
              {redacao.notas.geral}/1000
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
          
          <div className="bg-muted p-4 rounded-lg">
            <h4 className="flex items-center gap-2 mb-2">
              <TrendingUp className="w-4 h-4" />
              Feedback Geral
            </h4>
            <p>{redacao.feedback.geral}</p>
          </div>
        </CardContent>
      </Card>

      {/* Texto Original */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BookOpen className="w-5 h-5" />
            Texto Original
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="bg-muted p-4 rounded-lg">
            <h4 className="mb-4">Tema: {redacao.tema}</h4>
            <div className="whitespace-pre-wrap leading-relaxed">
              {redacao.texto}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Análise por Competência */}
      <div className="space-y-6">
        {competencias.map((comp, index) => (
          <Card key={comp.id}>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div>
                  <span>{comp.nome}</span>
                  <p className="text-sm font-normal text-muted-foreground mt-1">
                    {comp.descricao}
                  </p>
                </div>
                <Badge variant={comp.nota >= 160 ? 'default' : comp.nota >= 120 ? 'secondary' : 'destructive'}>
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
                
                <div className="bg-blue-50 p-4 rounded-lg border-l-4 border-l-blue-500">
                  <h5 className="font-medium mb-2">Análise da IA</h5>
                  <p>{comp.feedback}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Sugestões de Melhoria */}
      <Card className="bg-gradient-to-r from-yellow-50 to-orange-50 border-yellow-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lightbulb className="w-5 h-5 text-yellow-600" />
            Sugestões para Próximas Redações
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-2 h-2 bg-yellow-500 rounded-full mt-2"></div>
              <p>Diversifique seu repertório sociocultural com referências de diferentes áreas (filosofia, sociologia, história).</p>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-2 h-2 bg-yellow-500 rounded-full mt-2"></div>
              <p>Pratique mais conectivos para melhorar a coesão entre parágrafos.</p>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-2 h-2 bg-yellow-500 rounded-full mt-2"></div>
              <p>Detalhe mais sua proposta de intervenção com agentes específicos e meios de execução.</p>
            </div>
          </div>
          
          <Separator className="my-4" />
          
          <div className="flex gap-3">
            <Button onClick={() => navigateTo('/aluno/plano')}>
              Ver Plano de Estudos
            </Button>
            <Button variant="outline" onClick={() => navigateTo('/aluno/chat')}>
              Conversar com IA
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Informações Técnicas */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex justify-between text-sm text-muted-foreground">
            <span>Modelo: GPT-4o (OpenAI)</span>
            <span>Corrigida em: {new Date(redacao.data).toLocaleDateString('pt-BR')}</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}