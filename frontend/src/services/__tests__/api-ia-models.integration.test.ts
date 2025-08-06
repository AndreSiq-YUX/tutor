import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getIAModelsData } from '../api';

// Mock completo do Supabase para teste de integração
const mockSupabaseData = {
  corrections: [
    {
      modelo_usado: 'multi-llm-v2',
      created_at: new Date().toISOString()
    },
    {
      modelo_usado: 'deepseek-r1',
      created_at: new Date().toISOString()
    },
    {
      modelo_usado: 'gpt-4o-3',
      created_at: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString() // ontem
    }
  ],
  routingProfiles: [
    {
      id: '1',
      task_id: 'correcao_c1',
      nome_modelo: 'DeepSeek R1Free',
      model_slug: 'deepseek/deepseek-r1-0528:free',
      ativo: true,
      api_keys_config: {
        servico: 'openrouter',
        nome_amigavel: 'OpenRouter Principal'
      }
    },
    {
      id: '2',
      task_id: 'sintese_final',
      nome_modelo: 'GPT-o3',
      model_slug: 'openai/gpt-o3',
      ativo: true,
      api_keys_config: {
        servico: 'openai',
        nome_amigavel: 'OpenAI Principal'
      }
    }
  ]
};

// Mock do sistema de custos
vi.mock('../costCalculator', () => ({
  getAllModelsWithCosts: vi.fn(() => Promise.resolve({
    models: [
      {
        task_id: 'correcao_c1',
        nome_modelo: 'DeepSeek R1Free',
        model_slug: 'deepseek/deepseek-r1-0528:free',
        provider: 'openrouter',
        ativo: true,
        pricing: { input: 0.0, output: 0.0 },
        estimatedCostPerCorrection: 0.003,
        usage: {
          totalCorrections: 15,
          totalCost: 0.045
        }
      },
      {
        task_id: 'sintese_final',
        nome_modelo: 'GPT-o3',
        model_slug: 'openai/gpt-o3',
        provider: 'openai',
        ativo: true,
        pricing: { input: 0.06, output: 0.24 },
        estimatedCostPerCorrection: 0.12,
        usage: {
          totalCorrections: 8,
          totalCost: 0.96
        }
      },
      {
        task_id: 'correcao_c4',
        nome_modelo: 'Claude 3.5 Sonnet',
        model_slug: 'anthropic/claude-3-5-sonnet',
        provider: 'anthropic',
        ativo: true,
        pricing: { input: 0.003, output: 0.015 },
        estimatedCostPerCorrection: 0.025,
        usage: {
          totalCorrections: 5,
          totalCost: 0.125
        }
      }
    ]
  }))
}));

// Mock do Supabase
const mockSupabase = {
  from: vi.fn((table: string) => {
    if (table === 'essay_corrections') {
      return {
        select: vi.fn(() => ({
          order: vi.fn(() => ({
            data: mockSupabaseData.corrections,
            error: null
          }))
        }))
      };
    }
    return {
      select: vi.fn(() => ({
        order: vi.fn(() => ({
          data: [],
          error: null
        }))
      }))
    };
  })
};

vi.mock('../supabase', () => ({
  supabase: mockSupabase
}));

describe('getIAModelsData - Teste de Integração', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('deve integrar corretamente com o sistema de custos e correções', async () => {
    const result = await getIAModelsData();

    expect(result).toBeDefined();
    expect(result.models).toHaveLength(3);

    // Verificar integração com sistema de custos
    const deepseekModel = result.models.find(m => m.id === 'correcao_c1');
    expect(deepseekModel).toMatchObject({
      id: 'correcao_c1',
      nome: 'DeepSeek R1Free',
      fornecedor: 'OpenRouter',
      status: 'ativo',
      custo_total: 0.045,
      requests_total: 15,
      latencia_segundos: 1.2, // DeepSeek é rápido
      precision_pct: 87 // Precisão padrão
    });

    const gptModel = result.models.find(m => m.id === 'sintese_final');
    expect(gptModel).toMatchObject({
      id: 'sintese_final',
      nome: 'GPT-o3',
      fornecedor: 'OpenAI',
      status: 'ativo',
      custo_total: 0.96,
      requests_total: 8,
      latencia_segundos: 8.5, // Modelos o3 são lentos
      precision_pct: 92 // GPT tem alta precisão
    });

    const claudeModel = result.models.find(m => m.id === 'correcao_c4');
    expect(claudeModel).toMatchObject({
      id: 'correcao_c4',
      nome: 'Claude 3.5 Sonnet',
      fornecedor: 'Anthropic',
      status: 'ativo',
      custo_total: 0.125,
      requests_total: 5,
      latencia_segundos: 1.8, // Claude é rápido
      precision_pct: 89 // Claude 3.5 tem boa precisão
    });
  });

  it('deve calcular métricas de uso baseadas em correções reais', async () => {
    const today = new Date().toISOString().split('T')[0];
    
    // Simular correções de hoje
    const correctionsWithToday = [
      {
        modelo_usado: 'deepseek-r1',
        created_at: `${today}T10:00:00Z`
      },
      {
        modelo_usado: 'deepseek-r1',
        created_at: `${today}T11:00:00Z`
      },
      {
        modelo_usado: 'gpt-o3',
        created_at: `${today}T12:00:00Z`
      },
      {
        modelo_usado: 'claude-3-5',
        created_at: '2024-01-01T10:00:00Z' // não é hoje
      }
    ];

    mockSupabase.from.mockImplementation((table: string) => {
      if (table === 'essay_corrections') {
        return {
          select: vi.fn(() => ({
            order: vi.fn(() => ({
              data: correctionsWithToday,
              error: null
            }))
          }))
        };
      }
      return {
        select: vi.fn(() => ({
          order: vi.fn(() => ({
            data: [],
            error: null
          }))
        }))
      };
    });

    const result = await getIAModelsData();

    // Verificar requests de hoje
    const deepseekModel = result.models.find(m => m.nome.includes('DeepSeek'));
    const gptModel = result.models.find(m => m.nome.includes('GPT-o3'));
    const claudeModel = result.models.find(m => m.nome.includes('Claude'));

    expect(deepseekModel?.requests_hoje).toBe(2); // 2 correções hoje
    expect(gptModel?.requests_hoje).toBe(1); // 1 correção hoje
    expect(claudeModel?.requests_hoje).toBe(0); // 0 correções hoje

    // Verificar cálculo de uso percentual
    const totalCorrections = correctionsWithToday.length;
    expect(deepseekModel?.uso_pct).toBe(Math.round((2 / totalCorrections) * 100)); // 50%
    expect(gptModel?.uso_pct).toBe(Math.round((1 / totalCorrections) * 100)); // 25%
    expect(claudeModel?.uso_pct).toBe(Math.round((1 / totalCorrections) * 100)); // 25%
  });

  it('deve incluir dados de debug para monitoramento', async () => {
    const result = await getIAModelsData();

    result.models.forEach(model => {
      // Verificar se dados de debug estão presentes
      expect(model).toHaveProperty('model_slug');
      expect(model).toHaveProperty('pricing');
      expect(model).toHaveProperty('estimated_cost_per_correction');
      
      // Verificar tipos
      expect(typeof model.model_slug).toBe('string');
      expect(typeof model.pricing).toBe('object');
      expect(typeof model.estimated_cost_per_correction).toBe('number');
    });
  });

  it('deve lidar com erro no sistema de custos e usar fallback', async () => {
    // Mock erro no sistema de custos
    const { getAllModelsWithCosts } = await import('../costCalculator');
    (getAllModelsWithCosts as any).mockRejectedValueOnce(new Error('Sistema indisponível'));

    const result = await getIAModelsData();

    // Deve retornar dados de fallback
    expect(result).toBeDefined();
    expect(result.models).toHaveLength(2);
    expect(result.models[0]).toMatchObject({
      id: 'correcao_c1',
      nome: 'DeepSeek R1Free',
      fornecedor: 'OpenRouter'
    });
    expect(result.models[1]).toMatchObject({
      id: 'sintese_final',
      nome: 'GPT-o3',
      fornecedor: 'OpenAI'
    });
  });

  it('deve mapear corretamente diferentes provedores', async () => {
    const result = await getIAModelsData();

    const providerMapping = {
      'DeepSeek R1Free': 'OpenRouter',
      'GPT-o3': 'OpenAI',
      'Claude 3.5 Sonnet': 'Anthropic'
    };

    result.models.forEach(model => {
      const expectedProvider = providerMapping[model.nome as keyof typeof providerMapping];
      if (expectedProvider) {
        expect(model.fornecedor).toBe(expectedProvider);
      }
    });
  });

  it('deve calcular custos hoje baseado em correções reais', async () => {
    const today = new Date().toISOString().split('T')[0];
    
    const correctionsToday = [
      {
        modelo_usado: 'deepseek-r1',
        created_at: `${today}T10:00:00Z`
      },
      {
        modelo_usado: 'deepseek-r1',
        created_at: `${today}T11:00:00Z`
      },
      {
        modelo_usado: 'gpt-o3',
        created_at: `${today}T12:00:00Z`
      }
    ];

    mockSupabase.from.mockImplementation((table: string) => {
      if (table === 'essay_corrections') {
        return {
          select: vi.fn(() => ({
            order: vi.fn(() => ({
              data: correctionsToday,
              error: null
            }))
          }))
        };
      }
      return {
        select: vi.fn(() => ({
          order: vi.fn(() => ({
            data: [],
            error: null
          }))
        }))
      };
    });

    const result = await getIAModelsData();

    const deepseekModel = result.models.find(m => m.nome.includes('DeepSeek'));
    const gptModel = result.models.find(m => m.nome.includes('GPT-o3'));

    // DeepSeek: 2 correções × $0.003 = $0.006
    expect(deepseekModel?.custo_hoje).toBe(2 * 0.003);
    
    // GPT-o3: 1 correção × $0.12 = $0.12
    expect(gptModel?.custo_hoje).toBe(1 * 0.12);
  });
});