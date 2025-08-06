import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card';
import { Button } from '../../ui/button';
import { Badge } from '../../ui/badge';
import { Input } from '../../ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../ui/table';
import { Search, Eye, Calendar, Filter, Loader2, AlertCircle, RefreshCw } from 'lucide-react';
import { useApp } from '../../../contexts/AppContext';
import { supabase } from '../../../services/supabase';

interface Essay {
  id: string;
  tema: string;
  texto: string;
  status: 'pendente' | 'processando' | 'concluido' | 'erro';
  created_at: string;
  user_id: string;
  essay_corrections?: {
    nota_geral: number;
    c1: number;
    c2: number;
    c3: number;
    c4: number;
    c5: number;
    feedback_geral: string;
    corrigido_em: string;
  }[];
}

export function Historico() {
  const { navigateTo, user } = useApp();
  
  // Estados para filtros
  const [filtroStatus, setFiltroStatus] = useState('todos');
  const [filtroPeriodo, setFiltroPeriodo] = useState('todos');
  const [busca, setBusca] = useState('');
  
  // Estados para dados
  const [essays, setEssays] = useState<Essay[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Função para buscar redações
  const fetchEssays = async () => {
    try {
      setLoading(true);
      setError(null);
      
      if (!user?.id) {
        throw new Error('Usuário não autenticado');
      }

      // Buscar redações primeiro
      let essaysQuery = supabase
        .from('essays')
        .select('id, tema, texto, status, created_at, user_id')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      // Aplicar filtro de período se necessário
      if (filtroPeriodo !== 'todos') {
        const now = new Date();
        let dateFilter = new Date();
        
        switch (filtroPeriodo) {
          case 'ultima-semana':
            dateFilter.setDate(now.getDate() - 7);
            break;
          case 'ultimo-mes':
            dateFilter.setMonth(now.getMonth() - 1);
            break;
          case 'ultimos-3-meses':
            dateFilter.setMonth(now.getMonth() - 3);
            break;
        }
        
        essaysQuery = essaysQuery.gte('created_at', dateFilter.toISOString());
      }

      const { data: essaysData, error: essaysError } = await essaysQuery;

      if (essaysError) {
        throw new Error(`Erro ao buscar redações: ${essaysError.message}`);
      }

      // Buscar correções separadamente
      const essayIds = essaysData?.map(essay => essay.id) || [];
      let correctionsData = [];

      if (essayIds.length > 0) {
        const { data: corrections, error: correctionsError } = await supabase
          .from('essay_corrections')
          .select('essay_id, nota_geral, c1, c2, c3, c4, c5, feedback_geral, corrigido_em')
          .in('essay_id', essayIds);

        if (correctionsError) {
          console.warn('Erro ao buscar correções:', correctionsError);
          // Não falhar se não conseguir buscar correções
        } else {
          correctionsData = corrections || [];
        }
      }

      // Combinar dados
      const combinedData = essaysData?.map(essay => ({
        ...essay,
        essay_corrections: correctionsData.filter(correction => correction.essay_id === essay.id)
      })) || [];

      setEssays(combinedData);
    } catch (err) {
      console.error('Erro ao buscar redações:', err);
      setError(err instanceof Error ? err.message : 'Erro desconhecido');
    } finally {
      setLoading(false);
    }
  };

  // Carregar dados ao montar o componente
  useEffect(() => {
    fetchEssays();
  }, [user?.id, filtroPeriodo]);

  // Função para tentar novamente em caso de erro
  const handleRetry = async (essayId: string) => {
    try {
      // Atualizar status para pendente
      const { error: updateError } = await supabase
        .from('essays')
        .update({ status: 'pendente' })
        .eq('id', essayId);

      if (updateError) {
        throw new Error('Erro ao atualizar redação');
      }

      // Recarregar dados
      await fetchEssays();
    } catch (err) {
      console.error('Erro ao tentar novamente:', err);
    }
  };

  const getStatusBadge = (status: string) => {
    const variants = {
      concluido: 'default',
      processando: 'secondary',
      pendente: 'secondary',
      erro: 'destructive'
    } as const;

    const labels = {
      concluido: 'Corrigida',
      processando: 'Processando',
      pendente: 'Pendente',
      erro: 'Erro'
    };

    return (
      <Badge variant={variants[status as keyof typeof variants] || 'secondary'}>
        {labels[status as keyof typeof labels] || status}
      </Badge>
    );
  };

  const getNotaColor = (nota: number | null) => {
    if (!nota) return 'text-muted-foreground';
    if (nota >= 800) return 'text-green-600';
    if (nota >= 600) return 'text-yellow-600';
    return 'text-red-600';
  };

  const redacoesFiltradas = essays.filter(essay => {
    const matchStatus = filtroStatus === 'todos' || essay.status === filtroStatus;
    const matchBusca = busca === '' || 
      essay.tema.toLowerCase().includes(busca.toLowerCase());
    
    return matchStatus && matchBusca;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">Carregando histórico...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <AlertCircle className="w-8 h-8 mx-auto mb-4 text-destructive" />
          <h3 className="text-lg font-semibold mb-2">Erro ao carregar histórico</h3>
          <p className="text-muted-foreground mb-4">{error}</p>
          <Button onClick={fetchEssays}>
            <RefreshCw className="w-4 h-4 mr-2" />
            Tentar Novamente
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Histórico de Redações</h1>
          <p className="text-muted-foreground">
            Visualize todas as suas redações enviadas e seus status
          </p>
        </div>
        <Button onClick={() => navigateTo('/aluno/enviar')}>
          Nova Redação
        </Button>
      </div>

      {/* Filtros */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="w-5 h-5" />
            Filtros
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Buscar</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar por tema..."
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Status</label>
              <Select value={filtroStatus} onValueChange={setFiltroStatus}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos os Status</SelectItem>
                  <SelectItem value="concluido">Corrigida</SelectItem>
                  <SelectItem value="processando">Processando</SelectItem>
                  <SelectItem value="pendente">Pendente</SelectItem>
                  <SelectItem value="erro">Erro</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Período</label>
              <Select value={filtroPeriodo} onValueChange={setFiltroPeriodo}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos os Períodos</SelectItem>
                  <SelectItem value="ultima-semana">Última Semana</SelectItem>
                  <SelectItem value="ultimo-mes">Último Mês</SelectItem>
                  <SelectItem value="ultimos-3-meses">Últimos 3 Meses</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Lista de Redações */}
      <Card>
        <CardHeader>
          <CardTitle>
            Suas Redações ({redacoesFiltradas.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tema</TableHead>
                  <TableHead>Data</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Nota Geral</TableHead>
                  <TableHead>Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {redacoesFiltradas.map((essay) => (
                  <TableRow key={essay.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium">{essay.tema}</p>
                        <p className="text-sm text-muted-foreground">
                          {essay.texto.substring(0, 100)}...
                        </p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-muted-foreground" />
                        {new Date(essay.created_at).toLocaleDateString('pt-BR')}
                      </div>
                    </TableCell>
                    <TableCell>
                      {getStatusBadge(essay.status)}
                    </TableCell>
                    <TableCell>
                      {essay.status === 'concluido' && essay.essay_corrections?.[0]?.nota_geral ? (
                        <span className={`font-medium ${getNotaColor(essay.essay_corrections[0].nota_geral)}`}>
                          {essay.essay_corrections[0].nota_geral}/1000
                        </span>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        {essay.status === 'concluido' && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => navigateTo(`/aluno/historico/${essay.id}`)}
                          >
                            <Eye className="w-4 h-4 mr-2" />
                            Ver Correção
                          </Button>
                        )}
                        {essay.status === 'pendente' && (
                          <Badge variant="secondary" className="text-xs">
                            Aguardando correção...
                          </Badge>
                        )}
                        {essay.status === 'erro' && (
                          <Button 
                            variant="destructive" 
                            size="sm"
                            onClick={() => handleRetry(essay.id)}
                          >
                            Tentar Novamente
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {redacoesFiltradas.length === 0 && (
            <div className="text-center py-8">
              <p className="text-muted-foreground">
                {essays.length === 0 
                  ? 'Você ainda não enviou nenhuma redação' 
                  : 'Nenhuma redação encontrada com os filtros aplicados'
                }
              </p>
              <Button 
                className="mt-4" 
                onClick={() => navigateTo('/aluno/enviar')}
              >
                {essays.length === 0 ? 'Enviar Primeira Redação' : 'Nova Redação'}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
