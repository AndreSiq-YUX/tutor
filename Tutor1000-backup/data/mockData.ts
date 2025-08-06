export interface Redacao {
    id: string;
    titulo: string;
    tema: string;
    texto: string;
    data: string;
    status: 'pendente' | 'corrigida' | 'erro';
    notas: {
      c1: number;
      c2: number;
      c3: number;
      c4: number;
      c5: number;
      geral: number;
    };
    feedback: {
      c1: string;
      c2: string;
      c3: string;
      c4: string;
      c5: string;
      geral: string;
    };
    alunoId?: string;
    alunoNome?: string;
    turmaId?: string;
    professorFeedback?: string;
    validadaProfessor?: boolean;
  }
  
  export interface AtividadePlano {
    id: string;
    titulo: string;
    competencia: 'C1' | 'C2' | 'C3' | 'C4' | 'C5';
    tipo: 'reescrita' | 'leitura' | 'reflexao' | 'exercicio';
    concluida: boolean;
    descricao: string;
    dificuldade: 'Fácil' | 'Médio' | 'Difícil';
    tempoEstimado: string;
    dataVencimento?: string;
    pontuacao: number;
  }
  
  export interface ChatMessage {
    id: string;
    sender: 'user' | 'ai';
    message: string;
    timestamp: string;
    context?: 'redacao' | 'competencia' | 'geral' | 'repertorio';
    model?: string;
  }
  
  export interface SugestaoChat {
    categoria: string;
    perguntas: string[];
  }
  
  export interface ProgressoTemporal {
    data: string;
    c1: number;
    c2: number;
    c3: number;
    c4: number;
    c5: number;
    geral: number;
    redacaoId: string;
    tema: string;
  }
  
  export interface Conquista {
    id: string;
    titulo: string;
    descricao: string;
    icone: string;
    dataConquista: string;
    categoria: 'redacao' | 'competencia' | 'sequencia' | 'melhoria';
    raridade: 'comum' | 'raro' | 'epico' | 'lendario';
  }
  
  export interface MaterialBiblioteca {
    id: string;
    titulo: string;
    tipo: 'redacao_1000' | 'repertorio' | 'cartilha' | 'artigo' | 'video';
    categoria: string;
    tema?: string;
    autor?: string;
    descricao: string;
    tags: string[];
    dataPublicacao: string;
    favorito: boolean;
    visualizacoes: number;
    downloads?: number;
    avaliacao: number;
    conteudo?: string;
    urlExterna?: string;
  }
  
  export interface EstatisticaDetalhada {
    periodo: string;
    totalRedacoes: number;
    mediaGeral: number;
    melhorNota: number;
    piorNota: number;
    mediasPorCompetencia: {
      c1: number;
      c2: number;
      c3: number;
      c4: number;
      c5: number;
    };
    tempoMedioCorrecao: string;
    temasAbordados: string[];
    rankingNacional: number;
    percentilNacional: number;
  }
  
  export interface PerfilUsuario {
    id: string;
    nome: string;
    email: string;
    telefone?: string;
    dataNascimento?: string;
    escola?: string;
    serie?: string;
    cidade?: string;
    estado?: string;
    foto?: string;
    biografia?: string;
    metaEnem: number;
    configuracoes: {
      notificacoes: {
        correcaoCompleta: boolean;
        novasAtividades: boolean;
        lembretesDiarios: boolean;
        resumoSemanal: boolean;
        marketing: boolean;
      };
      privacidade: {
        perfilPublico: boolean;
        mostrarProgresso: boolean;
        mostrarRanking: boolean;
      };
      tema: 'light' | 'dark' | 'auto';
      idioma: 'pt-BR' | 'en-US';
    };
    estatisticas: {
      totalRedacoes: number;
      diasAtivos: number;
      dataInscricao: string;
      ultimoAcesso: string;
      sequenciaAtual: number;
      maiorSequencia: number;
    };
  }
  
  export interface PlanoDetalhes {
    id: string;
    nome: string;
    preco: number;
    precoAnual?: number;
    descricao: string;
    recursos: string[];
    limites: {
      redacoesMensais: number | 'ilimitado';
      chatIA: number | 'ilimitado';
      materiaisBiblioteca: boolean;
      planoEstudosPersonalizado: boolean;
      relatoriosDetalhados: boolean;
      suportePrioritario: boolean;
      correcaoRapida: boolean;
    };
    popular?: boolean;
    recomendado?: boolean;
    cor: string;
  }
  
  export interface AssinaturaAtual {
    planoId: string;
    dataInicio: string;
    dataRenovacao: string;
    status: 'ativa' | 'cancelada' | 'vencida';
    ciclo: 'mensal' | 'anual';
    usoAtual: {
      redacoes: number;
      chatIA: number;
    };
    historicoPagamentos: HistoricoPagamento[];
  }
  
  export interface HistoricoPagamento {
    id: string;
    data: string;
    valor: number;
    status: 'pago' | 'pendente' | 'cancelado';
    metodoPagamento: string;
    faturaUrl?: string;
  }
  
  // Novas interfaces para Professor
  export interface Turma {
    id: string;
    nome: string;
    descricao: string;
    ano: string;
    totalAlunos: number;
    alunosAtivos: number;
    mediaGeral: number;
    instituicao: string;
    dataCriacao: string;
    corAvatares: string[];
  }
  
  export interface AlunoTurma {
    id: string;
    nome: string;
    email: string;
    turmaId: string;
    totalRedacoes: number;
    ultimaRedacao: string;
    mediaGeral: number;
    progresso: {
      c1: number;
      c2: number;
      c3: number;
      c4: number;
      c5: number;
    };
    status: 'ativo' | 'inativo';
    foto?: string;
  }
  
  export interface ComentarioProfessor {
    id: string;
    redacaoId: string;
    alunoNome: string;
    comentario: string;
    data: string;
    tipo: 'geral' | 'competencia';
    competencia?: 'C1' | 'C2' | 'C3' | 'C4' | 'C5';
    nota?: number;
  }
  
  // Novas interfaces para Admin
  export interface Usuario {
    id: string;
    nome: string;
    email: string;
    perfil: 'aluno' | 'professor' | 'admin';
    status: 'ativo' | 'inativo' | 'suspenso';
    plano?: string;
    instituicao?: string;
    dataCadastro: string;
    ultimoAcesso: string;
    totalRedacoes?: number;
    foto?: string;
  }
  
  export interface Instituicao {
    id: string;
    nome: string;
    tipo: 'escola' | 'cursinho' | 'universidade';
    cidade: string;
    estado: string;
    totalUsuarios: number;
    planoAtual: string;
    status: 'ativa' | 'inativa';
    dataCadastro: string;
    contato: {
      responsavel: string;
      email: string;
      telefone: string;
    };
  }
  
  export interface ConfiguracaoIA {
    id: string;
    nome: string;
    modelo: string;
    versao: string;
    status: 'ativo' | 'inativo';
    configuracoes: {
      temperatura: number;
      maxTokens: number;
      topP: number;
    };
    metricas: {
      totalCorrecoes: number;
      tempoMedio: string;
      acuracia: number;
    };
  }
  
  export interface LogSistema {
    id: string;
    timestamp: string;
    tipo: 'correcao' | 'erro' | 'login' | 'upload' | 'sistema';
    usuario?: string;
    acao: string;
    detalhes: string;
    status: 'sucesso' | 'erro' | 'warning';
    duracao?: number;
  }
  
  export interface ConteudoModeracao {
    id: string;
    tipo: 'redacao' | 'comentario' | 'perfil';
    conteudo: string;
    usuario: string;
    dataSubmissao: string;
    status: 'pendente' | 'aprovado' | 'rejeitado';
    motivo?: string;
    moderador?: string;
    dataModeracao?: string;
  }
  
  export interface MetricaPlataforma {
    periodo: string;
    usuarios: {
      total: number;
      novos: number;
      ativos: number;
      churned: number;
    };
    receita: {
      total: number;
      mrr: number;
      churn: number;
      ltv: number;
    };
    uso: {
      redacoesCorrigidas: number;
      chatInteracoes: number;
      tempoMedioSessao: number;
    };
  }
  
  // Dados existentes mantidos...
  export const mockRedacoes: Redacao[] = [
    {
      id: '1',
      titulo: 'Redação sobre Democracia',
      tema: 'Os desafios da democracia no Brasil contemporâneo',
      texto: 'A democracia brasileira enfrenta diversos desafios no cenário atual...',
      data: '2024-12-10',
      status: 'corrigida',
      notas: {
        c1: 180,
        c2: 160,
        c3: 140,
        c4: 160,
        c5: 180,
        geral: 820
      },
      feedback: {
        c1: 'Demonstrou domínio da modalidade escrita formal da língua portuguesa.',
        c2: 'Compreendeu a proposta de redação e aplicou conceitos das várias áreas de conhecimento.',
        c3: 'Selecionou, relacionou, organizou e interpretou informações em defesa de um ponto de vista.',
        c4: 'Demonstrou conhecimento dos mecanismos linguísticos necessários para a construção da argumentação.',
        c5: 'Elaborou proposta de intervenção respeitando os direitos humanos.',
        geral: 'Excelente redação! Você demonstrou bom domínio da estrutura dissertativa e apresentou argumentos consistentes.'
      },
      alunoId: 'aluno1',
      alunoNome: 'João Silva',
      turmaId: 'turma1',
      validadaProfessor: true
    }
  ];
  
  // Dados mockados para Professor
  export const mockTurmas: Turma[] = [
    {
      id: 'turma1',
      nome: '3º Ano A - Manhã',
      descricao: 'Turma preparatória para o ENEM 2024',
      ano: '2024',
      totalAlunos: 28,
      alunosAtivos: 25,
      mediaGeral: 742,
      instituicao: 'Colégio Objetivo',
      dataCriacao: '2024-02-01',
      corAvatares: ['bg-blue-500', 'bg-green-500', 'bg-purple-500', 'bg-orange-500']
    },
    {
      id: 'turma2',
      nome: '3º Ano B - Tarde',
      descricao: 'Turma intensiva de redação',
      ano: '2024',
      totalAlunos: 32,
      alunosAtivos: 29,
      mediaGeral: 685,
      instituicao: 'Colégio Objetivo',
      dataCriacao: '2024-02-01',
      corAvatares: ['bg-red-500', 'bg-pink-500', 'bg-indigo-500', 'bg-teal-500']
    }
  ];
  
  export const mockAlunosTurma: AlunoTurma[] = [
    {
      id: 'aluno1',
      nome: 'João Silva',
      email: 'joao.silva@email.com',
      turmaId: 'turma1',
      totalRedacoes: 12,
      ultimaRedacao: '2024-12-10',
      mediaGeral: 820,
      progresso: { c1: 180, c2: 160, c3: 140, c4: 160, c5: 180 },
      status: 'ativo'
    },
    {
      id: 'aluno2',
      nome: 'Maria Santos',
      email: 'maria.santos@email.com',
      turmaId: 'turma1',
      totalRedacoes: 8,
      ultimaRedacao: '2024-12-08',
      mediaGeral: 750,
      progresso: { c1: 160, c2: 150, c3: 130, c4: 150, c5: 160 },
      status: 'ativo'
    }
  ];
  
  export const mockComentariosProfessor: ComentarioProfessor[] = [
    {
      id: 'com1',
      redacaoId: '1',
      alunoNome: 'João Silva',
      comentario: 'Excelente argumentação! Continue desenvolvendo o repertório sociocultural.',
      data: '2024-12-10 15:30',
      tipo: 'geral'
    },
    {
      id: 'com2',
      redacaoId: '2',
      alunoNome: 'Maria Santos',
      comentario: 'Atenção aos conectivos na C4. Sugiro variar mais as conjunções.',
      data: '2024-12-08 14:20',
      tipo: 'competencia',
      competencia: 'C4'
    }
  ];
  
  // Dados mockados para Admin
  export const mockUsuarios: Usuario[] = [
    {
      id: 'user1',
      nome: 'João Silva',
      email: 'joao.silva@email.com',
      perfil: 'aluno',
      status: 'ativo',
      plano: 'premium',
      instituicao: 'Colégio Objetivo',
      dataCadastro: '2024-10-01',
      ultimoAcesso: '2024-12-15 14:30',
      totalRedacoes: 12
    },
    {
      id: 'prof1',
      nome: 'Professora Ana',
      email: 'ana.professor@objetivo.com',
      perfil: 'professor',
      status: 'ativo',
      instituicao: 'Colégio Objetivo',
      dataCadastro: '2024-01-15',
      ultimoAcesso: '2024-12-15 16:45'
    }
  ];
  
  export const mockInstituicoes: Instituicao[] = [
    {
      id: 'inst1',
      nome: 'Colégio Objetivo',
      tipo: 'escola',
      cidade: 'São Paulo',
      estado: 'SP',
      totalUsuarios: 145,
      planoAtual: 'institucional',
      status: 'ativa',
      dataCadastro: '2024-01-10',
      contato: {
        responsavel: 'Diretor Carlos',
        email: 'contato@objetivo.com',
        telefone: '(11) 3333-3333'
      }
    }
  ];
  
  export const mockConfiguracaoIA: ConfiguracaoIA[] = [
    {
      id: 'ia1',
      nome: 'Corretor Principal',
      modelo: 'GPT-4o',
      versao: '2024.1',
      status: 'ativo',
      configuracoes: {
        temperatura: 0.3,
        maxTokens: 2048,
        topP: 0.9
      },
      metricas: {
        totalCorrecoes: 15420,
        tempoMedio: '2m 15s',
        acuracia: 94.2
      }
    }
  ];
  
  export const mockLogsSistema: LogSistema[] = [
    {
      id: 'log1',
      timestamp: '2024-12-15 14:30:15',
      tipo: 'correcao',
      usuario: 'João Silva',
      acao: 'Redação corrigida',
      detalhes: 'Redação ID: 1 - Nota: 820',
      status: 'sucesso',
      duracao: 135
    },
    {
      id: 'log2',
      timestamp: '2024-12-15 14:25:08',
      tipo: 'erro',
      usuario: 'Sistema',
      acao: 'Erro na correção',
      detalhes: 'Timeout na API do modelo de IA',
      status: 'erro'
    }
  ];
  
  export const mockConteudoModeracao: ConteudoModeracao[] = [
    {
      id: 'mod1',
      tipo: 'redacao',
      conteudo: 'Redação com possível conteúdo inadequado...',
      usuario: 'Usuário Anônimo',
      dataSubmissao: '2024-12-14 16:20',
      status: 'pendente'
    }
  ];
  
  export const mockMetricasPlataforma: MetricaPlataforma = {
    periodo: 'Dezembro 2024',
    usuarios: {
      total: 15420,
      novos: 1240,
      ativos: 8950,
      churned: 156
    },
    receita: {
      total: 89500,
      mrr: 89500,
      churn: 3.2,
      ltv: 450
    },
    uso: {
      redacoesCorrigidas: 4520,
      chatInteracoes: 28940,
      tempoMedioSessao: 42
    }
  };
  
  // Dados já existentes mantidos...
  export const mockAtividades: AtividadePlano[] = [
    {
      id: '1',
      titulo: 'Reescrever introdução da última redação',
      competencia: 'C3',
      tipo: 'reescrita',
      concluida: false,
      descricao: 'Com base no feedback da sua última redação, reescreva a introdução focando em uma tese mais clara e objetiva.',
      dificuldade: 'Médio',
      tempoEstimado: '30 min',
      dataVencimento: '2024-12-20',
      pontuacao: 50
    }
  ];
  
  export const mockChatMessages: ChatMessage[] = [
    {
      id: '1',
      sender: 'ai',
      message: 'Olá! Sou seu tutor de redação do ENEM. Como posso te ajudar hoje? 😊',
      timestamp: '2024-12-10 14:25',
      context: 'geral',
      model: 'GPT-4o'
    }
  ];
  
  export const mockSugestoesPerguntasChat: SugestaoChat[] = [
    {
      categoria: 'Competências',
      perguntas: [
        'Como melhorar minha nota na competência 1?',
        'Quais são os erros mais comuns na competência 3?'
      ]
    }
  ];
  
  export const mockProgressoTemporal: ProgressoTemporal[] = [
    {
      data: '2024-12-10',
      c1: 180, c2: 160, c3: 140, c4: 160, c5: 180,
      geral: 820, redacaoId: '1', tema: 'Desafios da democracia'
    }
  ];
  
  export const mockConquistas: Conquista[] = [
    {
      id: '1',
      titulo: 'Primeira Redação',
      descricao: 'Enviou sua primeira redação para correção',
      icone: '🎯',
      dataConquista: '2024-10-15',
      categoria: 'redacao',
      raridade: 'comum'
    }
  ];
  
  export const mockBiblioteca: MaterialBiblioteca[] = [
    {
      id: '1',
      titulo: 'Redação Nota 1000 - Democratização do acesso ao cinema',
      tipo: 'redacao_1000',
      categoria: 'Cultura',
      tema: 'Democratização do acesso ao cinema no Brasil',
      autor: 'Maria Silva',
      descricao: 'Redação exemplar que aborda a democratização do cinema brasileiro.',
      tags: ['cinema', 'democratização', 'cultura'],
      dataPublicacao: '2024-11-20',
      favorito: true,
      visualizacoes: 1250,
      downloads: 89,
      avaliacao: 4.9,
      conteudo: 'O cinema brasileiro, apesar de sua rica produção...'
    }
  ];
  
  export const mockEstatisticasDetalhadas: EstatisticaDetalhada[] = [
    {
      periodo: 'Últimos 30 dias',
      totalRedacoes: 4,
      mediaGeral: 770,
      melhorNota: 820,
      piorNota: 720,
      mediasPorCompetencia: {
        c1: 168, c2: 150, c3: 132, c4: 150, c5: 168
      },
      tempoMedioCorrecao: '2h 15min',
      temasAbordados: ['Democracia', 'Tecnologia'],
      rankingNacional: 1247,
      percentilNacional: 85
    }
  ];
  
  export const mockPerfilUsuario: PerfilUsuario = {
    id: '1',
    nome: 'João Silva',
    email: 'joao.silva@email.com',
    telefone: '(11) 99999-9999',
    dataNascimento: '2005-08-15',
    escola: 'Colégio Objetivo',
    serie: '3º Ano',
    cidade: 'São Paulo',
    estado: 'SP',
    biografia: 'Estudante focado em conseguir uma boa nota no ENEM.',
    metaEnem: 850,
    configuracoes: {
      notificacoes: {
        correcaoCompleta: true,
        novasAtividades: true,
        lembretesDiarios: true,
        resumoSemanal: true,
        marketing: false
      },
      privacidade: {
        perfilPublico: false,
        mostrarProgresso: true,
        mostrarRanking: true
      },
      tema: 'light',
      idioma: 'pt-BR'
    },
    estatisticas: {
      totalRedacoes: 12,
      diasAtivos: 45,
      dataInscricao: '2024-10-01',
      ultimoAcesso: '2024-12-15 14:30',
      sequenciaAtual: 7,
      maiorSequencia: 12
    }
  };
  
  export const mockPlanosDisponiveis: PlanoDetalhes[] = [
    {
      id: 'free',
      nome: 'Gratuito',
      preco: 0,
      descricao: 'Ideal para começar sua jornada no ENEM',
      recursos: ['2 correções por mês', 'Chat com IA básico'],
      limites: {
        redacoesMensais: 2,
        chatIA: 10,
        materiaisBiblioteca: false,
        planoEstudosPersonalizado: false,
        relatoriosDetalhados: false,
        suportePrioritario: false,
        correcaoRapida: false
      },
      cor: 'from-gray-500 to-gray-600'
    }
  ];
  
  export const mockAssinaturaAtual: AssinaturaAtual = {
    planoId: 'premium',
    dataInicio: '2024-11-01',
    dataRenovacao: '2024-12-01',
    status: 'ativa',
    ciclo: 'mensal',
    usoAtual: {
      redacoes: 8,
      chatIA: 156
    },
    historicoPagamentos: [
      {
        id: 'pag1',
        data: '2024-12-01',
        valor: 29.90,
        status: 'pago',
        metodoPagamento: 'Cartão de Crédito **** 1234',
        faturaUrl: '#'
      }
    ]
  };
  
  export const mockEstatiticas = {
    mediasPorCompetencia: [
      { competencia: 'C1', media: 170, maximo: 200 },
      { competencia: 'C2', media: 150, maximo: 200 },
      { competencia: 'C3', media: 130, maximo: 200 },
      { competencia: 'C4', media: 150, maximo: 200 },
      { competencia: 'C5', media: 170, maximo: 200 }
    ],
    evolucaoTemporal: [
      { data: '2024-11-01', nota: 650 },
      { data: '2024-12-10', nota: 820 }
    ]
  };