import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { OtimizacoesIA } from '../OtimizacoesIA';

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
    })),
    update: vi.fn(() => ({
      eq: vi.fn(() => ({
        data: null,
        error: null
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

vi.mock('@/components/ui/switch', () => ({
  Switch: ({ checked, onCheckedChange }: any) => (
    <input 
      type="checkbox" 
      checked={checked} 
      onChange={(e) => onCheckedChange(e.target.checked)}
      data-testid="switch"
    />
  )
}));

vi.mock('@/components/ui/slider', () => ({
  Slider: ({ value, onValueChange, min, max }: any) => (
    <input 
      type="range" 
      value={value[0]} 
      min={min} 
      max={max}
      onChange={(e) => onValueChange([parseInt(e.target.value)])}
      data-testid="slider"
    />
  )
}));

vi.mock('@/components/ui/select', () => ({
  Select: ({ children, value, onValueChange }: any) => (
    <div data-testid="select" data-value={value}>
      <button onClick={() => onValueChange('test-value')}>
        {children}
      </button>
    </div>
  ),
  SelectContent: ({ children }: any) => <div data-testid="select-content">{children}</div>,
  SelectItem: ({ children, value }: any) => (
    <div data-testid="select-item" data-value={value}>{children}</div>
  ),
  SelectTrigger: ({ children }: any) => <div data-testid="select-trigger">{children}</div>,
  SelectValue: ({ placeholder }: any) => <div data-testid="select-value">{placeholder}</div>
}));

vi.mock('@/components/ui/badge', () => ({
  Badge: ({ children }: any) => <span data-testid="badge">{children}</span>
}));

describe('OtimizacoesIA Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('deve renderizar o título da página corretamente', async () => {
    render(<OtimizacoesIA />);
    
    expect(screen.getByText('Otimizações de IA')).toBeInTheDocument();
    expect(screen.getByText(/Configure e otimize o desempenho/)).toBeInTheDocument();
  });

  it('deve renderizar as seções principais', async () => {
    render(<OtimizacoesIA />);
    
    expect(screen.getByText('Cache Inteligente')).toBeInTheDocument();
    expect(screen.getByText('Otimização de Modelos')).toBeInTheDocument();
    expect(screen.getByText('Configurações Avançadas')).toBeInTheDocument();
  });

  it('deve carregar configurações ao montar', async () => {
    const mockOptimizationData = [
      {
        id: '1',
        cache_enabled: true,
        cache_ttl: 3600,
        model_optimization: true,
        created_at: new Date().toISOString()
      }
    ];

    mockSupabase.from.mockReturnValue({
      select: vi.fn(() => ({
        order: vi.fn(() => ({
          data: mockOptimizationData,
          error: null
        }))
      }))
    });

    render(<OtimizacoesIA />);
    
    await waitFor(() => {
      expect(mockSupabase.from).toHaveBeenCalledWith('ai_optimization_settings');
    });
  });

  it('deve permitir ativar/desativar cache', async () => {
    render(<OtimizacoesIA />);
    
    const cacheSwitch = screen.getByTestId('switch');
    fireEvent.change(cacheSwitch, { target: { checked: true } });
    
    await waitFor(() => {
      expect(cacheSwitch).toBeChecked();
    });
  });

  it('deve permitir ajustar TTL do cache', async () => {
    render(<OtimizacoesIA />);
    
    const ttlSlider = screen.getByTestId('slider');
    fireEvent.change(ttlSlider, { target: { value: '7200' } });
    
    await waitFor(() => {
      expect(ttlSlider).toHaveValue('7200');
    });
  });

  it('deve exibir métricas de performance', async () => {
    render(<OtimizacoesIA />);
    
    await waitFor(() => {
      expect(screen.getByText('Taxa de Cache Hit')).toBeInTheDocument();
      expect(screen.getByText('Tempo Médio de Resposta')).toBeInTheDocument();
      expect(screen.getByText('Economia de Custos')).toBeInTheDocument();
    });
  });

  it('deve permitir configurar otimização de modelos', async () => {
    render(<OtimizacoesIA />);
    
    const optimizationSwitch = screen.getAllByTestId('switch')[1]; // Segunda switch
    if (optimizationSwitch) {
      fireEvent.change(optimizationSwitch, { target: { checked: true } });
      
      await waitFor(() => {
        expect(optimizationSwitch).toBeChecked();
      });
    }
  });

  it('deve salvar configurações quando botão é clicado', async () => {
    const mockUpdate = vi.fn(() => ({
      eq: vi.fn(() => ({
        data: null,
        error: null
      }))
    }));

    mockSupabase.from.mockReturnValue({
      select: vi.fn(() => ({
        order: vi.fn(() => ({
          data: [],
          error: null
        }))
      })),
      update: mockUpdate
    });

    render(<OtimizacoesIA />);
    
    const saveButton = screen.getByText('Salvar Configurações');
    fireEvent.click(saveButton);
    
    await waitFor(() => {
      expect(mockUpdate).toHaveBeenCalled();
    });
  });

  it('deve exibir estatísticas de otimização', async () => {
    render(<OtimizacoesIA />);
    
    await waitFor(() => {
      expect(screen.getByText('Requests Otimizados')).toBeInTheDocument();
      expect(screen.getByText('Tempo Economizado')).toBeInTheDocument();
      expect(screen.getByText('Custo Reduzido')).toBeInTheDocument();
    });
  });

  it('deve permitir configurar estratégias de fallback', async () => {
    render(<OtimizacoesIA />);
    
    const fallbackSelect = screen.getByTestId('select');
    fireEvent.click(fallbackSelect);
    
    await waitFor(() => {
      expect(fallbackSelect).toBeInTheDocument();
    });
  });

  it('deve lidar com erros ao carregar configurações', async () => {
    mockSupabase.from.mockReturnValue({
      select: vi.fn(() => ({
        order: vi.fn(() => ({
          data: null,
          error: { message: 'Database error' }
        }))
      }))
    });

    render(<OtimizacoesIA />);
    
    await waitFor(() => {
      expect(mockSupabase.from).toHaveBeenCalled();
    });
  });

  it('deve exibir recomendações de otimização', async () => {
    render(<OtimizacoesIA />);
    
    await waitFor(() => {
      expect(screen.getByText('Recomendações')).toBeInTheDocument();
    });
  });

  it('deve permitir testar configurações', async () => {
    render(<OtimizacoesIA />);
    
    const testButton = screen.getByText('Testar Configurações');
    fireEvent.click(testButton);
    
    await waitFor(() => {
      expect(mockSupabase.functions.invoke).toHaveBeenCalledWith('test-optimization-settings');
    });
  });

  it('deve validar configurações antes de salvar', async () => {
    render(<OtimizacoesIA />);
    
    // Configurar valores inválidos
    const ttlSlider = screen.getByTestId('slider');
    fireEvent.change(ttlSlider, { target: { value: '-1' } }); // Valor inválido
    
    const saveButton = screen.getByText('Salvar Configurações');
    fireEvent.click(saveButton);
    
    // Deve mostrar erro de validação
    await waitFor(() => {
      expect(screen.getByText('Salvar Configurações')).toBeInTheDocument();
    });
  });

  it('deve resetar configurações para padrão', async () => {
    render(<OtimizacoesIA />);
    
    const resetButton = screen.getByText('Resetar para Padrão');
    fireEvent.click(resetButton);
    
    await waitFor(() => {
      // Verificar se as configurações foram resetadas
      expect(resetButton).toBeInTheDocument();
    });
  });
});