import React, { useState, useRef, useEffect } from 'react';
import { Button } from '../../ui/button';
import { Textarea } from '../../ui/textarea';
import { Badge } from '../../ui/badge';
import { Avatar, AvatarFallback } from '../../ui/avatar';
import { ScrollArea } from '../../ui/scroll-area';
import { Separator } from '../../ui/separator';
import { Alert, AlertDescription } from '../../ui/alert';
import { 
  Send, 
  Bot, 
  User, 
  Loader2,
  Sparkles,
  AlertCircle,
  FileText,
  Zap
} from 'lucide-react';
import { useApp } from '../../../contexts/AppContext';
import { supabase } from '../../../services/api';

// Função para gerenciar sessões de chat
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

interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  message: string;
  timestamp: string;
  context?: 'geral' | 'redacao' | 'competencia' | 'repertorio';
  special_actions?: Array<{
    type: string;
    label: string;
    description: string;
    data: any;
  }>;
  actions_taken?: Array<{
    type: string;
    label: string;
    description: string;
    data: any;
  }>;
}

const contextColors = {
  'geral': 'bg-gray-100 text-gray-700',
  'redacao': 'bg-blue-100 text-blue-700',
  'competencia': 'bg-purple-100 text-purple-700',
  'repertorio': 'bg-green-100 text-green-700'
};

const contextLabels = {
  'geral': 'Geral',
  'redacao': 'Redação',
  'competencia': 'Competência',
  'repertorio': 'Repertório'
};

export function ChatIA() {
  const { user } = useApp();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (user) {
      loadChatHistory();
    }
  }, [user]);

  const loadChatHistory = async () => {
    try {
      setIsLoading(true);
      
      if (!user?.id) {
        console.log('Usuário não encontrado ou sem ID:', user);
        setIsLoading(false);
        return;
      }

      console.log('=== DEBUG CARREGAMENTO HISTÓRICO ===');
      console.log('User completo:', user);
      console.log('User ID:', user.id);
      console.log('Tipo do User ID:', typeof user.id);
      console.log('User ID JSON:', JSON.stringify(user.id));

      // Tentar buscar mensagens usando aluno-chat com load_history_only
      try {
        const { data, error } = await supabase.functions.invoke('aluno-chat', {
          body: { 
            user_id: user.id,
            load_history_only: true
          }
        });

        console.log('Resposta da função aluno-chat (histórico):', { data, error });

        if (error) {
          console.error('Erro na função aluno-chat (histórico):', error);
          throw error;
        }

        if (data?.messages && data.messages.length > 0) {
          // Formatar mensagens recebidas
          const formattedMessages: ChatMessage[] = data.messages.map((msg: any) => ({
            id: msg.id || `msg-${Date.now()}-${Math.random()}`,
            sender: msg.role === 'user' ? 'user' : 'ai',
            message: msg.content || msg.message || '',
            timestamp: new Date(msg.created_at || Date.now()).toLocaleString('pt-BR'),
            context: 'geral'
          }));
          
          console.log('Mensagens formatadas:', formattedMessages);
          console.log('Informações da sessão:', data.session_info);
          
          setMessages(formattedMessages);
          
          // Log das informações de sessão para debug
          if (data.session_info) {
            console.log(`Sessão ativa: ${data.session_info.session_id}`);
            console.log(`Título: ${data.session_info.title}`);
            console.log(`Contador de mensagens: ${data.session_info.message_count}`);
          }
          
          return;
        } else {
          console.log('Nenhuma mensagem encontrada. Data completa:', data);
          console.log('Informações da sessão:', data?.session_info);
        }
      } catch (functionError) {
        console.error('Erro ao chamar função aluno-chat (histórico):', functionError);
        // Continuar para mostrar mensagem de boas-vindas
      }

      // Se não há mensagens ou houve erro, mostrar mensagem de boas-vindas
      const welcomeMessage: ChatMessage = {
        id: 'welcome',
        sender: 'ai',
        message: `Olá! Sou seu tutor de redação ENEM. 🎯\n\nPosso te ajudar com:\n• Estrutura e técnicas de redação\n• Competências do ENEM\n• Repertório sociocultural\n• Análise de temas atuais\n\nComo posso te ajudar hoje?`,
        timestamp: new Date().toLocaleString('pt-BR'),
        context: 'geral'
      };
      setMessages([welcomeMessage]);

    } catch (err) {
      console.error('Erro geral ao carregar histórico:', err);
      
      // Sempre mostrar mensagem de boas-vindas em caso de erro
      const welcomeMessage: ChatMessage = {
        id: 'welcome',
        sender: 'ai',
        message: `Olá! Sou seu tutor de redação ENEM. 🎯\n\nPosso te ajudar com:\n• Estrutura e técnicas de redação\n• Competências do ENEM\n• Repertório sociocultural\n• Análise de temas atuais\n\nComo posso te ajudar hoje?`,
        timestamp: new Date().toLocaleString('pt-BR'),
        context: 'geral'
      };
      setMessages([welcomeMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const detectContext = (message: string): ChatMessage['context'] => {
    const lowerMessage = message.toLowerCase();
    
    if (lowerMessage.includes('redação') || lowerMessage.includes('texto') || lowerMessage.includes('escrever')) {
      return 'redacao';
    }
    if (lowerMessage.includes('competência') || lowerMessage.includes('c1') || lowerMessage.includes('c2') || 
        lowerMessage.includes('c3') || lowerMessage.includes('c4') || lowerMessage.includes('c5')) {
      return 'competencia';
    }
    if (lowerMessage.includes('repertório') || lowerMessage.includes('referência') || lowerMessage.includes('dados') ||
        lowerMessage.includes('estatística') || lowerMessage.includes('filósofo') || lowerMessage.includes('história')) {
      return 'repertorio';
    }
    return 'geral';
  };

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || !user) return;

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      message: inputMessage,
      timestamp: new Date().toLocaleString('pt-BR'),
      context: detectContext(inputMessage)
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setIsTyping(true);
    setError(null);

    try {
      // Implementar gestão de sessões corretamente
      let sessionId = await getOrCreateChatSession(user.id);

      // Usar a função aluno-chat principal
      const { data, error } = await supabase.functions.invoke('aluno-chat', {
        body: {
          message: inputMessage,
          user_id: user.id,
          session_id: sessionId,
          history: messages.slice(-5).map(m => ({
            role: m.sender === 'user' ? 'user' : 'assistant',
            content: m.message
          }))
        }
      });

      if (error) throw error;

      const aiResponse: ChatMessage = {
        id: `ai-${Date.now()}`,
        sender: 'ai',
        message: data.resposta || data.response || 'Desculpe, não consegui processar sua mensagem. Tente novamente.',
        timestamp: new Date().toLocaleString('pt-BR'),
        context: userMessage.context,
        special_actions: data.special_actions || [],
        actions_taken: data.actions_taken || []
      };

      setMessages(prev => [...prev, aiResponse]);

      // Log das informações adicionais para debug
      if (data.intention_detected) {
        console.log('Intenção detectada:', data.intention_detected);
      }
      if (data.suggested_actions) {
        console.log('Ações sugeridas:', data.suggested_actions);
      }
      if (data.context_used) {
        console.log('Contexto usado:', data.context_used);
      }
      if (data.special_actions) {
        console.log('Ações especiais:', data.special_actions);
      }
      
    } catch (err) {
      console.error('Erro na comunicação com IA:', err);
      setError('Erro ao processar mensagem. Tente novamente.');
    } finally {
      setIsTyping(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // Auto-resize textarea
  const adjustTextareaHeight = () => {
    if (textareaRef.current) {
      // Reset height to get accurate scrollHeight
      textareaRef.current.style.height = '40px'; // min height
      
      // Calculate new height based on content
      const scrollHeight = textareaRef.current.scrollHeight;
      const newHeight = Math.max(40, Math.min(scrollHeight, 120));
      
      textareaRef.current.style.height = `${newHeight}px`;
    }
  };

  // Trigger resize on input change
  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInputMessage(e.target.value);
    // Small delay to ensure DOM is updated
    setTimeout(adjustTextareaHeight, 0);
  };

  useEffect(() => {
    adjustTextareaHeight();
  }, [inputMessage]);

  const handleSpecialAction = (action: any) => {
    console.log('Executando ação especial:', action);
    
    if (action.type === 'redirect_to_essay_page') {
      // Salvar a redação no localStorage para usar na página de redação
      if (action.data?.essay_text) {
        localStorage.setItem('temp_essay_text', action.data.essay_text);
        localStorage.setItem('temp_essay_timestamp', Date.now().toString());
      }
      
      // Redirecionar para a página correta de enviar redação
      window.location.href = '/aluno/redacao';
    } else if (action.type === 'quick_analysis') {
      // Solicitar análise rápida
      handleQuickAnalysis(action.data?.essay_text);
    }
  };

  const handleQuickAnalysis = async (essayText: string) => {
    if (!essayText || !user) return;

    setIsTyping(true);
    setError(null);

    try {
      const { data, error } = await supabase.functions.invoke('aluno-chat', {
        body: {
          message: essayText,
          user_id: user.id,
          session_id: user.id,
          analysis_type: 'quick_analysis'
        }
      });

      if (error) throw error;

      const aiResponse: ChatMessage = {
        id: `ai-${Date.now()}`,
        sender: 'ai',
        message: data.resposta || 'Análise concluída.',
        timestamp: new Date().toLocaleString('pt-BR'),
        context: 'redacao'
      };

      setMessages(prev => [...prev, aiResponse]);

    } catch (err) {
      console.error('Erro na análise rápida:', err);
      setError('Erro ao processar análise. Tente novamente.');
    } finally {
      setIsTyping(false);
    }
  };

  const MessageBubble = ({ message }: { message: ChatMessage }) => {
    const isUser = message.sender === 'user';
    
    return (
      <div className={`flex gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
        <Avatar className="w-8 h-8 shrink-0">
          <AvatarFallback className={isUser ? 'bg-primary text-primary-foreground' : 'bg-muted'}>
            {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
          </AvatarFallback>
        </Avatar>
        
        <div className={`max-w-[75%] space-y-3`}>
          <div className={`rounded-2xl px-4 py-3 ${
            isUser 
              ? 'bg-primary text-primary-foreground' 
              : 'bg-muted text-muted-foreground'
          }`}>
            <p className="whitespace-pre-wrap text-sm leading-relaxed">{message.message}</p>
          </div>
          
          {/* Botões de Ação Especial */}
          {!isUser && message.special_actions && message.special_actions.length > 0 && (
            <div className="space-y-2">
              {message.special_actions.map((action, index) => (
                <Button
                  key={index}
                  onClick={() => handleSpecialAction(action)}
                  className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-medium py-3 px-4 rounded-xl shadow-lg hover:shadow-xl transition-all duration-200"
                  size="sm"
                >
                  <span className="text-sm">{action.label}</span>
                </Button>
              ))}
            </div>
          )}
          
          {/* Indicadores de Ações Executadas */}
          {!isUser && message.actions_taken && message.actions_taken.length > 0 && (
            <div className="space-y-1">
              {message.actions_taken.map((action, index) => (
                <div key={index} className="flex items-center gap-2 text-xs text-green-600 bg-green-50 px-2 py-1 rounded-md">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span>{action.description}</span>
                </div>
              ))}
            </div>
          )}
          
          <div className={`flex items-center gap-2 text-xs text-muted-foreground/70 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
            <span>{message.timestamp}</span>
            {message.context && (
              <Badge 
                variant="secondary" 
                className={`text-xs ${contextColors[message.context]}`}
              >
                {contextLabels[message.context]}
              </Badge>
            )}
          </div>
        </div>
      </div>
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2" />
          <p className="text-sm text-muted-foreground">Carregando chat...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="chat-container">
      <div className="chat-main">
        <div className="chat-header">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-br from-primary to-purple-600 rounded-full flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <div>
              <h2 className="font-semibold text-foreground">Tutor IA ENEM</h2>
              <p className="text-sm text-muted-foreground">
                Online • Especialista em redação
              </p>
            </div>
          </div>
        </div>

        <Separator />

        {error && (
          <Alert className="m-4 bg-red-50 border-red-200 dark:bg-red-950 dark:border-red-800">
            <AlertCircle className="w-4 h-4 text-red-600" />
            <AlertDescription className="text-red-800 dark:text-red-200">
              {error}
            </AlertDescription>
          </Alert>
        )}

        <ScrollArea className="chat-messages">
          <div className="space-y-6 p-4">
            {messages.map((message) => (
              <MessageBubble key={message.id} message={message} />
            ))}
            
            {isTyping && (
              <div className="flex gap-3">
                <Avatar className="w-8 h-8 shrink-0">
                  <AvatarFallback className="bg-muted">
                    <Bot className="w-4 h-4" />
                  </AvatarFallback>
                </Avatar>
                <div className="bg-muted rounded-2xl px-4 py-3">
                  <div className="flex gap-1">
                    <div className="w-2 h-2 bg-muted-foreground/60 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-muted-foreground/60 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                    <div className="w-2 h-2 bg-muted-foreground/60 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        </ScrollArea>

        <Separator />

        <div className="chat-input">
          <div className="flex gap-3 items-end">
            <div className="flex-1 min-w-0">
              <Textarea
                ref={textareaRef}
                value={inputMessage}
                onChange={handleInputChange}
                onKeyPress={handleKeyPress}
                placeholder="Digite sua mensagem..."
                className="border-0 shadow-none bg-muted/50 focus:bg-background resize-none overflow-hidden"
                disabled={isTyping}
                rows={1}
                style={{ 
                  height: '40px',
                  minHeight: '40px',
                  maxHeight: '120px',
                  width: '100%',
                  maxWidth: '100%',
                  wordWrap: 'break-word',
                  wordBreak: 'break-word',
                  whiteSpace: 'pre-wrap',
                  lineHeight: '1.5',
                  boxSizing: 'border-box'
                }}
              />
            </div>
            <Button 
              onClick={handleSendMessage}
              disabled={!inputMessage.trim() || isTyping}
              size="icon"
              className="h-10 w-10"
            >
              {isTyping ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </Button>
          </div>
          
          <p className="text-xs text-muted-foreground/70 text-center mt-2">
            A IA pode cometer erros. Sempre verifique informações importantes.
          </p>
        </div>
      </div>
    </div>
  );
}
