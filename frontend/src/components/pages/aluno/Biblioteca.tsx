import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card';
import { Button } from '../../ui/button';
import { Input } from '../../ui/input';
import { Badge } from '../../ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../../ui/dialog';
import { Alert, AlertDescription } from '../../ui/alert';
import { Separator } from '../../ui/separator';
import { mockBiblioteca, MaterialBiblioteca } from '../../../data/mockData';
import { useApp } from '../../../contexts/AppContext';
import { supabase } from '../../../services/supabase';
import { 
  Search,
  Filter,
  Heart,
  Download,
  Eye,
  Star,
  BookOpen,
  PenTool,
  GraduationCap,
  FileText,
  Video,
  ExternalLink,
  Bookmark,
  TrendingUp,
  Award,
  Loader2,
  User,
  Calendar,
  CheckCircle,
  RefreshCw
} from 'lucide-react';

const tipoIcons = {
  'redacao_1000': PenTool,
  'repertorio': BookOpen,
  'cartilha': GraduationCap,
  'artigo': FileText,
  'video': Video
};

const tipoColors = {
  'redacao_1000': 'from-green-500 to-emerald-500',
  'repertorio': 'from-blue-500 to-blue-600',
  'cartilha': 'from-purple-500 to-purple-600',
  'artigo': 'from-orange-500 to-orange-600',
  'video': 'from-red-500 to-red-600'
};

const tipoLabels = {
  'redacao_1000': 'Redação 1000',
  'repertorio': 'Repertório',
  'cartilha': 'Cartilha',
  'artigo': 'Artigo',
  'video': 'Vídeo'
};

interface UserInteraction {
  material_id: string;
  favorito: boolean;
  visualizado: boolean;
  data_visualizacao?: string;
  salvo: boolean;
}

interface MaterialPersonalizado extends Omit<MaterialBiblioteca, 'favorito'> {
  favorito: boolean;
  visualizado: boolean;
  salvo: boolean;
}

export function Biblioteca() {
  const { user } = useApp();
  const [busca, setBusca] = useState('');
  const [tipoFiltro, setTipoFiltro] = useState('todos');
  const [categoriaFiltro, setCategoriaFiltro] = useState('todas');
  const [ordenacao, setOrdenacao] = useState('relevancia');
  const [materialSelecionado, setMaterialSelecionado] = useState<MaterialBiblioteca | null>(null);
  const [userInteractions, setUserInteractions] = useState<UserInteraction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [materiaisPersonalizados, setMateriaisPersonalizados] = useState<MaterialPersonalizado[]>([]);

  useEffect(() => {
    if (user) {
      fetchUserInteractions();
      loadPersonalizedMaterials();
    }
  }, [user]);

  const fetchUserInteractions = async () => {
    try {
      // Simula busca de interações do usuário
      // Na implementação real, buscaria da tabela user_library_interactions
      const mockInteractions: UserInteraction[] = [
        { material_id: '1', favorito: true, visualizado: true, data_visualizacao: '2024-01-15', salvo: true },
        { material_id: '3', favorito: false, visualizado: true, data_visualizacao: '2024-01-14', salvo: false },
        { material_id: '5', favorito: true, visualizado: false, salvo: true },
      ];
      setUserInteractions(mockInteractions);
    } catch (err) {
      console.error('Erro ao buscar interações:', err);
    }
  };

  const loadPersonalizedMaterials = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Simula personalização baseada no histórico do usuário
      let materiaisComInteracoes = mockBiblioteca.map(material => ({
        ...material,
        favorito: userInteractions.some(i => i.material_id === material.id && i.favorito),
        visualizado: userInteractions.some(i => i.material_id === material.id && i.visualizado),
        salvo: userInteractions.some(i => i.material_id === material.id && i.salvo)
      }));

      // Ordena por relevância personalizada
      materiaisComInteracoes = materiaisComInteracoes.sort((a, b) => {
        const aScore = (a.favorito ? 10 : 0) + (a.visualizado ? 5 : 0) + (a.salvo ? 3 : 0);
        const bScore = (b.favorito ? 10 : 0) + (b.visualizado ? 5 : 0) + (b.salvo ? 3 : 0);
        return bScore - aScore;
      });

      setMateriaisPersonalizados(materiaisComInteracoes);
    } catch (err: any) {
      console.error('Erro ao carregar materiais:', err);
      setError(err.message || 'Erro ao carregar biblioteca');
    } finally {
      setLoading(false);
    }
  };

  const toggleFavorito = async (materialId: string) => {
    try {
      const currentInteraction = userInteractions.find(i => i.material_id === materialId);
      const isFavorito = currentInteraction?.favorito || false;
      
      // Atualiza estado local
      setUserInteractions(prev => {
        const filtered = prev.filter(i => i.material_id !== materialId);
        return [...filtered, {
          material_id: materialId,
          favorito: !isFavorito,
          visualizado: currentInteraction?.visualizado || false,
          salvo: currentInteraction?.salvo || false
        }];
      });

      // Atualiza materiais personalizados
      setMateriaisPersonalizados(prev => 
        prev.map(m => 
          m.id === materialId 
            ? { ...m, favorito: !isFavorito }
            : m
        )
      );

      // Na implementação real, salvaria no Supabase
      // await supabase.from('user_library_interactions').upsert({
      //   user_id: user?.id,
      //   material_id: materialId,
      //   favorito: !isFavorito
      // });
    } catch (err) {
      console.error('Erro ao atualizar favorito:', err);
    }
  };

  const marcarComoVisualizado = async (materialId: string) => {
    try {
      const currentInteraction = userInteractions.find(i => i.material_id === materialId);
      
      if (!currentInteraction?.visualizado) {
        setUserInteractions(prev => {
          const filtered = prev.filter(i => i.material_id !== materialId);
          return [...filtered, {
            material_id: materialId,
            favorito: currentInteraction?.favorito || false,
            visualizado: true,
            data_visualizacao: new Date().toISOString(),
            salvo: currentInteraction?.salvo || false
          }];
        });

        setMateriaisPersonalizados(prev => 
          prev.map(m => 
            m.id === materialId 
              ? { ...m, visualizado: true, visualizacoes: m.visualizacoes + 1 }
              : m
          )
        );
      }
    } catch (err) {
      console.error('Erro ao marcar como visualizado:', err);
    }
  };

  const materiais = materiaisPersonalizados.filter(material => {
    const matchBusca = busca === '' || 
      material.titulo.toLowerCase().includes(busca.toLowerCase()) ||
      material.descricao.toLowerCase().includes(busca.toLowerCase()) ||
      material.tags.some(tag => tag.toLowerCase().includes(busca.toLowerCase()));
    
    const matchTipo = tipoFiltro === 'todos' || material.tipo === tipoFiltro;
    const matchCategoria = categoriaFiltro === 'todas' || material.categoria === categoriaFiltro;
    
    return matchBusca && matchTipo && matchCategoria;
  });

  const materiaisOrdenados = [...materiais].sort((a, b) => {
    switch (ordenacao) {
      case 'data':
        return new Date(b.dataPublicacao).getTime() - new Date(a.dataPublicacao).getTime();
      case 'visualizacoes':
        return b.visualizacoes - a.visualizacoes;
      case 'avaliacao':
        return b.avaliacao - a.avaliacao;
      case 'alfabetica':
        return a.titulo.localeCompare(b.titulo);
      case 'favoritos':
        return (b.favorito ? 1 : 0) - (a.favorito ? 1 : 0);
      default:
        return b.visualizacoes - a.visualizacoes; // relevancia
    }
  });

  const categorias = [...new Set(materiaisPersonalizados.map(m => m.categoria))];
  const materiaisPopulares = materiaisPersonalizados
    .sort((a, b) => b.visualizacoes - a.visualizacoes)
    .slice(0, 3);

  const MaterialCard = ({ material }: { material: MaterialPersonalizado }) => {
    const IconeTipo = tipoIcons[material.tipo];
    const isFavorito = material.favorito;
    const isVisualizado = material.visualizado;
    
    return (
      <Card className="group border-0 shadow-sm hover:shadow-lg transition-all duration-300 cursor-pointer relative">
        {isVisualizado && (
          <div className="absolute top-2 right-2 z-10">
            <CheckCircle className="w-4 h-4 text-green-500" />
          </div>
        )}
        <CardContent className="p-6 space-y-4">
          <div className="flex items-start justify-between">
            <div className="flex items-start gap-3 flex-1 min-w-0">
              <div className={`p-3 rounded-xl bg-gradient-to-br ${tipoColors[material.tipo]} shadow-lg flex-shrink-0`}>
                <IconeTipo className="w-5 h-5 text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-2">
                  <Badge className={`text-xs bg-gradient-to-r ${tipoColors[material.tipo]} text-white border-0`}>
                    {tipoLabels[material.tipo]}
                  </Badge>
                  <Badge variant="secondary" className="text-xs">
                    {material.categoria}
                  </Badge>
                  {isFavorito && (
                    <Badge variant="outline" className="text-xs text-red-500 border-red-200">
                      Favorito
                    </Badge>
                  )}
                </div>
                <h4 className="font-semibold mb-2 line-clamp-2 group-hover:text-primary transition-colors">
                  {material.titulo}
                </h4>
                <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
                  {material.descricao}
                </p>
              </div>
            </div>
            <Button
              onClick={() => toggleFavorito(material.id)}
              className={`shrink-0 ${isFavorito ? 'text-red-500' : 'text-muted-foreground'}`}
            >
              <Heart className={`w-4 h-4 ${isFavorito ? 'fill-current' : ''}`} />
            </Button>
          </div>

          <div className="flex flex-wrap gap-1 mb-3">
            {material.tags.slice(0, 3).map((tag, index) => (
              <Badge key={index} variant="outline" className="text-xs px-2 py-0">
                {tag}
              </Badge>
            ))}
            {material.tags.length > 3 && (
              <Badge variant="outline" className="text-xs px-2 py-0">
                +{material.tags.length - 3}
              </Badge>
            )}
          </div>

          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1">
                <Eye className="w-3 h-3" />
                {material.visualizacoes.toLocaleString()}
              </div>
              {material.downloads && (
                <div className="flex items-center gap-1">
                  <Download className="w-3 h-3" />
                  {material.downloads}
                </div>
              )}
              <div className="flex items-center gap-1">
                <Star className="w-3 h-3 fill-current text-yellow-500" />
                {material.avaliacao}
              </div>
            </div>
            {material.autor && (
              <span className="text-xs">por {material.autor}</span>
            )}
          </div>

          <div className="flex gap-2 pt-2">
            <Dialog>
              <DialogTrigger asChild>
                <Button 
                  className="flex-1"
                  onClick={() => {
                    setMaterialSelecionado(material);
                    marcarComoVisualizado(material.id);
                  }}
                >
                  <Eye className="w-4 h-4 mr-2" />
                  Visualizar
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-4xl max-h-[80vh]">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <IconeTipo className="w-5 h-5" />
                    {material.titulo}
                  </DialogTitle>
                </DialogHeader>
                <div className="max-h-[60vh] overflow-y-auto pr-4">
                  <div className="space-y-4">
                    <div className="flex items-center gap-2">
                      <Badge className={`bg-gradient-to-r ${tipoColors[material.tipo]} text-white`}>
                        {tipoLabels[material.tipo]}
                      </Badge>
                      <Badge variant="secondary">{material.categoria}</Badge>
                      {material.tema && (
                        <Badge variant="outline">{material.tema}</Badge>
                      )}
                    </div>

                    <p className="text-muted-foreground">{material.descricao}</p>

                    <div className="flex flex-wrap gap-1">
                      {material.tags.map((tag, index) => (
                        <Badge key={index} variant="outline" className="text-xs">
                          {tag}
                        </Badge>
                      ))}
                    </div>

                    <Separator />

                    <div className="bg-muted p-6 rounded-lg">
                      <div className="whitespace-pre-wrap text-sm leading-relaxed">
                        {material.conteudo}
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-sm text-muted-foreground">
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-1">
                          <User className="w-3 h-3" />
                          {material.autor}
                        </div>
                        <div className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {new Date(material.dataPublicacao).toLocaleDateString('pt-BR')}
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-1">
                          <Eye className="w-3 h-3" />
                          {material.visualizacoes.toLocaleString()}
                        </div>
                        <div className="flex items-center gap-1">
                          <Star className="w-3 h-3 fill-current text-yellow-500" />
                          {material.avaliacao}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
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
          <p className="text-muted-foreground">Carregando biblioteca...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold">Biblioteca</h1>
            <p className="text-muted-foreground">Erro ao carregar materiais</p>
          </div>
        </div>
        
        <Alert className="border-destructive/50 text-destructive">
          <AlertDescription className="flex items-center justify-between">
            <span>{error}</span>
            <Button onClick={loadPersonalizedMaterials}>
              <RefreshCw className="w-4 h-4 mr-2" />
              Tentar Novamente
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2">Biblioteca</h1>
          <p className="text-muted-foreground">
            Acesse redações nota 1000, repertórios e materiais de apoio personalizados
          </p>
        </div>
                 <Badge variant="outline" className="text-sm">
           {user?.email?.split('@')[0] || 'Usuário'}
         </Badge>
      </div>

      {/* Stats rápidas */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="border-0 shadow-lg bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950 dark:to-emerald-950">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-2xl font-bold mb-1">
                  {materiaisPersonalizados.filter(m => m.tipo === 'redacao_1000').length}
                </h3>
                <p className="text-sm text-muted-foreground">Redações Nota 1000</p>
              </div>
              <div className="p-3 rounded-xl bg-gradient-to-br from-green-500 to-emerald-500 shadow-lg">
                <PenTool className="w-5 h-5 text-white" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-950 dark:to-blue-900">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-2xl font-bold mb-1">
                  {materiaisPersonalizados.filter(m => m.tipo === 'repertorio').length}
                </h3>
                <p className="text-sm text-muted-foreground">Repertórios</p>
              </div>
              <div className="p-3 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 shadow-lg">
                <BookOpen className="w-5 h-5 text-white" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-950 dark:to-purple-900">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-2xl font-bold mb-1">
                  {materiaisPersonalizados.filter(m => m.visualizado).length}
                </h3>
                <p className="text-sm text-muted-foreground">Visualizados</p>
              </div>
              <div className="p-3 rounded-xl bg-gradient-to-br from-purple-500 to-purple-600 shadow-lg">
                <TrendingUp className="w-5 h-5 text-white" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg bg-gradient-to-br from-red-50 to-pink-100 dark:from-red-950 dark:to-pink-900">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-2xl font-bold mb-1">
                  {materiaisPersonalizados.filter(m => m.favorito).length}
                </h3>
                <p className="text-sm text-muted-foreground">Favoritos</p>
              </div>
              <div className="p-3 rounded-xl bg-gradient-to-br from-red-500 to-pink-500 shadow-lg">
                <Heart className="w-5 h-5 text-white" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filtros e Busca */}
      <Card className="border-0 shadow-lg">
        <CardContent className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
            <div className="lg:col-span-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar materiais..."
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            <Select value={tipoFiltro} onValueChange={setTipoFiltro}>
              <SelectTrigger>
                <SelectValue placeholder="Tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos os tipos</SelectItem>
                <SelectItem value="redacao_1000">Redações 1000</SelectItem>
                <SelectItem value="repertorio">Repertórios</SelectItem>
                <SelectItem value="cartilha">Cartilhas</SelectItem>
                <SelectItem value="artigo">Artigos</SelectItem>
                <SelectItem value="video">Vídeos</SelectItem>
              </SelectContent>
            </Select>

            <Select value={categoriaFiltro} onValueChange={setCategoriaFiltro}>
              <SelectTrigger>
                <SelectValue placeholder="Categoria" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todas">Todas</SelectItem>
                {categorias.map(cat => (
                  <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={ordenacao} onValueChange={setOrdenacao}>
              <SelectTrigger>
                <SelectValue placeholder="Ordenar" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="relevancia">Relevância</SelectItem>
                <SelectItem value="favoritos">Favoritos</SelectItem>
                <SelectItem value="data">Mais recentes</SelectItem>
                <SelectItem value="visualizacoes">Mais visualizados</SelectItem>
                <SelectItem value="avaliacao">Melhor avaliados</SelectItem>
                <SelectItem value="alfabetica">A-Z</SelectItem>
              </SelectContent>
            </Select>

            <Button 
              onClick={loadPersonalizedMaterials}
              className="w-full"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Atualizar
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-8">
        {/* Lista de Materiais */}
        <div className="xl:col-span-3 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold">
              {materiaisOrdenados.length} materiais encontrados
            </h3>
            <Badge variant="outline" className="text-sm">
              Personalizado para você
            </Badge>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {materiaisOrdenados.map(material => (
              <MaterialCard key={material.id} material={material} />
            ))}
          </div>

          {materiaisOrdenados.length === 0 && (
            <Card className="border-0 shadow-lg">
              <CardContent className="p-12 text-center">
                <div className="w-16 h-16 bg-gradient-to-br from-blue-100 to-purple-100 dark:from-blue-900 dark:to-purple-900 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <Search className="w-8 h-8 text-blue-500" />
                </div>
                <h4 className="font-medium mb-2">Nenhum material encontrado</h4>
                <p className="text-muted-foreground">
                  Tente ajustar os filtros ou termos de busca
                </p>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <Card className="border-0 shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Award className="w-4 h-4 text-yellow-500" />
                Mais Populares
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {materiaisPopulares.map((material, index) => {
                const IconeTipo = tipoIcons[material.tipo];
                return (
                  <div 
                    key={material.id} 
                    className="flex items-start gap-3 p-3 rounded-lg hover:bg-accent/50 transition-colors cursor-pointer"
                    onClick={() => marcarComoVisualizado(material.id)}
                  >
                    <div className="flex items-center justify-center w-6 h-6 bg-primary text-primary-foreground rounded-full text-xs font-medium">
                      {index + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h5 className="font-medium text-sm line-clamp-2 mb-1">{material.titulo}</h5>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Eye className="w-3 h-3" />
                          {material.visualizacoes.toLocaleString()}
                        </div>
                        <div className="flex items-center gap-1">
                          <Star className="w-3 h-3 fill-current text-yellow-500" />
                          {material.avaliacao}
                        </div>
                      </div>
                    </div>
                    {material.favorito && (
                      <Heart className="w-4 h-4 text-red-500 fill-current" />
                    )}
                  </div>
                );
              })}
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg bg-gradient-to-br from-blue-50 to-purple-50 dark:from-blue-950 dark:to-purple-950">
            <CardHeader>
              <CardTitle className="text-base">Dica Personalizada</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                {userInteractions.filter(i => i.favorito).length > 0 
                  ? "Continue explorando seus materiais favoritos para maximizar seu aprendizado!"
                  : "Favorite os materiais que mais te ajudam para encontrá-los facilmente depois."
                }
              </p>
              <Button className="w-full">
                <Bookmark className="w-3 h-3 mr-2" />
                Gerenciar Favoritos
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
