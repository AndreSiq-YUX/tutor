import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card';
import { Button } from '../../ui/button';
import { Input } from '../../ui/input';
import { Badge } from '../../ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../../ui/dialog';
import { ImageWithFallback } from '../../figma/ImageWithFallback';
import { 
  Search,
  Filter,
  Target,
  Lightbulb,
  BookOpen,
  CheckCircle,
  Star,
  TrendingUp,
  Users,
  Award,
  Brain,
  ArrowLeft,
  SlidersHorizontal,
  Loader2,
  AlertCircle,
  RefreshCw
} from 'lucide-react';
import { api, type Tema } from '../../../services/api';
import { useApp } from '../../../contexts/AppContext';

export function Temas() {
  const { navigateTo } = useApp();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedDifficulty, setSelectedDifficulty] = useState<string | null>(null);
  const [showTemaModal, setShowTemaModal] = useState(false);
  const [temaParaModal, setTemaParaModal] = useState<Tema | null>(null);
  
  // Estados para dados reais
  const [temas, setTemas] = useState<Tema[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Carregar temas do banco
  useEffect(() => {
    carregarTemas();
  }, []);

  const carregarTemas = async () => {
    try {
      setLoading(true);
      setError(null);
      const temasData = await api.buscarTemas();
      setTemas(temasData);
    } catch (err) {
      console.error('Erro ao carregar temas:', err);
      setError('Erro ao carregar temas. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  const categorias = Array.from(new Set(temas.map(tema => tema.categoria)));
  const dificuldades = ['fácil', 'médio', 'difícil'];

  const filteredTemas = temas.filter(tema => {
    const matchesSearch = tema.titulo.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         tema.descricao.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = !selectedCategory || tema.categoria === selectedCategory;
    const matchesDifficulty = !selectedDifficulty || tema.dificuldade === selectedDifficulty;
    
    return matchesSearch && matchesCategory && matchesDifficulty;
  });

  const handleTemaClick = (tema: Tema) => {
    setTemaParaModal(tema);
    setShowTemaModal(true);
  };

  const usarTema = () => {
    if (temaParaModal) {
      // Salvar tema selecionado no sessionStorage para usar na página de envio
      sessionStorage.setItem('tema-selecionado', JSON.stringify({
        id: temaParaModal.id,
        titulo: temaParaModal.titulo,
        descricao: temaParaModal.descricao
      }));
    }
    setShowTemaModal(false);
    navigateTo('/aluno/enviar-redacao');
  };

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

  const getImagemTema = (tema: Tema) => {
    // Usar imagem padrão baseada na categoria
    const imagensPadrao = {
      'sociedade': 'https://images.unsplash.com/photo-1611162617474-5b21e879e113?w=400&h=250&fit=crop',
      'tecnologia': 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=400&h=250&fit=crop',
      'educacao': 'https://images.unsplash.com/photo-1523050854058-8df90110c9d1?w=400&h=250&fit=crop',
      'saude': 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&h=250&fit=crop',
      'meio-ambiente': 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=400&h=250&fit=crop',
      'politica': 'https://images.unsplash.com/photo-1586339949916-3e9457bef6d3?w=400&h=250&fit=crop'
    };
    return imagensPadrao[tema.categoria];
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center space-y-4">
          <Loader2 className="w-8 h-8 animate-spin mx-auto text-primary" />
          <p className="text-muted-foreground">Carregando temas...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center space-y-4">
          <AlertCircle className="w-8 h-8 mx-auto text-red-500" />
          <p className="text-red-600">{error}</p>
          <Button onClick={carregarTemas} className="gap-2 border border-gray-300 bg-transparent hover:bg-gray-50">
            <RefreshCw className="w-4 h-4" />
            Tentar Novamente
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* HEADER */}
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Button
            onClick={() => navigateTo('/aluno/enviar-redacao')}
            className="flex items-center gap-2 bg-transparent hover:bg-gray-50 text-gray-700 px-2 py-1 text-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar
          </Button>
        </div>
        
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-3 px-4 py-2 bg-primary/10 rounded-full">
            <BookOpen className="w-5 h-5 text-primary" />
            <span className="text-sm font-medium text-primary">Biblioteca de Temas</span>
          </div>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-purple-600 bg-clip-text text-transparent">
            Temas Disponíveis
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Explore nossa coleção de temas de redação do ENEM com dados reais da plataforma
          </p>
        </div>
      </div>

      {/* FILTROS */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <SlidersHorizontal className="w-5 h-5 text-primary" />
            Filtros e Busca
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Busca */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Buscar temas por título ou descrição..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* Filtros */}
          <div className="flex flex-wrap gap-4">
            {/* Categorias */}
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">Categoria:</span>
              <Button
                onClick={() => setSelectedCategory(null)}
                className={`px-3 py-1 text-sm ${
                  selectedCategory === null 
                    ? 'bg-primary text-white' 
                    : 'bg-transparent border border-gray-300 text-gray-700 hover:bg-gray-50'
                }`}
              >
                Todas
              </Button>
              {categorias.map((categoria) => (
                <Button
                  key={categoria}
                  onClick={() => setSelectedCategory(categoria)}
                  className={`px-3 py-1 text-sm ${
                    selectedCategory === categoria
                      ? 'bg-primary text-white'
                      : 'bg-transparent border border-gray-300 text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  {categoria}
                </Button>
              ))}
            </div>

            {/* Dificuldades */}
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">Dificuldade:</span>
              <Button
                onClick={() => setSelectedDifficulty(null)}
                className={`px-3 py-1 text-sm ${
                  selectedDifficulty === null
                    ? 'bg-primary text-white'
                    : 'bg-transparent border border-gray-300 text-gray-700 hover:bg-gray-50'
                }`}
              >
                Todas
              </Button>
              {dificuldades.map((dificuldade) => (
                <Button
                  key={dificuldade}
                  onClick={() => setSelectedDifficulty(dificuldade)}
                  className={`px-3 py-1 text-sm ${
                    selectedDifficulty === dificuldade
                      ? 'bg-primary text-white'
                      : 'bg-transparent border border-gray-300 text-gray-700 hover:bg-gray-50'
                  } ${getDificuldadeColor(dificuldade)}`}
                >
                  {dificuldade}
                </Button>
              ))}
            </div>
          </div>

          <div className="text-sm text-muted-foreground">
            Mostrando {filteredTemas.length} de {temas.length} temas
          </div>
        </CardContent>
      </Card>

      {/* GRID DE TEMAS */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredTemas.map((tema) => (
          <Card 
            key={tema.id}
            className="interactive-card cursor-pointer hover:border-primary/30"
            onClick={() => handleTemaClick(tema)}
          >
            <CardContent className="p-0">
              <div className="relative">
                <ImageWithFallback
                  src={getImagemTema(tema)}
                  alt={tema.titulo}
                  className="w-full h-48 object-cover rounded-t-lg"
                />
                <div className="absolute top-3 left-3 flex gap-2">
                  <Badge className={getCategoriaColor(tema.categoria)}>
                    {tema.categoria}
                  </Badge>
                  <Badge className={`${getDificuldadeColor(tema.dificuldade)} bg-white/90`}>
                    {tema.dificuldade}
                  </Badge>
                </div>
              </div>
              
              <div className="p-4 space-y-3">
                <h3 className="font-semibold text-lg line-clamp-2">
                  {tema.titulo}
                </h3>
                
                <p className="text-sm text-muted-foreground line-clamp-3">
                  {tema.descricao}
                </p>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Star className="w-4 h-4 text-yellow-500" />
                    <span className="font-medium">{tema.estatisticas.mediaNotas}</span>
                    <span className="text-sm text-muted-foreground">
                      ({tema.estatisticas.totalRedacoes})
                    </span>
                  </div>
                  
                  <div className="flex items-center gap-1 text-sm text-green-600">
                    <TrendingUp className="w-4 h-4" />
                    <span>{tema.estatisticas.aproveitamento}%</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredTemas.length === 0 && !loading && (
        <div className="text-center py-12">
          <div className="text-muted-foreground mb-4">
            <Search className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p className="text-lg">Nenhum tema encontrado</p>
            <p className="text-sm">Tente ajustar os filtros ou termo de busca</p>
          </div>
        </div>
      )}

      {temas.length === 0 && !loading && (
        <div className="text-center py-12">
          <div className="text-muted-foreground mb-4">
            <BookOpen className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p className="text-lg">Nenhum tema disponível</p>
            <p className="text-sm">Temas serão criados automaticamente conforme redações são enviadas</p>
          </div>
        </div>
      )}

      {/* MODAL DE DETALHES DO TEMA */}
      <Dialog open={showTemaModal} onOpenChange={setShowTemaModal}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          {temaParaModal && (
            <>
              <DialogHeader className="space-y-4">
                <div className="relative w-full h-48 rounded-lg overflow-hidden">
                  <ImageWithFallback
                    src={getImagemTema(temaParaModal)}
                    alt={temaParaModal.titulo}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-4 left-4 flex gap-2">
                    <Badge className={getCategoriaColor(temaParaModal.categoria)}>
                      {temaParaModal.categoria}
                    </Badge>
                    <Badge className={`${getDificuldadeColor(temaParaModal.dificuldade)} bg-white/90`}>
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
                {temaParaModal.ideias.length > 0 && (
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
                )}

                {/* DICAS ESPECÍFICAS */}
                {temaParaModal.dicasEspecificas.length > 0 && (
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
                )}

                {/* REPERTÓRIO SUGERIDO */}
                {temaParaModal.repertorioSugerido.length > 0 && (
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
                )}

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
                <Button 
                  onClick={() => setShowTemaModal(false)}
                  className="flex-1 bg-transparent border border-gray-300 text-gray-700 hover:bg-gray-50"
                >
                  Cancelar
                </Button>
                <Button 
                  onClick={usarTema}
                  className="flex-1 bg-primary text-white hover:bg-primary/90"
                >
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Usar Este Tema
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
