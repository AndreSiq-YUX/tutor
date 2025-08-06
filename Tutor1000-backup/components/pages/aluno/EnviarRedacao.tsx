import React, { useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card';
import { Button } from '../../ui/button';
import { Input } from '../../ui/input';
import { Label } from '../../ui/label';
import { Badge } from '../../ui/badge';
import { Textarea } from '../../ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../../ui/dialog';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from '../../ui/carousel';
import { ImageWithFallback } from '../../figma/ImageWithFallback';
import { 
  Upload, 
  FileText, 
  Clock, 
  Target, 
  Lightbulb, 
  BookOpen,
  CheckCircle,
  Star,
  TrendingUp,
  Users,
  Award,
  Brain,
  Zap,
  ExternalLink,
  Camera,
  Edit3,
  Play,
  Pause
} from 'lucide-react';
import { temasSugeridos, dicasRedacaoGerais, type TemaSugerido } from '../../../data/temasSugeridos';
import { useApp } from '../../../contexts/AppContext';

// Hook para sticky inteligente - versão simplificada
function useSmartSticky(temaSelecionado: any) {
  const [isSticky, setIsSticky] = useState(false);
  const lastElementRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    // Só funciona em desktop
    if (window.innerWidth < 1280) {
      setIsSticky(false);
      return;
    }

    const handleScroll = () => {
      const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
      const shouldBeSticky = scrollTop > 600;
      setIsSticky(shouldBeSticky);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, [temaSelecionado]);

  return { isSticky, lastElementRef };
}

export function EnviarRedacao() {
  const { navigateTo } = useApp();
  const [temaSelecionado, setTemaSelecionado] = useState<TemaSugerido | null>(null);
  const { isSticky, lastElementRef } = useSmartSticky(temaSelecionado);
  const [temaCustomizado, setTemaCustomizado] = useState('');
  const [conteudoRedacao, setConteudoRedacao] = useState('');
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [showTemaModal, setShowTemaModal] = useState(false);
  const [temaParaModal, setTemaParaModal] = useState<TemaSugerido | null>(null);
  const [modoRedacao, setModoRedacao] = useState<'escrever' | 'foto'>('escrever');
  const [cronometroAtivo, setCronometroAtivo] = useState(false);
  const [tempo, setTempo] = useState(0);


  const handleTemaClick = (tema: TemaSugerido) => {
    setTemaParaModal(tema);
    setShowTemaModal(true);
  };

  const confirmarTema = () => {
    if (temaParaModal) {
      setTemaSelecionado(temaParaModal);
      setTemaCustomizado('');
      setShowTemaModal(false);
    }
  };

  const handleArquivoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setArquivo(file);
    }
  };

  const handleSubmit = () => {
    console.log('Enviando redação...', {
      tema: temaSelecionado?.titulo || temaCustomizado,
      conteudo: conteudoRedacao,
      arquivo
    });
  };

  const formatTempo = (segundos: number) => {
    const horas = Math.floor(segundos / 3600);
    const minutos = Math.floor((segundos % 3600) / 60);
    const segs = segundos % 60;
    return `${horas.toString().padStart(2, '0')}:${minutos.toString().padStart(2, '0')}:${segs.toString().padStart(2, '0')}`;
  };

  const toggleCronometro = () => {
    setCronometroAtivo(!cronometroAtivo);
  };

  React.useEffect(() => {
    let interval: NodeJS.Timeout;
    if (cronometroAtivo) {
      interval = setInterval(() => {
        setTempo(tempo => tempo + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [cronometroAtivo]);

  const getCategoriaColor = (categoria: string) => {
    const cores = {
      'sociedade': 'bg-blue-100 text-blue-800 border-blue-200',
      'tecnologia': 'bg-purple-100 text-purple-800 border-purple-200',
      'educacao': 'bg-green-100 text-green-800 border-green-200',
      'saude': 'bg-red-100 text-red-800 border-red-200',
      'meio-ambiente': 'bg-emerald-100 text-emerald-800 border-emerald-200',
      'politica': 'bg-orange-100 text-orange-800 border-orange-200'
    };
    return cores[categoria as keyof typeof cores] || cores.sociedade;
  };

  const getDificuldadeColor = (dificuldade: string) => {
    const cores = {
      'fácil': 'text-green-600',
      'médio': 'text-yellow-600',
      'difícil': 'text-red-600'
    };
    return cores[dificuldade as keyof typeof cores] || cores.fácil;
  };

  return (
    <div className="centered-content-layout">
      {/* ÁREA PRINCIPAL */}
      <div className="main-content-area">
        <div className="space-y-8">
          {/* HEADER */}
          <div className="space-y-6">
            <div className="text-center space-y-3">
              <div className="inline-flex items-center gap-3 px-4 py-2 bg-primary/10 rounded-full">
                <FileText className="w-5 h-5 text-primary" />
                <span className="text-sm font-medium text-primary">Nova Redação</span>
              </div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-purple-600 bg-clip-text text-transparent">
                Enviar Nova Redação
              </h1>
              <p className="text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
                Escreva sua redação e receba correção detalhada com nossa IA especializada em ENEM
              </p>
            </div>
          </div>

          {/* MODO DE REDAÇÃO */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex gap-2">
                <Button
                  variant={modoRedacao === 'escrever' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setModoRedacao('escrever')}
                  className="flex items-center gap-2"
                >
                  <Edit3 className="w-4 h-4" />
                  Escreva sua redação
                </Button>
                <Button
                  variant={modoRedacao === 'foto' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setModoRedacao('foto')}
                  className="flex items-center gap-2"
                >
                  <Camera className="w-4 h-4" />
                  Enviar foto da redação
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* ESCOLHA DO TEMA */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="w-5 h-5 text-primary" />
                Tema da Redação
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {temaSelecionado ? (
                <div className="p-4 border border-primary/20 bg-primary/5 rounded-lg">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Badge className={getCategoriaColor(temaSelecionado.categoria)} variant="outline">
                          {temaSelecionado.categoria}
                        </Badge>
                        <Badge variant="outline" className={getDificuldadeColor(temaSelecionado.dificuldade)}>
                          {temaSelecionado.dificuldade}
                        </Badge>
                      </div>
                      <h3 className="font-semibold text-lg text-foreground mb-2">
                        {temaSelecionado.titulo}
                      </h3>
                      {temaSelecionado.descricao && (
                        <p className="text-muted-foreground text-sm">
                          {temaSelecionado.descricao}
                        </p>
                      )}
                    </div>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => setTemaSelecionado(null)}
                    >
                      Alterar
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <Label htmlFor="tema-customizado">Digite o tema da sua redação</Label>
                  <Input
                    id="tema-customizado"
                    placeholder="Ex: A importância da educação digital no Brasil contemporâneo..."
                    value={temaCustomizado}
                    onChange={(e) => setTemaCustomizado(e.target.value)}
                  />
                  {temaCustomizado && (
                    <Button 
                      onClick={() => {
                        setTemaSelecionado({
                          id: 'custom',
                          titulo: temaCustomizado,
                          descricao: 'Tema personalizado',
                          imagem: '',
                          categoria: 'sociedade',
                          dificuldade: 'médio',
                          ideias: [],
                          dicasEspecificas: [],
                          repertorioSugerido: [],
                          estatisticas: { mediaNotas: 0, totalRedacoes: 0, aproveitamento: 0 }
                        } as TemaSugerido);
                      }}
                      size="sm"
                    >
                      <CheckCircle className="w-4 h-4 mr-2" />
                      Usar Este Tema
                    </Button>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* ÁREA DE ESCRITA/UPLOAD */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Upload className="w-5 h-5 text-primary" />
                    Sua Redação
                  </CardTitle>
                  <p className="text-sm text-muted-foreground">
                    {modoRedacao === 'escrever' ? 'Escreva diretamente no editor' : 'Envie uma foto da sua redação'}
                  </p>
                </div>
                
                {/* CRONÔMETRO */}
                <div className="flex items-center gap-3 text-sm">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Clock className="w-4 h-4" />
                    <span className="font-mono">{formatTempo(tempo)}</span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={toggleCronometro}
                    className="h-8 px-3"
                  >
                    {cronometroAtivo ? (
                      <Pause className="w-3 h-3" />
                    ) : (
                      <Play className="w-3 h-3" />
                    )}
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {modoRedacao === 'escrever' ? (
                <>
                  {/* ÁREA DE ESCRITA */}
                  <div className="space-y-4">
                    <Label>Escreva sua redação aqui</Label>
                    <div className="redacao-container">
                      <div className="redacao-line-numbers">
                        {Array.from({ length: 30 }, (_, i) => (
                          <div key={i + 1} className="redacao-line-number">
                            {i + 1}
                          </div>
                        ))}
                      </div>
                      <Textarea
                        className="redacao-textarea"
                        placeholder="Comece a escrever sua redação aqui..."
                        value={conteudoRedacao}
                        onChange={(e) => setConteudoRedacao(e.target.value)}
                        rows={30}
                      />
                    </div>
                    <div className="text-sm text-muted-foreground">
                      <span className="font-medium">
                        {conteudoRedacao.split(/\s+/).filter(word => word.length > 0).length} palavras
                      </span>
                      {' '}• Recomendado: 250-400 palavras • {conteudoRedacao.split('\n').length} linhas
                    </div>
                  </div>
                </>
              ) : (
                <>
                  {/* UPLOAD DE FOTO */}
                  <div className="space-y-4">
                    <Label className="flex items-center gap-2">
                      <Camera className="w-4 h-4" />
                      Envie uma foto da sua redação
                    </Label>
                    <div className="border-2 border-dashed border-border rounded-lg p-8 text-center">
                      <Upload className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                      <div className="space-y-2">
                        <p className="text-sm text-muted-foreground">
                          Arraste e solte sua foto aqui ou clique para selecionar
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Formatos aceitos: JPG, PNG, PDF (máx. 10MB)
                        </p>
                      </div>
                      <input
                        type="file"
                        className="hidden"
                        id="file-upload"
                        accept=".jpg,.jpeg,.png,.pdf"
                        onChange={handleArquivoUpload}
                      />
                      <Label
                        htmlFor="file-upload"
                        className="mt-4 inline-flex items-center px-4 py-2 border border-border rounded-md cursor-pointer hover:bg-accent"
                      >
                        Selecionar Arquivo
                      </Label>
                    </div>
                    
                    {arquivo && (
                      <div className="flex items-center gap-2 text-sm text-green-600">
                        <CheckCircle className="w-4 h-4" />
                        Arquivo selecionado: {arquivo.name}
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* BOTÃO ENVIAR */}
              <div ref={lastElementRef}>
                <Button 
                  onClick={handleSubmit}
                  disabled={modoRedacao === 'escrever' ? !conteudoRedacao : !arquivo}
                  size="lg"
                  className="w-full"
                >
                  <Zap className="w-5 h-5 mr-2" />
                  Enviar para Correção com IA
                </Button>
              </div>
            </CardContent>
          </Card>

        </div>
      </div>

      {/* SIDEBAR */}
      <div className={`content-sidebar smart-sticky-sidebar space-y-6 transition-all duration-300 ${
        isSticky ? 'is-sticky' : ''
      }`}>

        {/* TEMAS SUGERIDOS */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Lightbulb className="w-5 h-5 text-primary" />
              Temas Sugeridos
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Temas em alta baseados no ENEM
            </p>
          </CardHeader>
          <CardContent>
            <Carousel className="w-full" opts={{ align: "start" }}>
              <CarouselContent className="-ml-2">
                {Array.from({ length: Math.ceil(temasSugeridos.length / 3) }).map((_, slideIndex) => (
                  <CarouselItem key={slideIndex} className="pl-2 basis-full">
                    <div className="space-y-2">
                      {temasSugeridos.slice(slideIndex * 3, slideIndex * 3 + 3).map((tema) => (
                        <Card 
                          key={tema.id}
                          className="interactive-card cursor-pointer hover:border-primary/30"
                          onClick={() => handleTemaClick(tema)}
                        >
                          <CardContent className="p-3">
                            <div className="flex gap-3">
                              <ImageWithFallback
                                src={tema.imagem}
                                alt={tema.titulo}
                                className="w-16 h-12 object-cover rounded flex-shrink-0"
                              />
                              <div className="flex-1 min-w-0">
                                <h4 className="font-medium text-sm line-clamp-2 mb-1">
                                  {tema.titulo}
                                </h4>
                                <div className="flex items-center gap-2">
                                  <Badge className={getCategoriaColor(tema.categoria)} variant="outline" className="text-xs">
                                    {tema.categoria}
                                  </Badge>
                                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                    <Star className="w-3 h-3" />
                                    <span>{tema.estatisticas.mediaNotas}</span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </CarouselItem>
                ))}
              </CarouselContent>
              <CarouselPrevious className="left-2" />
              <CarouselNext className="right-2" />
            </Carousel>
            <Button 
              variant="outline" 
              size="sm" 
              className="w-full mt-4"
              onClick={() => {
                navigateTo('/aluno/temas');
              }}
            >
              <ExternalLink className="w-4 h-4 mr-2" />
              Ver Todos os Temas
            </Button>
          </CardContent>
        </Card>

        {/* DICAS DE REDAÇÃO - NÃO STICKY */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <BookOpen className="w-5 h-5 text-primary" />
              Dicas de Redação
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {dicasRedacaoGerais.slice(0, 5).map((dica, index) => (
              <div key={index} className="flex items-start gap-3">
                <div className="w-2 h-2 bg-primary rounded-full mt-2 flex-shrink-0"></div>
                <p className="text-sm text-muted-foreground leading-relaxed">{dica}</p>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* DICAS DO TEMA SELECIONADO - NÃO STICKY */}
        {temaSelecionado && temaSelecionado.id !== 'custom' && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Brain className="w-5 h-5 text-primary" />
                Dicas para este Tema
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* IDEIAS PRINCIPAIS */}
              <div>
                <h4 className="font-semibold text-sm mb-2 flex items-center gap-2">
                  <Target className="w-4 h-4" />
                  Ideias Principais
                </h4>
                <div className="space-y-2">
                  {temaSelecionado.ideias.slice(0, 3).map((ideia, index) => (
                    <div key={index} className="flex items-start gap-2">
                      <CheckCircle className="w-3 h-3 text-green-500 mt-1 flex-shrink-0" />
                      <p className="text-xs text-muted-foreground leading-relaxed">{ideia}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* DICAS ESPECÍFICAS */}
              <div>
                <h4 className="font-semibold text-sm mb-2 flex items-center gap-2">
                  <Lightbulb className="w-4 h-4" />
                  Dicas Específicas
                </h4>
                <div className="space-y-2">
                  {temaSelecionado.dicasEspecificas.slice(0, 2).map((dica, index) => (
                    <div key={index} className="flex items-start gap-2">
                      <Star className="w-3 h-3 text-yellow-500 mt-1 flex-shrink-0" />
                      <p className="text-xs text-muted-foreground leading-relaxed">{dica}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* ESTATÍSTICAS DO TEMA */}
              <div className="bg-accent/30 rounded-lg p-3">
                <h4 className="font-semibold text-sm mb-2 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4" />
                  Performance
                </h4>
                <div className="grid grid-cols-2 gap-2 text-center">
                  <div className="p-2 bg-background rounded">
                    <div className="text-sm font-bold text-primary">{temaSelecionado.estatisticas.mediaNotas}</div>
                    <div className="text-xs text-muted-foreground">Média</div>
                  </div>
                  <div className="p-2 bg-background rounded">
                    <div className="text-sm font-bold text-green-600">{temaSelecionado.estatisticas.aproveitamento}%</div>
                    <div className="text-xs text-muted-foreground">Taxa</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* MODAL DE DETALHES DO TEMA */}
      <Dialog open={showTemaModal} onOpenChange={setShowTemaModal}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          {temaParaModal && (
            <>
              <DialogHeader className="space-y-4">
                <div className="relative w-full h-48 rounded-lg overflow-hidden">
                  <ImageWithFallback
                    src={temaParaModal.imagem}
                    alt={temaParaModal.titulo}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-4 left-4 flex gap-2">
                    <Badge className={getCategoriaColor(temaParaModal.categoria)} variant="outline">
                      {temaParaModal.categoria}
                    </Badge>
                    <Badge variant="outline" className={`${getDificuldadeColor(temaParaModal.dificuldade)} bg-white/90`}>
                      {temaParaModal.dificuldade}
                    </Badge>
                  </div>
                </div>
                <DialogTitle className="text-xl">{temaParaModal.titulo}</DialogTitle>
                <DialogDescription className="text-base">
                  {temaParaModal.descricao}
                </DialogDescription>
              </DialogHeader>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                {/* IDEIAS */}
                <div>
                  <h4 className="font-semibold mb-3 flex items-center gap-2">
                    <Target className="w-4 h-4" />
                    Ideias para Desenvolver
                  </h4>
                  <ul className="space-y-2">
                    {temaParaModal.ideias.map((ideia, index) => (
                      <li key={index} className="flex items-start gap-2 text-sm">
                        <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                        {ideia}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* DICAS ESPECÍFICAS */}
                <div>
                  <h4 className="font-semibold mb-3 flex items-center gap-2">
                    <Lightbulb className="w-4 h-4" />
                    Dicas Específicas
                  </h4>
                  <ul className="space-y-2">
                    {temaParaModal.dicasEspecificas.map((dica, index) => (
                      <li key={index} className="flex items-start gap-2 text-sm">
                        <Brain className="w-4 h-4 text-blue-500 mt-0.5 flex-shrink-0" />
                        {dica}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* REPERTÓRIO SUGERIDO */}
                <div>
                  <h4 className="font-semibold mb-3 flex items-center gap-2">
                    <BookOpen className="w-4 h-4" />
                    Repertório Sugerido
                  </h4>
                  <ul className="space-y-2">
                    {temaParaModal.repertorioSugerido.map((item, index) => (
                      <li key={index} className="flex items-start gap-2 text-sm">
                        <Star className="w-4 h-4 text-yellow-500 mt-0.5 flex-shrink-0" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* ESTATÍSTICAS */}
                <div>
                  <h4 className="font-semibold mb-3 flex items-center gap-2">
                    <Award className="w-4 h-4" />
                    Estatísticas do Tema
                  </h4>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center p-3 bg-accent/50 rounded-lg">
                      <span className="text-sm">Média das Notas</span>
                      <span className="font-bold text-primary">{temaParaModal.estatisticas.mediaNotas}</span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-accent/50 rounded-lg">
                      <span className="text-sm">Total de Redações</span>
                      <span className="font-bold">{temaParaModal.estatisticas.totalRedacoes}</span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-accent/50 rounded-lg">
                      <span className="text-sm">Aproveitamento</span>
                      <span className="font-bold text-green-600">{temaParaModal.estatisticas.aproveitamento}%</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex gap-3 mt-6">
                <Button variant="outline" className="flex-1" onClick={() => setShowTemaModal(false)}>
                  Cancelar
                </Button>
                <Button className="flex-1" onClick={confirmarTema}>
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Confirmar Este Tema
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}