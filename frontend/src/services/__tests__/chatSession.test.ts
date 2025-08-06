import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { supabase } from '../api';

// Mock do Supabase
vi.mock('../api', () => ({
  supabase: {
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          order: vi.fn(() => ({
            limit: vi.fn(() => ({
              single: vi.fn()
            }))
          }))
        }))
      })),
      insert: vi.fn(() => ({
        select: vi.fn(() => ({
          single: vi.fn()
        }))
      })),
      update: vi.fn(() => ({
        eq: vi.fn()
      }))
    }))
  }
}));

// Implementação da função para teste (extraída do componente)
async function getOrCreateChatSession(userId: string): Promise<string> {
  try {
    // Buscar sessão ativa existente
    const { data: existingSession, error: searchError } = await supabase
      .from('chat_sessions')
      .select('id, message_count, last_activity')
      .eq('user_id', userId)
      .eq('status', 'active')
      .order('last_activity', { ascending: false })
      .limit(1)
      .single();

    if (searchError && searchError.code !== 'PGRST116') {
      console.error('Erro ao buscar sessão:', searchError);
    }

    // Se existe sessão ativa e tem menos de 50 mensagens, usar ela
    if (existingSession && existingSession.message_count < 50) {
      console.log('Usando sessão existente:', existingSession.id);
      return existingSession.id;
    }

    // Se sessão existe mas tem muitas mensagens, arquivar ela
    if (existingSession && existingSession.message_count >= 50) {
      await supabase
        .from('chat_sessions')
        .update({ status: 'archived' })
        .eq('id', existingSession.id);
      
      console.log('Sessão arquivada por limite de mensagens:', existingSession.id);
    }

    // Criar nova sessão
    const { data: newSession, error: createError } = await supabase
      .from('chat_sessions')
      .insert({
        user_id: userId,
        title: `Conversa ${new Date().toLocaleDateString('pt-BR')}`,
        message_count: 0,
        status: 'active',
        last_activity: new Date().toISOString()
      })
      .select('id')
      .single();

    if (createError) {
      console.error('Erro ao criar sessão:', createError);
      // Fallback: usar user_id como session_id
      return userId;
    }

    console.log('Nova sessão criada:', newSession.id);
    return newSession.id;

  } catch (error) {
    console.error('Erro na gestão de sessões:', error);
    // Fallback: usar user_id como session_id
    return userId;
  }
}

describe('getOrCreateChatSession', () => {
  const testUserId = 'test-user-123';

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('Cenário: Nenhuma sessão existente', () => {
    it('deve criar nova sessão quando não existe sessão ativa', async () => {
      // Mock: Nenhuma sessão encontrada
      const mockFromChain = {
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            order: vi.fn(() => ({
              limit: vi.fn(() => ({
                single: vi.fn().mockResolvedValue({
                  data: null,
                  error: { code: 'PGRST116' } // Nenhum registro encontrado
                })
              }))
            }))
          }))
        })),
        insert: vi.fn(() => ({
          select: vi.fn(() => ({
            single: vi.fn().mockResolvedValue({
              data: { id: 'new-session-123' },
              error: null
            })
          }))
        }))
      };

      vi.mocked(supabase.from).mockReturnValue(mockFromChain as any);

      const result = await getOrCreateChatSession(testUserId);

      expect(result).toBe('new-session-123');
      expect(mockFromChain.insert).toHaveBeenCalledWith({
        user_id: testUserId,
        title: expect.stringContaining('Conversa'),
        message_count: 0,
        status: 'active',
        last_activity: expect.any(String)
      });
    });

    it('deve retornar user_id como fallback quando falha ao criar sessão', async () => {
      // Mock: Nenhuma sessão encontrada
      const mockFromChain = {
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            order: vi.fn(() => ({
              limit: vi.fn(() => ({
                single: vi.fn().mockResolvedValue({
                  data: null,
                  error: { code: 'PGRST116' }
                })
              }))
            }))
          }))
        })),
        insert: vi.fn(() => ({
          select: vi.fn(() => ({
            single: vi.fn().mockResolvedValue({
              data: null,
              error: { message: 'Erro ao criar sessão' }
            })
          }))
        }))
      };

      vi.mocked(supabase.from).mockReturnValue(mockFromChain as any);

      const result = await getOrCreateChatSession(testUserId);

      expect(result).toBe(testUserId);
    });
  });

  describe('Cenário: Sessão existente com poucas mensagens', () => {
    it('deve usar sessão existente quando tem menos de 50 mensagens', async () => {
      const existingSession = {
        id: 'existing-session-456',
        message_count: 25,
        last_activity: new Date().toISOString()
      };

      const mockFromChain = {
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            order: vi.fn(() => ({
              limit: vi.fn(() => ({
                single: vi.fn().mockResolvedValue({
                  data: existingSession,
                  error: null
                })
              }))
            }))
          }))
        }))
      };

      vi.mocked(supabase.from).mockReturnValue(mockFromChain as any);

      const result = await getOrCreateChatSession(testUserId);

      expect(result).toBe(existingSession.id);
    });

    it('deve usar sessão existente quando tem exatamente 49 mensagens', async () => {
      const existingSession = {
        id: 'existing-session-49',
        message_count: 49,
        last_activity: new Date().toISOString()
      };

      const mockFromChain = {
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            order: vi.fn(() => ({
              limit: vi.fn(() => ({
                single: vi.fn().mockResolvedValue({
                  data: existingSession,
                  error: null
                })
              }))
            }))
          }))
        }))
      };

      vi.mocked(supabase.from).mockReturnValue(mockFromChain as any);

      const result = await getOrCreateChatSession(testUserId);

      expect(result).toBe(existingSession.id);
    });
  });

  describe('Cenário: Sessão existente com muitas mensagens', () => {
    it('deve arquivar sessão existente e criar nova quando tem 50+ mensagens', async () => {
      const fullSession = {
        id: 'full-session-789',
        message_count: 55,
        last_activity: new Date().toISOString()
      };

      const mockFromChain = {
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            order: vi.fn(() => ({
              limit: vi.fn(() => ({
                single: vi.fn().mockResolvedValue({
                  data: fullSession,
                  error: null
                })
              }))
            }))
          }))
        })),
        update: vi.fn(() => ({
          eq: vi.fn().mockResolvedValue({ error: null })
        })),
        insert: vi.fn(() => ({
          select: vi.fn(() => ({
            single: vi.fn().mockResolvedValue({
              data: { id: 'new-session-after-archive' },
              error: null
            })
          }))
        }))
      };

      vi.mocked(supabase.from).mockReturnValue(mockFromChain as any);

      const result = await getOrCreateChatSession(testUserId);

      expect(result).toBe('new-session-after-archive');
      expect(mockFromChain.update).toHaveBeenCalledWith({ status: 'archived' });
      expect(mockFromChain.insert).toHaveBeenCalled();
    });

    it('deve arquivar sessão existente quando tem exatamente 50 mensagens', async () => {
      const fullSession = {
        id: 'full-session-50',
        message_count: 50,
        last_activity: new Date().toISOString()
      };

      const mockFromChain = {
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            order: vi.fn(() => ({
              limit: vi.fn(() => ({
                single: vi.fn().mockResolvedValue({
                  data: fullSession,
                  error: null
                })
              }))
            }))
          }))
        })),
        update: vi.fn(() => ({
          eq: vi.fn().mockResolvedValue({ error: null })
        })),
        insert: vi.fn(() => ({
          select: vi.fn(() => ({
            single: vi.fn().mockResolvedValue({
              data: { id: 'new-session-limit-50' },
              error: null
            })
          }))
        }))
      };

      vi.mocked(supabase.from).mockReturnValue(mockFromChain as any);

      const result = await getOrCreateChatSession(testUserId);

      expect(result).toBe('new-session-limit-50');
      expect(mockFromChain.update).toHaveBeenCalledWith({ status: 'archived' });
    });
  });

  describe('Cenário: Tratamento de erros', () => {
    it('deve retornar user_id como fallback quando há erro na busca', async () => {
      const mockFromChain = {
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            order: vi.fn(() => ({
              limit: vi.fn(() => ({
                single: vi.fn().mockRejectedValue(new Error('Erro de rede'))
              }))
            }))
          }))
        }))
      };

      vi.mocked(supabase.from).mockReturnValue(mockFromChain as any);

      const result = await getOrCreateChatSession(testUserId);

      expect(result).toBe(testUserId);
    });

    it('deve continuar funcionando quando falha ao arquivar sessão', async () => {
      const fullSession = {
        id: 'full-session-error',
        message_count: 60,
        last_activity: new Date().toISOString()
      };

      const mockFromChain = {
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            order: vi.fn(() => ({
              limit: vi.fn(() => ({
                single: vi.fn().mockResolvedValue({
                  data: fullSession,
                  error: null
                })
              }))
            }))
          }))
        })),
        update: vi.fn(() => ({
          eq: vi.fn().mockRejectedValue(new Error('Erro ao arquivar'))
        })),
        insert: vi.fn(() => ({
          select: vi.fn(() => ({
            single: vi.fn().mockResolvedValue({
              data: { id: 'new-session-despite-error' },
              error: null
            })
          }))
        }))
      };

      vi.mocked(supabase.from).mockReturnValue(mockFromChain as any);

      const result = await getOrCreateChatSession(testUserId);

      expect(result).toBe('new-session-despite-error');
    });

    it('deve lidar com erro não-PGRST116 na busca', async () => {
      const mockFromChain = {
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            order: vi.fn(() => ({
              limit: vi.fn(() => ({
                single: vi.fn().mockResolvedValue({
                  data: null,
                  error: { code: 'PGRST301', message: 'Erro de permissão' }
                })
              }))
            }))
          }))
        })),
        insert: vi.fn(() => ({
          select: vi.fn(() => ({
            single: vi.fn().mockResolvedValue({
              data: { id: 'new-session-after-permission-error' },
              error: null
            })
          }))
        }))
      };

      vi.mocked(supabase.from).mockReturnValue(mockFromChain as any);

      const result = await getOrCreateChatSession(testUserId);

      expect(result).toBe('new-session-after-permission-error');
    });
  });

  describe('Cenário: Validação de parâmetros', () => {
    it('deve funcionar com user_id válido', async () => {
      const validUserId = 'valid-user-uuid-123';

      const mockFromChain = {
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            order: vi.fn(() => ({
              limit: vi.fn(() => ({
                single: vi.fn().mockResolvedValue({
                  data: null,
                  error: { code: 'PGRST116' }
                })
              }))
            }))
          }))
        })),
        insert: vi.fn(() => ({
          select: vi.fn(() => ({
            single: vi.fn().mockResolvedValue({
              data: { id: 'session-for-valid-user' },
              error: null
            })
          }))
        }))
      };

      vi.mocked(supabase.from).mockReturnValue(mockFromChain as any);

      const result = await getOrCreateChatSession(validUserId);

      expect(result).toBe('session-for-valid-user');
      expect(mockFromChain.insert).toHaveBeenCalledWith(
        expect.objectContaining({
          user_id: validUserId
        })
      );
    });

    it('deve retornar user_id como fallback para user_id vazio', async () => {
      const emptyUserId = '';

      const result = await getOrCreateChatSession(emptyUserId);

      expect(result).toBe(emptyUserId);
    });
  });

  describe('Cenário: Formato de dados', () => {
    it('deve criar sessão com formato de data correto', async () => {
      const mockFromChain = {
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            order: vi.fn(() => ({
              limit: vi.fn(() => ({
                single: vi.fn().mockResolvedValue({
                  data: null,
                  error: { code: 'PGRST116' }
                })
              }))
            }))
          }))
        })),
        insert: vi.fn(() => ({
          select: vi.fn(() => ({
            single: vi.fn().mockResolvedValue({
              data: { id: 'session-with-correct-date' },
              error: null
            })
          }))
        }))
      };

      vi.mocked(supabase.from).mockReturnValue(mockFromChain as any);

      await getOrCreateChatSession(testUserId);

      expect(mockFromChain.insert).toHaveBeenCalledWith({
        user_id: testUserId,
        title: expect.stringMatching(/^Conversa \d{1,2}\/\d{1,2}\/\d{4}$/),
        message_count: 0,
        status: 'active',
        last_activity: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/)
      });
    });

    it('deve usar título com data brasileira', async () => {
      const mockFromChain = {
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            order: vi.fn(() => ({
              limit: vi.fn(() => ({
                single: vi.fn().mockResolvedValue({
                  data: null,
                  error: { code: 'PGRST116' }
                })
              }))
            }))
          }))
        })),
        insert: vi.fn(() => ({
          select: vi.fn(() => ({
            single: vi.fn().mockResolvedValue({
              data: { id: 'session-with-br-date' },
              error: null
            })
          }))
        }))
      };

      vi.mocked(supabase.from).mockReturnValue(mockFromChain as any);

      await getOrCreateChatSession(testUserId);

      const insertCall = mockFromChain.insert.mock.calls[0][0];
      expect(insertCall.title).toMatch(/^Conversa \d{1,2}\/\d{1,2}\/\d{4}$/);
    });
  });
});