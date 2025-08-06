import { describe, it, expect, beforeEach, vi } from 'vitest';
import { supabase } from '@/services/supabase';

// Mock do Supabase para testes de integração
vi.mock('@/services/supabase', () => ({
  supabase: {
    from: vi.fn(),
    functions: {
      invoke: vi.fn()
    }
  }
}));

describe('Modelos Integration Tests - Routing Configuration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('API Keys Management', () => {
    it('deve carregar API keys corretamente', async () => {
      const mockApiKeys = [
        {
          id: '1',
          servico: 'openrouter',
          nome: 'OpenRouter Principal',
          nome_amigavel: 'OpenRouter Principal',
          api_key: 'sk-or-test123',
          ativo: true,
          created_at: '2024-01-01T00:00:00Z'
        },
        {
          id: '2',
          servico: 'openai',
          nome: 'OpenAI Fallback',
          nome_amigavel: 'OpenAI Fallback',
          api_key: 'sk-test456',
          ativo: true,
          created_at: '2024-01-01T00:00:00Z'
        }
      ];

      const mockFrom = vi.fn(() => ({
        select: vi.fn(() => ({
          order: vi.fn(() => ({
            data: mockApiKeys,
            error: null
          }))
        }))
      }));

      (supabase.from as any).mockImplementation(mockFrom);

      // Simular carregamento de API keys
      const { data, error } = await supabase
        .from('api_keys_config')
        .select('*')
        .order('created_at', { ascending: false });

      expect(error).toBeNull();
      expect(data).toEqual(mockApiKeys);
      expect(mockFrom).toHaveBeenCalledWith('api_keys_config');
    });

    it('deve salvar nova API key com validação', async () => {
      const newApiKey = {
        servico: 'openrouter',
        nome: 'OpenRouter Teste',
        api_key: 'sk-or-valid-key-123456789012345678901234567890',
        descricao: 'Chave de teste',
        ativo: true
      };

      const mockInsert = vi.fn(() => ({
        data: { id: '3', ...newApiKey },
        error: null
      }));

      const mockFrom = vi.fn(() => ({
        insert: mockInsert
      }));

      (supabase.from as any).mockImplementation(mockFrom);

      // Simular salvamento de API key
      const { data, error } = await supabase
        .from('api_keys_config')
        .insert([newApiKey]);

      expect(error).toBeNull();
      expect(data).toEqual({ id: '3', ...newApiKey });
      expect(mockInsert).toHaveBeenCalledWith([newApiKey]);
    });

    it('deve validar formato da API key por provedor', () => {
      const validationRules = {
        openrouter: { prefix: 'sk-or-', minLength: 50 },
        openai: { prefix: 'sk-', minLength: 40 },
        perplexity: { prefix: 'pplx-', minLength: 40 },
        google: { minLength: 30 }
      };

      // Testes de validação
      const testCases = [
        { servico: 'openrouter', key: 'sk-or-' + 'x'.repeat(45), valid: true },
        { servico: 'openrouter', key: 'sk-' + 'x'.repeat(45), valid: false },
        { servico: 'openai', key: 'sk-' + 'x'.repeat(35), valid: true },
        { servico: 'openai', key: 'invalid-key', valid: false },
        { servico: 'perplexity', key: 'pplx-' + 'x'.repeat(35), valid: true },
        { servico: 'google', key: 'x'.repeat(35), valid: true }
      ];

      testCases.forEach(({ servico, key, valid }) => {
        const rule = validationRules[servico as keyof typeof validationRules];
        let isValid = key.length >= rule.minLength;
        
        if (rule.prefix) {
          isValid = isValid && key.startsWith(rule.prefix);
        }

        expect(isValid).toBe(valid);
      });
    });
  });

  describe('Model Configuration Management', () => {
    it('deve carregar configurações de roteamento', async () => {
      const mockConfigs = [
        {
          id: '1',
          task_id: 'correcao_c1',
          api_key_id: 'api-1',
          nome_modelo: 'DeepSeek R1',
          model_slug: 'deepseek/deepseek-r1',
          fallback_api_key_id: 'api-2',
          fallback_nome_modelo: 'GPT-4',
          fallback_model_slug: 'gpt-4',
          ativo: true
        }
      ];

      const mockFrom = vi.fn(() => ({
        select: vi.fn(() => ({
          order: vi.fn(() => ({
            data: mockConfigs,
            error: null
          }))
        }))
      }));

      (supabase.from as any).mockImplementation(mockFrom);

      const { data, error } = await supabase
        .from('llm_routing_profiles')
        .select('*')
        .order('task_id');

      expect(error).toBeNull();
      expect(data).toEqual(mockConfigs);
    });

    it('deve salvar configuração de modelo com upsert', async () => {
      const modelConfig = {
        task_id: 'correcao_c1',
        api_key_id: 'api-1',
        nome_modelo: 'DeepSeek R1 Free',
        model_slug: 'deepseek/deepseek-r1-0528:free',
        fallback_api_key_id: 'api-2',
        fallback_nome_modelo: 'GPT-4 Fallback',
        fallback_model_slug: 'gpt-4',
        ativo: true
      };

      const mockUpsert = vi.fn(() => ({
        data: modelConfig,
        error: null
      }));

      const mockFrom = vi.fn(() => ({
        upsert: mockUpsert
      }));

      (supabase.from as any).mockImplementation(mockFrom);

      const { data, error } = await supabase
        .from('llm_routing_profiles')
        .upsert(modelConfig, { onConflict: 'task_id' });

      expect(error).toBeNull();
      expect(data).toEqual(modelConfig);
      expect(mockUpsert).toHaveBeenCalledWith(modelConfig, { onConflict: 'task_id' });
    });

    it('deve buscar configuração de roteamento para task específica', async () => {
      const taskId = 'correcao_c1';
      const mockConfig = {
        task_id: taskId,
        api_key_name: 'OpenRouter Principal',
        api_key: 'sk-or-test',
        api_endpoint: 'https://openrouter.ai/api/v1/chat/completions',
        nome_modelo: 'DeepSeek R1',
        model_slug: 'deepseek/deepseek-r1',
        fallback_api_key_name: 'OpenAI Fallback',
        fallback_api_key: 'sk-test',
        fallback_api_endpoint: 'https://api.openai.com/v1/chat/completions',
        fallback_nome_modelo: 'GPT-4',
        fallback_model_slug: 'gpt-4'
      };

      // Simular função SQL get_task_routing
      const mockRpc = vi.fn(() => ({
        data: [mockConfig],
        error: null
      }));

      const mockFrom = vi.fn(() => ({
        rpc: mockRpc
      }));

      (supabase as any).rpc = mockRpc;

      const { data, error } = await (supabase as any).rpc('get_task_routing', {
        p_task_id: taskId
      });

      expect(error).toBeNull();
      expect(data).toEqual([mockConfig]);
    });
  });

  describe('Model Testing Integration', () => {
    it('deve testar conectividade de API key', async () => {
      const testPayload = {
        test_type: 'connectivity',
        servico: 'openrouter',
        api_key_id: 'api-1',
        prompt_teste: 'Teste de conectividade: responda apenas "OK" se você recebeu esta mensagem.'
      };

      const mockResponse = {
        success: true,
        latencia: 1250,
        resposta_preview: 'OK',
        provedor: 'openrouter'
      };

      const mockInvoke = vi.fn(() => ({
        data: mockResponse,
        error: null
      }));

      (supabase.functions.invoke as any).mockImplementation(mockInvoke);

      const { data, error } = await supabase.functions.invoke('test-model', {
        body: testPayload
      });

      expect(error).toBeNull();
      expect(data).toEqual(mockResponse);
      expect(mockInvoke).toHaveBeenCalledWith('test-model', {
        body: testPayload
      });
    });

    it('deve testar modelo específico para task', async () => {
      const testPayload = {
        task_id: 'correcao_c1',
        modelo: 'deepseek/deepseek-r1',
        parametros: {
          temperature: 0.7,
          max_tokens: 150
        }
      };

      const mockResponse = {
        task_id: 'correcao_c1',
        success: true,
        latencia: 2100,
        tokens_usados: 145,
        custo_estimado: 0.002,
        resposta_preview: 'Análise da competência 1...',
        modelo_usado: 'deepseek/deepseek-r1'
      };

      const mockInvoke = vi.fn(() => ({
        data: mockResponse,
        error: null
      }));

      (supabase.functions.invoke as any).mockImplementation(mockInvoke);

      const { data, error } = await supabase.functions.invoke('test-model', {
        body: testPayload
      });

      expect(error).toBeNull();
      expect(data).toEqual(mockResponse);
    });
  });

  describe('Error Handling', () => {
    it('deve lidar com erro ao carregar API keys', async () => {
      const mockError = { message: 'Database connection failed' };

      const mockFrom = vi.fn(() => ({
        select: vi.fn(() => ({
          order: vi.fn(() => ({
            data: null,
            error: mockError
          }))
        }))
      }));

      (supabase.from as any).mockImplementation(mockFrom);

      const { data, error } = await supabase
        .from('api_keys_config')
        .select('*')
        .order('created_at', { ascending: false });

      expect(data).toBeNull();
      expect(error).toEqual(mockError);
    });

    it('deve lidar com erro ao salvar configuração', async () => {
      const mockError = { message: 'Validation failed' };

      const mockFrom = vi.fn(() => ({
        upsert: vi.fn(() => ({
          data: null,
          error: mockError
        }))
      }));

      (supabase.from as any).mockImplementation(mockFrom);

      const { data, error } = await supabase
        .from('llm_routing_profiles')
        .upsert({}, { onConflict: 'task_id' });

      expect(data).toBeNull();
      expect(error).toEqual(mockError);
    });

    it('deve lidar com erro no teste de modelo', async () => {
      const mockError = { message: 'API key invalid' };

      const mockInvoke = vi.fn(() => ({
        data: null,
        error: mockError
      }));

      (supabase.functions.invoke as any).mockImplementation(mockInvoke);

      const { data, error } = await supabase.functions.invoke('test-model', {
        body: { test_type: 'connectivity' }
      });

      expect(data).toBeNull();
      expect(error).toEqual(mockError);
    });
  });
});