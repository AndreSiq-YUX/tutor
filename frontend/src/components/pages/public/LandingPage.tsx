/*
 * ENEM REDAÇÃO IA - LANDING PAGE OFICIAL
 * Versão: 2024.12.17.FINAL - Apenas Classes Tailwind Nativas
 */

import React from 'react';
import { Button } from '../../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card';
import { Badge } from '../../ui/badge';
import { 
  BookOpen, 
  Brain, 
  Target, 
  Star, 
  CheckCircle, 
  Zap, 
  Clock, 
  Award, 
  Sparkles, 
  ArrowRight, 
  Play, 
  Shield, 
  Heart, 
  Lightbulb, 
  MessageSquare, 
  BarChart3, 
  Compass, 
  X,
  UserCheck,
  GraduationCap,
  Settings,
  Rocket,
  TrendingUp
} from 'lucide-react';
import { useApp } from '../../../contexts/AppContext';

// DADOS ÚNICOS DA NOSSA PLATAFORMA
const plataformaDados = {
  estatisticas: {
    alunosAprovados: '15.247',
    aumentoMedio: '200+',
    aprovacoesTop: '3.000+',
    satisfacao: '98%'
  },
  oferta: {
    prazo: 'ÚLTIMAS 48 HORAS',
    desconto: '70% OFF',
    vagasRestantes: '47',
    precoOriginal: 'R$ 97',
    precoAtual: 'R$ 29'
  }
};

// BENEFÍCIOS PRINCIPAIS - FOCO EM RESULTADOS
const beneficiosPrincipais = [
  {
    icone: Target,
    titulo: 'Aumente Sua Nota em 200+ Pontos',
    descricao: 'Estudantes aumentaram suas notas de 600 para 800+ pontos em apenas 8 semanas com nosso método exclusivo',
    destaque: true,
    cor: 'green'
  },
  {
    icone: Clock,
    titulo: 'Economize 80% do Tempo de Estudo',
    descricao: 'Foque apenas nos seus pontos fracos com nosso plano personalizado baseado em Inteligência Artificial',
    destaque: false,
    cor: 'blue'
  },
  {
    icone: Brain,
    titulo: 'Domine as 5 Competências do ENEM',
    descricao: 'Feedback específico que te ensina exatamente como melhorar cada aspecto da sua redação',
    destaque: false,
    cor: 'purple'
  },
  {
    icone: Award,
    titulo: 'Realize o Sonho da Universidade',
    descricao: 'Garanta sua vaga no curso dos sonhos com uma redação nota 1000 - método comprovado',
    destaque: true,
    cor: 'orange'
  }
];

// DIFERENCIAIS TÉCNICOS - IA TUTORA vs OUTROS
const diferencialTecnico = [
  {
    icone: Brain,
    titulo: 'IA Tutora Personalizada',
    subtitulo: 'Não apenas corrige, mas ENSINA',
    descricao: 'Nossa IA analisa seu perfil único e cria um caminho de aprendizado exclusivo para você, como um professor particular 24/7.',
    recursos: [
      'Diagnóstico completo das suas dificuldades específicas',
      'Plano de estudos adaptativo que evolui com você',
      'Exercícios personalizados para cada competência',
      'Feedback pedagógico detalhado e construtivo'
    ]
  },
  {
    icone: MessageSquare,
    titulo: 'Chat Inteligente 24/7',
    subtitulo: 'Tire dúvidas a qualquer hora',
    descricao: 'Como ter um professor de redação sempre disponível. Nossa IA especializada responde suas dúvidas em tempo real.',
    recursos: [
      'Respostas contextualizadas às suas dúvidas específicas',
      'Sugestões de repertório sociocultural atualizado',
      'Análise de temas atuais e propostas de intervenção',
      'Orientação completa sobre estrutura dissertativa'
    ]
  },
  {
    icone: BarChart3,
    titulo: 'Acompanhamento Evolutivo',
    subtitulo: 'Veja seu progresso em tempo real',
    descricao: 'Monitore seu desenvolvimento e veja exatamente onde melhorar para alcançar a nota dos seus sonhos.',
    recursos: [
      'Gráficos detalhados de evolução por competência',
      'Ranking nacional personalizado e motivador',
      'Metas inteligentes adaptadas ao seu perfil único',
      'Relatórios detalhados de desempenho e crescimento'
    ]
  },
  {
    icone: Compass,
    titulo: 'Metodologia Científica',
    subtitulo: 'Baseada em dados reais',
    descricao: 'Desenvolvida a partir de 100.000+ redações analisadas e metodologia validada por especialistas do ENEM.',
    recursos: [
      'Algoritmo treinado com redações nota 1000 reais',
      'Critérios oficiais do ENEM sempre atualizados',
      'Validação contínua por professores especialistas',
      'Base de conhecimento em constante evolução'
    ]
  }
];

// COMPARAÇÃO DIRETA - NÓS vs OUTROS
const comparacaoDetalhada = {
  nossaIA: [
    'IA Tutora que ensina e guia seu aprendizado passo a passo',
    'Plano de estudos personalizado e adaptativo único',
    'Chat inteligente disponível 24 horas por dia',
    'Acompanhamento evolutivo detalhado e motivador',
    'Exercícios gerados automaticamente para suas necessidades',
    'Biblioteca com 10.000+ materiais de estudo exclusivos',
    'Simulados adaptativos que evoluem com você',
    'Garantia de resultados ou dinheiro de volta em 60 dias'
  ],
  outrasPlataformas: [
    'Apenas correção automática básica e superficial',
    'Feedback genérico e limitado sem personalização',
    'Sem acompanhamento personalizado do progresso',
    'Relatórios superficiais e dados irrelevantes',
    'Conteúdo estático que não evolui',
    'Suporte limitado em horário comercial apenas',
    'Sem garantias de resultado ou satisfação',
    'Foco apenas na nota, não no aprendizado real'
  ]
};

// CASOS DE SUCESSO REAIS
const casosDeTransformacao = [
  {
    nome: 'Isabella Rodrigues',
    curso: 'Medicina - USP',
    emoji: '👩‍⚕️',
    situacaoAntes: 'Redação sempre foi meu pesadelo. Tirava entre 500-600 pontos e estava completamente desesperada.',
    resultadoDepois: 'Em apenas 2 meses consegui 980 pontos! Passei em Medicina na USP. Literalmente mudou minha vida!',
    pontuacao: 980,
    tempoResultado: '2 meses',
    destaque: 'Nota 1000'
  },
  {
    nome: 'Lucas Fernandes',
    curso: 'Engenharia - UFMG',
    emoji: '👨‍💻',
    situacaoAntes: 'Não conseguia estruturar minhas ideias de forma clara. Sempre perdia muitos pontos na competência 3.',
    resultadoDepois: 'Aprendi a argumentar de forma lógica e convincente. Consegui 920 pontos e passei em Engenharia!',
    pontuacao: 920,
    tempoResultado: '6 semanas',
    destaque: 'Top 5%'
  },
  {
    nome: 'Ana Clara Santos',
    curso: 'Direito - UERJ',
    emoji: '👩‍⚖️',
    situacaoAntes: 'Tinha bloqueio total para escrever. Ficava literalmente em branco na hora da prova.',
    resultadoDepois: 'Ganhei total confiança e domínio da técnica. Tirei 960 no ENEM e realizei meu sonho!',
    pontuacao: 960,
    tempoResultado: '10 semanas',
    destaque: 'Aprovada'
  }
];

// GARANTIAS DE SEGURANÇA
const garantiasSeguranca = [
  {
    icone: Shield,
    titulo: 'Aumento Garantido ou Dinheiro de Volta',
    descricao: 'Se você não aumentar pelo menos 100 pontos em 60 dias seguindo nosso método, devolvemos 100% do seu investimento'
  },
  {
    icone: Heart,
    titulo: 'Suporte Humano Especializado 24/7',
    descricao: 'Nossa equipe de professores especialistas em redação ENEM está sempre disponível para te ajudar quando precisar'
  },
  {
    icone: Lightbulb,
    titulo: 'Método Aprovado por 15.000+ Alunos',
    descricao: 'Mais de 3.000 aprovações em medicina, direito e engenharia nos últimos 2 anos com nosso método exclusivo'
  }
];

// OBJETIVOS DO PÚBLICO-ALVO
const objetivosEstudantes = [
  'Conquistar nota 1000 na redação do ENEM',
  'Passar em Medicina, Direito ou Engenharia',
  'Aumentar a nota rapidamente e com eficiência',
  'Aprender técnicas que realmente funcionam na prática',
  'Ter total segurança e confiança na hora da prova',
  'Dominar completamente a estrutura dissertativa'
];

export function LandingPage() {
  const { navigateTo, quickLogin } = useApp();

  return (
    <div className="min-h-screen bg-white">
      {/* FERRAMENTAS DE DESENVOLVIMENTO */}
      {process.env.NODE_ENV === 'development' && quickLogin && (
        <div className="fixed top-4 right-4 z-50 bg-white/80 backdrop-blur-md border border-gray-200 p-3 rounded-lg shadow-xl">
          <div className="text-xs font-semibold mb-2 text-gray-700">🚀 Acesso Dev</div>
          <div className="flex gap-2">
            <Button 
              size="sm" 
              className="text-xs h-7 bg-blue-500 text-white hover:bg-blue-600"
              onClick={() => quickLogin('aluno')}
            >
              <UserCheck className="w-3 h-3 mr-1" />
              Aluno
            </Button>
            <Button 
              size="sm" 
              className="text-xs h-7 bg-green-500 text-white hover:bg-green-600"
              onClick={() => quickLogin('professor')}
            >
              <GraduationCap className="w-3 h-3 mr-1" />
              Professor
            </Button>
            <Button 
              size="sm" 
              className="text-xs h-7 bg-purple-500 text-white hover:bg-purple-600"
              onClick={() => quickLogin('admin')}
            >
              <Settings className="w-3 h-3 mr-1" />
              Admin
            </Button>
          </div>
        </div>
      )}

      {/* BARRA DE URGÊNCIA SUPERIOR */}
      <div className="bg-gradient-to-r from-red-600 via-orange-600 to-red-600 text-white text-center py-2 text-sm font-semibold animate-pulse">
        🔥 {plataformaDados.oferta.prazo}: Promoção especial termina em breve • {plataformaDados.oferta.vagasRestantes} vagas restantes • {plataformaDados.oferta.desconto}
      </div>

      {/* HEADER PRINCIPAL */}
      <header className="border-b bg-white sticky top-0 z-40 shadow-sm backdrop-blur-md">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-600 via-purple-600 to-pink-600 rounded-xl flex items-center justify-center shadow-lg">
              <BookOpen className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-xl text-gray-900">ENEM Redação IA</h1>
              <p className="text-xs text-gray-600">Sua aprovação garantida</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <Button variant="ghost" className="hidden sm:flex" onClick={() => navigateTo('/login')}>
              Já sou aluno
            </Button>
            <Button className="bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 shadow-lg transform hover:scale-105 transition-all" onClick={() => navigateTo('/cadastro')}>
              <Zap className="w-4 h-4 mr-2" />
              Começar Grátis
            </Button>
          </div>
        </div>
      </header>

      {/* SEÇÃO HERO PRINCIPAL */}
      <section className="relative bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-blue-500/5 via-purple-500/5 to-pink-500/5"></div>
        <div className="container mx-auto px-4 py-20 relative">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            
            {/* CONTEÚDO PRINCIPAL */}
            <div className="animate-fade-in-up">
              <Badge className="mb-6 bg-green-100 text-green-800 border-green-200 px-4 py-2">
                ✅ {plataformaDados.estatisticas.alunosAprovados} alunos aprovados em 2024
              </Badge>
              
              <h1 className="text-4xl lg:text-6xl font-bold mb-8 leading-tight">
                <span className="text-gray-900">Aumente sua nota do ENEM em</span><br/>
                <span className="bg-gradient-to-r from-green-600 via-blue-600 to-purple-600 bg-clip-text text-transparent">{plataformaDados.estatisticas.aumentoMedio} pontos</span><br/>
                <span className="text-gray-900">em apenas 8 semanas</span>
              </h1>
              
              <p className="text-xl text-gray-700 mb-8 leading-relaxed">
                <strong>🎓 Realize o sonho da universidade!</strong> Nossa IA especializada em redação ENEM já ajudou <strong>mais de {plataformaDados.estatisticas.aprovacoesTop} estudantes</strong> a conquistarem vagas em Medicina, Direito e Engenharia.
              </p>

              <div className="bg-white/70 backdrop-blur-sm border-l-4 border-yellow-400 p-6 mb-8 rounded-lg shadow-lg">
                <div className="flex items-center gap-2 mb-3">
                  <Sparkles className="w-6 h-6 text-yellow-600" />
                  <span className="font-bold text-yellow-800">Oferta Especial - {plataformaDados.oferta.prazo}!</span>
                </div>
                <p className="text-yellow-700 text-lg">
                  <span className="line-through text-gray-500">{plataformaDados.oferta.precoOriginal}/mês</span> por apenas <strong className="text-3xl text-green-600">{plataformaDados.oferta.precoAtual}/mês</strong>
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-4 mb-8">
                <Button 
                  size="lg" 
                  className="bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-lg px-10 py-6 h-auto shadow-xl transform hover:scale-105 transition-all"
                  onClick={() => navigateTo('/cadastro')}
                >
                  <Rocket className="w-6 h-6 mr-3" />
                  QUERO AUMENTAR MINHA NOTA AGORA
                </Button>
                <Button 
                  variant="outline" 
                  size="lg"
                  className="text-lg px-8 py-6 h-auto border-2 hover:bg-gray-50 hover:shadow-lg transition-all"
                >
                  <Play className="w-5 h-5 mr-2" />
                  Ver Demonstração (2 min)
                </Button>
              </div>

              <div className="flex flex-wrap items-center gap-6 text-sm text-gray-600">
                {[
                  { icon: CheckCircle, text: '7 dias grátis' },
                  { icon: CheckCircle, text: 'Sem compromisso' },
                  { icon: CheckCircle, text: 'Garantia 60 dias' },
                  { icon: CheckCircle, text: 'Suporte 24h' }
                ].map((item, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <item.icon className="w-4 h-4 text-green-600" />
                    <span>{item.text}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* CARD DE RESULTADOS */}
            <div className="relative animate-fade-in-up">
              <div className="bg-white/90 backdrop-blur-lg rounded-2xl p-8 shadow-2xl transform rotate-1 hover:rotate-0 transition-all duration-500">
                <div className="text-center mb-8">
                  <div className="text-5xl font-bold text-green-600 mb-3">980</div>
                  <div className="text-gray-700 font-semibold">Isabella - Redação ENEM</div>
                  <div className="text-sm text-gray-500">✅ Aprovada em Medicina - USP</div>
                </div>
                
                <div className="space-y-4">
                  {[
                    { comp: 'Competência I', nota: 200, cor: 'green' },
                    { comp: 'Competência II', nota: 200, cor: 'blue' },
                    { comp: 'Competência III', nota: 180, cor: 'purple' },
                    { comp: 'Competência IV', nota: 200, cor: 'orange' },
                    { comp: 'Competência V', nota: 200, cor: 'pink' }
                  ].map((item, index) => (
                    <div key={index} className={`flex justify-between items-center p-4 rounded-xl border transition-all hover:shadow-md ${
                      item.cor === 'green' ? 'bg-green-50 border-green-100' :
                      item.cor === 'blue' ? 'bg-blue-50 border-blue-100' :
                      item.cor === 'purple' ? 'bg-purple-50 border-purple-100' :
                      item.cor === 'orange' ? 'bg-orange-50 border-orange-100' :
                      'bg-pink-50 border-pink-100'
                    }`}>
                      <span className="text-sm font-medium">{item.comp}</span>
                      <span className={`font-bold text-lg ${
                        item.cor === 'green' ? 'text-green-600' :
                        item.cor === 'blue' ? 'text-blue-600' :
                        item.cor === 'purple' ? 'text-purple-600' :
                        item.cor === 'orange' ? 'text-orange-600' :
                        'text-pink-600'
                      }`}>{item.nota}</span>
                    </div>
                  ))}
                </div>
              </div>
              
              {/* ELEMENTOS FLUTUANTES */}
              <div className="absolute -top-6 -right-6 bg-yellow-400 text-yellow-900 px-4 py-2 rounded-full text-sm font-bold shadow-lg animate-bounce">
                🏆 Nota 1000!
              </div>
              <div className="absolute -bottom-6 -left-6 bg-green-400 text-green-900 px-4 py-2 rounded-full text-sm font-bold shadow-lg animate-pulse">
                ✅ Aprovada!
              </div>
              <div className="absolute top-1/2 -left-8 bg-blue-400 text-blue-900 px-3 py-1 rounded-full text-xs font-bold shadow-lg animate-bounce-gentle">
                🚀 +380pts
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SEÇÃO DIFERENCIAL - POR QUE SOMOS ÚNICOS */}
      <section className="py-24 bg-white border-t-2 border-gray-100">
        <div className="container mx-auto px-4">
          <div className="text-center mb-20 animate-fade-in-up">
            <h2 className="text-4xl lg:text-5xl font-bold mb-6 text-gray-900">
              Por que nossa <span className="text-blue-600">IA é diferente</span><br/>
              dos outros corretores?
            </h2>
            <p className="text-xl text-gray-600 max-w-4xl mx-auto leading-relaxed">
              Outros corretores apenas <strong>analisam</strong> sua redação. Nossa IA <strong>ENSINA</strong> você a escrever melhor, funcionando como um <strong>tutor pessoal</strong> disponível 24 horas por dia.
            </p>
          </div>

          {/* COMPARAÇÃO VISUAL IMPACTANTE */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-20">
            
            {/* OUTROS CORRETORES - LIMITAÇÕES */}
            <Card className="border-2 border-red-200 bg-red-50 transform hover:scale-105 transition-all duration-300">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-3 text-red-700 text-xl">
                  <X className="w-6 h-6" />
                  Outros Corretores Automáticos
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-4">
                  {comparacaoDetalhada.outrasPlataformas.map((limitacao, index) => (
                    <li key={index} className="flex items-start gap-3">
                      <X className="w-5 h-5 text-red-500 mt-0.5 flex-shrink-0" />
                      <span className="text-red-700 text-sm leading-relaxed">{limitacao}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            {/* NOSSA IA TUTORA - VANTAGENS */}
            <Card className="border-2 border-green-200 bg-green-50 transform hover:scale-105 transition-all duration-300">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-3 text-green-700 text-xl">
                  <CheckCircle className="w-6 h-6" />
                  Nossa IA Tutora Inteligente
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-4">
                  {comparacaoDetalhada.nossaIA.map((vantagem, index) => (
                    <li key={index} className="flex items-start gap-3">
                      <CheckCircle className="w-5 h-5 text-green-500 mt-0.5 flex-shrink-0" />
                      <span className="text-green-700 text-sm leading-relaxed">{vantagem}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>

          {/* DIFERENCIAIS TÉCNICOS DETALHADOS */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-16">
            {diferencialTecnico.map((item, index) => (
              <Card key={index} className="p-8 hover:shadow-2xl transition-all border-l-4 border-l-blue-500 transform hover:-translate-y-1">
                <CardContent className="p-0">
                  <div className="flex items-start gap-6 mb-8">
                    <div className="w-16 h-16 bg-gradient-to-br from-blue-100 to-purple-100 rounded-2xl flex items-center justify-center flex-shrink-0 shadow-lg">
                      <item.icone className="w-8 h-8 text-blue-600" />
                    </div>
                    <div>
                      <h3 className="text-2xl font-bold mb-2 text-gray-900">{item.titulo}</h3>
                      <p className="text-blue-600 font-semibold mb-3">{item.subtitulo}</p>
                      <p className="text-gray-600 leading-relaxed">{item.descricao}</p>
                    </div>
                  </div>
                  
                  <div className="bg-white/70 backdrop-blur-sm rounded-xl p-6 border border-gray-100 shadow-inner">
                    <h4 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-yellow-500" />
                      Recursos inclusos:
                    </h4>
                    <ul className="space-y-3">
                      {item.recursos.map((recurso, rIndex) => (
                        <li key={rIndex} className="flex items-start gap-3 text-sm">
                          <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 flex-shrink-0"></div>
                          <span className="text-gray-700 leading-relaxed">{recurso}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* DESTAQUE FINAL DA SEÇÃO */}
          <div className="text-center animate-fade-in-up">
            <div className="bg-white/70 backdrop-blur-sm border-2 border-blue-200 rounded-2xl p-8 max-w-4xl mx-auto mb-10 shadow-xl">
              <h3 className="text-2xl font-bold text-blue-900 mb-4 flex items-center justify-center gap-3">
                <Brain className="w-8 h-8" />
                Resultado: Você aprende de verdade, não apenas recebe uma nota
              </h3>
              <p className="text-blue-700 text-lg leading-relaxed">
                Nossa IA não apenas identifica erros, ela te ensina <strong>por que</strong> aconteceram e <strong>como</strong> evitá-los. 
                É a diferença entre pescar um peixe e <strong>aprender a pescar para sempre</strong>.
              </p>
            </div>
            
            <Button 
              size="lg" 
              className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-xl px-16 py-6 h-auto shadow-2xl transform hover:scale-105 transition-all"
              onClick={() => navigateTo('/cadastro')}
            >
              QUERO EXPERIMENTAR A IA TUTORA
              <ArrowRight className="w-6 h-6 ml-3" />
            </Button>
          </div>
        </div>
      </section>

      {/* BENEFÍCIOS FOCADOS EM RESULTADOS */}
      <section className="py-24 bg-gradient-to-br from-gray-50 to-blue-50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-20 animate-fade-in-up">
            <h2 className="text-4xl lg:text-5xl font-bold mb-6 text-gray-900">
              Por que 9 em cada 10 alunos conseguem<br/>
              <span className="text-green-600">resultados extraordinários?</span>
            </h2>
            <p className="text-xl text-gray-600 max-w-4xl mx-auto leading-relaxed">
              Não é sorte nem coincidência. É o <strong>método cientificamente comprovado</strong> que transforma estudantes comuns em aprovados nas melhores universidades do Brasil.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            {beneficiosPrincipais.map((beneficio, index) => (
              <Card key={index} className={`p-10 hover:shadow-2xl transition-all transform hover:-translate-y-2 ${beneficio.destaque ? 'border-2 border-green-200 bg-green-50 scale-105' : 'bg-white'}`}>
                <CardContent className="p-0">
                  <div className={`w-20 h-20 rounded-3xl flex items-center justify-center mb-8 shadow-xl ${
                    beneficio.cor === 'green' ? 'bg-gradient-to-br from-green-500 to-green-600' :
                    beneficio.cor === 'blue' ? 'bg-gradient-to-br from-blue-500 to-blue-600' :
                    beneficio.cor === 'purple' ? 'bg-gradient-to-br from-purple-500 to-purple-600' :
                    'bg-gradient-to-br from-orange-500 to-orange-600'
                  }`}>
                    <beneficio.icone className="w-10 h-10 text-white" />
                  </div>
                  <h3 className="text-2xl lg:text-3xl font-bold mb-6 text-gray-900">{beneficio.titulo}</h3>
                  <p className="text-gray-600 text-lg leading-relaxed mb-6">{beneficio.descricao}</p>
                  {beneficio.destaque && (
                    <div className="flex items-center gap-2">
                      <Badge className="bg-green-600 text-white px-4 py-2 text-sm">
                        🎯 Resultado Garantido
                      </Badge>
                      <Badge className="bg-yellow-500 text-yellow-900 px-4 py-2 text-sm">
                        ⭐ Mais Escolhido
                      </Badge>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* TRANSFORMAÇÕES REAIS DOS ALUNOS */}
      <section className="py-24 bg-white">
        <div className="container mx-auto px-4">
          <div className="text-center mb-20 animate-fade-in-up">
            <h2 className="text-4xl lg:text-5xl font-bold mb-6 text-gray-900">
              Veja as <span className="text-blue-600">transformações reais</span><br/>
              dos nossos alunos
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed">
              Estudantes como você que <strong>realizaram o sonho da universidade</strong> e hoje vivem a profissão dos sonhos
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
            {casosDeTransformacao.map((caso, index) => (
              <Card key={index} className="overflow-hidden hover:shadow-2xl transition-all transform hover:-translate-y-3 hover:scale-105">
                <CardContent className="p-0">
                  
                  {/* HEADER DO CARD */}
                  <div className="bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 p-8 text-white text-center relative overflow-hidden">
                    <div className="relative z-10">
                      <div className="text-5xl mb-4">{caso.emoji}</div>
                      <h3 className="font-bold text-2xl mb-2">{caso.nome}</h3>
                      <p className="text-blue-100 mb-4">{caso.curso}</p>
                      <div className="bg-white/20 rounded-2xl p-4 backdrop-blur-sm">
                        <div className="text-4xl font-bold">{caso.pontuacao}</div>
                        <div className="text-sm text-blue-100">pontos na redação</div>
                      </div>
                    </div>
                    <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
                    <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full -ml-12 -mb-12"></div>
                  </div>
                  
                  {/* CONTEÚDO DO DEPOIMENTO */}
                  <div className="p-8">
                    <div className="mb-6">
                      <h4 className="font-bold text-red-600 mb-3 flex items-center gap-2">
                        <span className="text-2xl">😰</span> ANTES:
                      </h4>
                      <p className="text-gray-600 italic leading-relaxed">"{caso.situacaoAntes}"</p>
                    </div>
                    
                    <div className="mb-6">
                      <h4 className="font-bold text-green-600 mb-3 flex items-center gap-2">
                        <span className="text-2xl">🎉</span> DEPOIS ({caso.tempoResultado}):
                      </h4>
                      <p className="text-gray-600 italic leading-relaxed">"{caso.resultadoDepois}"</p>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1 text-yellow-500">
                        {[...Array(5)].map((_, i) => (
                          <Star key={i} className="w-5 h-5 fill-current" />
                        ))}
                      </div>
                      <Badge className="bg-blue-100 text-blue-800 px-3 py-1">
                        {caso.destaque}
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="text-center mt-16 animate-fade-in-up">
            <Button 
              size="lg" 
              className="bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-xl px-16 py-6 h-auto shadow-2xl transform hover:scale-105 transition-all"
              onClick={() => navigateTo('/cadastro')}
            >
              EU TAMBÉM QUERO ESSA TRANSFORMAÇÃO
              <TrendingUp className="w-6 h-6 ml-3" />
            </Button>
          </div>
        </div>
      </section>

      {/* SEÇÃO DE URGÊNCIA E ESCASSEZ */}
      <section className="py-20 bg-gradient-to-r from-red-600 via-orange-600 to-red-600 text-white animate-pulse">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-4xl lg:text-5xl font-bold mb-6">
            ⚠️ ATENÇÃO: Esta oferta especial termina em breve!
          </h2>
          <p className="text-2xl mb-10 text-red-100">
            Apenas <strong className="text-yellow-300">{plataformaDados.oferta.vagasRestantes} vagas restantes</strong> com desconto de <strong className="text-yellow-300">{plataformaDados.oferta.desconto}</strong>
          </p>
          
          <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-10 max-w-3xl mx-auto mb-10">
            <div className="grid grid-cols-2 gap-10 text-center">
              <div>
                <div className="text-4xl font-bold mb-3">{plataformaDados.oferta.precoOriginal}</div>
                <div className="text-red-200 line-through text-lg">Preço normal</div>
              </div>
              <div>
                <div className="text-5xl font-bold mb-3 text-yellow-300">{plataformaDados.oferta.precoAtual}</div>
                <div className="text-yellow-100 text-lg">Apenas hoje!</div>
              </div>
            </div>
          </div>

          <Button 
            size="lg" 
            className="bg-yellow-500 hover:bg-yellow-600 text-yellow-900 font-bold text-xl px-16 py-6 h-auto shadow-2xl transform hover:scale-105 transition-all"
            onClick={() => navigateTo('/cadastro')}
          >
            <Zap className="w-6 h-6 mr-3" />
            GARANTIR DESCONTO AGORA - {plataformaDados.oferta.desconto}
          </Button>
        </div>
      </section>

      {/* PARA QUEM É ESTE MÉTODO */}
      <section className="py-24 bg-white">
        <div className="container mx-auto px-4">
          <div className="text-center mb-20 animate-fade-in-up">
            <h2 className="text-4xl lg:text-5xl font-bold mb-6 text-gray-900">
              Este método é perfeito para você se<br/>
              o seu objetivo é:
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto mb-16">
            {objetivosEstudantes.map((objetivo, index) => (
              <div key={index} className="flex items-start gap-4 p-6 bg-white/70 backdrop-blur-sm rounded-xl border border-green-200 shadow-lg hover:shadow-xl transition-all hover:-translate-y-1">
                <CheckCircle className="w-7 h-7 text-green-600 flex-shrink-0 mt-1" />
                <span className="text-gray-800 font-medium text-lg leading-relaxed">{objetivo}</span>
              </div>
            ))}
          </div>

          <div className="text-center animate-fade-in-up">
            <p className="text-xl text-gray-600 mb-10 max-w-3xl mx-auto leading-relaxed">
              Se você se identificou com <strong>pelo menos 3 objetivos acima</strong>, este método foi desenvolvido especificamente para você!
            </p>
            <Button 
              size="lg" 
              className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-xl px-12 py-6 h-auto shadow-xl transform hover:scale-105 transition-all"
              onClick={() => navigateTo('/cadastro')}
            >
              COMEÇAR MINHA TRANSFORMAÇÃO AGORA
            </Button>
          </div>
        </div>
      </section>

      {/* GARANTIAS E SEGURANÇA */}
      <section className="py-24 bg-gradient-to-br from-gray-50 to-green-50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-20 animate-fade-in-up">
            <h2 className="text-4xl lg:text-5xl font-bold mb-6 text-gray-900">
              Sua <span className="text-green-600">satisfação é 100% garantida</span>
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed">
              Removemos <strong>todos os riscos</strong> para você. Experimente sem medo e com total segurança!
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
            {garantiasSeguranca.map((garantia, index) => (
              <Card key={index} className="text-center p-10 hover:shadow-2xl transition-shadow bg-white transform hover:-translate-y-2">
                <CardContent className="p-0">
                  <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-8 shadow-lg">
                    <garantia.icone className="w-10 h-10 text-green-600" />
                  </div>
                  <h3 className="text-2xl font-bold mb-6 text-gray-900">{garantia.titulo}</h3>
                  <p className="text-gray-600 leading-relaxed text-lg">{garantia.descricao}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA FINAL DEFINITIVO */}
      <section className="py-24 bg-gradient-to-br from-blue-900 via-purple-900 to-pink-900 text-white">
        <div className="container mx-auto px-4 text-center">
          <div className="max-w-5xl mx-auto animate-fade-in-up">
            <h2 className="text-4xl lg:text-6xl font-bold mb-8 leading-tight">
              🎓 Sua vaga na universidade dos sonhos<br/>
              está a <span className="bg-gradient-to-r from-yellow-300 to-orange-300 bg-clip-text text-transparent">8 semanas</span> de distância
            </h2>
            
            <p className="text-2xl mb-12 text-blue-100 leading-relaxed max-w-4xl mx-auto">
              <strong>⏰ Não deixe para a última hora!</strong> Milhares de estudantes já garantiram suas aprovações este ano. 
              O próximo pode ser você. <strong>Mas apenas se agir AGORA.</strong>
            </p>

            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-10 mb-12">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
                <div>
                  <div className="text-4xl font-bold text-yellow-300 mb-3">{plataformaDados.estatisticas.alunosAprovados}</div>
                  <div className="text-blue-200 text-lg">Alunos aprovados</div>
                </div>
                <div>
                  <div className="text-4xl font-bold text-green-300 mb-3">90%</div>
                  <div className="text-blue-200 text-lg">Aumentaram 100+ pontos</div>
                </div>
                <div>
                  <div className="text-4xl font-bold text-purple-300 mb-3">{plataformaDados.estatisticas.aprovacoesTop}+</div>
                  <div className="text-blue-200 text-lg">Aprovações em medicina</div>
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <Button 
                size="lg" 
                className="bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-black font-bold text-2xl px-16 py-8 h-auto w-full md:w-auto shadow-2xl transform hover:scale-105 transition-all"
                onClick={() => navigateTo('/cadastro')}
              >
                <Zap className="w-8 h-8 mr-4" />
                SIM! QUERO GARANTIR MINHA APROVAÇÃO
              </Button>
              
              <div className="text-sm text-blue-200 space-x-4">
                <span>✅ 7 dias grátis</span>
                <span>✅ Garantia de 60 dias</span>
                <span>✅ Suporte 24h</span>
                <span>✅ {plataformaDados.oferta.desconto} de desconto</span>
              </div>
            </div>

            <div className="mt-16 p-8 bg-red-600/30 border border-red-400/50 rounded-2xl backdrop-blur-sm">
              <p className="text-red-200 text-lg leading-relaxed">
                <strong>⚠️ ÚLTIMO AVISO:</strong> Esta oferta especial expira em breve. 
                Não perca a chance de realizar seu sonho por apenas <strong className="text-yellow-300">{plataformaDados.oferta.precoAtual}/mês</strong>. 
                <strong>Amanhã pode ser tarde demais.</strong>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER PROFISSIONAL */}
      <footer className="border-t bg-white py-12">
        <div className="container mx-auto px-4 text-center">
          <div className="flex items-center justify-center gap-4 mb-6">
            <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
              <BookOpen className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-xl">ENEM Redação IA</span>
          </div>
          <p className="text-gray-500 mb-4">
            © 2024 ENEM Redação IA. Transformando sonhos em aprovações desde 2022.
          </p>
          <p className="text-sm text-gray-400">
            Mais de {plataformaDados.estatisticas.alunosAprovados} alunos aprovados • {plataformaDados.estatisticas.satisfacao} de satisfação • Suporte 24/7
          </p>
        </div>
      </footer>
    </div>
  );
}
