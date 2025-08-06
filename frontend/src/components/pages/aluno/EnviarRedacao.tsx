import React, { useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card';
import { Button } from '../../ui/button';
import { Input } from '../../ui/input';
import { Label } from '../../ui/label';
import { Badge } from '../../ui/badge';
import { Textarea } from '../../ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../../ui/dialog';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from '../../ui/carousel';
import { Progress } from '../../ui/progress';
import { Separator } from '../../ui/separator';
import { ImageWithFallback } from '../../figma/ImageWithFallback';
import { Alert, AlertDescription } from '../../ui/alert';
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
  Pause,
  Loader2,
  Send,
  AlertCircle,
  Bot
} from 'lucide-react';
import { temasSugeridos, dicasRedacaoGerais, type TemaSugerido } from '../../../data/temasSugeridos';
import { useApp } from '../../../contexts/AppContext';
import { supabase } from '../../../services/supabase';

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
  const { user, navigateTo } = useApp();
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
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [correcaoCompleta, setCorrecaoCompleta] = useState<any>(null);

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
      // Verificar se é imagem
      if (!file.type.startsWith('image/')) {
        setError('Por favor, selecione apenas arquivos de imagem (JPG, PNG, etc.)');
        return;
      }
      
      // Verificar tamanho (máximo 5MB)
      if (file.size > 5 * 1024 * 1024) {
        setError('O arquivo deve ter no máximo 5MB');
        return;
      }
      
      setArquivo(file);
      setError(null);
    }
  };

  const processarImagemOCR = async (arquivo: File): Promise<string> => {
    try {
      // Converter imagem para base64
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(arquivo);
      });

      // Chamar Edge Function OCR
      const { data, error } = await supabase.functions.invoke('ocr', {
        body: { 
          image: base64,
          options: {
            language: 'pt',
            enhance_quality: true,
            extract_structure: true
          }
        }
      });

      if (error) throw error;
      
      if (!data.success) {
        throw new Error(data.error || 'Erro ao processar imagem');
      }
      
      return data.text || '';
    } catch (error) {
      console.error('Erro no OCR:', error);
      throw new Error('Erro ao processar imagem. Tente novamente.');
    }
  };

  const handleSubmit = async () => {
    if (!user) {
      setError('Usuário não autenticado');
      return;
    }

    const temaFinal = temaSelecionado?.titulo || temaCustomizado;
    
    if (!temaFinal) {
      setError('Selecione um tema para a redação');
      return;
    }

    if (modoRedacao === 'escrever' && !conteudoRedacao.trim()) {
      setError('Digite o conteúdo da redação');
      return;
    }

    if (modoRedacao === 'foto' && !arquivo) {
      setError('Selecione uma imagem da redação');
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);
      setSuccess(null);

      let textoRedacao = conteudoRedacao;

      // Se for modo foto, processar OCR primeiro
      if (modoRedacao === 'foto' && arquivo) {
        textoRedacao = await processarImagemOCR(arquivo);
        
        if (!textoRedacao.trim()) {
          throw new Error('Não foi possível extrair texto da imagem. Tente uma imagem mais clara.');
        }
      }

      // Inserir redação no banco
      const { data: essayData, error: essayError } = await supabase
        .from('essays')
        .insert({
          user_id: user.id,
          tema: temaFinal,
          texto: textoRedacao,
          status: 'pendente',
          tempo_escrita: tempo,
          modo_envio: modoRedacao,
          categoria_tema: temaSelecionado?.categoria || 'personalizado'
        })
        .select()
        .single();

      if (essayError) throw essayError;

      // Chamar Edge Function para correção
      const { data: correcaoData, error: correcaoError } = await supabase.functions.invoke('corrigir-redacao', {
        body: {
          essay_id: essayData.id,
          texto: textoRedacao,
          tema: temaFinal,
          user_id: user.id
        }
      });

      if (correcaoError) {
        console.error('Erro na correção:', correcaoError);
        // Atualizar status para erro
        await supabase
          .from('essays')
          .update({ status: 'erro', erro_detalhes: correcaoError.message })
          .eq('id', essayData.id);
        
        throw new Error('Erro ao processar correção. Tente novamente.');
      }

      // Aguardar a correção ser processada (pode ser assíncrona)
      let correctionData = null;
      let tentativas = 0;
      const maxTentativas = 30; // 30 segundos máximo

      while (!correctionData && tentativas < maxTentativas) {
        await new Promise(resolve => setTimeout(resolve, 1000)); // Aguardar 1 segundo
        
        const { data: correction, error: correctionError } = await supabase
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
          .eq('essay_id', essayData.id)
          .single();

        if (!correctionError && correction) {
          correctionData = correction;
          break;
        }
        
        tentativas++;
      }

      if (!correctionData) {
        throw new Error('Correção está sendo processada. Verifique o histórico em alguns minutos.');
      }

      // Preparar dados da correção para exibição
      const dadosCorrecao = {
        id: essayData.id,
        tema: temaFinal,
        texto: textoRedacao,
        status: 'concluido',
        created_at: essayData.created_at,
        nota_geral: correctionData.nota_geral,
        essay_versions: [correctionData]
      };

      // Mostrar correção na mesma página
      setCorrecaoCompleta(dadosCorrecao);
      setSuccess('Redação enviada e corrigida com sucesso! Veja o resultado abaixo.');
      
      // Limpar formulário
      setConteudoRedacao('');
      setTemaCustomizado('');
      setTemaSelecionado(null);
      setArquivo(null);
      setTempo(0);
      setCronometroAtivo(false);

    } catch (err) {
      console.error('Erro ao enviar redação:', err);
      setError(err instanceof Error ? err.message : 'Erro ao enviar redação. Tente novamente.');
    } finally {
      setIsSubmitting(false);
    }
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

  const isFormValid = () => {
    const temaFinal = temaSelecionado?.titulo || temaCustomizado;
    if (!temaFinal) return false;
    
    if (modoRedacao === 'escrever') {
      return conteudoRedacao.trim().length > 0 && cronometroAtivo;
    } else {
      return arquivo !== null;
    }
  };

  return (
    <div className="centered-content-layout">
      {/* ÁREA PRINCIPAL */}
      <div className="main-content-area">
        <div className="space-y-8">
          {/* HEADER - SEM O BADGE "NOVA REDAÇÃO" */}
          <div className="space-y-6">
            <div className="text-center space-y-3">
              <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-purple-600 bg-clip-text text-transparent">
                Enviar Nova Redação
              </h1>
              <p className="text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
                Escreva sua redação e receba correção detalhada com nossa IA especializada em ENEM
              </p>
            </div>

            {/* ALERTAS */}
            {error && (
              <Alert className="bg-red-50 border-red-200 dark:bg-red-950 dark:border-red-800">
                <AlertCircle className="w-4 h-4 text-red-600" />
                <AlertDescription className="text-red-800 dark:text-red-200">
                  {error}
                </AlertDescription>
              </Alert>
            )}

            {success && (
              <Alert className="bg-green-50 border-green-200 dark:bg-green-950 dark:border-green-800">
                <CheckCircle className="w-4 h-4 text-green-600" />
                <AlertDescription className="text-green-800 dark:text-green-200">
                  {success}
                </AlertDescription>
              </Alert>
            )}
          </div>

          {/* TEMA E MODO DE REDAÇÃO UNIFICADOS */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="w-5 h-5 text-primary" />
                Configuração da Redação
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* MODO DE REDAÇÃO */}
              <div className="space-y-3">
                <Label className="text-sm font-medium">Modo de envio:</Label>
                <div className="flex gap-2">
                  <Button
                    onClick={() => setModoRedacao('escrever')}
                    disabled={isSubmitting}
                    className={`flex items-center gap-2 ${
                      modoRedacao === 'escrever' 
                        ? 'bg-primary text-primary-foreground' 
                        : 'bg-muted text-muted-foreground hover:bg-muted/80'
                    }`}
                  >
                    <Edit3 className="w-4 h-4" />
                    Escrever redação
                  </Button>
                  <Button
                    onClick={() => setModoRedacao('foto')}
                    disabled={isSubmitting}
                    className={`flex items-center gap-2 ${
                      modoRedacao === 'foto' 
                        ? 'bg-primary text-primary-foreground' 
                        : 'bg-muted text-muted-foreground hover:bg-muted/80'
                    }`}
                  >
                    <Camera className="w-4 h-4" />
                    Enviar foto da redação
                  </Button>
                </div>
              </div>

              {/* ESCOLHA DO TEMA */}
              <div className="space-y-3">
                <Label className="text-sm font-medium">Tema da redação:</Label>
                {temaSelecionado ? (
                  <div className="p-4 bg-primary/5 rounded-lg border border-primary/20">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-semibold text-primary">{temaSelecionado.titulo}</h3>
                        <p className="text-sm text-muted-foreground mt-1">
                          {temaSelecionado.categoria} • {temaSelecionado.dificuldade}
                        </p>
                      </div>
                      <Button 
                        onClick={() => setTemaSelecionado(null)}
                        disabled={isSubmitting}
                        size="sm"
                        className="bg-muted text-muted-foreground hover:bg-muted/80"
                      >
                        Trocar Tema
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Input
                      id="tema-customizado"
                      value={temaCustomizado}
                      onChange={(e) => setTemaCustomizado(e.target.value)}
                      placeholder="Ex: A importância da educação digital no Brasil"
                      disabled={isSubmitting}
                    />
                    <p className="text-xs text-muted-foreground">
                      Digite seu próprio tema ou selecione um tema sugerido na lateral
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* ÁREA DE ESCRITA/UPLOAD COM CRONÔMETRO */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  {modoRedacao === 'escrever' ? (
                    <>
                      <Edit3 className="w-5 h-5 text-primary" />
                      Escreva sua Redação
                    </>
                  ) : (
                    <>
                      <Camera className="w-5 h-5 text-primary" />
                      Enviar Foto da Redação
                    </>
                  )}
                </CardTitle>
                
                {/* CRONÔMETRO INTEGRADO */}
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <div className="font-mono text-lg font-semibold">
                      {formatTempo(tempo)}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Tempo de escrita
                    </div>
                  </div>
                  <Button
                    onClick={toggleCronometro}
                    disabled={isSubmitting}
                    size="sm"
                    className={`flex items-center gap-1 ${
                      cronometroAtivo 
                        ? 'bg-red-500 hover:bg-red-600 text-white' 
                        : 'bg-green-500 hover:bg-green-600 text-white'
                    }`}
                  >
                    {cronometroAtivo ? (
                      <>
                        <Pause className="w-3 h-3" />
                        Pausar
                      </>
                    ) : (
                      <>
                        <Play className="w-3 h-3" />
                        Iniciar
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {modoRedacao === 'escrever' ? (
                <div className="space-y-4">
                  {!cronometroAtivo && (
                    <Alert className="bg-yellow-50 border-yellow-200 dark:bg-yellow-950 dark:border-yellow-800">
                      <Clock className="w-4 h-4 text-yellow-600" />
                      <AlertDescription className="text-yellow-800 dark:text-yellow-200">
                        Inicie o cronômetro para começar a escrever sua redação
                      </AlertDescription>
                    </Alert>
                  )}
                  
                  {/* CONTAINER DE REDAÇÃO COM LINHAS */}
                  <div className="redacao-container">
                    {/* NÚMEROS DAS LINHAS */}
                    <div className="redacao-line-numbers">
                      {Array.from({ length: 30 }, (_, i) => (
                        <div key={i + 1} className="redacao-line-number">
                          {i + 1}
                        </div>
                      ))}
                    </div>
                    
                    {/* TEXTAREA */}
                    <Textarea
                      value={conteudoRedacao}
                      onChange={(e) => setConteudoRedacao(e.target.value)}
                      placeholder={cronometroAtivo ? "Comece a escrever sua redação aqui..." : "Inicie o cronômetro para começar a escrever..."}
                      className="redacao-textarea border-none focus:ring-0 focus:outline-none"
                      disabled={isSubmitting || !cronometroAtivo}
                    />
                  </div>
                  
                  <div className="flex items-center justify-between text-sm text-muted-foreground">
                    <span>30 linhas disponíveis</span>
                    <span>{conteudoRedacao.length} caracteres</span>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-6">
                    <div className="text-center">
                      <Upload className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                      <Label htmlFor="arquivo-redacao" className="cursor-pointer">
                        <span className="text-sm font-medium">
                          Clique para enviar uma foto da redação
                        </span>
                        <Input
                          id="arquivo-redacao"
                          type="file"
                          accept="image/*"
                          onChange={handleArquivoUpload}
                          className="hidden"
                          disabled={isSubmitting}
                        />
                      </Label>
                      <p className="text-xs text-muted-foreground mt-2">
                        PNG, JPG até 5MB
                      </p>
                    </div>
                  </div>
                  
                  {arquivo && (
                    <div className="p-4 bg-green-50 dark:bg-green-950 rounded-lg border border-green-200 dark:border-green-800">
                      <div className="flex items-center gap-3">
                        <CheckCircle className="w-5 h-5 text-green-600" />
                        <div>
                          <p className="font-medium text-green-800 dark:text-green-200">
                            Arquivo selecionado
                          </p>
                          <p className="text-sm text-green-600 dark:text-green-400">
                            {arquivo.name} ({(arquivo.size / 1024 / 1024).toFixed(2)} MB)
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* BOTÃO DE ENVIO */}
          <Card>
            <CardContent className="pt-6">
              <Button
                onClick={handleSubmit}
                disabled={!isFormValid() || isSubmitting}
                className="w-full py-6 text-lg font-semibold"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    {modoRedacao === 'foto' ? 'Processando imagem e corrigindo...' : 'Enviando e corrigindo redação...'}
                  </>
                ) : (
                  <>
                    <Send className="w-5 h-5 mr-2" />
                    Enviar Redação para Correção
                  </>
                )}
              </Button>
              
              {!isFormValid() && (
                <p className="text-sm text-muted-foreground mt-2 text-center">
                  {!temaSelecionado && !temaCustomizado 
                    ? 'Selecione um tema para continuar' 
                    : modoRedacao === 'escrever' 
                      ? (!cronometroAtivo ? 'Inicie o cronômetro para escrever' : 'Digite o conteúdo da redação')
                      : 'Selecione uma imagem da redação'
                  }
                </p>
              )}
            </CardContent>
          </Card>

          {/* CORREÇÃO COMPLETA */}
          {correcaoCompleta && (
            <div className="space-y-6 mt-12">
              <Separator className="my-8" />
              
              <div className="text-center space-y-3">
                <h2 className="text-3xl font-bold bg-gradient-to-r from-green-600 to-blue-600 bg-clip-text text-transparent">
                  Correção Completa
                </h2>
                <p className="text-lg text-muted-foreground">
                  Sua redação foi corrigida com sucesso! Veja os detalhes abaixo.
                </p>
              </div>

              {(() => {
                const correction = correcaoCompleta.essay_versions[0];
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

                return (
                  <>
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
                          <h4 className="mb-4 font-semibold text-primary">Tema: {correcaoCompleta.tema}</h4>
                          <div className="whitespace-pre-wrap leading-relaxed text-sm">
                            {correcaoCompleta.texto}
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Análise por Competência */}
                    <div className="space-y-6">
                      <h3 className="text-xl font-semibold">Análise Detalhada por Competência</h3>
                      {competencias.map((comp) => (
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

                    {/* Ações */}
                    <Card className="border-0 shadow-lg bg-gradient-to-r from-green-50 to-blue-50 dark:from-green-950 dark:to-blue-950">
                      <CardContent className="pt-6">
                        <div className="text-center space-y-4">
                          <h4 className="text-lg font-semibold">Próximos Passos</h4>
                          <div className="flex flex-wrap justify-center gap-3">
                            <Button onClick={() => navigateTo('/aluno/historico')}>
                              Ver Histórico Completo
                            </Button>
                            <Button onClick={() => navigateTo('/aluno/chat')}>
                              Conversar com IA
                            </Button>
                            <Button onClick={() => window.location.reload()}>
                              Enviar Nova Redação
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </>
                );
              })()}
            </div>
          )}
        </div>
      </div>

      {/* SIDEBAR - STICKY */}
      <div className={`sidebar-area ${isSticky ? 'sticky' : ''}`}>
        <div className="space-y-5">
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
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {temasSugeridos.slice(0, 8).map((tema) => (
                  <Card 
                    key={tema.id}
                    className="interactive-card cursor-pointer hover:border-primary/30"
                    onClick={() => !isSubmitting && handleTemaClick(tema)}
                  >
                    <CardContent className="p-3">
                      <div className="space-y-2">
                        <h4 className="font-medium text-sm line-clamp-2">
                          {tema.titulo}
                        </h4>
                        <div className="flex items-center justify-between">
                          <Badge className={`${getCategoriaColor(tema.categoria)} text-xs`} variant="outline">
                            {tema.categoria}
                          </Badge>
                          <div className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Star className="w-3 h-3" />
                            <span>{tema.estatisticas.mediaNotas}</span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
              <Button 
                className="w-full mt-4 bg-muted text-muted-foreground hover:bg-muted/80"
                onClick={() => {
                  navigateTo('/aluno/temas');
                }}
                disabled={isSubmitting}
              >
                <ExternalLink className="w-4 h-4 mr-2" />
                Ver Todos os Temas
              </Button>
            </CardContent>
          </Card>

          {/* DICAS DE REDAÇÃO */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <BookOpen className="w-5 h-5 text-primary" />
                Dicas de Redação
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {dicasRedacaoGerais.slice(0, 4).map((dica, index) => (
                <div key={index} className="flex items-start gap-3">
                  <div className="w-2 h-2 bg-primary rounded-full mt-2 flex-shrink-0"></div>
                  <p className="text-sm text-muted-foreground leading-relaxed">{dica}</p>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* DICAS DO TEMA SELECIONADO */}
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
                        <p className="text-sm text-muted-foreground leading-relaxed">{ideia}</p>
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
                        <Star className="w-4 h-4 text-yellow-500 mt-0.5 flex-shrink-0" />
                        {dica}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="flex gap-3 mt-6">
                <Button onClick={confirmarTema} className="flex-1">
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Usar Este Tema
                </Button>
                <Button onClick={() => setShowTemaModal(false)} className="flex-1 bg-muted text-muted-foreground hover:bg-muted/80">
                  Cancelar
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
