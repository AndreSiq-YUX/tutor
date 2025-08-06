import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { Modelos } from '../Modelos';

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
      })),
      in: vi.fn(() => ({
        eq: vi.fn(() => ({
          data: [],
          error: null
        }))
      }))
    })),
    insert: vi.fn(() => ({
      data: null,
      error: null
    })),
    upsert: vi.fn(() => ({
      data: null,
      error: null
    })),
    delete: vi.fn(() => ({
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

vi.mock('@/components/ui/input', () => ({
  Input: ({ value, onChange, placeholder, ...props }: any) => (
    <input 
      value={value} 
      onChange={onChange} 
      placeholder={placeholder}
      data-testid="input"
      {...props}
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

vi.mock('@/components/ui/tabs', () => ({
  Tabs: ({ children, value, onValueChange }: any) => (
    <div data-testid="tabs" data-value={value}>
      <button onClick={() => onValueChange('routing')}>Switch to routing</button>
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

vi.mock('@/components/ui/badge', () => ({
  Badge: ({ children }: any) => <span data-testid="badge">{children}</span>
}));

vi.mock('@/components/ui/label', () => ({
  Label: ({ children }: any) => <label data-testid="label">{children}</label>
}));

describe('Modelos Component - Routing Configuration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('deve renderizar a aba de roteamento corretamente', async () => {
    render(<Modelos />);
    
    // Verificar se o componente renderiza
    expect(screen.getByText('Configuração de Modelos de IA')).toBeInTheDocument();
    
    // Verificar se a aba de roteamento existe
    const routingTab = screen.getByText('Roteamento');
    expect(routingTab).toBeInTheDocument();
  });

  it('deve exibir as tarefas da pipeline corretamente', async () => {
    // Mock das API keys
    mockSupabase.from.mockReturnValueOnce({
      select: vi.fn(() => ({
        order: vi.fn(() => ({
          data: [
            {
              id: '1',
              servico: 'openrouter',
              nome: 'OpenRouter Principal',
              api_key: 'sk-or-test',
              ativo: true
            }
          ],
          error: null
        }))
      }))
    });

    // Mock das configurações de modelo
    mockSupabase.from.mockReturnValueOnce({
      select: vi.fn(() => ({
        order: vi.fn(() => ({
          data: [
            {
              id: '1',
              task_id: 'correcao_c1',
              modelo_principal: 'deepseek/deepseek-r1',
              ativo: true
            }
          ],
          error: null
        }))
      }))
    });

    render(<Modelos />);
    
    await waitFor(() => {
      // Verificar se as tarefas da pipeline são exibidas
      expect(screen.getByText('C1: Norma Culta')).toBeInTheDocument();
      expect(screen.getByText('C4: Coesão e Coerência')).toBeInTheDocument();
      expect(screen.getByText('Síntese Final')).toBeInTheDocument();
    });
  });

  it('deve permitir configurar modelo principal', async () => {
    const mockApiKeys = [
      {
        id: 'api-1',
        servico: 'openrouter',
        nome: 'OpenRouter Principal',
        nome_amigavel: 'OpenRouter Principal',
        api_key: 'sk-or-test',
        ativo: true
      }
    ];

    // Mock para carregar API keys
    mockSupabase.from.mockImplementation((table) => {
      if (table === 'api_keys_config') {
        return {
          select: vi.fn(() => ({
            order: vi.fn(() => ({
              data: mockApiKeys,
              error: null
            }))
          }))
        };
      }
      if (table === 'llm_routing_profiles') {
        return {
          select: vi.fn(() => ({
            order: vi.fn(() => ({
              data: [],
              error: null
            }))
          })),
          upsert: vi.fn(() => ({
            data: null,
            error: null
          }))
        };
      }
      return {
        select: vi.fn(() => ({ data: [], error: null }))
      };
    });

    render(<Modelos />);

    await waitFor(() => {
      // Verificar se os campos de configuração estão presentes
      const apiKeySelects = screen.getAllByTestId('select');
      expect(apiKeySelects.length).toBeGreaterThan(0);
      
      const modelInputs = screen.getAllByTestId('input');
      expect(modelInputs.length).toBeGreaterThan(0);
    });
  });

  it('deve permitir configurar modelo fallback', async () => {
    const mockApiKeys = [
      {
        id: 'api-1',
        servico: 'openrouter',
        nome: 'OpenRouter Principal',
        nome_amigavel: 'OpenRouter Principal',
        ativo: true
      },
      {
        id: 'api-2',
        servico: 'openai',
        nome: 'OpenAI Fallback',
        nome_amigavel: 'OpenAI Fallback',
        ativo: true
      }
    ];

    mockSupabase.from.mockImplementation((table) => {
      if (table === 'api_keys_config') {
        return {
          select: vi.fn(() => ({
            order: vi.fn(() => ({
              data: mockApiKeys,
              error: null
            }))
          }))
        };
      }
      return {
        select: vi.fn(() => ({ data: [], error: null })),
        upsert: vi.fn(() => ({ data: null, error: null }))
      };
    });

    render(<Modelos />);

    await waitFor(() => {
      // Verificar se a seção de fallback está presente
      expect(screen.getByText('🔄 Modelo Fallback')).toBeInTheDocument();
      
      // Verificar se há opção "Sem fallback"
      expect(screen.getByText('Sem fallback')).toBeInTheDocument();
    });
  });

  it('deve salvar configuração quando botão é clicado', async () => {
    const mockUpsert = vi.fn(() => ({ data: null, error: null }));
    
    mockSupabase.from.mockImplementation((table) => {
      if (table === 'llm_routing_profiles') {
        return {
          select: vi.fn(() => ({
            order: vi.fn(() => ({ data: [], error: null }))
          })),
          upsert: mockUpsert
        };
      }
      return {
        select: vi.fn(() => ({ data: [], error: null }))
      };
    });

    render(<Modelos />);

    await waitFor(() => {
      const saveButtons = screen.getAllByText('Salvar Configuração');
      if (saveButtons.length > 0) {
        fireEvent.click(saveButtons[0]);
        expect(mockUpsert).toHaveBeenCalled();
      }
    });
  });

  it('deve alternar status ativo/inativo da configuração', async () => {
    const mockUpsert = vi.fn(() => ({ data: null, error: null }));
    
    mockSupabase.from.mockImplementation((table) => {
      if (table === 'llm_routing_profiles') {
        return {
          select: vi.fn(() => ({
            order: vi.fn(() => ({
              data: [
                {
                  id: '1',
                  task_id: 'correcao_c1',
                  ativo: true
                }
              ],
              error: null
            }))
          })),
          upsert: mockUpsert
        };
      }
      return {
        select: vi.fn(() => ({ data: [], error: null }))
      };
    });

    render(<Modelos />);

    await waitFor(() => {
      const switches = screen.getAllByTestId('switch');
      if (switches.length > 0) {
        fireEvent.change(switches[0], { target: { checked: false } });
        expect(mockUpsert).toHaveBeenCalled();
      }
    });
  });

  it('deve recarregar configurações quando botão é clicado', async () => {
    const mockSelect = vi.fn(() => ({
      order: vi.fn(() => ({ data: [], error: null }))
    }));

    mockSupabase.from.mockImplementation(() => ({
      select: mockSelect
    }));

    render(<Modelos />);

    await waitFor(() => {
      const reloadButton = screen.getByText('Recarregar Configurações');
      fireEvent.click(reloadButton);
      
      // Verificar se a função de carregar foi chamada novamente
      expect(mockSelect).toHaveBeenCalled();
    });
  });

  it('deve validar estrutura da nova interface de roteamento', async () => {
    render(<Modelos />);

    await waitFor(() => {
      // Verificar se a nova descrição está presente
      expect(screen.getByText(/controle total sobre API Keys e modelos/)).toBeInTheDocument();
      
      // Verificar se as seções principais e fallback estão presentes
      expect(screen.getByText('🎯 Modelo Principal')).toBeInTheDocument();
      expect(screen.getByText('🔄 Modelo Fallback')).toBeInTheDocument();
      
      // Verificar se os placeholders corretos estão presentes
      expect(screen.getByPlaceholderText('Ex: DeepSeek R1 Free')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('Ex: deepseek/deepseek-r1-0528:free')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('Ex: GPT-4 Fallback')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('Ex: gpt-4')).toBeInTheDocument();
    });
  });
});