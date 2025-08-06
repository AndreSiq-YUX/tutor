export interface TemaSugerido {
    id: string;
    titulo: string;
    descricao: string;
    imagem: string;
    categoria: 'sociedade' | 'tecnologia' | 'educacao' | 'saude' | 'meio-ambiente' | 'politica';
    dificuldade: 'fácil' | 'médio' | 'difícil';
    ideias: string[];
    dicasEspecificas: string[];
    repertorioSugerido: string[];
    estatisticas: {
      mediaNotas: number;
      totalRedacoes: number;
      aproveitamento: number;
    };
  }
  
  export const temasSugeridos: TemaSugerido[] = [
    {
      id: '1',
      titulo: 'O impacto das redes sociais na saúde mental dos jovens brasileiros',
      descricao: 'Tema que aborda os efeitos positivos e negativos das plataformas digitais no bem-estar psicológico da juventude, considerando aspectos como cyberbullying, comparação social e dependência digital.',
      imagem: 'https://images.unsplash.com/photo-1611162617474-5b21e879e113?w=400&h=250&fit=crop',
      categoria: 'sociedade',
      dificuldade: 'médio',
      ideias: [
        'Cyberbullying e seus impactos psicológicos',
        'Vício em redes sociais entre adolescentes',
        'Comparação social e baixa autoestima',
        'Isolamento social real vs conexão virtual',
        'Pressão por padrões estéticos irreais'
      ],
      dicasEspecificas: [
        'Use dados do Centro de Valorização da Vida (CVV) sobre suicídio juvenil',
        'Mencione a Lei 13.185/2015 sobre bullying nas escolas',
        'Cite estudos da Sociedade Brasileira de Pediatria',
        'Propose regulamentação de conteúdo para menores'
      ],
      repertorioSugerido: [
        'Zygmunt Bauman - "Modernidade Líquida"',
        'Sherry Turkle - "Alone Together"',
        'Filme "Dilema das Redes" (Netflix)',
        'Estatísticas do Instagram sobre bem-estar'
      ],
      estatisticas: {
        mediaNotas: 847,
        totalRedacoes: 1250,
        aproveitamento: 82
      }
    },
    {
      id: '2',
      titulo: 'A democratização do acesso ao ensino superior no Brasil',
      descricao: 'Discussão sobre políticas públicas de inclusão educacional, cotas, FIES, ProUni e os desafios para garantir que todos os brasileiros tenham oportunidade de cursar o ensino superior.',
      imagem: 'https://images.unsplash.com/photo-1523050854058-8df90110c9d1?w=400&h=250&fit=crop',
      categoria: 'educacao',
      dificuldade: 'fácil',
      ideias: [
        'Sistema de cotas raciais e sociais',
        'Programas como ProUni e FIES',
        'Ensino técnico como alternativa',
        'Educação a distância (EAD)',
        'Desigualdades regionais no acesso'
      ],
      dicasEspecificas: [
        'Cite a Lei 12.711/2012 (Lei de Cotas)',
        'Use dados do INEP sobre acesso ao ensino superior',
        'Mencione o Plano Nacional de Educação (PNE)',
        'Propose expansão de universidades federais no interior'
      ],
      repertorioSugerido: [
        'Paulo Freire - "Pedagogia do Oprimido"',
        'Anísio Teixeira - educação pública',
        'Dados do Censo da Educação Superior',
        'Constituição Federal - Art. 205 e 206'
      ],
      estatisticas: {
        mediaNotas: 892,
        totalRedacoes: 2100,
        aproveitamento: 89
      }
    },
    {
      id: '3',
      titulo: 'Sustentabilidade e consumo consciente na sociedade brasileira',
      descricao: 'Reflexão sobre práticas sustentáveis, economia circular, descarte responsável e a necessidade de mudança nos hábitos de consumo para preservação do meio ambiente.',
      imagem: 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=400&h=250&fit=crop',
      categoria: 'meio-ambiente',
      dificuldade: 'médio',
      ideias: [
        'Economia circular vs economia linear',
        'Fast fashion e impactos ambientais',
        'Reciclagem e coleta seletiva',
        'Produtos orgânicos e agricultura sustentável',
        'Pegada ecológica individual'
      ],
      dicasEspecificas: [
        'Mencione a Política Nacional de Resíduos Sólidos',
        'Use dados sobre desmatamento e mudanças climáticas',
        'Cite exemplos de empresas sustentáveis brasileiras',
        'Propose educação ambiental nas escolas'
      ],
      repertorioSugerido: [
        'Relatórios do IPCC sobre clima',
        'Leonardo Boff - teologia da libertação ecológica',
        'Documentário "The True Cost"',
        'Objetivos de Desenvolvimento Sustentável (ODS)'
      ],
      estatisticas: {
        mediaNotas: 823,
        totalRedacoes: 980,
        aproveitamento: 78
      }
    },
    {
      id: '4',
      titulo: 'Inteligência Artificial e o futuro do trabalho no Brasil',
      descricao: 'Análise sobre como a automação e IA estão transformando o mercado de trabalho, criando novas profissões e extinguindo outras, e os desafios para a qualificação profissional.',
      imagem: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=400&h=250&fit=crop',
      categoria: 'tecnologia',
      dificuldade: 'difícil',
      ideias: [
        'Automação de empregos tradicionais',
        'Surgimento de novas profissões digitais',
        'Necessidade de requalificação profissional',
        'Renda básica universal como solução',
        'Impactos na economia brasileira'
      ],
      dicasEspecificas: [
        'Cite estudos do Fórum Econômico Mundial',
        'Mencione iniciativas brasileiras de inovação',
        'Use dados sobre desemprego tecnológico',
        'Propose políticas de transição profissional'
      ],
      repertorioSugerido: [
        'Yuval Noah Harari - "21 Lições para o Século 21"',
        'Klaus Schwab - "Quarta Revolução Industrial"',
        'Filme "Eu, Robô"',
        'Relatórios McKinsey sobre automação'
      ],
      estatisticas: {
        mediaNotas: 765,
        totalRedacoes: 650,
        aproveitamento: 71
      }
    },
    {
      id: '5',
      titulo: 'A importância da saúde mental no ambiente de trabalho brasileiro',
      descricao: 'Discussão sobre burnout, estresse laboral, políticas empresariais de bem-estar e a necessidade de cuidar da saúde psicológica dos trabalhadores.',
      imagem: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&h=250&fit=crop',
      categoria: 'saude',
      dificuldade: 'médio',
      ideias: [
        'Síndrome de burnout como doença ocupacional',
        'Pressão por produtividade excessiva',
        'Home office e isolamento social',
        'Programas de qualidade de vida empresarial',
        'Licenças por problemas psicológicos'
      ],
      dicasEspecificas: [
        'Cite a inclusão do burnout na CID-11',
        'Mencione dados da OMS sobre saúde mental',
        'Use estatísticas do INSS sobre afastamentos',
        'Propose políticas empresariais de prevenção'
      ],
      repertorioSugerido: [
        'OMS - relatórios sobre saúde mental no trabalho',
        'Viktor Frankl - "Em Busca de Sentido"',
        'Filme "Trabalho Interno" (Inside Job)',
        'Normas Regulamentadoras do Ministério do Trabalho'
      ],
      estatisticas: {
        mediaNotas: 856,
        totalRedacoes: 1100,
        aproveitamento: 85
      }
    },
    {
      id: '6',
      titulo: 'Combate à desinformação na era digital brasileira',
      descricao: 'Análise sobre fake news, seus impactos na democracia, saúde pública e sociedade, além das estratégias para promover informação confiável e alfabetização midiática.',
      imagem: 'https://images.unsplash.com/photo-1586339949916-3e9457bef6d3?w=400&h=250&fit=crop',
      categoria: 'politica',
      dificuldade: 'difícil',
      ideias: [
        'Fake news em períodos eleitorais',
        'Desinformação sobre vacinas e saúde',
        'Algoritmos de redes sociais e bolhas informativas',
        'Educação midiática nas escolas',
        'Regulamentação de plataformas digitais'
      ],
      dicasEspecificas: [
        'Cite o Marco Civil da Internet',
        'Mencione iniciativas de fact-checking no Brasil',
        'Use dados sobre desinformação em eleições',
        'Propose políticas de transparência algorítmica'
      ],
      repertorioSugerido: [
        'Umberto Eco - sobre verdade e mentira',
        'George Orwell - "1984"',
        'Documentário "Privacidade Hackeada"',
        'Estudos do Reuters Institute sobre jornalismo'
      ],
      estatisticas: {
        mediaNotas: 798,
        totalRedacoes: 750,
        aproveitamento: 73
      }
    },
    {
      id: '7',
      titulo: 'Inclusão digital e acesso à internet no Brasil',
      descricao: 'Reflexão sobre a exclusão digital, disparidades no acesso à internet entre regiões e classes sociais, e a importância da conectividade para cidadania plena.',
      imagem: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=400&h=250&fit=crop',
      categoria: 'tecnologia',
      dificuldade: 'fácil',
      ideias: [
        'Desigualdade digital entre regiões',
        'Internet como direito fundamental',
        'Educação digital para idosos',
        'Infraestrutura de conectividade rural',
        'Impactos da exclusão digital no mercado de trabalho'
      ],
      dicasEspecificas: [
        'Cite dados da pesquisa TIC Domicílios do CGI.br',
        'Mencione programas governamentais de inclusão digital',
        'Use estatísticas sobre banda larga no interior',
        'Propose políticas de universalização do acesso'
      ],
      repertorioSugerido: [
        'Manuel Castells - "A Sociedade em Rede"',
        'Pierre Lévy - "Cibercultura"',
        'Dados do IBGE sobre acesso à internet',
        'Plano Nacional de Banda Larga'
      ],
      estatisticas: {
        mediaNotas: 834,
        totalRedacoes: 1300,
        aproveitamento: 81
      }
    },
    {
      id: '8',
      titulo: 'Violência contra a mulher e políticas públicas de proteção',
      descricao: 'Discussão sobre feminicídio, violência doméstica, Lei Maria da Penha e a necessidade de políticas mais efetivas para proteger as mulheres brasileiras.',
      imagem: 'https://images.unsplash.com/photo-1594736797933-d0a533a8e5a9?w=400&h=250&fit=crop',
      categoria: 'sociedade',
      dificuldade: 'médio',
      ideias: [
        'Feminicídio como crime hediondo',
        'Efetividade da Lei Maria da Penha',
        'Violência psicológica e patrimonial',
        'Rede de proteção às mulheres',
        'Educação para igualdade de gênero'
      ],
      dicasEspecificas: [
        'Cite a Lei 11.340/2006 (Maria da Penha)',
        'Mencione dados do Mapa da Violência',
        'Use estatísticas da Central de Atendimento à Mulher (180)',
        'Propose amplição de casas de abrigo e delegacias especializadas'
      ],
      repertorioSugerido: [
        'Simone de Beauvoir - "O Segundo Sexo"',
        'Chimamanda Ngozi Adichie - "Sejamos Todos Feministas"',
        'Filme "Que Horas Ela Volta?"',
        'Relatórios da ONU Mulheres Brasil'
      ],
      estatisticas: {
        mediaNotas: 871,
        totalRedacoes: 1450,
        aproveitamento: 87
      }
    }
  ];
  
  export const dicasRedacaoGerais = [
    'Sempre leia o tema com atenção e sublinhe palavras-chave',
    'Faça um pequeno esquema antes de começar a escrever',
    'Use dados estatísticos para fortalecer seus argumentos',
    'Inclua repertório sociocultural pertinente ao tema',
    'Proponha soluções viáveis e específicas na conclusão',
    'Mantenha linguagem formal e impessoal',
    'Conecte parágrafos com elementos coesivos',
    'Respeite os direitos humanos em sua argumentação'
  ];