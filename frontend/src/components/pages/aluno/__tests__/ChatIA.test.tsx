import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import { ChatIA } from '../ChatIA';
import { useApp } from '../../../../contexts/AppContext';
import { supabase } from '../../../../services/api';

// Mock do contexto da aplicação
vi.mock('../../../../contexts/AppContext');
const mockUseApp = vi.mocked(useApp);

// Mock do Supabase
vi.mock('../../../../services/api', () => ({
  supabase: {
    functions: {
      invoke: vi.fn()
    },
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

// Mock do localStorage
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
};
Object.defineProperty(window, 'localStorage', {
  value: localStorageMock
});

// Mock do window.location
Object.defineProperty(window, 'location', {
  value: {
    href: ''
  },
  writable: true
});

describe('ChatIA Component', () => {
  const mockUser = {
    id: 'test-user-123',
    email: 'test@example.com',
    nome_completo: 'Usuário Teste'
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockUseApp.mockReturnValue({
      user: mockUser,
      navigateTo: vi.fn(),
      logout: vi.fn(),
      isAuthenticated: true
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('Carregamento inicial', () => {
    it('deve mostrar loading inicialmente', () => {
      // Mock para simular carregamento
      vi.mocked(supabase.functions.invoke).mockImplementation(() => 
        new Promise(resolve => setTimeout(resolve, 100))
      );

      render(<ChatIA />);
      
      expect(screen.getByText('Carregando chat...')).toBeInTheDocument();
    });

    it('deve carregar histórico de mensagens existentes', async () => {
      const mockMessages = [
        {
          id: 'msg-1',
          role: 'user',
          content: 'Olá',
          created_at: new Date().toISOString()
        },
        {
          id: 'msg-2',
          role: 'assistant',
          content: 'Olá! Como posso ajudar?',
          created_at: new Date().toISOString()
        }
      ];

      vi.mocked(supabase.functions.invoke).mockResolvedValue({
        data: { messages: mockMessages },
        error: null
      });

      render(<ChatIA />);

      await waitFor(() => {
        expect(screen.getByText('Olá')).toBeInTheDocument();
        expect(screen.getByText('Olá! Como posso ajudar?')).toBeInTheDocument();
      });
    });

    it('deve mostrar mensagem de boas-vindas quando não há histórico', async () => {
      vi.mocked(supabase.functions.invoke).mockResolvedValue({
        data: { messages: [] },
        error: null
      });

      render(<ChatIA />);

      await waitFor(() => {
        expect(screen.getByText(/Olá! Sou seu tutor de redação ENEM/)).toBeInTheDocument();
      });
    });
  });

  describe('Gestão de sessões', () => {
    it('deve criar nova sessão quando não existe sessão ativa', async () => {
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

      // Mock para carregamento inicial
      vi.mocked(supabase.functions.invoke).mockResolvedValue({
        data: { messages: [] },
        error: null
      });

      render(<ChatIA />);

      // Aguardar carregamento inicial
      await waitFor(() => {
        expect(screen.queryByText('Carregando chat...')).not.toBeInTheDocument();
      });

      // Simular envio de mensagem
      const textarea = screen.getByPlaceholderText('Digite sua mensagem...');
      const sendButton = screen.getByRole('button', { name: /enviar/i });

      fireEvent.change(textarea, { target: { value: 'Teste de mensagem' } });

      // Mock para resposta do chat
      vi.mocked(supabase.functions.invoke).mockResolvedValue({
        data: { resposta: 'Resposta do tutor' },
        error: null
      });

      fireEvent.click(sendButton);

      await waitFor(() => {
        expect(mockFromChain.insert).toHaveBeenCalledWith({
          user_id: mockUser.id,
          title: expect.stringContaining('Conversa'),
          message_count: 0,
          status: 'active',
          last_activity: expect.any(String)
        });
      });
    });

    it('deve usar sessão existente quando há sessão ativa com menos de 50 mensagens', async () => {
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

      // Mock para carregamento inicial
      vi.mocked(supabase.functions.invoke).mockResolvedValue({
        data: { messages: [] },
        error: null
      });

      render(<ChatIA />);

      await waitFor(() => {
        expect(screen.queryByText('Carregando chat...')).not.toBeInTheDocument();
      });

      // Simular envio de mensagem
      const textarea = screen.getByPlaceholderText('Digite sua mensagem...');
      const sendButton = screen.getByRole('button', { name: /enviar/i });

      fireEvent.change(textarea, { target: { value: 'Teste de mensagem' } });

      // Mock para resposta do chat
      vi.mocked(supabase.functions.invoke).mockResolvedValue({
        data: { resposta: 'Resposta do tutor' },
        error: null
      });

      fireEvent.click(sendButton);

      await waitFor(() => {
        expect(supabase.functions.invoke).toHaveBeenCalledWith('aluno-chat', {
          body: expect.objectContaining({
            session_id: existingSession.id
          })
        });
      });
    });

    it('deve arquivar sessão existente quando tem 50+ mensagens e criar nova', async () => {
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

      // Mock para carregamento inicial
      vi.mocked(supabase.functions.invoke).mockResolvedValue({
        data: { messages: [] },
        error: null
      });

      render(<ChatIA />);

      await waitFor(() => {
        expect(screen.queryByText('Carregamento chat...')).not.toBeInTheDocument();
      });

      // Simular envio de mensagem
      const textarea = screen.getByPlaceholderText('Digite sua mensagem...');
      const sendButton = screen.getByRole('button', { name: /enviar/i });

      fireEvent.change(textarea, { target: { value: 'Teste de mensagem' } });

      // Mock para resposta do chat
      vi.mocked(supabase.functions.invoke).mockResolvedValue({
        data: { resposta: 'Resposta do tutor' },
        error: null
      });

      fireEvent.click(sendButton);

      await waitFor(() => {
        // Deve arquivar a sessão antiga
        expect(mockFromChain.update).toHaveBeenCalledWith({ status: 'archived' });
        // Deve criar nova sessão
        expect(mockFromChain.insert).toHaveBeenCalled();
      });
    });
  });

  describe('Envio de mensagens', () => {
    beforeEach(async () => {
      // Mock para carregamento inicial
      vi.mocked(supabase.functions.invoke).mockResolvedValue({
        data: { messages: [] },
        error: null
      });

      render(<ChatIA />);

      await waitFor(() => {
        expect(screen.queryByText('Carregando chat...')).not.toBeInTheDocument();
      });
    });

    it('deve enviar mensagem e receber resposta', async () => {
      const textarea = screen.getByPlaceholderText('Digite sua mensagem...');
      const sendButton = screen.getByRole('button', { name: /enviar/i });

      fireEvent.change(textarea, { target: { value: 'Como escrever uma boa introdução?' } });

      // Mock para resposta do chat
      vi.mocked(supabase.functions.invoke).mockResolvedValue({
        data: { 
          resposta: 'Para escrever uma boa introdução, você deve...',
          context_used: { short_term_memory: true }
        },
        error: null
      });

      fireEvent.click(sendButton);

      await waitFor(() => {
        expect(screen.getByText('Como escrever uma boa introdução?')).toBeInTheDocument();
        expect(screen.getByText('Para escrever uma boa introdução, você deve...')).toBeInTheDocument();
      });

      // Verificar se a mensagem foi enviada com os parâmetros corretos
      expect(supabase.functions.invoke).toHaveBeenCalledWith('aluno-chat', {
        body: expect.objectContaining({
          message: 'Como escrever uma boa introdução?',
          user_id: mockUser.id,
          session_id: expect.any(String),
          history: expect.any(Array)
        })
      });
    });

    it('deve detectar contexto da mensagem corretamente', async () => {
      const testCases = [
        { message: 'Como escrever uma redação?', expectedContext: 'redacao' },
        { message: 'Explique a competência 1', expectedContext: 'competencia' },
        { message: 'Preciso de repertório sobre educação', expectedContext: 'repertorio' },
        { message: 'Olá, como vai?', expectedContext: 'geral' }
      ];

      for (const testCase of testCases) {
        const textarea = screen.getByPlaceholderText('Digite sua mensagem...');
        const sendButton = screen.getByRole('button', { name: /enviar/i });

        fireEvent.change(textarea, { target: { value: testCase.message } });

        vi.mocked(supabase.functions.invoke).mockResolvedValue({
          data: { resposta: 'Resposta teste' },
          error: null
        });

        fireEvent.click(sendButton);

        await waitFor(() => {
          const contextBadge = screen.getByText(testCase.expectedContext === 'geral' ? 'Geral' : 
                                               testCase.expectedContext === 'redacao' ? 'Redação' :
                                               testCase.expectedContext === 'competencia' ? 'Competência' : 'Repertório');
          expect(contextBadge).toBeInTheDocument();
        });
      }
    });

    it('deve mostrar indicador de digitação durante processamento', async () => {
      const textarea = screen.getByPlaceholderText('Digite sua mensagem...');
      const sendButton = screen.getByRole('button', { name: /enviar/i });

      fireEvent.change(textarea, { target: { value: 'Teste' } });

      // Mock com delay para simular processamento
      vi.mocked(supabase.functions.invoke).mockImplementation(() => 
        new Promise(resolve => 
          setTimeout(() => resolve({ data: { resposta: 'Resposta' }, error: null }), 100)
        )
      );

      fireEvent.click(sendButton);

      // Deve mostrar indicador de digitação
      expect(screen.getByTestId('typing-indicator') || screen.getByText(/digitando/i)).toBeInTheDocument();

      await waitFor(() => {
        expect(screen.getByText('Resposta')).toBeInTheDocument();
      });
    });

    it('deve lidar com erros de envio', async () => {
      const textarea = screen.getByPlaceholderText('Digite sua mensagem...');
      const sendButton = screen.getByRole('button', { name: /enviar/i });

      fireEvent.change(textarea, { target: { value: 'Teste erro' } });

      // Mock com erro
      vi.mocked(supabase.functions.invoke).mockRejectedValue(new Error('Erro de rede'));

      fireEvent.click(sendButton);

      await waitFor(() => {
        expect(screen.getByText('Erro ao processar mensagem. Tente novamente.')).toBeInTheDocument();
      });
    });
  });

  describe('Ações especiais', () => {
    beforeEach(async () => {
      vi.mocked(supabase.functions.invoke).mockResolvedValue({
        data: { messages: [] },
        error: null
      });

      render(<ChatIA />);

      await waitFor(() => {
        expect(screen.queryByText('Carregando chat...')).not.toBeInTheDocument();
      });
    });

    it('deve processar ação de redirecionamento para página de redação', async () => {
      const textarea = screen.getByPlaceholderText('Digite sua mensagem...');
      const sendButton = screen.getByRole('button', { name: /enviar/i });

      fireEvent.change(textarea, { target: { value: 'Aqui está minha redação...' } });

      // Mock com ação especial
      vi.mocked(supabase.functions.invoke).mockResolvedValue({
        data: { 
          resposta: 'Redação detectada!',
          special_actions: [{
            type: 'redirect_to_essay_page',
            label: '📝 Correção Completa',
            description: 'Enviar para correção detalhada',
            data: { essay_text: 'Aqui está minha redação...' }
          }]
        },
        error: null
      });

      fireEvent.click(sendButton);

      await waitFor(() => {
        const actionButton = screen.getByText('📝 Correção Completa');
        expect(actionButton).toBeInTheDocument();
        
        fireEvent.click(actionButton);
        
        expect(localStorageMock.setItem).toHaveBeenCalledWith('temp_essay_text', 'Aqui está minha redação...');
        expect(window.location.href).toBe('/aluno/redacao');
      });
    });

    it('deve processar análise rápida', async () => {
      const textarea = screen.getByPlaceholderText('Digite sua mensagem...');
      const sendButton = screen.getByRole('button', { name: /enviar/i });

      fireEvent.change(textarea, { target: { value: 'Texto para análise rápida' } });

      // Mock com ação especial
      vi.mocked(supabase.functions.invoke).mockResolvedValue({
        data: { 
          resposta: 'Redação detectada!',
          special_actions: [{
            type: 'quick_analysis',
            label: '⚡ Análise Rápida',
            description: 'Receber feedback imediato',
            data: { essay_text: 'Texto para análise rápida' }
          }]
        },
        error: null
      });

      fireEvent.click(sendButton);

      await waitFor(() => {
        const actionButton = screen.getByText('⚡ Análise Rápida');
        expect(actionButton).toBeInTheDocument();
      });

      // Mock para análise rápida
      vi.mocked(supabase.functions.invoke).mockResolvedValue({
        data: { resposta: 'Análise: Seu texto tem boa estrutura...' },
        error: null
      });

      const actionButton = screen.getByText('⚡ Análise Rápida');
      fireEvent.click(actionButton);

      await waitFor(() => {
        expect(screen.getByText('Análise: Seu texto tem boa estrutura...')).toBeInTheDocument();
      });
    });
  });

  describe('Interface do usuário', () => {
    beforeEach(async () => {
      vi.mocked(supabase.functions.invoke).mockResolvedValue({
        data: { messages: [] },
        error: null
      });

      render(<ChatIA />);

      await waitFor(() => {
        expect(screen.queryByText('Carregando chat...')).not.toBeInTheDocument();
      });
    });

    it('deve ajustar altura do textarea automaticamente', () => {
      const textarea = screen.getByPlaceholderText('Digite sua mensagem...') as HTMLTextAreaElement;
      
      // Simular texto longo
      const longText = 'Esta é uma mensagem muito longa que deve fazer o textarea expandir automaticamente para acomodar todo o conteúdo sem precisar de scroll horizontal.';
      
      fireEvent.change(textarea, { target: { value: longText } });
      
      // Verificar se o textarea tem altura mínima
      expect(textarea.style.height).toBeTruthy();
    });

    it('deve enviar mensagem com Enter (sem Shift)', () => {
      const textarea = screen.getByPlaceholderText('Digite sua mensagem...');
      
      fireEvent.change(textarea, { target: { value: 'Teste Enter' } });
      
      vi.mocked(supabase.functions.invoke).mockResolvedValue({
        data: { resposta: 'Resposta teste' },
        error: null
      });
      
      fireEvent.keyPress(textarea, { key: 'Enter', shiftKey: false });
      
      expect(supabase.functions.invoke).toHaveBeenCalled();
    });

    it('não deve enviar mensagem com Shift+Enter', () => {
      const textarea = screen.getByPlaceholderText('Digite sua mensagem...');
      
      fireEvent.change(textarea, { target: { value: 'Teste Shift+Enter' } });
      fireEvent.keyPress(textarea, { key: 'Enter', shiftKey: true });
      
      // Não deve chamar a função de envio
      expect(supabase.functions.invoke).not.toHaveBeenCalledWith('aluno-chat', expect.any(Object));
    });

    it('deve desabilitar botão de envio quando não há texto', () => {
      const sendButton = screen.getByRole('button', { name: /enviar/i });
      expect(sendButton).toBeDisabled();
      
      const textarea = screen.getByPlaceholderText('Digite sua mensagem...');
      fireEvent.change(textarea, { target: { value: 'Texto' } });
      
      expect(sendButton).not.toBeDisabled();
    });
  });
});
