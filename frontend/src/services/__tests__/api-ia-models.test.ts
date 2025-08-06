import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getIAModelsData } from '../api';
import { getAllModelsWithCosts } from '../costCalculator';

// Mock do Supabase
const mockSupabase = {
  from: vi.fn(() => ({
    select: vi.fn(() => ({
      order: vi.fn(() => ({
        data: [],
        error: null
      }))
    }))
  }))
};

// Mock do costCalculator
vi.mock('../costCalculator', () => ({
  getAllModelsWithCosts: vi.fn()
}));

vi.mock('../supabase', () => ({
  supabase: mockSupabase
}));

describe('getIAModelsData', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('deve integrar com o sistema centralizado de custos', async () => {
    // Mock dos dados do sistema de custos
    const mockModelsWithCosts = {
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
            totalCorrections: 5,
            totalCost: 0.015
          }
        },
        {
          task_id: 'sintese_final',
          nome_modelo: 'GPT-o3',
          model_slug: 'openai/gpt-o3',
          provider: 'openai',
          ativo: true,
          pricing: { input: 0.06, output: 0.24 },
          estimatedCostPerCorrection: 0.008,
          usage: {
            totalCorrections: 3,
            totalCost: 0.025
          }
        }
      ]
    };

    (getAllModelsWithCosts as any).mockResolvedValue(mockModelsWithCosts);

    // Mock das correções
    const mockCorrections = [
      {
        modelo_usado: 'deepseek-r1',
        created_at: new Date().toISOString()
      },
      {
        modelo_usado: 'gpt-o3',
        created_at: new Date().toISOString()
      }
    ];

    mockSupabase.from.mockReturnValue({
      select: vi.fn(() => ({
        order: vi.fn(() => ({
          data: mockCorrections,
          error: null
        }))
      }))
    });

    const result = await getIAModelsData();

    expect(getAllModelsWithCosts).toHaveBeenCalled();
    expect(result).toBeDefined();
    expect(result.models).toHaveLength(2);
  });

  it('deve calcular métricas baseadas em correções reais', async () => {
    const mockModelsWithCosts = {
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
            totalCorrections: 10,
            totalCost: 0.030
          }
        }
      ]
    };

    (getAllModelsWithCosts as any).mockResolvedValue(mockModelsWithCosts);

    const today = new Date().toISOString().split('T')[0];
    const mockCorrections = [
      {
        modelo_usado: 'deepseek-r1',
        created_at: `${today}T10:00:00Z`
      },
      {
        modelo_usado: 'deepseek-r1',
        created_at: `${today}T11:00:00Z`
      },
      {
        modelo_usado: 'other-model',
        created_at: `${today}T12:00:00Z`
      }
    ];

    mockSupabase.from.mockReturnValue({
      select: vi.fn(() => ({
        order: vi.fn(() => ({
          data: mockCorrections,
          error: null
        }))
      }))
    });

    const result = await getIAModelsData();

    expect(result.models[0]).toMatchObject({
      id: 'correcao_c1',
      nome: 'DeepSeek R1Free',
      requests_hoje: 2, // 2 correções hoje
      uso_pct: expect.any(Number),
      custo_total: 0.030
    });
  });

  it('deve determinar latência baseada no modelo', async () => {
    const mockModelsWithCosts = {
      models: [
        {
          task_id: 'test_o1',
          nome_modelo: 'GPT-o1',
          model_slug: 'openai/gpt-o1',
          provider: 'openai',
          ativo: true,
          pricing: { input: 0.015, output: 0.06 },
          estimatedCostPerCorrection: 0.05,
          usage: { totalCorrections: 1, totalCost: 0.05 }
        },
        {
          task_id: 'test_claude',
          nome_modelo: 'Claude 3.5',
          model_slug: 'anthropic/claude-3-5-sonnet',
          provider: 'anthropic',
          ativo: true,
          pricing: { input: 0.003, output: 0.015 },
          estimatedCostPerCorrection: 0.02,
          usage: { totalCorrections: 1, totalCost: 0.02 }
        },
        {
          task_id: 'test_deepseek',
          nome_modelo: 'DeepSeek R1',
          model_slug: 'deepseek/deepseek-r1',
          provider: 'openrouter',
          ativo: true,
          pricing: { input: 0.0, output: 0.0 },
          estimatedCostPerCorrection: 0.001,
          usage: { totalCorrections: 1, totalCost: 0.001 }
        }
      ]
    };

    (getAllModelsWithCosts as any).mockResolvedValue(mockModelsWithCosts);

    mockSupabase.from.mockReturnValue({
      select: vi.fn(() => ({
        order: vi.fn(() => ({
          data: [],
          error: null
        }))
      }))
    });

    const result = await getIAModelsData();

    // Verificar latências específicas por modelo
    const o1Model = result.models.find(m => m.model_slug.includes('o1'));
    const claudeModel = result.models.find(m => m.model_slug.includes('claude'));
    const deepseekModel = result.models.find(m => m.model_slug.includes('deepseek'));

    expect(o1Model?.latencia_segundos).toBe(8.5); // Modelos o1/o3 são mais lentos
    expect(claudeModel?.latencia_segundos).toBe(1.8); // Claude é rápido
    expect(deepseekModel?.latencia_segundos).toBe(1.2); // DeepSeek é muito rápido
  });

  it('deve determinar precisão baseada no modelo', async () => {
    const mockModelsWithCosts = {
      models: [
        {
          task_id: 'test_gpt4',
          nome_modelo: 'GPT-4',
          model_slug: 'openai/gpt-4',
          provider: 'openai',
          ativo: true,
          pricing: { input: 0.03, output: 0.06 },
          estimatedCostPerCorrection: 0.04,
          usage: { totalCorrections: 1, totalCost: 0.04 }
        },
        {
          task_id: 'test_claude35',
          nome_modelo: 'Claude 3.5 Sonnet',
          model_slug: 'anthropic/claude-3-5-sonnet',
          provider: 'anthropic',
          ativo: true,
          pricing: { input: 0.003, output: 0.015 },
          estimatedCostPerCorrection: 0.02,
          usage: { totalCorrections: 1, totalCost: 0.02 }
        },
        {
          task_id: 'test_gemini',
          nome_modelo: 'Gemini Pro',
          model_slug: 'google/gemini-pro',
          provider: 'google',
          ativo: true,
          pricing: { input: 0.001, output: 0.002 },
          estimatedCostPerCorrection: 0.01,
          usage: { totalCorrections: 1, totalCost: 0.01 }
        }
      ]
    };

    (getAllModelsWithCosts as any).mockResolvedValue(mockModelsWithCosts);

    mockSupabase.from.mockReturnValue({
      select: vi.fn(() => ({
        order: vi.fn(() => ({
          data: [],
          error: null
        }))
      }))
    });

    const result = await getIAModelsData();

    // Verificar precisões específicas por modelo
    const gpt4Model = result.models.find(m => m.model_slug.includes('gpt-4'));
    const claudeModel = result.models.find(m => m.model_slug.includes('claude-3-5'));
    const geminiModel = result.models.find(m => m.model_slug.includes('gemini'));

    expect(gpt4Model?.precision_pct).toBe(92); // GPT-4 tem alta precisão
    expect(claudeModel?.precision_pct).toBe(89); // Claude 3.5 tem boa precisão
    expect(geminiModel?.precision_pct).toBe(85); // Gemini tem precisão padrão
  });

  it('deve mapear fornecedores corretamente', async () => {
    const mockModelsWithCosts = {
      models: [
        {
          task_id: 'test_openai',
          nome_modelo: 'GPT-4',
          model_slug: 'openai/gpt-4',
          provider: 'openai',
          ativo: true,
          pricing: { input: 0.03, output: 0.06 },
          estimatedCostPerCorrection: 0.04,
          usage: { totalCorrections: 1, totalCost: 0.04 }
        },
        {
          task_id: 'test_anthropic',
          nome_modelo: 'Claude 3.5',
          model_slug: 'anthropic/claude-3-5-sonnet',
          provider: 'anthropic',
          ativo: true,
          pricing: { input: 0.003, output: 0.015 },
          estimatedCostPerCorrection: 0.02,
          usage: { totalCorrections: 1, totalCost: 0.02 }
        },
        {
          task_id: 'test_perplexity',
          nome_modelo: 'Llama 3.1 Sonar',
          model_slug: 'perplexity/llama-3.1-sonar',
          provider: 'perplexity',
          ativo: true,
          pricing: { input: 0.001, output: 0.001 },
          estimatedCostPerCorrection: 0.005,
          usage: { totalCorrections: 1, totalCost: 0.005 }
        },
        {
          task_id: 'test_openrouter',
          nome_modelo: 'DeepSeek R1',
          model_slug: 'deepseek/deepseek-r1',
          provider: 'openrouter',
          ativo: true,
          pricing: { input: 0.0, output: 0.0 },
          estimatedCostPerCorrection: 0.001,
          usage: { totalCorrections: 1, totalCost: 0.001 }
        }
      ]
    };

    (getAllModelsWithCosts as any).mockResolvedValue(mockModelsWithCosts);

    mockSupabase.from.mockReturnValue({
      select: vi.fn(() => ({
        order: vi.fn(() => ({
          data: [],
          error: null
        }))
      }))
    });

    const result = await getIAModelsData();

    expect(result.models.find(m => m.provider === 'openai')?.fornecedor).toBe('OpenAI');
    expect(result.models.find(m => m.provider === 'anthropic')?.fornecedor).toBe('Anthropic');
    expect(result.models.find(m => m.provider === 'perplexity')?.fornecedor).toBe('Perplexity');
    expect(result.models.find(m => m.provider === 'openrouter')?.fornecedor).toBe('OpenRouter');
  });

  it('deve retornar fallback quando há erro', async () => {
    (getAllModelsWithCosts as any).mockRejectedValue(new Error('Sistema de custos indisponível'));

    const result = await getIAModelsData();

    expect(result).toBeDefined();
    expect(result.models).toHaveLength(2);
    expect(result.models[0]).toMatchObject({
      id: 'correcao_c1',
      nome: 'DeepSeek R1Free',
      fornecedor: 'OpenRouter',
      status: 'ativo'
    });
    expect(result.models[1]).toMatchObject({
      id: 'sintese_final',
      nome: 'GPT-o3',
      fornecedor: 'OpenAI',
      status: 'ativo'
    });
  });

  it('deve calcular uso percentual corretamente', async () => {
    const mockModelsWithCosts = {
      models: [
        {
          task_id: 'model_a',
          nome_modelo: 'Model A',
          model_slug: 'provider/model-a',
          provider: 'openrouter',
          ativo: true,
          pricing: { input: 0.001, output: 0.002 },
          estimatedCostPerCorrection: 0.01,
          usage: { totalCorrections: 3, totalCost: 0.03 }
        },
        {
          task_id: 'model_b',
          nome_modelo: 'Model B',
          model_slug: 'provider/model-b',
          provider: 'openrouter',
          ativo: true,
          pricing: { input: 0.002, output: 0.004 },
          estimatedCostPerCorrection: 0.02,
          usage: { totalCorrections: 7, totalCost: 0.14 }
        }
      ]
    };

    (getAllModelsWithCosts as any).mockResolvedValue(mockModelsWithCosts);

    // Total de 10 correções: 3 do Model A, 7 do Model B
    const mockCorrections = [
      ...Array(3).fill({ modelo_usado: 'model-a', created_at: '2024-01-01T10:00:00Z' }),
      ...Array(7).fill({ modelo_usado: 'model-b', created_at: '2024-01-01T11:00:00Z' })
    ];

    mockSupabase.from.mockReturnValue({
      select: vi.fn(() => ({
        order: vi.fn(() => ({
          data: mockCorrections,
          error: null
        }))
      }))
    });

    const result = await getIAModelsData();

    const modelA = result.models.find(m => m.id === 'model_a');
    const modelB = result.models.find(m => m.id === 'model_b');

    expect(modelA?.uso_pct).toBe(30); // 3/10 = 30%
    expect(modelB?.uso_pct).toBe(70); // 7/10 = 70%
  });

  it('deve incluir dados adicionais para debug', async () => {
    const mockModelsWithCosts = {
      models: [
        {
          task_id: 'debug_test',
          nome_modelo: 'Debug Model',
          model_slug: 'provider/debug-model',
          provider: 'openrouter',
          ativo: true,
          pricing: { input: 0.001, output: 0.002 },
          estimatedCostPerCorrection: 0.015,
          usage: { totalCorrections: 1, totalCost: 0.015 }
        }
      ]
    };

    (getAllModelsWithCosts as any).mockResolvedValue(mockModelsWithCosts);

    mockSupabase.from.mockReturnValue({
      select: vi.fn(() => ({
        order: vi.fn(() => ({
          data: [],
          error: null
        }))
      }))
    });

    const result = await getIAModelsData();

    expect(result.models[0]).toHaveProperty('model_slug', 'provider/debug-model');
    expect(result.models[0]).toHaveProperty('pricing', { input: 0.001, output: 0.002 });
    expect(result.models[0]).toHaveProperty('estimated_cost_per_correction', 0.015);
  });
});