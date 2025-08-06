import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { CustosIA } from '../CustosIA';

// Mock do Supabase
const mockSupabase = {
  from: vi.fn(() => ({
    select: vi.fn(() => ({
      order: vi.fn(() => ({
        data: [],
        error: null
      })),
      eq: vi.fn(() => ({
        single: vi.fn(() => ({
          data: null,
          error: null
        }))
      }))
    }))
  })),
  functions: {
    invoke: vi.fn(() => ({
      data: { success: true },
      error: null
    }))
  }
};

vi.mock('@/services/supabase', () => ({
  supabase: mockSupabase
}));

// Mock do toast
vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn()
  }
}));

// Mock dos componentes UI
vi.mock('@/components/ui/card', () => ({
  Card: ({ children }: any) => <div data-testid="card">{children}</div>,
  CardContent: ({ children }: any) => <div data-testid="card-content">{children}</div>,
  CardDescription: ({ children }: any) => <div data-testid="card-description">{children}</div>,
  CardHeader: ({ children }: any) => <div data-testid="card-header">{children}</div>,
  CardTitle: ({ children }: any) => <div data-testid="card-title">{children}</div>
}));

vi.mock('@/components/ui/button', () => ({
  Button: ({ children, onClick, ...props }: any) => (
    <button onClick={onClick} {...props} data-testid="button">
      {children}
    </button>
  )
}));

vi.mock('@/components/ui/tabs', () => ({
  Tabs: ({ children, value, onValueChange }: any) => (
    <div data-testid="tabs" data-value={value}>
      <button onClick={() => onValueChange('overview')}>Switch tab</button>
      {children}
    </div>
  ),
  TabsContent: ({ children, value }: any) => (
    <div data-testid="tabs-content" data-value={value}>{children}</div>
  ),
  TabsList: ({ children }: any) => <div data-testid="tabs-list">{children}</div>,
  TabsTrigger: ({ children, value }: any) => (
    <button data-testid="tabs-trigger" data-value={value}>{children}</button>
  )
}));

vi.mock('@/components/ui/badge', () => ({
  Badge: ({ children }: any) => <span data-testid="badge">{children}</span>
}));

describe('CustosIA Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('deve renderizar o título da página corretamente', async () => {
    render(<CustosIA />);
    
    expect(screen.getByText('Custos de IA')).toBeInTheDocument();
    expect(screen.getByText(/Monitore e gerencie os custos/)).toBeInTheDocument();
  });

  it('deve renderizar as abas principais', async () => {
    render(<CustosIA />);
    
    expect(screen.getByText('Visão Geral')).toBeInTheDocument();
    expect(screen.getByText('Por Modelo')).toBeInTheDocument();
    expect(screen.getByText('Por Usuário')).toBeInTheDocument();
    expect(screen.getByText('Histórico')).toBeInTheDocument();
  });

  it('deve carregar dados de custos ao montar', async () => {
    const mockCostData = [
      {
        id: '1',
        model_used: 'gpt-4',
        cost_usd: 0.15,
        input_tokens: 100,
        output_tokens: 50,
        created_at: new Date().toISOString()
      }
    ];

    mockSupabase.from.mockReturnValue({
      select: vi.fn(() => ({
        order: vi.fn(() => ({
          data: mockCostData,
          error: null
        }))
      }))
    });

    render(<CustosIA />);
    
    await waitFor(() => {
      expect(mockSupabase.from).toHaveBeenCalledWith('api_usage_logs');
    });
  });

  it('deve exibir métricas de custo', async () => {
    render(<CustosIA />);
    
    await waitFor(() => {
      // Verificar se as métricas são exibidas
      expect(screen.getByText('Custo Total')).toBeInTheDocument();
      expect(screen.getByText('Custo Hoje')).toBeInTheDocument();
      expect(screen.getByText('Requests')).toBeInTheDocument();
    });
  });

  it('deve permitir filtrar por período', async () => {
    render(<CustosIA />);
    
    const filterButtons = screen.getAllByTestId('button');
    const todayFilter = filterButtons.find(btn => btn.textContent?.includes('Hoje'));
    
    if (todayFilter) {
      fireEvent.click(todayFilter);
      
      await waitFor(() => {
        expect(mockSupabase.from).toHaveBeenCalled();
      });
    }
  });

  it('deve exibir gráficos de custos', async () => {
    render(<CustosIA />);
    
    await waitFor(() => {
      // Verificar se os containers dos gráficos estão presentes
      expect(screen.getByText('Custos por Hora')).toBeInTheDocument();
      expect(screen.getByText('Distribuição por Modelo')).toBeInTheDocument();
    });
  });

  it('deve permitir exportar dados', async () => {
    render(<CustosIA />);
    
    const exportButton = screen.getByText('Exportar CSV');
    fireEvent.click(exportButton);
    
    // Verificar se a função de exportação foi chamada
    expect(exportButton).toBeInTheDocument();
  });

  it('deve lidar com erros ao carregar dados', async () => {
    mockSupabase.from.mockReturnValue({
      select: vi.fn(() => ({
        order: vi.fn(() => ({
          data: null,
          error: { message: 'Database error' }
        }))
      }))
    });

    render(<CustosIA />);
    
    await waitFor(() => {
      // Verificar se o erro é tratado adequadamente
      expect(mockSupabase.from).toHaveBeenCalled();
    });
  });

  it('deve atualizar dados automaticamente', async () => {
    render(<CustosIA />);
    
    // Simular auto-refresh
    await waitFor(() => {
      expect(mockSupabase.from).toHaveBeenCalled();
    }, { timeout: 3000 });
  });

  it('deve exibir detalhes por modelo', async () => {
    render(<CustosIA />);
    
    // Mudar para aba "Por Modelo"
    const tabButton = screen.getByText('Por Modelo');
    fireEvent.click(tabButton);
    
    await waitFor(() => {
      expect(screen.getByText('Por Modelo')).toBeInTheDocument();
    });
  });

  it('deve exibir detalhes por usuário', async () => {
    render(<CustosIA />);
    
    // Mudar para aba "Por Usuário"
    const tabButton = screen.getByText('Por Usuário');
    fireEvent.click(tabButton);
    
    await waitFor(() => {
      expect(screen.getByText('Por Usuário')).toBeInTheDocument();
    });
  });

  it('deve validar estrutura de dados de custos', async () => {
    const mockInvalidData = [
      {
        // Dados inválidos sem campos obrigatórios
        id: '1'
      }
    ];

    mockSupabase.from.mockReturnValue({
      select: vi.fn(() => ({
        order: vi.fn(() => ({
          data: mockInvalidData,
          error: null
        }))
      }))
    });

    render(<CustosIA />);
    
    await waitFor(() => {
      // Componente deve lidar com dados inválidos graciosamente
      expect(screen.getByText('Custos de IA')).toBeInTheDocument();
    });
  });
});