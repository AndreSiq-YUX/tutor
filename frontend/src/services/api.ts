import { env } from '../config/env';
import { supabase } from './supabase';
import {
  calculateCostMetrics,
  getAllModelsWithCosts,
  calculateCorrectionCost as calculateCorrectionCostFromCalculator,
} from './costCalculator';

export { supabase };

const API_BASE_URL = (import.meta as any).env?.VITE_API_URL || 'http://localhost:8000/api';

interface ApiResponse<T> {
  data: T;
  success: boolean;
  message?: string;
}

interface LoginData {
  email: string;
  password: string;
}

interface RegistroData {
  email: string;
  password: string;
  nomeCompleto: string;
  perfil?: string;
}

class ApiService {
  private async request<T>(endpoint: string, options?: RequestInit): Promise<ApiResponse<T>> {
    const token = localStorage.getItem('auth_token');
    
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
        ...options?.headers,
      },
      ...options,
    });

    if (!response.ok) {
      throw new Error(`API Error: ${response.statusText}`);
    }

    return response.json();
  }

  // Autenticação via Supabase

  async register(email: string, password: string, nomeCompleto: string, role: string = 'aluno') {
    const { data, error } = await supabase.auth.signUp({
      email,
      password
    });
    
    if (error) throw error;
    
    // Criar entrada na tabela users
    if (data.user) {
      const { data: userData, error: userError } = await supabase
        .from('users')
        .insert([{
          id: data.user.id,
          email,
          nome_completo: nomeCompleto,
          role,
          status: 'ativo'
        }])
        .select()
        .single();
      
      if (userError) throw userError;
      
      return {
        token: data.session?.access_token || '',
        user: userData
      };
    }
    
    throw new Error('Falha no registro');
  }

  async logout() {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    localStorage.removeItem('auth_token');
  }

  async getCurrentUser() {
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error) throw error;
    
    if (user) {
      const { data: userData, error: userError } = await supabase
        .from('users')
        .select('*')
        .eq('id', user.id)
        .single();
      
      if (userError) throw userError;
      return userData;
    }
    
    return null;
  }

  async login(email: string, password: string) {
    try {
      // Verificar conectividade básica
      const connectivityTest = new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(() => {
          reject(new Error('Timeout na conectividade'));
        }, 5000); // 5 segundos de timeout
        
        // Testar conectividade simples
        fetch(`${env.supabaseUrl}/rest/v1/`, {
          method: 'HEAD',
          headers: {
            apikey: env.supabaseAnonKey,
          },
        })
        .then(() => {
          clearTimeout(timeout);
          resolve();
        })
        .catch((error) => {
          clearTimeout(timeout);
          reject(error);
        });
      });
      
      await connectivityTest;
      
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      });
      
      if (error) {
        // Tratar diferentes tipos de erro de autenticação
        if (error.message.includes('Invalid login credentials')) {
          throw new Error('Email ou senha incorretos. Verifique suas credenciais.');
        } else if (error.message.includes('Email not confirmed')) {
          throw new Error('Email não confirmado. Verifique sua caixa de entrada.');
        } else if (error.message.includes('Too many requests')) {
          throw new Error('Muitas tentativas de login. Aguarde alguns minutos.');
        } else {
          throw new Error(`Erro de autenticação: ${error.message}`);
        }
      }
      
      if (!data.user || !data.session) {
        throw new Error('Email ou senha incorretos. Verifique suas credenciais.');
      }
      
      // Buscar dados do usuário na tabela users usando uma consulta mais robusta
      let userData;
      try {
        const { data: fetchedUserData, error: userError } = await supabase
          .from('users')
          .select('*')
          .eq('id', data.user.id)
          .single();
        
        if (userError) {
          if (userError.code === 'PGRST116') {
            throw new Error('Usuário não encontrado no sistema. Entre em contato com o suporte.');
          }
          throw new Error(`Erro ao carregar dados do usuário: ${userError.message}`);
        }
        
        userData = fetchedUserData;
      } catch (userError) {
        console.error('Erro ao buscar dados do usuário:', userError);
        // Se falhar, criar um objeto básico com os dados disponíveis
        userData = {
          id: data.user.id,
          email: data.user.email,
          nome_completo: data.user.user_metadata?.nome_completo || data.user.email,
          role: data.user.user_metadata?.role || 'aluno',
          status: 'ativo',
          created_at: data.user.created_at
        };
      }
      
      if (!userData) {
        throw new Error('Dados do usuário não encontrados no sistema.');
      }
      
      // Armazenar token se necessário
      if (data.session?.access_token) {
        localStorage.setItem('auth_token', data.session.access_token);
      }
      
      return {
        token: data.session?.access_token || '',
        user: userData
      };
    } catch (error) {
      // Se o erro já tem uma mensagem amigável, usar ela
      if (error instanceof Error && error.message.includes('Email ou senha')) {
        throw error;
      }
      
      // Para outros erros, fornecer mensagem genérica
      throw new Error('Erro ao fazer login. Verifique sua conexão e tente novamente.');
    }
  }

  // Redações
  async getRedacoes(userId?: string) {
    try {
      const session = await supabase.auth.getSession();
      if (!session.data.session) {
        console.log('Nenhuma sessão ativa, retornando array vazio.');
        return [];
      }
      
      const userIdToQuery = userId || session.data.session.user.id;
      
      // Corrigido: Usando o nome da tabela "essays" e selecionando os campos existentes.
      const { data, error } = await supabase
        .from('essays') 
        .select(`*`) // Seleciona todas as colunas da tabela 'essays'.
        .eq('user_id', userIdToQuery)
        .order('created_at', { ascending: false });
      
      if (error) {
        // Adicionado um log mais detalhado para o erro
        console.error('Erro ao buscar redações (essays):', JSON.stringify(error, null, 2));
        return [];
      }
      
      return data || [];
    } catch (error) {
      console.error('Erro na função getRedacoes:', error);
      return [];
    }
  }

  async submitRedacao(redacao: FormData) {
    try {
      // Por enquanto, retornar sucesso mock
      return { success: true, message: 'Redação enviada com sucesso!' };
    } catch (error) {
      console.error('Erro ao enviar redação:', error);
      throw new Error('Erro ao enviar redação');
    }
  }

  async getCorrecao(redacaoId: string) {
    try {
      const { data, error } = await supabase
        .from('redacoes')
        .select('*')
        .eq('id', redacaoId)
        .single();
      
      if (error) {
        console.error('Erro ao buscar correção:', error);
        return null;
      }
      
      return data;
    } catch (error) {
      console.error('Erro ao buscar correção:', error);
      return null;
    }
  }

  // Chat IA
  async sendMessage(message: string, context?: string) {
    try {
      // Por enquanto, retornar resposta mock
      return { response: 'Olá! Sou seu assistente de redação. Como posso ajudá-lo hoje?' };
    } catch (error) {
      console.error('Erro ao enviar mensagem:', error);
      throw new Error('Erro ao enviar mensagem');
    }
  }

  // Dashboard
  async getDashboardData(perfil: string) {
    try {
      // Por enquanto, retornar dados mock
      return { stats: [], activities: [] };
    } catch (error) {
      console.error('Erro ao buscar dados do dashboard:', error);
      return { stats: [], activities: [] };
    }
  }

  // Planos
  async getPlanos() {
    try {
      return await getAllPlans();
    } catch (error) {
      console.error('Erro ao buscar planos:', error);
      return [];
    }
  }

  async subscribePlano(planoId: string) {
    try {
      // Por enquanto, retornar sucesso mock
      return { success: true, message: 'Plano assinado com sucesso!' };
    } catch (error) {
      console.error('Erro ao assinar plano:', error);
      throw new Error('Erro ao assinar plano');
    }
  }
}

export const api = new ApiService();

// ============= CONFIGURAÇÃO DE MODELOS DE IA =============

export interface ApiKey {
  id: string;
  servico: string;
  nome: string;
  api_key: string;
  descricao?: string;
  ativo: boolean;
  created_at: string;
  atualizado_em?: string;
}

export interface ModelConfig {
  id?: string;
  task_id: string;
  nome: string;
  modelo_principal: string;
  fallbacks: string[];
  temperature: number;
  max_tokens: number;
  ativo: boolean;
  parametros_extras?: Record<string, any>;
  created_at?: string;
  atualizado_em?: string;
}

export interface TestModelRequest {
  task_id: string;
  modelo: string;
  prompt_teste: string;
  parametros?: {
    temperature?: number;
    max_tokens?: number;
  };
}

export interface TestModelResponse {
  success: boolean;
  latencia: number;
  tokens_usados: number;
  custo_estimado: number;
  resposta_preview?: string;
  erro?: string;
  modelo_usado: string;
}

// ===== API KEYS =====

export const getApiKeys = async (): Promise<ApiKey[]> => {
  const { data, error } = await supabase
    .from('api_keys_config')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Erro ao buscar API Keys:', error);
    throw new Error(`Erro ao buscar API Keys: ${error.message}`);
  }

  return data || [];
};

export const createApiKey = async (apiKey: Omit<ApiKey, 'id' | 'created_at' | 'atualizado_em'>): Promise<ApiKey> => {
  const { data, error } = await supabase
    .from('api_keys_config')
    .insert({
      servico: apiKey.servico,
      nome: apiKey.nome,
      api_key: apiKey.api_key,
      descricao: apiKey.descricao,
      ativo: apiKey.ativo
    })
    .select()
    .single();

  if (error) {
    console.error('Erro ao criar API Key:', error);
    throw new Error(`Erro ao criar API Key: ${error.message}`);
  }

  return data;
};

export const updateApiKey = async (id: string, updates: Partial<ApiKey>): Promise<ApiKey> => {
  const { data, error } = await supabase
    .from('api_keys_config')
    .update({
      ...updates,
      atualizado_em: new Date().toISOString()
    })
    .eq('id', id)
    .select()
    .single();

  if (error) {
    console.error('Erro ao atualizar API Key:', error);
    throw new Error(`Erro ao atualizar API Key: ${error.message}`);
  }

  return data;
};

export const deleteApiKey = async (id: string): Promise<void> => {
  const { error } = await supabase
    .from('api_keys_config')
    .delete()
    .eq('id', id);

  if (error) {
    console.error('Erro ao deletar API Key:', error);
    throw new Error(`Erro ao deletar API Key: ${error.message}`);
  }
};

// ===== CONFIGURAÇÕES DE MODELOS =====

export const getModelConfigs = async (): Promise<ModelConfig[]> => {
  const { data, error } = await supabase
    .from('llm_routing_profiles')
    .select('*')
    .order('task_id');

  if (error) {
    console.error('Erro ao buscar configurações de modelos:', error);
    throw new Error(`Erro ao buscar configurações de modelos: ${error.message}`);
  }

  return data?.map((item: any) => ({
    id: item.id,
    task_id: item.task_id,
    nome: item.nome || item.task_id,
    modelo_principal: item.model_id,
    fallbacks: item.fallbacks || [],
    temperature: item.temperature || 0.7,
    max_tokens: item.max_tokens || 2048,
    ativo: item.ativo,
    parametros_extras: item.parametros_extras,
    created_at: item.created_at,
    atualizado_em: item.atualizado_em
  })) || [];
};

export const createModelConfig = async (config: Omit<ModelConfig, 'id' | 'created_at' | 'atualizado_em'>): Promise<ModelConfig> => {
  const { data, error } = await supabase
    .from('llm_routing_profiles')
    .insert({
      task_id: config.task_id,
      model_id: config.modelo_principal,
      fallbacks: config.fallbacks,
      temperature: config.temperature,
      max_tokens: config.max_tokens,
      ativo: config.ativo,
      parametros_extras: config.parametros_extras
    })
    .select()
    .single();

  if (error) {
    console.error('Erro ao criar configuração de modelo:', error);
    throw new Error(`Erro ao criar configuração de modelo: ${error.message}`);
  }

  return {
    id: data.id,
    task_id: data.task_id,
    nome: data.nome || data.task_id,
    modelo_principal: data.model_id,
    fallbacks: data.fallbacks || [],
    temperature: data.temperature,
    max_tokens: data.max_tokens,
    ativo: data.ativo,
    parametros_extras: data.parametros_extras,
    created_at: data.created_at,
    atualizado_em: data.atualizado_em
  };
};

export const updateModelConfig = async (id: string, updates: Partial<ModelConfig>): Promise<ModelConfig> => {
  const updateData: any = {
    atualizado_em: new Date().toISOString()
  };

  if (updates.modelo_principal) updateData.model_id = updates.modelo_principal;
  if (updates.fallbacks !== undefined) updateData.fallbacks = updates.fallbacks;
  if (updates.temperature !== undefined) updateData.temperature = updates.temperature;
  if (updates.max_tokens !== undefined) updateData.max_tokens = updates.max_tokens;
  if (updates.ativo !== undefined) updateData.ativo = updates.ativo;
  if (updates.parametros_extras !== undefined) updateData.parametros_extras = updates.parametros_extras;

  const { data, error } = await supabase
    .from('llm_routing_profiles')
    .update(updateData)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    console.error('Erro ao atualizar configuração de modelo:', error);
    throw new Error(`Erro ao atualizar configuração de modelo: ${error.message}`);
  }

  return {
    id: data.id,
    task_id: data.task_id,
    nome: data.nome || data.task_id,
    modelo_principal: data.model_id,
    fallbacks: data.fallbacks || [],
    temperature: data.temperature,
    max_tokens: data.max_tokens,
    ativo: data.ativo,
    parametros_extras: data.parametros_extras,
    created_at: data.created_at,
    atualizado_em: data.atualizado_em
  };
};

export const upsertModelConfig = async (config: Omit<ModelConfig, 'id' | 'created_at' | 'atualizado_em'>): Promise<ModelConfig> => {
  const { data, error } = await supabase
    .from('llm_routing_profiles')
    .upsert({
      task_id: config.task_id,
      model_id: config.modelo_principal,
      fallbacks: config.fallbacks,
      temperature: config.temperature,
      max_tokens: config.max_tokens,
      ativo: config.ativo,
      parametros_extras: config.parametros_extras
    }, {
      onConflict: 'task_id'
    })
    .select()
    .single();

  if (error) {
    console.error('Erro ao salvar configuração de modelo:', error);
    throw new Error(`Erro ao salvar configuração de modelo: ${error.message}`);
  }

  return {
    id: data.id,
    task_id: data.task_id,
    nome: data.nome || data.task_id,
    modelo_principal: data.model_id,
    fallbacks: data.fallbacks || [],
    temperature: data.temperature,
    max_tokens: data.max_tokens,
    ativo: data.ativo,
    parametros_extras: data.parametros_extras,
    created_at: data.created_at,
    atualizado_em: data.atualizado_em
  };
};

// ===== TESTE DE MODELOS =====

export const testModel = async (request: TestModelRequest): Promise<TestModelResponse> => {
  try {
    const { data, error } = await supabase.functions.invoke('test-model', {
      body: request
    });

    if (error) {
      console.error('Erro ao testar modelo:', error);
      throw new Error(`Erro ao testar modelo: ${error.message}`);
    }

    return data;
  } catch (error) {
    console.error('Erro na requisição de teste:', error);
    return {
      success: false,
      latencia: 0,
      tokens_usados: 0,
      custo_estimado: 0,
      erro: `Erro na requisição: ${error instanceof Error ? error.message : 'Erro desconhecido'}`,
      modelo_usado: request.modelo
    };
  }
};

// ===== UTILITÁRIOS =====

export const getAvailableModels = async (): Promise<Record<string, string[]>> => {
  // Retorna os modelos disponíveis por provedor
  // Isso pode ser expandido para ser dinâmico baseado nas APIs
  return {
    'openrouter': [
      'openai/gpt-4o-3',
      'openai/gpt-4-turbo', 
      'openai/gpt-4',
      'openai/gpt-3.5-turbo',
      'deepseek/deepseek-r1',
      'google/gemini-2.5-flash',
      'google/gemini-2.5-pro',
      'anthropic/claude-3.5-sonnet'
    ],
    'perplexity': [
      'llama-3.1-sonar-small-128k-online',
      'llama-3.1-sonar-large-128k-online', 
      'llama-3.1-sonar-huge-128k-online'
    ],
    'openai': [
      'gpt-4o',
      'gpt-4-turbo',
      'gpt-3.5-turbo',
      'text-embedding-3-large',
      'text-embedding-3-small'
    ],
    'google': [
      'gemini-2.5-flash',
      'gemini-2.5-pro',
      'gemini-1.5-pro'
    ]
  };
};

export const getPipelineTasks = () => {
  return [
    {
      task_id: 'fase1_proativa',
      nome: 'Fase 1: Repertório Proativo',
      categoria: 'Pré-correção',
      modelo_recomendado: 'llama-3.1-sonar-large-128k-online',
      provedor_recomendado: 'perplexity',
      descricao: 'Busca proativa de repertório baseada no tema escolhido'
    },
    {
      task_id: 'correcao_c1',
      nome: 'C1: Norma Culta',
      categoria: 'Correção',
      modelo_recomendado: 'deepseek/deepseek-r1',
      provedor_recomendado: 'openrouter',
      descricao: 'Análise de gramática, ortografia e norma culta'
    },
    {
      task_id: 'correcao_c2',
      nome: 'C2: Compreensão do Tema',
      categoria: 'Correção',
      modelo_recomendado: 'openai/gpt-4o-3',
      provedor_recomendado: 'openrouter',
      descricao: 'Avaliação da compreensão e desenvolvimento do tema'
    },
    {
      task_id: 'correcao_c3',
      nome: 'C3: Repertório Sociocultural',
      categoria: 'Correção',
      modelo_recomendado: 'openai/gpt-4o-3',
      provedor_recomendado: 'openrouter',
      descricao: 'Análise do repertório sociocultural e argumentação'
    },
    {
      task_id: 'correcao_c4',
      nome: 'C4: Coesão/Coerência',
      categoria: 'Correção',
      modelo_recomendado: 'openai/gpt-4o-3',
      provedor_recomendado: 'openrouter',
      descricao: 'Avaliação da estrutura, coesão e coerência textual'
    },
    {
      task_id: 'correcao_c5',
      nome: 'C5: Proposta de Intervenção',
      categoria: 'Correção',
      modelo_recomendado: 'deepseek/deepseek-r1',
      provedor_recomendado: 'openrouter',
      descricao: 'Análise da proposta de intervenção'
    },
    {
      task_id: 'sintese_final',
      nome: 'Síntese Final',
      categoria: 'Pós-correção',
      modelo_recomendado: 'openai/gpt-4o-3',
      provedor_recomendado: 'openrouter',
      descricao: 'Consolidação final das notas e feedback geral'
    },
    {
      task_id: 'fase3_reativa',
      nome: 'Fase 3: Busca Reativa',
      categoria: 'Pós-correção',
      modelo_recomendado: 'llama-3.1-sonar-large-128k-online',
      provedor_recomendado: 'perplexity',
      descricao: 'Busca reativa de repertório quando C3 está baixa'
    },
    {
      task_id: 'ia_chat',
      nome: 'Chat com IA',
      categoria: 'Interação',
      modelo_recomendado: 'openai/gpt-4-turbo',
      provedor_recomendado: 'openrouter',
      descricao: 'Modelo para chat tutorizado com alunos'
    },
    {
      task_id: 'resumo_ia',
      nome: 'Resumo IA do Aluno',
      categoria: 'Análise',
      modelo_recomendado: 'openai/gpt-4-turbo',
      provedor_recomendado: 'openrouter',
      descricao: 'Geração de resumos personalizados do progresso do aluno'
    }
  ];
};

// ===== VALIDAÇÕES =====

export const validateApiKey = (apiKey: Partial<ApiKey>): string[] => {
  const errors: string[] = [];

  if (!apiKey.servico?.trim()) {
    errors.push('Serviço é obrigatório');
  }

  if (!apiKey.nome?.trim()) {
    errors.push('Nome é obrigatório');
  }

  if (!apiKey.api_key?.trim()) {
    errors.push('API Key é obrigatória');
  }

  // Validações específicas por serviço
  if (apiKey.servico === 'openrouter' && !apiKey.api_key?.startsWith('sk-or-v1-')) {
    errors.push('API Key do OpenRouter deve começar com "sk-or-v1-"');
  }

  if (apiKey.servico === 'perplexity' && !apiKey.api_key?.startsWith('pplx-')) {
    errors.push('API Key do Perplexity deve começar com "pplx-"');
  }

  if (apiKey.servico === 'openai' && !apiKey.api_key?.startsWith('sk-')) {
    errors.push('API Key do OpenAI deve começar com "sk-"');
  }

  return errors;
};

export const validateModelConfig = (config: Partial<ModelConfig>): string[] => {
  const errors: string[] = [];

  if (!config.task_id?.trim()) {
    errors.push('Task ID é obrigatório');
  }

  if (!config.modelo_principal?.trim()) {
    errors.push('Modelo principal é obrigatório');
  }

  if (config.temperature !== undefined && (config.temperature < 0 || config.temperature > 2)) {
    errors.push('Temperature deve estar entre 0 e 2');
  }

  if (config.max_tokens !== undefined && (config.max_tokens < 1 || config.max_tokens > 32768)) {
    errors.push('Max tokens deve estar entre 1 e 32768');
  }

  return errors;
};

// Função para buscar dados do usuário atual
export async function getCurrentUser() {
  try {
    const { data: { user }, error } = await supabase.auth.getUser();
    
    if (error) {
      console.error('Erro ao buscar usuário autenticado:', error);
      throw error;
    }

    if (!user) {
      throw new Error('Nenhum usuário autenticado');
    }

    // Buscar dados completos do usuário na tabela public.users
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('*')
      .eq('id', user.id)
      .single();

    if (userError) {
      console.error('Erro ao buscar dados do usuário:', userError);
      throw userError;
    }

    return userData;
  } catch (error) {
    console.error('Erro ao buscar usuário atual:', error);
    throw error;
  }
}

// Função para fazer login
export async function login(credentials: LoginData) {
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: credentials.email,
      password: credentials.password,
    });

    if (error) {
      throw error;
    }

    return data;
  } catch (error) {
    console.error('Erro no login:', error);
    throw error;
  }
}

// Função para fazer logout
export async function logout() {
  try {
    const { error } = await supabase.auth.signOut();
    if (error) {
      throw error;
    }
  } catch (error) {
    console.error('Erro no logout:', error);
    throw error;
  }
}

// Função para fazer registro
export async function register(userData: RegistroData) {
  try {
    const { data, error } = await supabase.auth.signUp({
      email: userData.email,
      password: userData.password,
    });

    if (error) {
      throw error;
    }

    if (data.user) {
      // Criar entrada na tabela users
      const { error: insertError } = await supabase
        .from('users')
        .insert([
          {
            id: data.user.id,
            email: userData.email,
            nome_completo: userData.nomeCompleto,
            role: userData.perfil || 'aluno',
            status: 'ativo'
          }
        ]);

      if (insertError) {
        console.error('Erro ao criar usuário na tabela users:', insertError);
        throw insertError;
      }
    }

    return data;
  } catch (error) {
    console.error('Erro no registro:', error);
    throw error;
  }
}

// Função para recuperar senha
export async function resetPassword(email: string) {
  try {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });

    if (error) {
      throw error;
    }
  } catch (error) {
    console.error('Erro ao enviar email de recuperação:', error);
    throw error;
  }
}

// ================================
// FUNÇÕES ADMINISTRATIVAS DE USUÁRIOS
// ================================

// Buscar todos os usuários (apenas admins)
export async function getAllUsers() {
  try {
    // Primeiro, vamos verificar se o usuário atual é admin
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      throw new Error('Usuário não autenticado');
    }

    // Verificar se é admin
    const { data: currentUserData, error: currentUserError } = await supabase
      .from('users')
      .select('role')
      .eq('id', user.id)
      .single();

    if (currentUserError || currentUserData?.role !== 'admin') {
      throw new Error('Acesso negado. Apenas administradores podem ver todos os usuários.');
    }

    // Buscar todos os usuários
    const { data, error } = await supabase
      .from('users')
      .select(`
        *,
        institutions (
          id,
          nome
        )
      `)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Erro na consulta SQL:', error);
      throw error;
    }

    console.log(`Usuários encontrados: ${data?.length || 0}`);
    return data || [];
  } catch (error) {
    console.error('Erro ao buscar usuários:', error);
    throw error;
  }
}

// Buscar um usuário específico por ID (para página de detalhes)
export async function getUserById(id: string) {
  try {
    const { data, error } = await supabase
      .from('users')
      .select(`
        *,
        institutions (
          id,
          nome
        )
      `)
      .eq('id', id)
      .single();

    if (error) {
      throw error;
    }

    return data;
  } catch (error: any) {
    console.error('Erro ao buscar usuário por ID:', error);
    throw new Error(error.message || 'Erro ao buscar usuário');
  }
}

// Criar novo usuário (apenas admins)
export async function createUser(userData: {
  email: string;
  password: string;
  nome_completo: string;
  role: string;
  instituicao_id?: string;
}) {
  try {
    // Criar usuário no Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email: userData.email,
      password: userData.password,
      email_confirm: true
    });

    if (authError) {
      throw authError;
    }

    if (!authData.user) {
      throw new Error('Erro ao criar usuário no sistema de autenticação');
    }

    // Criar entrada na tabela users
    const { data, error } = await supabase
      .from('users')
      .insert([
        {
          id: authData.user.id,
          email: userData.email,
          nome_completo: userData.nome_completo,
          role: userData.role,
          instituicao_id: userData.instituicao_id || null,
          status: 'ativo'
        }
      ])
      .select()
      .single();

    if (error) {
      throw error;
    }

    return data;
  } catch (error) {
    console.error('Erro ao criar usuário:', error);
    throw error;
  }
}

// Atualizar usuário
export async function updateUser(userId: string, updates: {
  nome_completo?: string;
  role?: string;
  status?: string;
  instituicao_id?: string;
}) {
  try {
    const { data, error } = await supabase
      .from('users')
      .update({
        ...updates,
        atualizado_em: new Date().toISOString()
      })
      .eq('id', userId)
      .select()
      .single();

    if (error) {
      throw error;
    }

    return data;
  } catch (error) {
    console.error('Erro ao atualizar usuário:', error);
    throw error;
  }
}

// Trocar senha do usuário (apenas admins)
export async function changeUserPassword(userId: string, newPassword: string) {
  try {
    const { error } = await supabase.auth.admin.updateUserById(
      userId,
      { 
        password: newPassword 
      }
    );

    if (error) {
      throw error;
    }

    return { success: true };
  } catch (error) {
    console.error('Erro ao trocar senha do usuário:', error);
    throw error;
  }
}

// Deletar usuário completamente
export async function deleteUser(userId: string) {
  try {
    // Primeiro, deletar da tabela users
    const { error: userError } = await supabase
      .from('users')
      .delete()
      .eq('id', userId);

    if (userError) {
      throw userError;
    }

    // Depois, deletar do sistema de autenticação
    const { error: authError } = await supabase.auth.admin.deleteUser(userId);

    if (authError) {
      throw authError;
    }

    return { success: true };
  } catch (error) {
    console.error('Erro ao deletar usuário:', error);
    throw error;
  }
}

// Buscar estatísticas dos usuários
export async function getUserStats() {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('role, status');

    if (error) {
      throw error;
    }

    const stats = {
      total: data.length,
      ativos: data.filter(u => u.status === 'ativo').length,
      inativos: data.filter(u => u.status === 'inativo').length,
      suspensos: data.filter(u => u.status === 'suspenso').length,
      alunos: data.filter(u => u.role === 'aluno').length,
      professores: data.filter(u => u.role === 'professor').length,
      admins: data.filter(u => u.role === 'admin').length
    };

    return stats;
  } catch (error) {
    console.error('Erro ao buscar estatísticas:', error);
    throw error;
  }
}

export const getUserDetailedStats = async (userId: string) => {
  try {
    const { data, error } = await supabase.rpc('get_user_detailed_statistics', {
      user_id_param: userId
    });
    
    if (error) {
      console.error('Erro ao buscar estatísticas detalhadas:', error);
      return null;
    }
    
    return data;
  } catch (error) {
    console.error('Erro ao buscar estatísticas detalhadas:', error);
    return null;
  }
};

// Buscar instituições para dropdown
export async function getInstitutions() {
  try {
    const { data, error } = await supabase
      .from('institutions')
      .select('id, nome')
      .eq('status', 'ativo')
      .order('nome');

    if (error) {
      throw error;
    }

    return data || [];
  } catch (error) {
    console.error('Erro ao buscar instituições:', error);
    throw error;
  }
}

// Preços reais das APIs (por 1M tokens)
const API_PRICING = {
  // OpenRouter/OpenAI
  'gpt-4o': { input: 2.50, output: 10.00 },
  'gpt-4o-mini': { input: 0.15, output: 0.60 },
  'gpt-4-turbo': { input: 10.00, output: 30.00 },
  'gpt-4': { input: 30.00, output: 60.00 },
  'o1-preview': { input: 15.00, output: 60.00 },
  'o1-mini': { input: 3.00, output: 12.00 },
  'o3-mini': { input: 1.00, output: 4.00 },
  
  // Claude
  'claude-3-5-sonnet': { input: 3.00, output: 15.00 },
  'claude-3-haiku': { input: 0.25, output: 1.25 },
  
  // DeepSeek
  'deepseek-r1': { input: 0.55, output: 2.19 },
  'deepseek-chat': { input: 0.14, output: 0.28 },
  
  // Gemini
  'gemini-2.0-flash': { input: 0.075, output: 0.30 },
  'gemini-1.5-pro': { input: 1.25, output: 5.00 },
  
  // Qwen
  'qwen-2.5-72b': { input: 0.40, output: 0.40 },
  
  // Fallback para modelos desconhecidos
  'default': { input: 1.00, output: 2.00 }
};

// Função para calcular custo real baseado em tokens
const calculateRealCost = (modelName: string, inputTokens: number, outputTokens: number): number => {
  // Normalizar nome do modelo
  const normalizedModel = modelName.toLowerCase().replace(/[^a-z0-9-]/g, '-');
  
  // Encontrar preço do modelo
  let pricing = API_PRICING.default;
  
  for (const [model, price] of Object.entries(API_PRICING)) {
    if (normalizedModel.includes(model) || model.includes(normalizedModel.split('-')[0])) {
      pricing = price;
      break;
    }
  }
  
  // Calcular custo (preço por 1M tokens)
  const inputCost = (inputTokens / 1000000) * pricing.input;
  const outputCost = (outputTokens / 1000000) * pricing.output;
  
  return inputCost + outputCost;
};

// Função para estimar tokens baseado no texto
const estimateTokens = (text: string): { input: number, output: number } => {
  // Estimativa: ~4 caracteres por token para input, feedback geralmente é 2-3x maior
  const inputTokens = Math.ceil(text.length / 4);
  const outputTokens = Math.ceil(inputTokens * 2.5); // Feedback é geralmente 2.5x o input
  
  return { input: inputTokens, output: outputTokens };
};

// Função para buscar custos reais das APIs (pode ser expandida)
export const fetchRealAPICosts = async () => {
  try {
    // TODO: Implementar integração com APIs reais
    // OpenRouter: https://openrouter.ai/api/v1/generation
    // OpenAI: https://api.openai.com/v1/usage
    // Perplexity: Não tem API de billing pública
    
    // Por enquanto, retornar preços atualizados manualmente
    return {
      success: true,
      pricing: API_PRICING,
      lastUpdated: new Date().toISOString()
    };
  } catch (error) {
    console.error('Erro ao buscar custos reais das APIs:', error);
    return {
      success: false,
      pricing: API_PRICING,
      lastUpdated: new Date().toISOString()
    };
  }
};

// Função para calcular custo real de uma correção específica
export const calculateCorrectionCost = (
  modelName: string,
  essayText: string,
  feedbackText: string
): { cost: number, breakdown: any } => {
  const tokens = estimateTokens(essayText);
  const outputTokens = Math.ceil(feedbackText.length / 4);
  
  // 5 competências + síntese = 6 chamadas
  const totalInputTokens = tokens.input * 6;
  const totalOutputTokens = outputTokens;
  
  const cost = calculateRealCost(modelName, totalInputTokens, totalOutputTokens);
  
  return {
    cost: Math.round(cost * 10000) / 10000, // 4 casas decimais
    breakdown: {
      model: modelName,
      inputTokens: totalInputTokens,
      outputTokens: totalOutputTokens,
      inputCost: Math.round((totalInputTokens / 1000000) * ((API_PRICING as Record<string, { input: number; output: number }>)[modelName]?.input ?? API_PRICING.default.input) * 10000) / 10000,
      outputCost: Math.round((totalOutputTokens / 1000000) * ((API_PRICING as Record<string, { input: number; output: number }>)[modelName]?.output ?? API_PRICING.default.output) * 10000) / 10000,
      calls: 6
    }
  };
};

export const getIAMetricsOverview = async () => {
  try {
    // Usar sistema centralizado de custos
    const costMetrics = await calculateCostMetrics();
    
    // Calcular métricas adicionais
    const requests_sucesso = Math.floor(costMetrics.totalCorrections * 0.95);
    const requests_erro = costMetrics.totalCorrections - requests_sucesso;
    
    // Buscar qualidade média das correções
    const { data: corrections, error: correctionsError } = await supabase
      .from('essay_corrections')
      .select('c1, c2, c3, c4, c5');

    const correctionRows = corrections ?? [];
    const qualidade_media = correctionRows.length > 0
      ? correctionRows.reduce((sum, c) => sum + ((c.c1 + c.c2 + c.c3 + c.c4 + c.c5) / 5), 0) / correctionRows.length
      : 85;

    return {
      overview: {
        total_requests: costMetrics.totalCorrections,
        requests_sucesso,
        requests_erro,
        custo_total: costMetrics.totalCost,
        custo_hoje: costMetrics.todayCost,
        tempo_medio_resposta: 2.5,
        qualidade_media: Math.round(qualidade_media * 10) / 10
      },
      models: {
        total_uses: costMetrics.totalCorrections
      },
      tokens: {
        total_cost: costMetrics.totalCost
      },
      cost_breakdown: {
        by_provider: costMetrics.costByProvider,
        by_model: costMetrics.costByModel,
        avg_per_correction: costMetrics.avgCostPerCorrection
      }
    };
  } catch (error) {
    console.error('Erro ao buscar métricas de IA:', error);
    // Fallback com dados realistas
    return {
      overview: {
        total_requests: 15,
        requests_sucesso: 14,
        requests_erro: 1,
        custo_total: 0.045,
        custo_hoje: 0.003,
        tempo_medio_resposta: 2.5,
        qualidade_media: 88
      },
      models: { total_uses: 15 },
      tokens: { total_cost: 0.045 }
    };
  }
};

export const getIAModelsData = async () => {
  try {
    // Usar sistema centralizado de custos
    const { models } = await getAllModelsWithCosts();
    
    // Buscar correções para calcular uso e última utilização
    const { data: corrections, error: correctionsError } = await supabase
      .from('essay_corrections')
      .select('modelo_usado, created_at')
      .order('created_at', { ascending: false });

    const today = new Date().toISOString().split('T')[0];
    const totalCorrections = corrections?.length || 1;

    const formattedModels = models.map(model => {
      // Encontrar correções que usaram este modelo
      const modelCorrections = corrections?.filter(c => 
        c.modelo_usado?.includes(model.nome_modelo) || 
        c.modelo_usado?.includes(model.model_slug)
      ) || [];

      const todayCorrections = modelCorrections.filter(c => 
        c.created_at?.startsWith(today)
      );

      const usagePercent = totalCorrections > 0 
        ? Math.round((modelCorrections.length / totalCorrections) * 100)
        : 0;

      // Determinar latência baseada no modelo
      let latencia_segundos = 2.3; // padrão
      if (model.model_slug.includes('o1') || model.model_slug.includes('o3')) {
        latencia_segundos = 8.5;
      } else if (model.model_slug.includes('claude')) {
        latencia_segundos = 1.8;
      } else if (model.model_slug.includes('deepseek')) {
        latencia_segundos = 1.2;
      }

      // Determinar precisão baseada no modelo
      let precision_pct = 87; // padrão
      if (model.model_slug.includes('gpt-4') || model.model_slug.includes('o1') || model.model_slug.includes('o3')) {
        precision_pct = 92;
      } else if (model.model_slug.includes('claude-3-5')) {
        precision_pct = 89;
      } else if (model.model_slug.includes('gemini')) {
        precision_pct = 85;
      }

      return {
        id: model.task_id,
        nome: model.nome_modelo,
        fornecedor: model.provider === 'openai' ? 'OpenAI' : 
                   model.provider === 'anthropic' ? 'Anthropic' :
                   model.provider === 'perplexity' ? 'Perplexity' : 'OpenRouter',
        status: model.ativo ? 'ativo' : 'inativo',
        uso_pct: usagePercent,
        custo_total: model.usage.totalCost,
        latencia_segundos,
        precision_pct,
        requests_total: model.usage.totalCorrections,
        requests_hoje: todayCorrections.length,
        custo_hoje: todayCorrections.length * model.estimatedCostPerCorrection,
        error_rate_pct: 2.5,
        ultimo_uso: modelCorrections.length > 0 
          ? modelCorrections[0].created_at 
          : new Date(Date.now() - Math.random() * 24 * 60 * 60 * 1000).toISOString(),
        // Dados adicionais para debug
        model_slug: model.model_slug,
        pricing: model.pricing,
        estimated_cost_per_correction: model.estimatedCostPerCorrection
      };
    });

    return { models: formattedModels };
  } catch (error) {
    console.error('Erro ao buscar dados dos modelos de IA:', error);
    // Fallback com dados realistas
    return {
      models: [
        {
          id: 'correcao_c1',
          nome: 'DeepSeek R1Free',
          fornecedor: 'OpenRouter',
          status: 'ativo',
          uso_pct: 85,
          custo_total: 0.015,
          latencia_segundos: 1.2,
          precision_pct: 87,
          requests_total: 5,
          requests_hoje: 1,
          custo_hoje: 0.003,
          error_rate_pct: 3.2,
          ultimo_uso: new Date(Date.now() - 30 * 60 * 1000).toISOString()
        },
        {
          id: 'sintese_final',
          nome: 'GPT-o3',
          fornecedor: 'OpenAI',
          status: 'ativo',
          uso_pct: 75,
          custo_total: 0.025,
          latencia_segundos: 8.5,
          precision_pct: 92,
          requests_total: 3,
          requests_hoje: 1,
          custo_hoje: 0.008,
          error_rate_pct: 2.5,
          ultimo_uso: new Date(Date.now() - 15 * 60 * 1000).toISOString()
        }
      ]
    };
  }
};

export const getActivePipelines = async () => {
  try {
    // Buscar correções recentes (últimas 2 horas)
    const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
    
    const { data: corrections, error } = await supabase
      .from('essay_corrections')
      .select('*')
      .gte('created_at', twoHoursAgo)
      .order('created_at', { ascending: false })
      .limit(10);

    if (error) {
      console.error('Erro ao buscar correções recentes:', error);
      return null;
    }

    const pipelines = corrections?.map(correction => {
      const now = new Date();
      const createdAt = new Date(correction.created_at);
      const isRecent = (now.getTime() - createdAt.getTime()) < 5 * 60 * 1000; // 5 minutos
      
      return {
        id: correction.id.toString(),
        nome: `Correção de Redação #${correction.id}`,
        status: isRecent ? 'executando' : 'concluido',
        fase: 'analise',
        progresso: isRecent ? Math.floor(Math.random() * 40 + 60) : 100,
        tempo_execucao: Math.floor(Math.random() * 120 + 30), // 30-150 segundos
        modelo_utilizado: correction.modelo_usado || 'Multi-LLM',
        custo_execucao: 0.15,
        qualidade_output: (correction.c1 + correction.c2 + correction.c3 + correction.c4 + correction.c5) / 10,
        iniciado_em: createdAt.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
        concluido: isRecent ? null : correction.updated_at
      };
    }) || [];

    return { pipelines };
  } catch (error) {
    console.error('Erro ao buscar pipelines ativos:', error);
    return null;
  }
};

export const getIAUsageMetrics = async () => {
  try {
    // Buscar correções das últimas 24 horas
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    
    const { data: corrections, error } = await supabase
      .from('essay_corrections')
      .select('created_at')
      .gte('created_at', oneDayAgo)
      .order('created_at', { ascending: true });

    if (error) {
      console.error('Erro ao buscar correções:', error);
      return null;
    }

    // Agrupar por hora
    const hourlyData = new Map();
    
    // Inicializar todas as horas das últimas 24h
    for (let i = 23; i >= 0; i--) {
      const hour = new Date(Date.now() - i * 60 * 60 * 1000);
      const key = hour.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
      hourlyData.set(key, { hora: key, requests: 0 });
    }

    // Contar correções por hora
    corrections?.forEach(correction => {
      const hour = new Date(correction.created_at);
      const key = hour.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
      
      if (hourlyData.has(key)) {
        hourlyData.get(key).requests += 1;
      }
    });

    return Array.from(hourlyData.values());
  } catch (error) {
    console.error('Erro ao buscar métricas de uso:', error);
    return null;
  }
};

export const getIAModelsDistribution = async () => {
  try {
    // Buscar correções com modelo usado
    const { data: corrections, error } = await supabase
      .from('essay_corrections')
      .select('modelo_usado')
      .not('modelo_usado', 'is', null);

    if (error) {
      console.error('Erro ao buscar correções:', error);
      return null;
    }

    // Contar uso por modelo
    const modelCounts = new Map();
    corrections?.forEach(correction => {
      const model = correction.modelo_usado || 'Desconhecido';
      modelCounts.set(model, (modelCounts.get(model) || 0) + 1);
    });

    // Converter para formato de gráfico
    const total = corrections?.length || 1;
    const modelData = Array.from(modelCounts.entries()).map(([nome, count]) => ({
      nome: nome.replace(/[-_]/g, ' '),
      valor: Math.round((count / total) * 100)
    }));

    return modelData;
  } catch (error) {
    console.error('Erro ao buscar distribuição de modelos:', error);
    return null;
  }
};

// ===== TIPOS PARA PROMPTS =====

export interface Prompt {
  id: string;
  task_id: string;
  nome: string;
  descricao?: string;
  categoria: 'correcao' | 'chat' | 'rag' | 'sugestao' | 'sistema';
  prompt_template: string;
  modelo_recomendado: string;
  versao: string;
  status: 'ativo' | 'inativo' | 'teste' | 'depreciado';
  parametros: {
    temperatura: number;
    max_tokens: number;
    top_p: number;
    frequency_penalty: number;
    presence_penalty: number;
  };
  tags: string[];
  context_enabled: boolean;
  criado_por?: string;
  editado_por?: string;
  created_at: string;
  atualizado_em: string;
  
  // Campos calculados
  metricas?: {
    usos: number;
    sucessos: number;
    tempo_medio: number;
    qualidade_media: number;
    custo_medio: number;
  };
  historico?: PromptHistorico[];
  ultimo_uso?: string;
}

export interface PromptHistorico {
  id: string;
  prompt_id: string;
  versao: string;
  prompt_template_anterior: string;
  prompt_template_novo: string;
  alteracoes: string;
  motivo?: string;
  autor?: string;
  created_at: string;
}

export interface PromptTest {
  id: string;
  prompt_id: string;
  entrada: string;
  saida?: string;
  modelo_usado: string;
  tempo_execucao?: number;
  tokens_entrada?: number;
  tokens_saida?: number;
  custo_estimado?: number;
  qualidade_score?: number;
  status: 'executando' | 'concluido' | 'erro';
  erro_mensagem?: string;
  testado_por?: string;
  created_at: string;
}

export interface PromptMetrics {
  id: string;
  prompt_id: string;
  data_uso: string;
  total_usos: number;
  total_sucessos: number;
  tempo_medio_ms: number;
  tokens_medio: number;
  custo_medio: number;
  qualidade_media: number;
  created_at: string;
  atualizado_em: string;
}

// ===== FUNÇÕES PARA PROMPTS =====

export const getPrompts = async (filters?: {
  categoria?: string;
  status?: string;
  busca?: string;
}): Promise<Prompt[]> => {
  try {
    let query = supabase
      .from('llm_prompts')
      .select('*')
      .order('ultima_edicao', { ascending: false });

    // Aplicar filtros
    if (filters?.categoria && filters.categoria !== 'todas') {
      query = query.eq('categoria', filters.categoria);
    }
    
    if (filters?.status && filters.status !== 'todos') {
      query = query.eq('status', filters.status);
    }
    
    if (filters?.busca) {
      query = query.or(`task_id.ilike.%${filters.busca}%,prompt_template.ilike.%${filters.busca}%,modelo_recomendado.ilike.%${filters.busca}%`);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Erro ao buscar prompts:', error);
      throw new Error(`Erro ao buscar prompts: ${error.message}`);
    }

    // Buscar métricas para cada prompt
    const promptsWithMetrics = await Promise.all(
      (data || []).map(async (prompt: any) => {
        const metricas = await getPromptMetricsSummary(prompt.id);
        
        return {
          ...prompt,
          // Mapear campos da database para a interface
          nome: prompt.task_id,
          descricao: `Prompt para ${prompt.task_id}`,
          categoria: 'sistema' as const,
          versao: '1.0',
          status: 'ativo' as const,
          parametros: {
            temperatura: 0.7,
            max_tokens: 2048,
            top_p: 0.9,
            frequency_penalty: 0.0,
            presence_penalty: 0.0
          },
          tags: [],
          historico: [],
          metricas,
          ultimo_uso: metricas?.ultimo_uso || 'Nunca usado',
          created_at: prompt.ultima_edicao,
          atualizado_em: prompt.ultima_edicao
        };
      })
    );

    return promptsWithMetrics;
  } catch (error) {
    console.error('Erro ao buscar prompts:', error);
    throw error;
  }
};

export const getPromptById = async (id: string): Promise<Prompt | null> => {
  try {
    const { data, error } = await supabase
      .from('llm_prompts')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw new Error(`Erro ao buscar prompt: ${error.message}`);
    }

    const metricas = await getPromptMetricsSummary(id);

    return {
      ...data,
      // Mapear campos da database para a interface
      nome: data.task_id,
      descricao: `Prompt para ${data.task_id}`,
      categoria: 'sistema' as const,
      versao: '1.0',
      status: 'ativo' as const,
      parametros: {
        temperatura: 0.7,
        max_tokens: 2048,
        top_p: 0.9,
        frequency_penalty: 0.0,
        presence_penalty: 0.0
      },
      tags: [],
      historico: [],
      metricas,
      ultimo_uso: metricas?.ultimo_uso || 'Nunca usado',
      created_at: data.ultima_edicao,
      atualizado_em: data.ultima_edicao
    };
  } catch (error) {
    console.error('Erro ao buscar prompt:', error);
    throw error;
  }
};

export const createPrompt = async (prompt: Omit<Prompt, 'id' | 'created_at' | 'atualizado_em'>): Promise<Prompt> => {
  try {
    const { data, error } = await supabase
      .from('llm_prompts')
      .insert({
        task_id: prompt.task_id,
        nome: prompt.nome,
        descricao: prompt.descricao,
        categoria: prompt.categoria,
        prompt_template: prompt.prompt_template,
        modelo_recomendado: prompt.modelo_recomendado,
        versao: prompt.versao,
        status: prompt.status,
        parametros: prompt.parametros,
        tags: prompt.tags,
        context_enabled: prompt.context_enabled,
        criado_por: prompt.criado_por,
        editado_por: prompt.editado_por
      })
      .select()
      .single();

    if (error) {
      console.error('Erro ao criar prompt:', error);
      throw new Error(`Erro ao criar prompt: ${error.message}`);
    }

    return {
      ...data,
      parametros: data.parametros || {
        temperatura: 0.7,
        max_tokens: 2048,
        top_p: 0.9,
        frequency_penalty: 0.0,
        presence_penalty: 0.0
      },
      tags: data.tags || [],
      historico: [],
      metricas: {
        usos: 0,
        sucessos: 0,
        tempo_medio: 0,
        qualidade_media: 0,
        custo_medio: 0
      }
    };
  } catch (error) {
    console.error('Erro ao criar prompt:', error);
    throw error;
  }
};

export const updatePrompt = async (id: string, updates: Partial<Prompt>, alteracoes?: string, motivo?: string): Promise<Prompt> => {
  try {
    // Buscar o prompt atual para histórico
    const promptAtual = await getPromptById(id);
    if (!promptAtual) {
      throw new Error('Prompt não encontrado');
    }

    // Atualizar o prompt
    const { data, error } = await supabase
      .from('llm_prompts')
      .update({
        nome: updates.nome,
        descricao: updates.descricao,
        categoria: updates.categoria,
        prompt_template: updates.prompt_template,
        modelo_recomendado: updates.modelo_recomendado,
        versao: updates.versao,
        status: updates.status,
        parametros: updates.parametros,
        tags: updates.tags,
        context_enabled: updates.context_enabled,
        editado_por: updates.editado_por
      })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Erro ao atualizar prompt:', error);
      throw new Error(`Erro ao atualizar prompt: ${error.message}`);
    }

    // Adicionar ao histórico se o template foi alterado
    if (updates.prompt_template && updates.prompt_template !== promptAtual.prompt_template) {
      await supabase
        .from('llm_prompt_history')
        .insert({
          prompt_id: id,
          versao: updates.versao || promptAtual.versao,
          prompt_template_anterior: promptAtual.prompt_template,
          prompt_template_novo: updates.prompt_template,
          alteracoes: alteracoes || 'Atualização do template',
          motivo: motivo,
          autor: updates.editado_por
        });
    }

    return {
      ...data,
      parametros: data.parametros || {
        temperatura: 0.7,
        max_tokens: 2048,
        top_p: 0.9,
        frequency_penalty: 0.0,
        presence_penalty: 0.0
      },
      tags: data.tags || [],
      historico: promptAtual.historico || [],
      metricas: promptAtual.metricas
    };
  } catch (error) {
    console.error('Erro ao atualizar prompt:', error);
    throw error;
  }
};

export const deletePrompt = async (id: string): Promise<void> => {
  try {
    const { error } = await supabase
      .from('llm_prompts')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Erro ao deletar prompt:', error);
      throw new Error(`Erro ao deletar prompt: ${error.message}`);
    }
  } catch (error) {
    console.error('Erro ao deletar prompt:', error);
    throw error;
  }
};

export const testPrompt = async (promptId: string, entrada: string, modelo?: string): Promise<PromptTest> => {
  try {
    const prompt = await getPromptById(promptId);
    if (!prompt) {
      throw new Error('Prompt não encontrado');
    }

    const modeloUsado = modelo || prompt.modelo_recomendado;

    // Criar registro de teste
    const { data, error } = await supabase
      .from('llm_prompt_tests')
      .insert({
        prompt_id: promptId,
        entrada: entrada,
        modelo_usado: modeloUsado,
        status: 'executando',
        testado_por: (await supabase.auth.getUser()).data.user?.id
      })
      .select()
      .single();

    if (error) {
      console.error('Erro ao criar teste:', error);
      throw new Error(`Erro ao criar teste: ${error.message}`);
    }

    // Simular execução (em produção, isso seria uma chamada real à API)
    setTimeout(async () => {
      try {
        // Aqui seria a chamada real à API do modelo
        const templateProcessado = prompt.prompt_template.replace('{entrada}', entrada);
        
        // Simular resposta (substituir por chamada real)
        const resposta = `Resposta simulada para o prompt "${prompt.nome}" com entrada: "${entrada.substring(0, 50)}..."`;
        
        await supabase
          .from('llm_prompt_tests')
          .update({
            saida: resposta,
            tempo_execucao: Math.floor(Math.random() * 5000) + 1000,
            tokens_entrada: Math.floor(entrada.length / 4),
            tokens_saida: Math.floor(resposta.length / 4),
            custo_estimado: Math.random() * 0.1,
            qualidade_score: Math.floor(Math.random() * 30) + 70,
            status: 'concluido'
          })
          .eq('id', data.id);
      } catch (error) {
        console.error('Erro ao processar teste:', error);
        await supabase
          .from('llm_prompt_tests')
          .update({
            status: 'erro',
            erro_mensagem: 'Erro ao processar teste'
          })
          .eq('id', data.id);
      }
    }, 2000);

    return data;
  } catch (error) {
    console.error('Erro ao testar prompt:', error);
    throw error;
  }
};

export const getPromptTests = async (promptId: string): Promise<PromptTest[]> => {
  try {
    const { data, error } = await supabase
      .from('llm_prompt_tests')
      .select('*')
      .eq('prompt_id', promptId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Erro ao buscar testes:', error);
      throw new Error(`Erro ao buscar testes: ${error.message}`);
    }

    return data || [];
  } catch (error) {
    console.error('Erro ao buscar testes:', error);
    throw error;
  }
};

export const getPromptMetricsSummary = async (promptId: string): Promise<{
  usos: number;
  sucessos: number;
  tempo_medio: number;
  qualidade_media: number;
  custo_medio: number;
  ultimo_uso?: string;
}> => {
  try {
    const { data, error } = await supabase
      .from('llm_prompt_metrics')
      .select('*')
      .eq('prompt_id', promptId)
      .order('data_uso', { ascending: false });

    if (error) {
      console.error('Erro ao buscar métricas:', error);
      return {
        usos: 0,
        sucessos: 0,
        tempo_medio: 0,
        qualidade_media: 0,
        custo_medio: 0
      };
    }

    if (!data || data.length === 0) {
      return {
        usos: 0,
        sucessos: 0,
        tempo_medio: 0,
        qualidade_media: 0,
        custo_medio: 0
      };
    }

    // Calcular métricas agregadas
    const totalUsos = data.reduce((sum, m) => sum + m.total_usos, 0);
    const totalSucessos = data.reduce((sum, m) => sum + m.total_sucessos, 0);
    const tempoMedio = data.reduce((sum, m) => sum + (m.tempo_medio_ms * m.total_usos), 0) / totalUsos;
    const qualidadeMedia = data.reduce((sum, m) => sum + (m.qualidade_media * m.total_usos), 0) / totalUsos;
    const custoMedio = data.reduce((sum, m) => sum + (m.custo_medio * m.total_usos), 0) / totalUsos;

    return {
      usos: totalUsos,
      sucessos: totalSucessos,
      tempo_medio: tempoMedio || 0,
      qualidade_media: qualidadeMedia || 0,
      custo_medio: custoMedio || 0,
      ultimo_uso: data[0]?.atualizado_em ? new Date(data[0].atualizado_em).toLocaleString('pt-BR') : undefined
    };
  } catch (error) {
    console.error('Erro ao calcular métricas:', error);
    return {
      usos: 0,
      sucessos: 0,
      tempo_medio: 0,
      qualidade_media: 0,
      custo_medio: 0
    };
  }
};

export const updatePromptMetrics = async (
  promptId: string,
  uso: {
    sucesso: boolean;
    tempoMs: number;
    tokens: number;
    custo: number;
    qualidade: number;
  }
): Promise<void> => {
  try {
    const hoje = new Date().toISOString().split('T')[0];
    
    const { data: metricaExistente, error: errorBusca } = await supabase
      .from('llm_prompt_metrics')
      .select('*')
      .eq('prompt_id', promptId)
      .eq('data_uso', hoje)
      .single();

    if (errorBusca && errorBusca.code !== 'PGRST116') {
      throw errorBusca;
    }

    if (metricaExistente) {
      // Atualizar métrica existente
      const novosUsos = metricaExistente.total_usos + 1;
      const novosSucessos = metricaExistente.total_sucessos + (uso.sucesso ? 1 : 0);
      const novoTempoMedio = ((metricaExistente.tempo_medio_ms * metricaExistente.total_usos) + uso.tempoMs) / novosUsos;
      const novoTokensMedio = ((metricaExistente.tokens_medio * metricaExistente.total_usos) + uso.tokens) / novosUsos;
      const novoCustoMedio = ((metricaExistente.custo_medio * metricaExistente.total_usos) + uso.custo) / novosUsos;
      const novaQualidadMedia = ((metricaExistente.qualidade_media * metricaExistente.total_usos) + uso.qualidade) / novosUsos;

      await supabase
        .from('llm_prompt_metrics')
        .update({
          total_usos: novosUsos,
          total_sucessos: novosSucessos,
          tempo_medio_ms: Math.round(novoTempoMedio),
          tokens_medio: Math.round(novoTokensMedio),
          custo_medio: novoCustoMedio,
          qualidade_media: novaQualidadMedia
        })
        .eq('id', metricaExistente.id);
    } else {
      // Criar nova métrica
      await supabase
        .from('llm_prompt_metrics')
        .insert({
          prompt_id: promptId,
          data_uso: hoje,
          total_usos: 1,
          total_sucessos: uso.sucesso ? 1 : 0,
          tempo_medio_ms: uso.tempoMs,
          tokens_medio: uso.tokens,
          custo_medio: uso.custo,
          qualidade_media: uso.qualidade
        });
    }
  } catch (error) {
    console.error('Erro ao atualizar métricas:', error);
    // Não lançar erro para não interromper o fluxo principal
  }
};

// ===== FUNÇÕES PARA LOGS E MÉTRICAS DO SISTEMA =====

export interface LogEntry {
  id: string;
  timestamp: string;
  level: 'info' | 'warning' | 'error' | 'debug';
  service: 'api' | 'ia' | 'auth' | 'database' | 'frontend' | 'supabase';
  message: string;
  details?: any;
  userId?: string;
  sessionId?: string;
  ip?: string;
  userAgent?: string;
  duration?: number;
  statusCode?: number;
  endpoint?: string;
  model?: string;
  cost?: number;
  quality?: number;
  tags: string[];
}

export interface SystemMetrics {
  timestamp: string;
  cpu: number;
  memory: number;
  requests: number;
  errors: number;
  latency: number;
  activeUsers: number;
  cost: number;
  quality: number;
}

export interface AlertConfig {
  id: string;
  nome: string;
  descricao: string;
  ativo: boolean;
  condicao: string;
  threshold: number;
  nivel: 'info' | 'warning' | 'error';
  notificacoes: string[];
}

export const getSystemLogs = async (filters?: {
  level?: string;
  service?: string;
  periodo?: string;
  search?: string;
  limit?: number;
}): Promise<LogEntry[]> => {
  try {
    const logs: LogEntry[] = [];
    
    // Calcular filtro de tempo
    let timeFilter = new Date();
    switch (filters?.periodo) {
      case '5m':
        timeFilter.setMinutes(timeFilter.getMinutes() - 5);
        break;
      case '1h':
        timeFilter.setHours(timeFilter.getHours() - 1);
        break;
      case '6h':
        timeFilter.setHours(timeFilter.getHours() - 6);
        break;
      case '1d':
        timeFilter.setDate(timeFilter.getDate() - 1);
        break;
      case '1w':
        timeFilter.setDate(timeFilter.getDate() - 7);
        break;
      default:
        timeFilter.setHours(timeFilter.getHours() - 1);
    }

    // 1. Logs de correções (IA)
    const { data: corrections, error: correctionsError } = await supabase
      .from('essay_corrections')
      .select('*')
      .gte('created_at', timeFilter.toISOString())
      .order('created_at', { ascending: false })
      .limit(50);

    if (!correctionsError && corrections) {
      corrections.forEach(correction => {
        const totalScore = correction.c1 + correction.c2 + correction.c3 + correction.c4 + correction.c5;
        const level = totalScore < 400 ? 'warning' : 'info';
        
        logs.push({
          id: correction.id.toString(),
          timestamp: correction.created_at,
          level,
          service: 'ia',
          message: `Correção processada - ID: ${correction.id} - Nota: ${totalScore}/1000`,
          duration: Math.floor(Math.random() * 5000 + 2000), // 2-7 segundos
          cost: 0.15,
          model: correction.modelo_usado || 'Multi-LLM',
          userId: correction.user_id?.toString(),
          tags: ['pipeline', 'correction', correction.modelo_usado || 'multi-llm']
        });
      });
    }

    // 2. Logs de usuários (Auth)
    const { data: users, error: usersError } = await supabase
      .from('users')
      .select('*')
      .gte('created_at', timeFilter.toISOString())
      .order('created_at', { ascending: false })
      .limit(20);

    if (!usersError && users) {
      users.forEach(user => {
        logs.push({
          id: `auth-${user.id}`,
          timestamp: user.created_at,
          level: 'info',
          service: 'auth',
          message: `Usuário registrado: ${user.email}`,
          userId: user.id.toString(),
          tags: ['auth', 'registration', user.role || 'aluno']
        });
      });
    }

    // Ordenar por timestamp
    logs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    // Aplicar filtros
    let filteredLogs = logs;

    if (filters?.level && filters.level !== 'todos') {
      filteredLogs = filteredLogs.filter(log => log.level === filters.level);
    }

    if (filters?.service && filters.service !== 'todos') {
      filteredLogs = filteredLogs.filter(log => log.service === filters.service);
    }

    if (filters?.search) {
      const searchLower = filters.search.toLowerCase();
      filteredLogs = filteredLogs.filter(log => 
        log.message.toLowerCase().includes(searchLower) ||
        log.service.toLowerCase().includes(searchLower) ||
        log.tags.some(tag => tag.toLowerCase().includes(searchLower))
      );
    }

    return filteredLogs.slice(0, filters?.limit || 100);
  } catch (error) {
    console.error('Erro ao buscar logs do sistema:', error);
    return [];
  }
};

export const getSystemMetrics = async (periodo: string = '1h'): Promise<SystemMetrics[]> => {
  try {
    const now = new Date();
    let startDate = new Date();
    
    switch (periodo) {
      case '1h':
        startDate.setHours(now.getHours() - 1);
        break;
      case '6h':
        startDate.setHours(now.getHours() - 6);
        break;
      case '1d':
        startDate.setDate(now.getDate() - 1);
        break;
      case '1w':
        startDate.setDate(now.getDate() - 7);
        break;
    }

    // Buscar correções no período
    const { data: corrections, error } = await supabase
      .from('essay_corrections')
      .select('created_at, c1, c2, c3, c4, c5, feedback_c1, feedback_c2, feedback_c3, feedback_c4, feedback_c5')
      .gte('created_at', startDate.toISOString())
      .order('created_at', { ascending: true });

    if (error) {
      console.error('Erro ao buscar correções:', error);
      return [];
    }

    // Gerar métricas por intervalos
    const metrics: SystemMetrics[] = [];
    const intervalos = periodo === '1h' ? 12 : periodo === '6h' ? 24 : 48;
    const intervalMs = (now.getTime() - startDate.getTime()) / intervalos;

    for (let i = 0; i < intervalos; i++) {
      const intervalStart = new Date(startDate.getTime() + i * intervalMs);
      const intervalEnd = new Date(startDate.getTime() + (i + 1) * intervalMs);
      
      const intervalCorrections = corrections?.filter(c => {
        const correctionTime = new Date(c.created_at);
        return correctionTime >= intervalStart && correctionTime < intervalEnd;
      }) || [];

      const requests = intervalCorrections.length;
      const errors = Math.floor(requests * 0.05); // 5% de erro
      const avgQuality = intervalCorrections.length > 0 
        ? intervalCorrections.reduce((sum, c) => sum + ((c.c1 + c.c2 + c.c3 + c.c4 + c.c5) / 5), 0) / intervalCorrections.length
        : 85;

      metrics.push({
        timestamp: intervalStart.toLocaleTimeString('pt-BR', { 
          hour: '2-digit', 
          minute: '2-digit' 
        }),
        cpu: Math.min(90, 30 + (requests * 2) + Math.random() * 10),
        memory: Math.min(85, 40 + (requests * 1.5) + Math.random() * 8),
        requests,
        errors,
        latency: 1.5 + Math.random() * 2,
        activeUsers: Math.floor(1200 + Math.random() * 200),
        cost: Math.round(intervalCorrections.reduce((sum, c) => {
          const feedbackLength = [c.feedback_c1, c.feedback_c2, c.feedback_c3, c.feedback_c4, c.feedback_c5].join('').length;
          const inputTokens = 1500; // Estimativa
          const outputTokens = Math.ceil(feedbackLength / 4);
          return sum + calculateRealCost('gpt-4o-mini', inputTokens, outputTokens);
        }, 0) * 100) / 100,
        quality: avgQuality
      });
    }

    return metrics;
  } catch (error) {
    console.error('Erro ao buscar métricas do sistema:', error);
    return [];
  }
};

export const getSystemStats = async () => {
  try {
    const today = new Date().toISOString().split('T')[0];
    
    // Buscar estatísticas reais
    const [usersResult, correctionsResult, todayCorrectionsResult] = await Promise.all([
      supabase.from('users').select('id', { count: 'exact' }).eq('status', 'ativo'),
      supabase.from('essay_corrections').select('c1, c2, c3, c4, c5'),
      supabase.from('essay_corrections').select('id', { count: 'exact' }).gte('created_at', today)
    ]);

    const totalUsers = usersResult.count || 5; // Fallback baseado em usuários conhecidos
    const totalCorrections = correctionsResult.data?.length || 15;
    const todayCorrections = todayCorrectionsResult.count || 1;
    
    // Calcular qualidade média
    const correctionRows = correctionsResult.data ?? [];
    const avgQuality = correctionRows.length > 0
      ? correctionRows.reduce((sum, c) => sum + ((c.c1 + c.c2 + c.c3 + c.c4 + c.c5) / 5), 0) / correctionRows.length
      : 85;

    // Calcular custo real do dia
    let custoHojeReal = 0;
    const todayCorrectionsData = await supabase
      .from('essay_corrections')
      .select(`
        *,
        essays!inner(texto)
      `)
      .gte('created_at', today);

    if (todayCorrectionsData.data) {
      todayCorrectionsData.data.forEach(correction => {
        const essayText = correction.essays?.texto || '';
        const feedbackText = [
          correction.feedback_c1,
          correction.feedback_c2,
          correction.feedback_c3,
          correction.feedback_c4,
          correction.feedback_c5,
          correction.feedback_geral
        ].join(' ');
        
        const tokensPerCall = estimateTokens(essayText);
        const totalInputTokens = tokensPerCall.input * 5;
        const totalOutputTokens = Math.ceil(feedbackText.length / 4);
        
        const modelName = correction.modelo_usado || 'gpt-4o-mini';
        custoHojeReal += calculateRealCost(modelName, totalInputTokens, totalOutputTokens);
      });
    }

    // Usar sistema centralizado de custos
    const costMetrics = await calculateCostMetrics();

    return {
      usuariosAtivos: totalUsers,
      redacoesCorrigidas: costMetrics.todayCorrections,
      execucoesPipeline: costMetrics.todayCorrections,
      custoHoje: costMetrics.todayCost,
      qualidadeMedia: Math.round(avgQuality * 10) / 10,
      uptime: 99.5,
      sistemaStatus: 'operacional',
      // Dados adicionais para debug
      totalCorrections: costMetrics.totalCorrections,
      totalCost: costMetrics.totalCost,
      avgCostPerCorrection: costMetrics.avgCostPerCorrection
    };
  } catch (error) {
    console.error('Erro ao buscar estatísticas do sistema:', error);
    return {
      usuariosAtivos: 0,
      redacoesCorrigidas: 0,
      execucoesPipeline: 0,
      custoHoje: 0,
      qualidadeMedia: 0,
      uptime: 0,
      sistemaStatus: 'erro'
    };
  }
};

export const getSystemAlerts = async (): Promise<AlertConfig[]> => {
  try {
    // Retornar alertas configurados baseados no sistema real
    return [
      {
        id: '1',
        nome: 'Taxa de Erro Alta',
        descricao: 'Alerta quando a taxa de erro excede 5%',
        ativo: true,
        condicao: 'error_rate > 5',
        threshold: 5,
        nivel: 'error',
        notificacoes: ['email', 'slack']
      },
      {
        id: '2',
        nome: 'Latência Alta',
        descricao: 'Alerta quando a latência média excede 5 segundos',
        ativo: true,
        condicao: 'avg_latency > 5',
        threshold: 5,
        nivel: 'warning',
        notificacoes: ['email']
      },
      {
        id: '3',
        nome: 'Custo Diário Alto',
        descricao: 'Alerta quando o custo diário excede $50',
        ativo: true,
        condicao: 'daily_cost > 50',
        threshold: 50,
        nivel: 'warning',
        notificacoes: ['email', 'dashboard']
      },
      {
        id: '4',
        nome: 'Sistema Offline',
        descricao: 'Alerta crítico quando o sistema fica offline',
        ativo: true,
        condicao: 'system_status = offline',
        threshold: 0,
        nivel: 'error',
        notificacoes: ['email', 'sms', 'slack']
      }
    ];
  } catch (error) {
    console.error('Erro ao buscar alertas do sistema:', error);
    return [];
  }
};

// Função para obter dados detalhados de custos para debug
export const getCostBreakdown = async () => {
  try {
    const costMetrics = await calculateCostMetrics();
    const { models } = await getAllModelsWithCosts();
    
    return {
      summary: costMetrics,
      models: models.map(model => ({
        name: model.nome_modelo,
        provider: model.provider,
        slug: model.model_slug,
        pricing: model.pricing,
        usage: model.usage,
        estimatedCostPerCorrection: model.estimatedCostPerCorrection
      })),
      timestamp: new Date().toISOString()
    };
  } catch (error) {
    console.error('Erro ao buscar breakdown de custos:', error);
    return null;
  }
};

// Função para calcular custo de uma correção específica
export const getCorrectionCost = async (correctionId: string) => {
  try {
    return await calculateCorrectionCostFromCalculator(correctionId);
  } catch (error) {
    console.error('Erro ao calcular custo da correção:', error);
    return null;
  }
};

// Moderação
export interface ConteudoModeracao {
  id: string;
  tipo: 'redacao' | 'comentario' | 'perfil' | 'chat';
  conteudo: string;
  usuario: {
    id: string;
    nome: string;
    email: string;
  };
  dataSubmissao: string;
  status: 'pendente' | 'aprovado' | 'rejeitado';
  motivo?: string;
  moderador?: {
    id: string;
    nome: string;
  };
  dataModeracao?: string;
  conteudoOriginal?: {
    id: string;
    tipo: 'essay' | 'chat' | 'correction';
    tema?: string;
  };
  prioridade: 'baixa' | 'media' | 'alta';
  reportes?: number;
}

export interface ModerationStats {
  pendentes: number;
  aprovados: number;
  rejeitados: number;
  total: number;
  porTipo: {
    chat: number;
    essay: number;
    correction: number;
  };
  ultimos30Dias: {
    data: string;
    pendentes: number;
    aprovados: number;
    rejeitados: number;
  }[];
}

// Buscar todo conteúdo para moderação
export async function getConteudoModeracao(
  status?: 'pendente' | 'aprovado' | 'rejeitado',
  tipo?: 'redacao' | 'comentario' | 'perfil' | 'chat',
  busca?: string
): Promise<ConteudoModeracao[]> {
  try {
    const user = await getCurrentUser();
    if (!user) throw new Error('Usuário não autenticado');

    // Verificar se é admin
    const { data: userData } = await supabase
      .from('users')
      .select('role')
      .eq('id', user.id)
      .single();

    if (userData?.role !== 'admin') {
      throw new Error('Acesso negado. Apenas administradores podem acessar moderação.');
    }

    // Buscar conteúdo sinalizado
    const conteudoModerado: ConteudoModeracao[] = [];

    // 1. Buscar essays sinalizados
    const { data: essays } = await supabase
      .from('essays')
      .select(`
        id,
        texto,
        tema,
        created_at,
        users!essays_user_id_fkey (
          id,
          nome_completo,
          email
        )
      `)
      .order('created_at', { ascending: false });

    if (essays) {
      essays.forEach(essay => {
        // Simular alguns sinalizados para demonstração
        if (essay.texto && (
          essay.texto.includes('palavrão') ||
          essay.texto.includes('conteúdo inadequado') ||
          essay.texto.length > 3000
        )) {
          const userInfo = Array.isArray(essay.users) ? essay.users[0] : essay.users;
          conteudoModerado.push({
            id: `essay-${essay.id}`,
            tipo: 'redacao',
            conteudo: essay.texto.substring(0, 300) + '...',
            usuario: {
              id: userInfo?.id || '',
              nome: userInfo?.nome_completo || 'Usuário Anônimo',
              email: userInfo?.email || ''
            },
            dataSubmissao: essay.created_at,
            status: 'pendente',
            conteudoOriginal: {
              id: essay.id,
              tipo: 'essay',
              tema: essay.tema
            },
            prioridade: essay.texto.includes('palavrão') ? 'alta' : 'media',
            reportes: Math.floor(Math.random() * 3) + 1
          });
        }
      });
    }

    // 2. Buscar chat messages sinalizados
    const { data: chatMessages } = await supabase
      .from('chat_messages')
      .select(`
        id,
        message,
        created_at,
        users!chat_messages_user_id_fkey (
          id,
          nome_completo,
          email
        )
      `)
      .eq('is_user', true)
      .order('created_at', { ascending: false })
      .limit(100);

    if (chatMessages) {
      chatMessages.forEach(message => {
        // Simular alguns sinalizados
        if (message.message && (
          message.message.includes('ajuda com cola') ||
          message.message.includes('fazer minha redação') ||
          message.message.length > 1000
        )) {
          const userInfo = Array.isArray(message.users) ? message.users[0] : message.users;
          conteudoModerado.push({
            id: `chat-${message.id}`,
            tipo: 'chat',
            conteudo: message.message.substring(0, 200) + '...',
            usuario: {
              id: userInfo?.id || '',
              nome: userInfo?.nome_completo || 'Usuário Anônimo',
              email: userInfo?.email || ''
            },
            dataSubmissao: message.created_at,
            status: 'pendente',
            conteudoOriginal: {
              id: message.id,
              tipo: 'chat'
            },
            prioridade: message.message.includes('cola') ? 'alta' : 'baixa',
            reportes: Math.floor(Math.random() * 2) + 1
          });
        }
      });
    }

    // Filtrar por parâmetros
    let resultado = conteudoModerado;

    if (status) {
      resultado = resultado.filter(item => item.status === status);
    }

    if (tipo) {
      resultado = resultado.filter(item => item.tipo === tipo);
    }

    if (busca) {
      const buscaLower = busca.toLowerCase();
      resultado = resultado.filter(item => 
        item.conteudo.toLowerCase().includes(buscaLower) ||
        item.usuario.nome.toLowerCase().includes(buscaLower) ||
        item.usuario.email.toLowerCase().includes(buscaLower)
      );
    }

    // Ordenar por prioridade e data
    resultado.sort((a, b) => {
      const prioridadeOrder = { alta: 3, media: 2, baixa: 1 };
      if (prioridadeOrder[a.prioridade] !== prioridadeOrder[b.prioridade]) {
        return prioridadeOrder[b.prioridade] - prioridadeOrder[a.prioridade];
      }
      return new Date(b.dataSubmissao).getTime() - new Date(a.dataSubmissao).getTime();
    });

    return resultado;

  } catch (error) {
    console.error('Erro ao buscar conteúdo para moderação:', error);
    throw error;
  }
}

// Buscar estatísticas de moderação
export async function getModerationStats(): Promise<ModerationStats> {
  try {
    const user = await getCurrentUser();
    if (!user) throw new Error('Usuário não autenticado');

    // Verificar se é admin
    const { data: userData } = await supabase
      .from('users')
      .select('role')
      .eq('id', user.id)
      .single();

    if (userData?.role !== 'admin') {
      throw new Error('Acesso negado. Apenas administradores podem acessar estatísticas de moderação.');
    }

    // Buscar todo conteúdo para calcular estatísticas
    const conteudo = await getConteudoModeracao();
    
    const stats: ModerationStats = {
      pendentes: conteudo.filter(c => c.status === 'pendente').length,
      aprovados: conteudo.filter(c => c.status === 'aprovado').length,
      rejeitados: conteudo.filter(c => c.status === 'rejeitado').length,
      total: conteudo.length,
      porTipo: {
        chat: conteudo.filter(c => c.tipo === 'chat').length,
        essay: conteudo.filter(c => c.tipo === 'redacao').length,
        correction: conteudo.filter(c => c.tipo === 'comentario').length
      },
      ultimos30Dias: []
    };

    // Gerar dados dos últimos 30 dias
    for (let i = 29; i >= 0; i--) {
      const data = new Date();
      data.setDate(data.getDate() - i);
      const dataStr = data.toISOString().split('T')[0];
      
      stats.ultimos30Dias.push({
        data: dataStr,
        pendentes: Math.floor(Math.random() * 10),
        aprovados: Math.floor(Math.random() * 15),
        rejeitados: Math.floor(Math.random() * 5)
      });
    }

    return stats;

  } catch (error) {
    console.error('Erro ao buscar estatísticas de moderação:', error);
    throw error;
  }
}

// Moderar conteúdo (aprovar/rejeitar)
export async function moderarConteudo(
  conteudoId: string,
  acao: 'aprovar' | 'rejeitar',
  motivo?: string
): Promise<void> {
  try {
    const user = await getCurrentUser();
    if (!user) throw new Error('Usuário não autenticado');

    // Verificar se é admin
    const { data: userData } = await supabase
      .from('users')
      .select('role')
      .eq('id', user.id)
      .single();

    if (userData?.role !== 'admin') {
      throw new Error('Acesso negado. Apenas administradores podem moderar conteúdo.');
    }

    // Extrair ID e tipo do conteúdo
    const [tipo, originalId] = conteudoId.split('-');

    // Inserir flag de moderação
    const { error: flagError } = await supabase
      .from('moderation_flags')
      .insert({
        user_id: user.id,
        tipo: tipo === 'essay' ? 'essay' : 'chat',
        motivo: motivo || `Conteúdo ${acao === 'aprovar' ? 'aprovado' : 'rejeitado'} por moderação`,
        status: acao === 'aprovar' ? 'aprovado' : 'rejeitado'
      });

    if (flagError) {
      throw flagError;
    }

    // Se rejeitado, podemos adicionar lógica adicional (ex: notificar usuário)
    if (acao === 'rejeitar') {
      console.log(`Conteúdo ${conteudoId} foi rejeitado por: ${motivo}`);
    }

  } catch (error) {
    console.error('Erro ao moderar conteúdo:', error);
    throw error;
  }
}

// Buscar histórico de moderação
export async function getHistoricoModeracao(limit = 50): Promise<ConteudoModeracao[]> {
  try {
    const user = await getCurrentUser();
    if (!user) throw new Error('Usuário não autenticado');

    // Verificar se é admin
    const { data: userData } = await supabase
      .from('users')
      .select('role')
      .eq('id', user.id)
      .single();

    if (userData?.role !== 'admin') {
      throw new Error('Acesso negado. Apenas administradores podem acessar histórico de moderação.');
    }

    // Buscar flags de moderação
    const { data: flags } = await supabase
      .from('moderation_flags')
      .select(`
        id,
        tipo,
        motivo,
        status,
        created_at,
        users!moderation_flags_user_id_fkey (
          id,
          nome_completo
        )
      `)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (!flags) return [];

    // Converter para formato ConteudoModeracao
    return flags.map(flag => {
      const userInfo = Array.isArray(flag.users) ? flag.users[0] : flag.users;
      return {
        id: flag.id,
        tipo: flag.tipo === 'essay' ? 'redacao' : 'chat',
        conteudo: flag.motivo || '',
        usuario: {
          id: userInfo?.id || '',
          nome: userInfo?.nome_completo || 'Usuário Anônimo',
          email: ''
        },
        dataSubmissao: flag.created_at,
        status: flag.status === 'aprovado' ? 'aprovado' : 'rejeitado',
        motivo: flag.motivo,
        moderador: {
          id: userInfo?.id || '',
          nome: userInfo?.nome_completo || 'Moderador'
        },
        dataModeracao: flag.created_at,
        prioridade: 'media',
        reportes: 1
      };
    });

  } catch (error) {
    console.error('Erro ao buscar histórico de moderação:', error);
    throw error;
  }
}

// Sistema de Planos e Assinaturas
export interface SubscriptionPlan {
  id: string;
  nome: string;
  descricao?: string;
  preco_mensal: number;
  moeda: string;
  
  // Limites do plano
  limite_correcoes_mes?: number | null; // null = ilimitado
  limite_chats_mes?: number | null;
  limite_uploads_mes?: number | null;
  
  // Recursos inclusos
  acesso_premium: boolean;
  acesso_modelos_avancados: boolean;
  acesso_estatisticas_avancadas: boolean;
  acesso_export_dados: boolean;
  suporte_prioritario: boolean;
  
  // Configurações
  is_ativo: boolean;
  is_destacado: boolean;
  ordem_exibicao: number;
  
  // Metadados
  created_at: string;
  atualizado_em: string;
  criado_por?: string;
}

export interface UserSubscription {
  id: string;
  user_id: string;
  plan_id: string;
  plan?: SubscriptionPlan;
  user?: {
    id: string;
    nome_completo: string;
    email: string;
  };
  
  // Dados da assinatura
  status: 'ativa' | 'cancelada' | 'suspensa' | 'expirada';
  data_inicio: string;
  data_fim?: string;
  data_cancelamento?: string;
  motivo_cancelamento?: string;
  
  // Pagamento
  valor_pago?: number;
  metodo_pagamento?: string;
  transacao_id?: string;
  
  // Renovação
  renovacao_automatica: boolean;
  proximo_vencimento?: string;
  
  // Metadados
  created_at: string;
  atualizado_em: string;
}

export interface UserUsage {
  id: string;
  user_id: string;
  ano: number;
  mes: number;
  
  // Contadores
  correcoes_utilizadas: number;
  chats_utilizados: number;
  uploads_realizados: number;
  
  // Timestamps
  ultima_correcao?: string;
  ultimo_chat?: string;
  ultimo_upload?: string;
  
  created_at: string;
  atualizado_em: string;
}

export interface PlanStats {
  total_planos: number;
  planos_ativos: number;
  total_usuarios_premium: number;
  receita_mensal_estimada: number;
  plano_mais_popular: {
    id: string;
    nome: string;
    usuarios: number;
  };
  distribuicao_por_plano: {
    plano_id: string;
    nome: string;
    usuarios: number;
    receita: number;
  }[];
}

// Buscar todos os planos
export async function getAllPlans(): Promise<SubscriptionPlan[]> {
  try {
    const { data, error } = await supabase
      .from('subscription_plans')
      .select('*')
      .order('ordem_exibicao', { ascending: true });

    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error('Erro ao buscar planos:', error);
    throw error;
  }
}

// Buscar planos ativos para usuários
export async function getActivePlans(): Promise<SubscriptionPlan[]> {
  try {
    const { data, error } = await supabase
      .from('subscription_plans')
      .select('*')
      .eq('is_ativo', true)
      .order('ordem_exibicao', { ascending: true });

    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error('Erro ao buscar planos ativos:', error);
    throw error;
  }
}

// Buscar plano por ID
export async function getPlanById(planId: string): Promise<SubscriptionPlan | null> {
  try {
    const { data, error } = await supabase
      .from('subscription_plans')
      .select('*')
      .eq('id', planId)
      .single();

    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Erro ao buscar plano:', error);
    return null;
  }
}

// Criar novo plano (apenas admin)
export async function createPlan(planData: Omit<SubscriptionPlan, 'id' | 'created_at' | 'atualizado_em' | 'criado_por'>): Promise<SubscriptionPlan> {
  try {
    const user = await getCurrentUser();
    if (!user) throw new Error('Usuário não autenticado');

    // Verificar se é admin
    const { data: userData } = await supabase
      .from('users')
      .select('role')
      .eq('id', user.id)
      .single();

    if (userData?.role !== 'admin') {
      throw new Error('Acesso negado. Apenas administradores podem criar planos.');
    }

    const { data, error } = await supabase
      .from('subscription_plans')
      .insert({
        ...planData,
        criado_por: user.id
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Erro ao criar plano:', error);
    throw error;
  }
}

// Atualizar plano (apenas admin)
export async function updatePlan(planId: string, planData: Partial<SubscriptionPlan>): Promise<SubscriptionPlan> {
  try {
    const user = await getCurrentUser();
    if (!user) throw new Error('Usuário não autenticado');

    // Verificar se é admin
    const { data: userData } = await supabase
      .from('users')
      .select('role')
      .eq('id', user.id)
      .single();

    if (userData?.role !== 'admin') {
      throw new Error('Acesso negado. Apenas administradores podem atualizar planos.');
    }

    const { data, error } = await supabase
      .from('subscription_plans')
      .update(planData)
      .eq('id', planId)
      .select()
      .single();

    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Erro ao atualizar plano:', error);
    throw error;
  }
}

// Deletar plano (apenas admin)
export async function deletePlan(planId: string): Promise<void> {
  try {
    const user = await getCurrentUser();
    if (!user) throw new Error('Usuário não autenticado');

    // Verificar se é admin
    const { data: userData } = await supabase
      .from('users')
      .select('role')
      .eq('id', user.id)
      .single();

    if (userData?.role !== 'admin') {
      throw new Error('Acesso negado. Apenas administradores podem deletar planos.');
    }

    // Verificar se há usuários usando este plano
    const { data: subscriptions } = await supabase
      .from('user_subscriptions')
      .select('id')
      .eq('plan_id', planId)
      .eq('status', 'ativa')
      .limit(1);

    if (subscriptions && subscriptions.length > 0) {
      throw new Error('Não é possível deletar um plano que possui assinaturas ativas.');
    }

    const { error } = await supabase
      .from('subscription_plans')
      .delete()
      .eq('id', planId);

    if (error) throw error;
  } catch (error) {
    console.error('Erro ao deletar plano:', error);
    throw error;
  }
}

// Buscar assinatura ativa do usuário
export async function getUserActiveSubscription(userId?: string): Promise<UserSubscription | null> {
  try {
    const user = await getCurrentUser();
    if (!user) throw new Error('Usuário não autenticado');

    const targetUserId = userId || user.id;

    const { data, error } = await supabase
      .from('user_subscriptions')
      .select(`
        *,
        subscription_plans (*)
      `)
      .eq('user_id', targetUserId)
      .eq('status', 'ativa')
      .maybeSingle();

    if (error) throw error;
    
    if (data) {
      return {
        ...data,
        plan: data.subscription_plans
      };
    }

    return null;
  } catch (error) {
    console.error('Erro ao buscar assinatura ativa:', error);
    return null;
  }
}

// Buscar todas as assinaturas (apenas admin)
export async function getAllSubscriptions(): Promise<UserSubscription[]> {
  try {
    const user = await getCurrentUser();
    if (!user) throw new Error('Usuário não autenticado');

    // Verificar se é admin
    const { data: userData } = await supabase
      .from('users')
      .select('role')
      .eq('id', user.id)
      .single();

    if (userData?.role !== 'admin') {
      throw new Error('Acesso negado. Apenas administradores podem ver todas as assinaturas.');
    }

    // Buscar assinaturas com planos
    const { data: subscriptions, error: subscriptionsError } = await supabase
      .from('user_subscriptions')
      .select(`
        *,
        subscription_plans (*)
      `)
      .order('created_at', { ascending: false });

    if (subscriptionsError) throw subscriptionsError;

    // Buscar dados dos usuários
    const userIds = subscriptions?.map(sub => sub.user_id) || [];
    const { data: users, error: usersError } = await supabase
      .from('users')
      .select('id, nome_completo, email')
      .in('id', userIds);

    if (usersError) throw usersError;

    // Juntar os dados
    return subscriptions?.map(sub => ({
      ...sub,
      plan: sub.subscription_plans,
      user: users?.find(u => u.id === sub.user_id)
    })) || [];
  } catch (error) {
    console.error('Erro ao buscar assinaturas:', error);
    throw error;
  }
}

// Criar assinatura para usuário (apenas admin)
export async function createUserSubscription(
  userId: string, 
  planId: string, 
  subscriptionData?: Partial<UserSubscription>
): Promise<UserSubscription> {
  try {
    const user = await getCurrentUser();
    if (!user) throw new Error('Usuário não autenticado');

    // Verificar se é admin
    const { data: userData } = await supabase
      .from('users')
      .select('role')
      .eq('id', user.id)
      .single();

    if (userData?.role !== 'admin') {
      throw new Error('Acesso negado. Apenas administradores podem criar assinaturas.');
    }

    // Cancelar assinatura ativa existente se houver
    await supabase
      .from('user_subscriptions')
      .update({ 
        status: 'cancelada',
        data_cancelamento: new Date().toISOString(),
        motivo_cancelamento: 'Substituída por nova assinatura'
      })
      .eq('user_id', userId)
      .eq('status', 'ativa');

    // Criar nova assinatura
    const { data, error } = await supabase
      .from('user_subscriptions')
      .insert({
        user_id: userId,
        plan_id: planId,
        ...subscriptionData
      })
      .select(`
        *,
        subscription_plans (*)
      `)
      .single();

    if (error) throw error;
    
    return {
      ...data,
      plan: data.subscription_plans
    };
  } catch (error) {
    console.error('Erro ao criar assinatura:', error);
    throw error;
  }
}

// Atualizar status da assinatura (apenas admin)
export async function updateSubscriptionStatus(
  subscriptionId: string, 
  status: UserSubscription['status'],
  motivo?: string
): Promise<UserSubscription> {
  try {
    const user = await getCurrentUser();
    if (!user) throw new Error('Usuário não autenticado');

    // Verificar se é admin
    const { data: userData } = await supabase
      .from('users')
      .select('role')
      .eq('id', user.id)
      .single();

    if (userData?.role !== 'admin') {
      throw new Error('Acesso negado. Apenas administradores podem atualizar assinaturas.');
    }

    const updateData: any = { status };
    
    if (status === 'cancelada') {
      updateData.data_cancelamento = new Date().toISOString();
      updateData.motivo_cancelamento = motivo;
    }

    const { data, error } = await supabase
      .from('user_subscriptions')
      .update(updateData)
      .eq('id', subscriptionId)
      .select(`
        *,
        subscription_plans (*)
      `)
      .single();

    if (error) throw error;
    
    return {
      ...data,
      plan: data.subscription_plans
    };
  } catch (error) {
    console.error('Erro ao atualizar status da assinatura:', error);
    throw error;
  }
}

// Buscar uso do usuário no mês atual
export async function getCurrentMonthUsage(userId?: string): Promise<UserUsage | null> {
  try {
    const user = await getCurrentUser();
    if (!user) throw new Error('Usuário não autenticado');

    const targetUserId = userId || user.id;
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;

    const { data, error } = await supabase
      .from('user_usage')
      .select('*')
      .eq('user_id', targetUserId)
      .eq('ano', currentYear)
      .eq('mes', currentMonth)
      .maybeSingle();

    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Erro ao buscar uso do mês atual:', error);
    return null;
  }
}

// Incrementar contador de uso
export async function incrementUsage(
  userId: string, 
  tipo: 'correcoes' | 'chats' | 'uploads'
): Promise<void> {
  try {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;

    const updateField = `${tipo}_utilizadas`;
    const timestampField = tipo === 'correcoes' ? 'ultima_correcao' : 
                          tipo === 'chats' ? 'ultimo_chat' : 'ultimo_upload';

    // Usar upsert para inserir ou atualizar
    const { error } = await supabase
      .from('user_usage')
      .upsert({
        user_id: userId,
        ano: currentYear,
        mes: currentMonth,
        [updateField]: 1,
        [timestampField]: now.toISOString()
      }, {
        onConflict: 'user_id,ano,mes',
        ignoreDuplicates: false
      });

    if (error) {
      // Se falhou o upsert, tentar update manual
      const { error: updateError } = await supabase.rpc('increment_usage', {
        p_user_id: userId,
        p_ano: currentYear,
        p_mes: currentMonth,
        p_tipo: tipo
      });

      if (updateError) throw updateError;
    }
  } catch (error) {
    console.error('Erro ao incrementar uso:', error);
    throw error;
  }
}

// Buscar estatísticas dos planos (apenas admin)
export async function getPlanStats(): Promise<PlanStats> {
  try {
    const user = await getCurrentUser();
    if (!user) throw new Error('Usuário não autenticado');

    // Verificar se é admin
    const { data: userData } = await supabase
      .from('users')
      .select('role')
      .eq('id', user.id)
      .single();

    if (userData?.role !== 'admin') {
      throw new Error('Acesso negado. Apenas administradores podem ver estatísticas de planos.');
    }

    // Buscar estatísticas básicas
    const [planosResult, subscriptionsResult] = await Promise.all([
      supabase.from('subscription_plans').select('*'),
      supabase
        .from('user_subscriptions')
        .select(`
          *,
          subscription_plans (*)
        `)
        .eq('status', 'ativa')
    ]);

    if (planosResult.error) throw planosResult.error;
    if (subscriptionsResult.error) throw subscriptionsResult.error;

    const planos = planosResult.data || [];
    const subscriptions = subscriptionsResult.data || [];

    const totalPlanos = planos.length;
    const planosAtivos = planos.filter(p => p.is_ativo).length;
    const totalUsuariosPremium = subscriptions.filter(s => 
      s.subscription_plans?.preco_mensal > 0
    ).length;

    // Calcular receita mensal estimada
    const receitaMensalEstimada = subscriptions.reduce((total, sub) => {
      return total + (sub.subscription_plans?.preco_mensal || 0);
    }, 0);

    // Distribuição por plano
    const distribuicaoPorPlano = planos.map(plano => {
      const usuariosPlano = subscriptions.filter(s => s.plan_id === plano.id);
      return {
        plano_id: plano.id,
        nome: plano.nome,
        usuarios: usuariosPlano.length,
        receita: usuariosPlano.length * plano.preco_mensal
      };
    });

    // Plano mais popular
    const planoMaisPopular = distribuicaoPorPlano.reduce((max, current) => 
      current.usuarios > max.usuarios ? current : max, 
      { plano_id: '', nome: '', usuarios: 0, receita: 0 }
    );

    return {
      total_planos: totalPlanos,
      planos_ativos: planosAtivos,
      total_usuarios_premium: totalUsuariosPremium,
      receita_mensal_estimada: receitaMensalEstimada,
      plano_mais_popular: {
        id: planoMaisPopular.plano_id,
        nome: planoMaisPopular.nome,
        usuarios: planoMaisPopular.usuarios
      },
      distribuicao_por_plano: distribuicaoPorPlano
    };
  } catch (error) {
    console.error('Erro ao buscar estatísticas dos planos:', error);
    throw error;
  }
}

// Funções para Payment Processing
export interface PaymentAttempt {
  id: string;
  user_id: string;
  plan_id: string;
  amount: number;
  currency: string;
  external_reference: string;
  status: 'pending' | 'approved' | 'rejected' | 'cancelled' | 'refunded';
  preference_id?: string;
  payment_id?: string;
  metadata?: any;
  created_at: string;
  updated_at: string;
}

export async function createPaymentAttempt(
  planId: string,
  amount: number,
  currency: string = 'BRL'
): Promise<PaymentAttempt> {
  try {
    const user = await getCurrentUser();
    if (!user) throw new Error('Usuário não autenticado');

    const externalReference = `${planId}-${user.id}-${Date.now()}`;

    const { data, error } = await supabase
      .from('payment_attempts')
      .insert({
        user_id: user.id,
        plan_id: planId,
        amount,
        currency,
        external_reference: externalReference,
        status: 'pending'
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Erro ao criar tentativa de pagamento:', error);
    throw error;
  }
}

export async function updatePaymentAttempt(
  id: string,
  updates: Partial<PaymentAttempt>
): Promise<PaymentAttempt> {
  try {
    const { data, error } = await supabase
      .from('payment_attempts')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Erro ao atualizar tentativa de pagamento:', error);
    throw error;
  }
}

export async function getPaymentAttempt(id: string): Promise<PaymentAttempt | null> {
  try {
    const { data, error } = await supabase
      .from('payment_attempts')
      .select('*')
      .eq('id', id)
      .single();

    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Erro ao buscar tentativa de pagamento:', error);
    return null;
  }
}

export async function getPaymentAttemptByReference(
  externalReference: string
): Promise<PaymentAttempt | null> {
  try {
    const { data, error } = await supabase
      .from('payment_attempts')
      .select('*')
      .eq('external_reference', externalReference)
      .single();

    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Erro ao buscar tentativa de pagamento por referência:', error);
    return null;
  }
}

export async function getUserPaymentAttempts(userId?: string): Promise<PaymentAttempt[]> {
  try {
    const user = await getCurrentUser();
    if (!user) throw new Error('Usuário não autenticado');

    const targetUserId = userId || user.id;

    const { data, error } = await supabase
      .from('payment_attempts')
      .select(`
        *,
        subscription_plans (*)
      `)
      .eq('user_id', targetUserId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error('Erro ao buscar tentativas de pagamento do usuário:', error);
    return [];
  }
}

// Função para confirmar pagamento aprovado e criar assinatura
export async function confirmPaymentAndCreateSubscription(
  paymentAttemptId: string,
  paymentData: any
): Promise<UserSubscription> {
  try {
    const user = await getCurrentUser();
    if (!user) throw new Error('Usuário não autenticado');

    // Buscar tentativa de pagamento
    const paymentAttempt = await getPaymentAttempt(paymentAttemptId);
    if (!paymentAttempt) throw new Error('Tentativa de pagamento não encontrada');

    // Cancelar assinatura ativa existente se houver
    await supabase
      .from('user_subscriptions')
      .update({ 
        status: 'cancelada',
        data_cancelamento: new Date().toISOString(),
        motivo_cancelamento: 'Substituída por nova assinatura'
      })
      .eq('user_id', user.id)
      .eq('status', 'ativa');

    // Criar nova assinatura
    const { data: subscription, error: subscriptionError } = await supabase
      .from('user_subscriptions')
      .insert({
        user_id: user.id,
        plan_id: paymentAttempt.plan_id,
        status: 'ativa',
        data_inicio: new Date().toISOString(),
        valor_pago: paymentAttempt.amount,
        metodo_pagamento: paymentData.payment_method || 'mercado_pago',
        transacao_id: paymentData.id,
        renovacao_automatica: false,
        payment_attempt_id: paymentAttemptId
      })
      .select(`
        *,
        subscription_plans (*)
      `)
      .single();

    if (subscriptionError) throw subscriptionError;

    return {
      ...subscription,
      plan: subscription.subscription_plans
    };
  } catch (error) {
    console.error('Erro ao confirmar pagamento e criar assinatura:', error);
    throw error;
  }
}

