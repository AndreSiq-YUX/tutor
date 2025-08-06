import { useState, useRef, useEffect } from 'react';
import { Button } from '../../ui/button';
import { Input } from '../../ui/input';
import { Badge } from '../../ui/badge';
import { Avatar, AvatarFallback } from '../../ui/avatar';
import { ScrollArea } from '../../ui/scroll-area';
import { Separator } from '../../ui/separator';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '../../ui/collapsible';
import { mockChatMessages, mockSugestoesPerguntasChat, ChatMessage } from '../../../data/mockData';
import { 
  Send, 
  Bot, 
  User, 
  Lightbulb, 
  ChevronDown, 
  ChevronUp,
  Target,
  BarChart3,
  MessageCircle,
  Loader2,
  Sparkles,
  PanelRight,
  PanelRightClose
} from 'lucide-react';
import { useApp } from '../../../contexts/AppContext';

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
  const [messages, setMessages] = useState<ChatMessage[]>(mockChatMessages);
  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(true);
  const [expandedCategory, setExpandedCategory] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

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

  const generateAIResponse = (userMessage: string, context: ChatMessage['context']): string => {
    const responses = {
      geral: [
        'Estou aqui para te ajudar! Sobre qual aspecto da redação do ENEM você gostaria de conversar?',
        'Posso te auxiliar com qualquer dúvida sobre redação, competências ou estudos. O que você precisa?'
      ],
      redacao: [
        'Sobre redação, posso te ajudar com estrutura, desenvolvimento de ideias, introdução e conclusão. Qual é sua dúvida específica?',
        'Vamos trabalhar sua redação! Você precisa de ajuda com algum tema específico ou estrutura textual?'
      ],
      competencia: [
        'As competências do ENEM são fundamentais! Cada uma avalia aspectos específicos da sua redação. Qual competência você gostaria de melhorar?',
        'Ótima pergunta sobre competências! Posso detalhar estratégias específicas para cada uma. Qual é seu foco?'
      ],
      repertorio: [
        'Repertório sociocultural é essencial para uma boa argumentação! Posso sugerir referências por área temática. Que tipo de repertório você procura?',
        'Excelente! Um bom repertório fortalece muito sua argumentação. Sobre qual tema você precisa de referências?'
      ]
    };

    const contextResponses = responses[context] || responses.geral;
    return contextResponses[Math.floor(Math.random() * contextResponses.length)];
  };

  const handleSendMessage = async () => {
    if (!inputMessage.trim()) return;

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      message: inputMessage,
      timestamp: new Date().toLocaleString('pt-BR'),
      context: detectContext(inputMessage)
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setShowSuggestions(false);
    setIsTyping(true);

    // Simular delay da IA
    setTimeout(() => {
      const aiResponse: ChatMessage = {
        id: `ai-${Date.now()}`,
        sender: 'ai',
        message: generateAIResponse(inputMessage, userMessage.context),
        timestamp: new Date().toLocaleString('pt-BR'),
        context: userMessage.context
      };

      setMessages(prev => [...prev, aiResponse]);
      setIsTyping(false);
    }, 1500 + Math.random() * 1000);
  };

  const handleSuggestionClick = (pergunta: string) => {
    setInputMessage(pergunta);
    inputRef.current?.focus();
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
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
        
        <div className={`max-w-[75%] space-y-2`}>
          <div className={`rounded-2xl px-4 py-3 ${
            isUser 
              ? 'bg-primary text-primary-foreground' 
              : 'bg-muted text-muted-foreground'
          }`}>
            <p className="whitespace-pre-wrap text-sm leading-relaxed">{message.message}</p>
          </div>
          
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

  return (
    <div className="chat-container">
      {/* Chat Principal */}
      <div className="chat-main">
        {/* Header do Chat */}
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
          
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="flex items-center gap-2 text-muted-foreground hover:text-foreground"
          >
            {sidebarOpen ? (
              <>
                <PanelRightClose className="w-4 h-4" />
                <span className="hidden sm:inline">Fechar painel</span>
              </>
            ) : (
              <>
                <PanelRight className="w-4 h-4" />
                <span className="hidden sm:inline">Abrir painel</span>
              </>
            )}
          </Button>
        </div>

        <Separator />

        {/* Área de Mensagens */}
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

        {/* Input de Mensagem */}
        <div className="chat-input">
          <div className="flex gap-3 items-end">
            <div className="flex-1">
              <Input
                ref={inputRef}
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Digite sua mensagem..."
                className="border-0 shadow-none bg-muted/50 focus:bg-background min-h-[2.5rem] resize-none"
                disabled={isTyping}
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

      {/* Sidebar Direita */}
      <div className={`chat-sidebar ${sidebarOpen ? 'chat-sidebar-open' : 'chat-sidebar-closed'}`}>
        <div className="p-4 space-y-6">
          {/* Sugestões */}
          {showSuggestions && (
            <div className="space-y-3">
              <h3 className="font-semibold text-sm flex items-center gap-2">
                <Lightbulb className="w-4 h-4 text-primary" />
                Sugestões
              </h3>
              
              <div className="space-y-2">
                {mockSugestoesPerguntasChat.map((categoria, index) => (
                  <Collapsible
                    key={index}
                    open={expandedCategory === categoria.categoria}
                    onOpenChange={(open) => setExpandedCategory(open ? categoria.categoria : null)}
                  >
                    <CollapsibleTrigger asChild>
                      <Button variant="ghost" className="w-full justify-between p-2 h-auto text-left">
                        <span className="text-sm font-medium">{categoria.categoria}</span>
                        {expandedCategory === categoria.categoria ? 
                          <ChevronUp className="w-4 h-4" /> : 
                          <ChevronDown className="w-4 h-4" />
                        }
                      </Button>
                    </CollapsibleTrigger>
                    <CollapsibleContent className="space-y-1 mt-1">
                      {categoria.perguntas.slice(0, 3).map((pergunta, pIndex) => (
                        <Button
                          key={pIndex}
                          variant="ghost"
                          className="w-full justify-start text-xs h-auto p-2 text-left whitespace-normal"
                          onClick={() => handleSuggestionClick(pergunta)}
                        >
                          {pergunta}
                        </Button>
                      ))}
                    </CollapsibleContent>
                  </Collapsible>
                ))}
              </div>
            </div>
          )}

          <Separator />

          {/* Estatísticas */}
          <div className="space-y-3">
            <h3 className="font-semibold text-sm">Estatísticas</h3>
            
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MessageCircle className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm">Mensagens hoje</span>
                </div>
                <span className="font-medium text-sm">12</span>
              </div>
              
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Target className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm">Dúvidas resolvidas</span>
                </div>
                <span className="font-medium text-sm">8</span>
              </div>
              
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm">Satisfação</span>
                </div>
                <span className="font-medium text-sm">4.8⭐</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}