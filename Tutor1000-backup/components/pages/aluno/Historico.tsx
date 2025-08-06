import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card';
import { Button } from '../../ui/button';
import { Badge } from '../../ui/badge';
import { Input } from '../../ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../ui/table';
import { mockRedacoes } from '../../../data/mockData';
import { Search, Eye, Calendar, Filter } from 'lucide-react';
import { useApp } from '../../../contexts/AppContext';

export function Historico() {
  const { navigateTo } = useApp();
  const [filtroStatus, setFiltroStatus] = useState('todos');
  const [filtroPeriodo, setFiltroPeriodo] = useState('todos');
  const [busca, setBusca] = useState('');

  const getStatusBadge = (status: string) => {
    const variants = {
      corrigida: 'default',
      pendente: 'secondary',
      erro: 'destructive'
    } as const;

    const labels = {
      corrigida: 'Corrigida',
      pendente: 'Pendente',
      erro: 'Erro'
    };

    return (
      <Badge variant={variants[status as keyof typeof variants] || 'secondary'}>
        {labels[status as keyof typeof labels] || status}
      </Badge>
    );
  };

  const getNotaColor = (nota: number) => {
    if (nota >= 800) return 'text-green-600';
    if (nota >= 600) return 'text-yellow-600';
    return 'text-red-600';
  };

  const redacoesFiltradas = mockRedacoes.filter(redacao => {
    const matchStatus = filtroStatus === 'todos' || redacao.status === filtroStatus;
    const matchBusca = busca === '' || 
      redacao.tema.toLowerCase().includes(busca.toLowerCase()) ||
      redacao.titulo.toLowerCase().includes(busca.toLowerCase());
    
    return matchStatus && matchBusca;
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1>Histórico de Redações</h1>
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
                  placeholder="Buscar por tema ou título..."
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
                  <SelectItem value="corrigida">Corrigida</SelectItem>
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
                {redacoesFiltradas.map((redacao) => (
                  <TableRow key={redacao.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium">{redacao.tema}</p>
                        <p className="text-sm text-muted-foreground">{redacao.titulo}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-muted-foreground" />
                        {new Date(redacao.data).toLocaleDateString('pt-BR')}
                      </div>
                    </TableCell>
                    <TableCell>
                      {getStatusBadge(redacao.status)}
                    </TableCell>
                    <TableCell>
                      {redacao.status === 'corrigida' ? (
                        <span className={`font-medium ${getNotaColor(redacao.notas.geral)}`}>
                          {redacao.notas.geral}/1000
                        </span>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        {redacao.status === 'corrigida' && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => navigateTo(`/aluno/historico/${redacao.id}`)}
                          >
                            <Eye className="w-4 h-4 mr-2" />
                            Ver Correção
                          </Button>
                        )}
                        {redacao.status === 'pendente' && (
                          <Badge variant="secondary" className="text-xs">
                            Aguardando correção...
                          </Badge>
                        )}
                        {redacao.status === 'erro' && (
                          <Button variant="destructive" size="sm">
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
              <p className="text-muted-foreground">Nenhuma redação encontrada</p>
              <Button 
                className="mt-4" 
                onClick={() => navigateTo('/aluno/enviar')}
              >
                Enviar Primeira Redação
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}