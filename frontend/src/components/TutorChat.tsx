// Componente: TutorChat (Evoluído)
// Parte do Sprint 3: Frontend Evoluído
// Requisitos: 6.1, 6.2, 6.3, 6.4, 6.5

import React, { useState, useEffect, useRef } from 'react';
import { Send, Bot, User, FileText, CheckCircle, Clock, AlertCircle, Lightbulb, Zap } from 'lucide-react';
import { supabase } from '../services/api';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  actions_taken?: Array<{
    type: string;
    description: string;
    data: any;
    success: boolean;
  }>;
  context_used?: {
    short_term_memory: boolean;
    long_term_search: boolean;
    essay_history: boolean;
    study_plan: boolean;
    rag_search: boolean;
  };
  suggested_actions?: string[];
}

interface EssayDetection {
  isEssay: boolean;
  wordCount: number;
  hasStructure: boolean;
  confidence: number;
}

const TutorChat: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sessionId] = useState(() => Math.random().toString(36).substr(2, 9));
  const [essayDetection, setEssayDetection] = useState<EssayDetection | null>(null);
  const [showEssayConfirmation, setShowEssayConfirmation] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll para a última mensagem
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Detectar redação em tempo real
  useEffect(() => {
    if (inputText.length > 100) {
      const detection = detectEssay(inputText);
      setEssayDetection(detection);
      
      if (detection.isEssay && detection.confidence > 0.7 && !showEssayConfirmation) {
        setShowEssayConfirmation(true);
      }
    } else {
      setEssayDetection(null);
      setShowEssayConfirmation(false);
    }
  }, [inputText]);

  // Função para detectar redação
  const detectEssay = (text: string): EssayDetection => {
    const wordCount = text.trim().split(/\s+/).length;
    const hasEssayStructure = /\b(introdução|desenvolvimento|conclusão|tema|problema|sociedade|proposta|intervenção)\b/i.test(text);
    const hasEssayLength = wordCount > 200;
    const hasParagraphs = text.split('\n\n').length >= 3;
    
    let confidence = 0;
    if (hasEssayLength) confidence += 0.4;
    if (hasEssayStructure) confidence += 0.4;
    if (hasParagraphs) confidence += 0.2;
    
    return {
      isEssay: hasEssayLength && (hasEssayStructure || hasParagraphs),
      wordCount,
      hasStructure: hasEssayStructure,
      confidence
    };
  };

  // Enviar mensagem
  const sendMessage = async (isEssaySubmission = false) => {
    if (!inputText.trim() || isLoading) return;

    const userMessage: Message = {
      id: Math.random().toString(36).substr(2, 9),
      role: 'user',
      content: inputText,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputText('');
    setShowEssayConfirmation(false);
    setEssayDetection(null);
    setIsLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke('aluno-chat', {
        body: {
          message: inputText,
          session_id: sessionId,
          user_id: 'current-user', // TODO: Pegar do contexto de autenticação
          history: messages.slice(-10).map(m => ({
            role: m.role,
            content: m.content
          })),
          is_essay_submission: isEssaySubmission
        }
      });

      if (error) throw error;

      const assistantMessage: Message = {
        id: Math.random().toString(36).substr(2, 9),
        role: 'assistant',
        content: data.resposta,
        timestamp: new Date(),
        actions_taken: data.actions_taken,
        context_used: data.context_used,
        suggested_actions: data.suggested_actions
      };

      setMessages(prev => [...prev, assistantMessage]);

    } catch (error) {
      console.error('Erro ao enviar mensagem:', error);
      
      const errorMessage: Message = {
        id: Math.random().toString(36).substr(2, 9),
        role: 'assistant',
        content: 'Desculpe, ocorreu um erro ao processar sua mensagem. Tente novamente.',
        timestamp: new Date()
      };

      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  // Executar ação sugerida
  const executeAction = async (action: string) => {
    // Implementar execução de ações específicas
    console.log('Executando ação:', action);
  };

  // Auto-resize do textarea
  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInputText(e.target.value);
    
    // Auto-resize
    const textarea = e.target;
    textarea.style.height = 'auto';
    textarea.style.height = Math.min(textarea.scrollHeight, 200) + 'px';
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="flex flex-col h-full max-w-4xl mx-auto">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 p-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
            <Bot className="w-6 h-6 text-blue-600" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Tutor Virtual</h2>
            <p className="text-sm text-gray-600">
              Seu assistente inteligente para redação ENEM
            </p>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
          <div className="text-center py-8">
            <Bot className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Olá! Sou seu Tutor Virtual
            </h3>
            <p className="text-gray-600 max-w-md mx-auto">
              Estou aqui para ajudar com suas redações, tirar dúvidas sobre o ENEM e 
              sugerir atividades personalizadas. Como posso ajudar hoje?
            </p>
          </div>
        )}

        {messages.map((message) => (
          <MessageBubble
            key={message.id}
            message={message}
            onExecuteAction={executeAction}
          />
        ))}

        {isLoading && (
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
              <Bot className="w-5 h-5 text-blue-600" />
            </div>
            <div className="bg-gray-100 rounded-lg px-4 py-2">
              <div className="flex items-center gap-2">
                <div className="flex space-x-1">
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                </div>
                <span className="text-sm text-gray-600">Pensando...</span>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Essay Detection Alert */}
      {showEssayConfirmation && essayDetection && (
        <div className="mx-4 mb-4 bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <FileText className="w-5 h-5 text-blue-600 mt-0.5" />
            <div className="flex-1">
              <h4 className="text-sm font-medium text-blue-900 mb-1">
                Redação Detectada!
              </h4>
              <p className="text-sm text-blue-800 mb-3">
                Identifiquei que você escreveu uma redação ({essayDetection.wordCount} palavras).
                Gostaria de enviá-la para correção automática?
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => sendMessage(true)}
                  className="px-3 py-1 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700"
                >
                  Sim, corrigir redação
                </button>
                <button
                  onClick={() => setShowEssayConfirmation(false)}
                  className="px-3 py-1 bg-gray-200 text-gray-700 text-sm rounded-md hover:bg-gray-300"
                >
                  Não, apenas conversar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Input Area */}
      <div className="bg-white border-t border-gray-200 p-4">
        {/* Essay Detection Indicator */}
        {essayDetection && !showEssayConfirmation && (
          <div className="mb-3 flex items-center gap-2 text-sm text-gray-600">
            <FileText className="w-4 h-4" />
            <span>
              {essayDetection.wordCount} palavras
              {essayDetection.isEssay && (
                <span className="ml-2 text-blue-600">• Redação detectada</span>
              )}
            </span>
          </div>
        )}

        <div className="flex gap-3">
          <div className="flex-1">
            <textarea
              ref={textareaRef}
              value={inputText}
              onChange={handleTextareaChange}
              onKeyPress={handleKeyPress}
              placeholder="Digite sua mensagem ou cole sua redação aqui..."
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              style={{ minHeight: '52px', maxHeight: '200px' }}
              disabled={isLoading}
            />
          </div>
          <button
            onClick={() => sendMessage()}
            disabled={!inputText.trim() || isLoading}
            className="px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};

// Componente MessageBubble
interface MessageBubbleProps {
  message: Message;
  onExecuteAction: (action: string) => void;
}

const MessageBubble: React.FC<MessageBubbleProps> = ({ message, onExecuteAction }) => {
  const isUser = message.role === 'user';

  return (
    <div className={`flex gap-3 ${isUser ? 'flex-row-reverse' : ''}`}>
      {/* Avatar */}
      <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
        isUser ? 'bg-gray-200' : 'bg-blue-100'
      }`}>
        {isUser ? (
          <User className="w-5 h-5 text-gray-600" />
        ) : (
          <Bot className="w-5 h-5 text-blue-600" />
        )}
      </div>

      {/* Message Content */}
      <div className={`flex-1 max-w-3xl ${isUser ? 'text-right' : ''}`}>
        <div className={`inline-block px-4 py-3 rounded-lg ${
          isUser 
            ? 'bg-blue-600 text-white' 
            : 'bg-gray-100 text-gray-900'
        }`}>
          <div className="whitespace-pre-wrap">{message.content}</div>
        </div>

        {/* Context Indicators */}
        {!isUser && message.context_used && (
          <div className="mt-2 flex flex-wrap gap-1">
            {message.context_used.short_term_memory && (
              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
                <Clock className="w-3 h-3 mr-1" />
                Memória Recente
              </span>
            )}
            {message.context_used.long_term_search && (
              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-purple-100 text-purple-800">
                <FileText className="w-3 h-3 mr-1" />
                Histórico
              </span>
            )}
            {message.context_used.essay_history && (
              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
                <FileText className="w-3 h-3 mr-1" />
                Redações
              </span>
            )}
            {message.context_used.rag_search && (
              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-orange-100 text-orange-800">
                <Lightbulb className="w-3 h-3 mr-1" />
                Base de Conhecimento
              </span>
            )}
          </div>
        )}

        {/* Actions Taken */}
        {!isUser && message.actions_taken && message.actions_taken.length > 0 && (
          <div className="mt-3 space-y-2">
            <p className="text-sm font-medium text-gray-700">Ações executadas:</p>
            {message.actions_taken.map((action, index) => (
              <div
                key={index}
                className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm ${
                  action.success 
                    ? 'bg-green-50 text-green-800 border border-green-200' 
                    : 'bg-red-50 text-red-800 border border-red-200'
                }`}
              >
                {action.success ? (
                  <CheckCircle className="w-4 h-4" />
                ) : (
                  <AlertCircle className="w-4 h-4" />
                )}
                <span>{action.description}</span>
              </div>
            ))}
          </div>
        )}

        {/* Suggested Actions */}
        {!isUser && message.suggested_actions && message.suggested_actions.length > 0 && (
          <div className="mt-3">
            <p className="text-sm font-medium text-gray-700 mb-2">Sugestões:</p>
            <div className="flex flex-wrap gap-2">
              {message.suggested_actions.map((action, index) => (
                <button
                  key={index}
                  onClick={() => onExecuteAction(action)}
                  className="inline-flex items-center gap-1 px-3 py-1 bg-blue-50 text-blue-700 text-sm rounded-md hover:bg-blue-100 border border-blue-200"
                >
                  <Zap className="w-3 h-3" />
                  {action}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Timestamp */}
        <div className={`mt-1 text-xs text-gray-500 ${isUser ? 'text-right' : ''}`}>
          {message.timestamp.toLocaleTimeString('pt-BR', { 
            hour: '2-digit', 
            minute: '2-digit' 
          })}
        </div>
      </div>
    </div>
  );
};

export default TutorChat;
