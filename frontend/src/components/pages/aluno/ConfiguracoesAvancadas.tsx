import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card';
import { Button } from '../../ui/button';
import { Input } from '../../ui/input';
import { Label } from '../../ui/label';
import { Textarea } from '../../ui/textarea';
import { Switch } from '../../ui/switch';
import { Badge } from '../../ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../ui/select';
import { Separator } from '../../ui/separator';
import { Alert, AlertDescription } from '../../ui/alert';
import { Slider } from '../../ui/slider';
import { 
  Settings, 
  Bell, 
  Shield, 
  Palette, 
  BookOpen,
  Target,
  Clock,
  Volume2,
  Mail,
  Smartphone,
  Monitor,
  Sun,
  Moon,
  Zap,
  Brain,
  Save,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Loader2
} from 'lucide-react';
import { useApp } from '../../../contexts/AppContext';
import { supabase } from '../../../services/supabase';

interface ConfiguracoesAvancadas {
  // Notificações
  notificacoes: {
    correcaoCompleta: boolean;
    novasAtividades: boolean;
    lembretesDiarios: boolean;
    resumoSemanal: boolean;
    marketing: boolean;
    progresso: boolean;
    gamificacao: boolean;
    sons: boolean;
  };
  
  // Privacidade
  privacidade: {
    perfilPublico: boolean;
    mostrarProgresso: boolean;
    permitirConexoes: boolean;
    compartilharEstatisticas: boolean;
    dadosAnalise: boolean;
  };
  
  // Preferências de Estudo
  preferenciasEstudo: {
    metaDiaria: number;
    horarioPreferido: string;
    dificuldadePreferida: 'facil' | 'medio' | 'dificil' | 'misto';
    tempoMaximoRedacao: number;
    lembreteFrequencia: 'diario' | 'semanal' | 'personalizado';
    estiloCorrecao: 'detalhada' | 'resumida' | 'foco-erros';
    temasPreferidos: string[];
  };
  
  // Aparência
  aparencia: {
    tema: 'light' | 'dark' | 'auto';
    corAccent: string;
    tamanhoFonte: 'pequena' | 'media' | 'grande';
    animacoes: boolean;
    densidade: 'compacta' | 'confortavel' | 'espaçosa';
    sidebar: 'sempre' | 'auto' | 'minimizada';
  };
  
  // IA e Personalização
  ia: {
    nivelPersonalizacao: number;
    usarHistoricoPessoal: boolean;
    sugestoesTemas: boolean;
    analiseComportamento: boolean;
    feedbackInteligente: boolean;
  };
  
  // Acessibilidade
  acessibilidade: {
    altoContraste: boolean;
    reducaoMovimento: boolean;
    navegacaoTeclado: boolean;
    audioDescrição: boolean;
    legendas: boolean;
  };
}

export function ConfiguracoesAvancadas() {
  const { user } = useApp();
  const [configuracoes, setConfiguracoes] = useState<ConfiguracoesAvancadas | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showSuccessAlert, setShowSuccessAlert] = useState(false);
  const [activeTab, setActiveTab] = useState('notificacoes');

  useEffect(() => {
    if (user) {
      loadConfiguracoes();
    }
  }, [user]);

  const loadConfiguracoes = async () => {
    try {
      setIsLoading(true);
      setError(null);

      const { data: userData, error: userError } = await supabase
        .from('users')
        .select('raw_user_meta_data')
        .eq('id', user?.id)
        .single();

      if (userError) throw userError;

      const configSalvas = userData?.raw_user_meta_data?.configuracoes_avancadas || {};
      
      // Configurações padrão
      const configPadrao: ConfiguracoesAvancadas = {
        notificacoes: {
          correcaoCompleta: true,
          novasAtividades: true,
          lembretesDiarios: false,
          resumoSemanal: true,
          marketing: false,
          progresso: true,
          gamificacao: true,
          sons: true,
        },
        privacidade: {
          perfilPublico: false,
          mostrarProgresso: true,
          permitirConexoes: true,
          compartilharEstatisticas: false,
          dadosAnalise: true,
        },
        preferenciasEstudo: {
          metaDiaria: 1,
          horarioPreferido: '19:00',
          dificuldadePreferida: 'medio',
          tempoMaximoRedacao: 60,
          lembreteFrequencia: 'diario',
          estiloCorrecao: 'detalhada',
          temasPreferidos: [],
        },
        aparencia: {
          tema: 'auto',
          corAccent: '#3b82f6',
          tamanhoFonte: 'media',
          animacoes: true,
          densidade: 'confortavel',
          sidebar: 'auto',
        },
        ia: {
          nivelPersonalizacao: 7,
          usarHistoricoPessoal: true,
          sugestoesTemas: true,
          analiseComportamento: true,
          feedbackInteligente: true,
        },
        acessibilidade: {
          altoContraste: false,
          reducaoMovimento: false,
          navegacaoTeclado: false,
          audioDescrição: false,
          legendas: false,
        },
      };

      // Mesclar configurações salvas com padrão
      const configMerged = mergeConfiguracoes(configPadrao, configSalvas);
      setConfiguracoes(configMerged);
    } catch (err) {
      console.error('Erro ao carregar configurações:', err);
      setError('Erro ao carregar configurações. Tente novamente.');
    } finally {
      setIsLoading(false);
    }
  };

  const mergeConfiguracoes = (padrao: ConfiguracoesAvancadas, salvas: any): ConfiguracoesAvancadas => {
    const merged = { ...padrao };
    
    Object.keys(merged).forEach(categoria => {
      if (salvas[categoria]) {
        Object.keys(merged[categoria as keyof ConfiguracoesAvancadas]).forEach(config => {
          if (salvas[categoria][config] !== undefined) {
            (merged[categoria as keyof ConfiguracoesAvancadas] as any)[config] = salvas[categoria][config];
          }
        });
      }
    });
    
    return merged;
  };

  const handleSalvar = async () => {
    if (!configuracoes) return;

    try {
      setIsSaving(true);
      setError(null);

      const { error: updateError } = await supabase
        .from('users')
        .update({
          raw_user_meta_data: {
            ...user?.raw_user_meta_data,
            configuracoes_avancadas: configuracoes,
          },
        })
        .eq('id', user?.id);

      if (updateError) throw updateError;

      setShowSuccessAlert(true);
      setTimeout(() => setShowSuccessAlert(false), 3000);
    } catch (err) {
      console.error('Erro ao salvar configurações:', err);
      setError('Erro ao salvar configurações. Tente novamente.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = () => {
    loadConfiguracoes();
  };

  const updateConfiguracao = (categoria: keyof ConfiguracoesAvancadas, campo: string, valor: any) => {
    if (!configuracoes) return;

    setConfiguracoes(prev => ({
      ...prev!,
      [categoria]: {
        ...prev![categoria],
        [campo]: valor,
      },
    }));
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-96">
        <Loader2 className="h-8 w-8 animate-spin mb-4" />
        <p className="text-muted-foreground">Carregando configurações...</p>
      </div>
    );
  }

  if (!configuracoes) {
    return (
      <Alert className="max-w-2xl mx-auto">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          Erro ao carregar configurações. Tente recarregar a página.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Configurações Avançadas</h2>
          <p className="text-muted-foreground">
            Personalize sua experiência na plataforma
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleReset}>
            <RotateCcw className="h-4 w-4 mr-2" />
            Redefinir
          </Button>
          <Button onClick={handleSalvar} disabled={isSaving}>
            {isSaving ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Save className="h-4 w-4 mr-2" />
            )}
            Salvar
          </Button>
        </div>
      </div>

      {showSuccessAlert && (
        <Alert className="bg-green-50 border-green-200">
          <CheckCircle2 className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-800">
            Configurações salvas com sucesso!
          </AlertDescription>
        </Alert>
      )}

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-6">
          <TabsTrigger value="notificacoes">
            <Bell className="h-4 w-4 mr-2" />
            Notificações
          </TabsTrigger>
          <TabsTrigger value="privacidade">
            <Shield className="h-4 w-4 mr-2" />
            Privacidade
          </TabsTrigger>
          <TabsTrigger value="estudo">
            <BookOpen className="h-4 w-4 mr-2" />
            Estudo
          </TabsTrigger>
          <TabsTrigger value="aparencia">
            <Palette className="h-4 w-4 mr-2" />
            Aparência
          </TabsTrigger>
          <TabsTrigger value="ia">
            <Brain className="h-4 w-4 mr-2" />
            IA
          </TabsTrigger>
          <TabsTrigger value="acessibilidade">
            <Settings className="h-4 w-4 mr-2" />
            Acessibilidade
          </TabsTrigger>
        </TabsList>

        {/* Tab Notificações */}
        <TabsContent value="notificacoes" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="h-5 w-5" />
                Notificações
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Correção Completa</Label>
                    <p className="text-sm text-muted-foreground">
                      Receba notificação quando sua redação for corrigida
                    </p>
                  </div>
                  <Switch
                    checked={configuracoes.notificacoes.correcaoCompleta}
                    onCheckedChange={(checked) =>
                      updateConfiguracao('notificacoes', 'correcaoCompleta', checked)
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <Label>Novas Atividades</Label>
                    <p className="text-sm text-muted-foreground">
                      Notificações sobre novos temas e exercícios
                    </p>
                  </div>
                  <Switch
                    checked={configuracoes.notificacoes.novasAtividades}
                    onCheckedChange={(checked) =>
                      updateConfiguracao('notificacoes', 'novasAtividades', checked)
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <Label>Lembretes Diários</Label>
                    <p className="text-sm text-muted-foreground">
                      Lembrete para praticar redação diariamente
                    </p>
                  </div>
                  <Switch
                    checked={configuracoes.notificacoes.lembretesDiarios}
                    onCheckedChange={(checked) =>
                      updateConfiguracao('notificacoes', 'lembretesDiarios', checked)
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <Label>Resumo Semanal</Label>
                    <p className="text-sm text-muted-foreground">
                      Relatório do seu progresso semanal
                    </p>
                  </div>
                  <Switch
                    checked={configuracoes.notificacoes.resumoSemanal}
                    onCheckedChange={(checked) =>
                      updateConfiguracao('notificacoes', 'resumoSemanal', checked)
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <Label>Progresso e Conquistas</Label>
                    <p className="text-sm text-muted-foreground">
                      Notificações sobre badges e marcos alcançados
                    </p>
                  </div>
                  <Switch
                    checked={configuracoes.notificacoes.progresso}
                    onCheckedChange={(checked) =>
                      updateConfiguracao('notificacoes', 'progresso', checked)
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <Label>Gamificação</Label>
                    <p className="text-sm text-muted-foreground">
                      Notificações sobre pontuação e ranking
                    </p>
                  </div>
                  <Switch
                    checked={configuracoes.notificacoes.gamificacao}
                    onCheckedChange={(checked) =>
                      updateConfiguracao('notificacoes', 'gamificacao', checked)
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <Label>Sons</Label>
                    <p className="text-sm text-muted-foreground">
                      Efeitos sonoros para notificações
                    </p>
                  </div>
                  <Switch
                    checked={configuracoes.notificacoes.sons}
                    onCheckedChange={(checked) =>
                      updateConfiguracao('notificacoes', 'sons', checked)
                    }
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab Privacidade */}
        <TabsContent value="privacidade" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Privacidade e Dados
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Perfil Público</Label>
                    <p className="text-sm text-muted-foreground">
                      Permitir que outros usuários vejam seu perfil
                    </p>
                  </div>
                  <Switch
                    checked={configuracoes.privacidade.perfilPublico}
                    onCheckedChange={(checked) =>
                      updateConfiguracao('privacidade', 'perfilPublico', checked)
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <Label>Mostrar Progresso</Label>
                    <p className="text-sm text-muted-foreground">
                      Exibir estatísticas de progresso no perfil
                    </p>
                  </div>
                  <Switch
                    checked={configuracoes.privacidade.mostrarProgresso}
                    onCheckedChange={(checked) =>
                      updateConfiguracao('privacidade', 'mostrarProgresso', checked)
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <Label>Permitir Conexões</Label>
                    <p className="text-sm text-muted-foreground">
                      Permitir que outros usuários se conectem com você
                    </p>
                  </div>
                  <Switch
                    checked={configuracoes.privacidade.permitirConexoes}
                    onCheckedChange={(checked) =>
                      updateConfiguracao('privacidade', 'permitirConexoes', checked)
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <Label>Compartilhar Estatísticas</Label>
                    <p className="text-sm text-muted-foreground">
                      Permitir compartilhamento de estatísticas em rankings
                    </p>
                  </div>
                  <Switch
                    checked={configuracoes.privacidade.compartilharEstatisticas}
                    onCheckedChange={(checked) =>
                      updateConfiguracao('privacidade', 'compartilharEstatisticas', checked)
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <Label>Dados para Análise</Label>
                    <p className="text-sm text-muted-foreground">
                      Usar dados para melhorar a experiência personalizada
                    </p>
                  </div>
                  <Switch
                    checked={configuracoes.privacidade.dadosAnalise}
                    onCheckedChange={(checked) =>
                      updateConfiguracao('privacidade', 'dadosAnalise', checked)
                    }
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab Estudo */}
        <TabsContent value="estudo" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="h-5 w-5" />
                Preferências de Estudo
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Meta Diária de Redações</Label>
                  <p className="text-sm text-muted-foreground">
                    Quantas redações você quer escrever por dia?
                  </p>
                  <Slider
                    value={[configuracoes.preferenciasEstudo.metaDiaria]}
                    onValueChange={([value]) =>
                      updateConfiguracao('preferenciasEstudo', 'metaDiaria', value)
                    }
                    max={5}
                    min={1}
                    step={1}
                    className="w-full"
                  />
                  <div className="flex justify-between text-sm text-muted-foreground">
                    <span>1 redação</span>
                    <span className="font-medium">
                      {configuracoes.preferenciasEstudo.metaDiaria} redação(ões)
                    </span>
                    <span>5 redações</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Horário Preferido</Label>
                  <p className="text-sm text-muted-foreground">
                    Qual o melhor horário para seus estudos?
                  </p>
                  <Input
                    type="time"
                    value={configuracoes.preferenciasEstudo.horarioPreferido}
                    onChange={(e) =>
                      updateConfiguracao('preferenciasEstudo', 'horarioPreferido', e.target.value)
                    }
                  />
                </div>

                <div className="space-y-2">
                  <Label>Nível de Dificuldade</Label>
                  <p className="text-sm text-muted-foreground">
                    Que tipo de tema você prefere?
                  </p>
                  <Select
                    value={configuracoes.preferenciasEstudo.dificuldadePreferida}
                    onValueChange={(value) =>
                      updateConfiguracao('preferenciasEstudo', 'dificuldadePreferida', value)
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="facil">Fácil</SelectItem>
                      <SelectItem value="medio">Médio</SelectItem>
                      <SelectItem value="dificil">Difícil</SelectItem>
                      <SelectItem value="misto">Misto</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Tempo Máximo por Redação (minutos)</Label>
                  <p className="text-sm text-muted-foreground">
                    Limite de tempo para escrever uma redação
                  </p>
                  <Slider
                    value={[configuracoes.preferenciasEstudo.tempoMaximoRedacao]}
                    onValueChange={([value]) =>
                      updateConfiguracao('preferenciasEstudo', 'tempoMaximoRedacao', value)
                    }
                    max={120}
                    min={30}
                    step={15}
                    className="w-full"
                  />
                  <div className="flex justify-between text-sm text-muted-foreground">
                    <span>30 min</span>
                    <span className="font-medium">
                      {configuracoes.preferenciasEstudo.tempoMaximoRedacao} min
                    </span>
                    <span>120 min</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Estilo de Correção</Label>
                  <p className="text-sm text-muted-foreground">
                    Como você prefere receber o feedback?
                  </p>
                  <Select
                    value={configuracoes.preferenciasEstudo.estiloCorrecao}
                    onValueChange={(value) =>
                      updateConfiguracao('preferenciasEstudo', 'estiloCorrecao', value)
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="detalhada">Detalhada</SelectItem>
                      <SelectItem value="resumida">Resumida</SelectItem>
                      <SelectItem value="foco-erros">Foco nos Erros</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab Aparência */}
        <TabsContent value="aparencia" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Palette className="h-5 w-5" />
                Aparência
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Tema</Label>
                  <p className="text-sm text-muted-foreground">
                    Escolha o tema da interface
                  </p>
                  <Select
                    value={configuracoes.aparencia.tema}
                    onValueChange={(value) =>
                      updateConfiguracao('aparencia', 'tema', value)
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="light">
                        <div className="flex items-center gap-2">
                          <Sun className="h-4 w-4" />
                          Claro
                        </div>
                      </SelectItem>
                      <SelectItem value="dark">
                        <div className="flex items-center gap-2">
                          <Moon className="h-4 w-4" />
                          Escuro
                        </div>
                      </SelectItem>
                      <SelectItem value="auto">
                        <div className="flex items-center gap-2">
                          <Monitor className="h-4 w-4" />
                          Automático
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Tamanho da Fonte</Label>
                  <p className="text-sm text-muted-foreground">
                    Ajuste o tamanho do texto
                  </p>
                  <Select
                    value={configuracoes.aparencia.tamanhoFonte}
                    onValueChange={(value) =>
                      updateConfiguracao('aparencia', 'tamanhoFonte', value)
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pequena">Pequena</SelectItem>
                      <SelectItem value="media">Média</SelectItem>
                      <SelectItem value="grande">Grande</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Densidade</Label>
                  <p className="text-sm text-muted-foreground">
                    Espaçamento entre elementos
                  </p>
                  <Select
                    value={configuracoes.aparencia.densidade}
                    onValueChange={(value) =>
                      updateConfiguracao('aparencia', 'densidade', value)
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="compacta">Compacta</SelectItem>
                      <SelectItem value="confortavel">Confortável</SelectItem>
                      <SelectItem value="espaçosa">Espaçosa</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <Label>Animações</Label>
                    <p className="text-sm text-muted-foreground">
                      Habilitar animações na interface
                    </p>
                  </div>
                  <Switch
                    checked={configuracoes.aparencia.animacoes}
                    onCheckedChange={(checked) =>
                      updateConfiguracao('aparencia', 'animacoes', checked)
                    }
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab IA */}
        <TabsContent value="ia" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Brain className="h-5 w-5" />
                Inteligência Artificial
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Nível de Personalização</Label>
                  <p className="text-sm text-muted-foreground">
                    Quanto mais alto, mais personalizada será sua experiência
                  </p>
                  <Slider
                    value={[configuracoes.ia.nivelPersonalizacao]}
                    onValueChange={([value]) =>
                      updateConfiguracao('ia', 'nivelPersonalizacao', value)
                    }
                    max={10}
                    min={1}
                    step={1}
                    className="w-full"
                  />
                  <div className="flex justify-between text-sm text-muted-foreground">
                    <span>Básico</span>
                    <span className="font-medium">
                      Nível {configuracoes.ia.nivelPersonalizacao}
                    </span>
                    <span>Avançado</span>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <Label>Usar Histórico Pessoal</Label>
                    <p className="text-sm text-muted-foreground">
                      Usar suas redações anteriores para melhorar sugestões
                    </p>
                  </div>
                  <Switch
                    checked={configuracoes.ia.usarHistoricoPessoal}
                    onCheckedChange={(checked) =>
                      updateConfiguracao('ia', 'usarHistoricoPessoal', checked)
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <Label>Sugestões de Temas</Label>
                    <p className="text-sm text-muted-foreground">
                      Receber sugestões inteligentes de temas
                    </p>
                  </div>
                  <Switch
                    checked={configuracoes.ia.sugestoesTemas}
                    onCheckedChange={(checked) =>
                      updateConfiguracao('ia', 'sugestoesTemas', checked)
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <Label>Análise de Comportamento</Label>
                    <p className="text-sm text-muted-foreground">
                      Analisar padrões de estudo para otimizar aprendizado
                    </p>
                  </div>
                  <Switch
                    checked={configuracoes.ia.analiseComportamento}
                    onCheckedChange={(checked) =>
                      updateConfiguracao('ia', 'analiseComportamento', checked)
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <Label>Feedback Inteligente</Label>
                    <p className="text-sm text-muted-foreground">
                      Receber dicas personalizadas baseadas em IA
                    </p>
                  </div>
                  <Switch
                    checked={configuracoes.ia.feedbackInteligente}
                    onCheckedChange={(checked) =>
                      updateConfiguracao('ia', 'feedbackInteligente', checked)
                    }
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab Acessibilidade */}
        <TabsContent value="acessibilidade" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                Acessibilidade
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Alto Contraste</Label>
                    <p className="text-sm text-muted-foreground">
                      Aumentar contraste para melhor visibilidade
                    </p>
                  </div>
                  <Switch
                    checked={configuracoes.acessibilidade.altoContraste}
                    onCheckedChange={(checked) =>
                      updateConfiguracao('acessibilidade', 'altoContraste', checked)
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <Label>Redução de Movimento</Label>
                    <p className="text-sm text-muted-foreground">
                      Reduzir animações e movimentos
                    </p>
                  </div>
                  <Switch
                    checked={configuracoes.acessibilidade.reducaoMovimento}
                    onCheckedChange={(checked) =>
                      updateConfiguracao('acessibilidade', 'reducaoMovimento', checked)
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <Label>Navegação por Teclado</Label>
                    <p className="text-sm text-muted-foreground">
                      Habilitar navegação completa por teclado
                    </p>
                  </div>
                  <Switch
                    checked={configuracoes.acessibilidade.navegacaoTeclado}
                    onCheckedChange={(checked) =>
                      updateConfiguracao('acessibilidade', 'navegacaoTeclado', checked)
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <Label>Áudio Descrição</Label>
                    <p className="text-sm text-muted-foreground">
                      Habilitar descrições em áudio
                    </p>
                  </div>
                  <Switch
                    checked={configuracoes.acessibilidade.audioDescrição}
                    onCheckedChange={(checked) =>
                      updateConfiguracao('acessibilidade', 'audioDescrição', checked)
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <Label>Legendas</Label>
                    <p className="text-sm text-muted-foreground">
                      Mostrar legendas em conteúdos multimídia
                    </p>
                  </div>
                  <Switch
                    checked={configuracoes.acessibilidade.legendas}
                    onCheckedChange={(checked) =>
                      updateConfiguracao('acessibilidade', 'legendas', checked)
                    }
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
} 
