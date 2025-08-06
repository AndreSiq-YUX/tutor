import React from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import { Historico } from '../Historico';
import { useApp } from '../../../../contexts/AppContext';
import { supabase } from '../../../../services/supabase';

// Mock do contexto da aplicação
vi.mock('../../../../contexts/AppContext');
const mockUseApp = vi.mocked(useApp);

// Mock do Supabase
vi.mock('../../../../services/supabase', () => ({
  supabase: {
    from: vi.fn()
  }
}));

// Mock dos componentes UI
vi.mock('../../../ui/card', () => ({
  Card: ({ children }: { children: React.ReactNode }) => <div data-testid="card">{children}</div>,
  CardContent: ({ children }: { children: React.ReactNode }) => <div data-testid="card-content">{children}</div>,
  CardHeader: ({ children }: { children: React.ReactNode }) => <div data-testid="card-header">{children}</div>,
  CardTitle: ({ children }: { children: React.ReactNode }) => <h2 data-testid="card-title">{children}</h2>
}));

vi.mock('../../../ui/button', () => ({
  Button: ({ children, onClick, ...props }: any) => (
    <button onClick={onClick} {...props} data-testid="button">
      {children}
    </button>
  )
}));

vi.mock('../../../ui/badge', () => ({
  Badge: ({ children, variant }: { children: React.ReactNode; variant?: string }) => (
    <span data-testid="badge" data-variant={variant}>
      {children}
    </span>
  )
}));

vi.mock('../../../ui/input', () => ({
  Input: (props: any) => <input {...props} data-testid="input" />
}));

vi.mock('../../../ui/select', () => ({
  Select: ({ children, onValueChange, value }: any) => (
    <div data-testid="select" data-value={value}>
      <button onClick={() => onValueChange && onValueChange('test-value')}>
        {children}
      </button>
    </div>
  ),
  SelectContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  SelectItem: ({ children, value }: { children: React.ReactNode; value: string }) => (
    <option value={value}>{children}</option>
  ),
  SelectTrigger: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  SelectValue: () => <span>Select Value</span>
}));

vi.mock('../../../ui/table', () => ({
  Table: ({ children }: { children: React.ReactNode }) => <table data-testid="table">{children}</table>,
  TableBody: ({ children }: { children: React.ReactNode }) => <tbody>{children}</tbody>,
  TableCell: ({ children }: { children: React.ReactNode }) => <td>{children}</td>,
  TableHead: ({ children }: { children: React.ReactNode }) => <th>{children}</th>,
  TableHeader: ({ children }: { children: React.ReactNode }) => <thead>{children}</thead>,
  TableRow: ({ children }: { children: React.ReactNode }) => <tr>{children}</tr>
}));

// Mock dos ícones Lucide
vi.mock('lucide-react', () => ({
  Search: () => <span data-testid="search-icon">Search</span>,
  Eye: () => <span data-testid="eye-icon">Eye</span>,
  Calendar: () => <span data-testid="calendar-icon">Calendar</span>,
  Filter: () => <span data-testid="filter-icon">Filter</span>,
  Loader2: () => <span data-testid="loader-icon">Loading</span>,
  AlertCircle: () => <span data-testid="alert-icon">Alert</span>,
  RefreshCw: () => <span data-testid="refresh-icon">Refresh</span>
}));

describe('Historico Component', () => {
  const mockUser = {
    id: 'test-user-id',
    email: 'test@example.com'
  };

  const mockNavigateTo = vi.fn();

  const mockEssaysData = [
    {
      id: 'essay-1',
      tema: 'Tema de teste 1',
      texto: 'Texto da redação de teste 1. Este é um texto longo para testar a funcionalidade...',
      status: 'corrigida',
      created_at: '2024-01-15T10:00:00Z',
      user_id: 'test-user-id',
      essay_corrections: [
        {
          nota_geral: 850,
          c1: 180,
          c2: 170,
          c3: 160,
          c4: 175,
          c5: 165,
          feedback_geral: 'Boa redação com argumentação sólida',
          corrigido_em: '2024-01-15T11:00:00Z'
        }
      ]
    },
    {
      id: 'essay-2',
      tema: 'Tema de teste 2',
      texto: 'Texto da redação de teste 2. Outro texto para validar a funcionalidade...',
      status: 'pendente',
      created_at: '2024-01-14T09:00:00Z',
      user_id: 'test-user-id',
      essay_corrections: []
    },
    {
      id: 'essay-3',
      tema: 'Tema de teste 3',
      texto: 'Texto da redação de teste 3. Redação com erro para testar retry...',
      status: 'erro',
      created_at: '2024-01-13T08:00:00Z',
      user_id: 'test-user-id',
      essay_corrections: []
    }
  ];

  beforeEach(() => {
    mockUseApp.mockReturnValue({
      user: mockUser,
      navigateTo: mockNavigateTo
    } as any);

    // Mock da query do Supabase
    const mockQuery = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      gte: vi.fn().mockReturnThis(),
      update: vi.fn().mockReturnThis(),
    };

    (supabase.from as any).mockReturnValue(mockQuery);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('deve renderizar o componente corretamente', async () => {
    const mockQuery = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnValue(Promise.resolve({ data: mockEssaysData, error: null }))
    };

    (supabase.from as any).mockReturnValue(mockQuery);

    render(<Historico />);

    expect(screen.getByText('Histórico de Redações')).toBeInTheDocument();
    expect(screen.getByText('Visualize todas as suas redações enviadas e seus status')).toBeInTheDocument();
  });

  it('deve fazer a query correta incluindo essay_corrections', async () => {
    const mockQuery = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnValue(Promise.resolve({ data: mockEssaysData, error: null }))
    };

    (supabase.from as any).mockReturnValue(mockQuery);

    render(<Historico />);

    await waitFor(() => {
      expect(supabase.from).toHaveBeenCalledWith('essays');
      expect(mockQuery.select).toHaveBeenCalledWith(expect.stringContaining('essay_corrections'));
      expect(mockQuery.select).toHaveBeenCalledWith(expect.stringContaining('nota_geral'));
      expect(mockQuery.select).toHaveBeenCalledWith(expect.stringContaining('c1'));
      expect(mockQuery.select).toHaveBeenCalledWith(expect.stringContaining('c2'));
      expect(mockQuery.select).toHaveBeenCalledWith(expect.stringContaining('c3'));
      expect(mockQuery.select).toHaveBeenCalledWith(expect.stringContaining('c4'));
      expect(mockQuery.select).toHaveBeenCalledWith(expect.stringContaining('c5'));
      expect(mockQuery.select).toHaveBeenCalledWith(expect.stringContaining('feedback_geral'));
      expect(mockQuery.select).toHaveBeenCalledWith(expect.stringContaining('corrigido_em'));
    });
  });

  it('deve exibir loading enquanto carrega os dados', () => {
    const mockQuery = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnValue(new Promise(() => {})) // Promise que nunca resolve
    };

    (supabase.from as any).mockReturnValue(mockQuery);

    render(<Historico />);

    expect(screen.getByText('Carregando histórico...')).toBeInTheDocument();
    expect(screen.getByTestId('loader-icon')).toBeInTheDocument();
  });

  it('deve exibir erro quando a query falha', async () => {
    const mockQuery = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnValue(Promise.resolve({ 
        data: null, 
        error: { message: 'Erro de conexão' } 
      }))
    };

    (supabase.from as any).mockReturnValue(mockQuery);

    render(<Historico />);

    await waitFor(() => {
      expect(screen.getByText('Erro ao carregar histórico')).toBeInTheDocument();
      expect(screen.getByText('Erro ao buscar redações: Erro de conexão')).toBeInTheDocument();
    });
  });

  it('deve exibir as redações carregadas corretamente', async () => {
    const mockQuery = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnValue(Promise.resolve({ data: mockEssaysData, error: null }))
    };

    (supabase.from as any).mockReturnValue(mockQuery);

    render(<Historico />);

    await waitFor(() => {
      expect(screen.getByText('Tema de teste 1')).toBeInTheDocument();
      expect(screen.getByText('Tema de teste 2')).toBeInTheDocument();
      expect(screen.getByText('Tema de teste 3')).toBeInTheDocument();
    });
  });

  it('deve exibir a nota geral corretamente para redações corrigidas', async () => {
    const mockQuery = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnValue(Promise.resolve({ data: mockEssaysData, error: null }))
    };

    (supabase.from as any).mockReturnValue(mockQuery);

    render(<Historico />);

    await waitFor(() => {
      // A nota deve ser exibida para redações corrigidas
      expect(screen.getByText('850/1000')).toBeInTheDocument();
    });
  });

  it('deve exibir badges de status corretos', async () => {
    const mockQuery = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnValue(Promise.resolve({ data: mockEssaysData, error: null }))
    };

    (supabase.from as any).mockReturnValue(mockQuery);

    render(<Historico />);

    await waitFor(() => {
      const badges = screen.getAllByTestId('badge');
      expect(badges).toHaveLength(3);
      
      // Verificar se os badges têm os textos corretos
      expect(screen.getByText('Corrigida')).toBeInTheDocument();
      expect(screen.getByText('Pendente')).toBeInTheDocument();
      expect(screen.getByText('Erro')).toBeInTheDocument();
    });
  });

  it('deve permitir filtrar por busca', async () => {
    const mockQuery = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnValue(Promise.resolve({ data: mockEssaysData, error: null }))
    };

    (supabase.from as any).mockReturnValue(mockQuery);

    render(<Historico />);

    await waitFor(() => {
      expect(screen.getByText('Tema de teste 1')).toBeInTheDocument();
    });

    // Simular busca
    const searchInput = screen.getByPlaceholderText('Buscar por tema...');
    fireEvent.change(searchInput, { target: { value: 'teste 1' } });

    // Verificar se apenas o resultado filtrado aparece
    await waitFor(() => {
      expect(screen.getByText('Tema de teste 1')).toBeInTheDocument();
    });
  });

  it('deve permitir tentar novamente para redações com erro', async () => {
    const mockQuery = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnValue(Promise.resolve({ data: mockEssaysData, error: null })),
      update: vi.fn().mockReturnValue(Promise.resolve({ error: null }))
    };

    (supabase.from as any).mockReturnValue(mockQuery);

    render(<Historico />);

    await waitFor(() => {
      expect(screen.getByText('Tentar Novamente')).toBeInTheDocument();
    });

    // Clicar no botão de tentar novamente
    const retryButton = screen.getByText('Tentar Novamente');
    fireEvent.click(retryButton);

    await waitFor(() => {
      expect(mockQuery.update).toHaveBeenCalledWith({ status: 'pendente' });
      expect(mockQuery.eq).toHaveBeenCalledWith('id', 'essay-3');
    });
  });

  it('deve navegar para detalhes da correção quando clicar em "Ver Correção"', async () => {
    const mockQuery = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnValue(Promise.resolve({ data: mockEssaysData, error: null }))
    };

    (supabase.from as any).mockReturnValue(mockQuery);

    render(<Historico />);

    await waitFor(() => {
      expect(screen.getByText('Ver Correção')).toBeInTheDocument();
    });

    // Clicar no botão de ver correção
    const viewButton = screen.getByText('Ver Correção');
    fireEvent.click(viewButton);

    expect(mockNavigateTo).toHaveBeenCalledWith('/aluno/historico/essay-1');
  });

  it('deve aplicar filtro de período corretamente', async () => {
    const mockQuery = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      gte: vi.fn().mockReturnValue(Promise.resolve({ data: mockEssaysData, error: null }))
    };

    (supabase.from as any).mockReturnValue(mockQuery);

    render(<Historico />);

    // Aguardar o carregamento inicial
    await waitFor(() => {
      expect(screen.getByText('Histórico de Redações')).toBeInTheDocument();
    });

    // Simular mudança de filtro de período
    const periodSelect = screen.getByTestId('select');
    fireEvent.click(periodSelect);

    // Verificar se a query foi chamada com filtro de data
    await waitFor(() => {
      expect(mockQuery.gte).toHaveBeenCalledWith('created_at', expect.any(String));
    });
  });

  it('deve exibir mensagem quando não há redações', async () => {
    const mockQuery = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnValue(Promise.resolve({ data: [], error: null }))
    };

    (supabase.from as any).mockReturnValue(mockQuery);

    render(<Historico />);

    await waitFor(() => {
      expect(screen.getByText('Você ainda não enviou nenhuma redação')).toBeInTheDocument();
      expect(screen.getByText('Enviar Primeira Redação')).toBeInTheDocument();
    });
  });

  it('deve tratar erro de usuário não autenticado', async () => {
    mockUseApp.mockReturnValue({
      user: null,
      navigateTo: mockNavigateTo
    } as any);

    render(<Historico />);

    await waitFor(() => {
      expect(screen.getByText('Erro ao carregar histórico')).toBeInTheDocument();
      expect(screen.getByText('Usuário não autenticado')).toBeInTheDocument();
    });
  });
});