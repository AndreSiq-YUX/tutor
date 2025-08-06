# 🎨 Especificação Técnica: Evolução do Frontend

**Versão:** 1.0  
**Data:** 16/07/2025  
**Prioridade:** Alta  
**Fase:** Pós-MVP (Q3 2025)

## 📋 Visão Geral

Esta especificação detalha as evoluções necessárias no frontend para suportar o **Tutor Virtual Avançado** e o **Sistema de Gestão RAG**, mantendo a experiência do usuário fluida e intuitiva.

## 🎯 Objetivos

| Objetivo | Métrica de Sucesso |
|----------|-------------------|
| UX aprimorada | Tempo de resposta <2s em 95% das interações |
| Engajamento | +50% tempo médio na plataforma |
| Usabilidade | <3 cliques para ações principais |
| Responsividade | 100% funcional em mobile |

## 🏗️ Arquitetura Frontend

### Estrutura de Componentes

```
frontend/src/
├── components/
│   ├── chat/
│   │   ├── TutorChat.tsx          # Chat principal evoluído
│   │   ├── MessageBubble.tsx      # Mensagem com contexto
│   │   ├── ActionButtons.tsx      # Ações sugeridas
│   │   ├── ContextIndicator.tsx   # Indicador de contexto usado
│   │   └── EssayDetector.tsx      # Detector de redação
│   ├── admin/
│   │   ├── rag/
│   │   │   ├── RAGManagement.tsx  # Página principal
│   │   │   ├── UploadSection.tsx  # Upload de documentos
│   │   │   ├── DocumentsTable.tsx # Tabela de documentos
│   │   │   └── Analytics.tsx      # Dashboard de métricas
│   │   └── dashboard/
│   │       └── TutorMetrics.tsx   # Métricas do Tutor Virtual
│   ├── student/
│   │   ├── StudyPlan.tsx          # Plano de estudos evoluído
│   │   ├── ProgressTracker.tsx    # Acompanhamento em tempo real
│   │   └── EssaySubmission.tsx    # Submissão aprimorada
│   └── shared/
│       ├── LoadingStates.tsx      # Estados de carregamento
│       ├── ErrorBoundary.tsx      # Tratamento de erros
│       └── RealTimeUpdates.tsx    # Updates via Supabase Realtime
```

## 🤖 Componentes do Chat Evoluído

### 1. TutorChat.tsx (Evolução)

**Arquivo:** `frontend/src/components/chat/TutorChat.tsx`

```typescript
interface TutorChatProps {
  userId: string;
  sessionId?: string;
  initialContext?: ChatContext;
}

interface ChatMessage {
  id: string;
  content: string;
  role: 'user' | 'assistant';
  timestamp: Date;
  context_used?: {
    short_term_memory: boolean;
    long_term_search: boolean;
    rag_search: boolean;
  };
  actions_taken?: Array<{
    type: string;
    description: string;
    success: boolean;
    data?: any;
  }>;
  is_processing?: boolean;
}

export function TutorChat({ userId, sessionId, initialContext }: TutorChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const [currentInput, setCurrentInput] = useState('');
  const [detectedEssay, setDetectedEssay] = useState<string | null>(null);
  const [suggestedActions, setSuggestedActions] = useState<string[]>([]);

  // Detecção automática de redação
  useEffect(() => {
    if (currentInput.length > 300 && isEssayLike(currentInput)) {
      setDetectedEssay(currentInput);
    } else {
      setDetectedEssay(null);
    }
  }, [currentInput]);

  const sendMessage = async (message: string, forceEssaySubmission = false) => {
    if (forceEssaySubmission && detectedEssay) {
      await handleEssaySubmission(detectedEssay);
      return;
    }

    setIsTyping(true);
    
    try {
      const response = await fetch('/api/aluno-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message,
          session_id: sessionId,
          user_id: userId
        })
      });

      const data = await response.json();
      
      // Adiciona mensagem do usuário
      const userMessage: ChatMessage = {
        id: generateId(),
        content: message,
        role: 'user',
        timestamp: new Date()
      };

      // Adiciona resposta do assistente
      const assistantMessage: ChatMessage = {
        id: generateId(),
        content: data.response,
        role: 'assistant',
        timestamp: new Date(),
        context_used: data.context_used,
        actions_taken: data.actions_taken
      };

      setMessages(prev => [...prev, userMessage, assistantMessage]);
      
      // Atualiza sugestões de ação
      if (data.suggested_actions) {
        setSuggestedActions(data.suggested_actions);
      }

    } catch (error) {
      console.error('Erro no chat:', error);
      // Adicionar tratamento de erro
    } finally {
      setIsTyping(false);
      setCurrentInput('');
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header do Chat */}
      <ChatHeader 
        title="Tutor Virtual"
        status={isTyping ? 'digitando...' : 'online'}
      />

      {/* Área de Mensagens */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map(message => (
          <MessageBubble 
            key={message.id} 
            message={message}
            onActionClick={handleActionClick}
          />
        ))}
        
        {isTyping && <TypingIndicator />}
      </div>

      {/* Detector de Redação */}
      {detectedEssay && (
        <EssayDetector 
          text={detectedEssay}
          onSubmitEssay={() => sendMessage(detectedEssay, true)}
          onContinueChat={() => setDetectedEssay(null)}
        />
      )}

      {/* Ações Sugeridas */}
      {suggestedActions.length > 0 && (
        <ActionButtons 
          actions={suggestedActions}
          onActionClick={handleSuggestedAction}
        />
      )}

      {/* Input de Mensagem */}
      <ChatInput 
        value={currentInput}
        onChange={setCurrentInput}
        onSend={sendMessage}
        placeholder="Digite sua mensagem ou cole uma redação..."
        disabled={isTyping}
      />
    </div>
  );
}
```

### 2. MessageBubble.tsx (Novo)

```typescript
interface MessageBubbleProps {
  message: ChatMessage;
  onActionClick: (action: string, data: any) => void;
}

export function MessageBubble({ message, onActionClick }: MessageBubbleProps) {
  const isUser = message.role === 'user';

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-[80%] rounded-lg p-3 ${
        isUser 
          ? 'bg-blue-500 text-white' 
          : 'bg-gray-100 text-gray-900'
      }`}>
        {/* Conteúdo da mensagem */}
        <div className="whitespace-pre-wrap">{message.content}</div>

        {/* Indicadores de contexto (apenas para assistente) */}
        {!isUser && message.context_used && (
          <ContextIndicator context={message.context_used} />
        )}

        {/* Ações executadas */}
        {message.actions_taken && message.actions_taken.length > 0 && (
          <div className="mt-2 space-y-1">
            {message.actions_taken.map((action, index) => (
              <ActionResult 
                key={index}
                action={action}
                onClick={() => onActionClick(action.type, action.data)}
              />
            ))}
          </div>
        )}

        {/* Timestamp */}
        <div className={`text-xs mt-1 ${
          isUser ? 'text-blue-100' : 'text-gray-500'
        }`}>
          {formatTime(message.timestamp)}
        </div>
      </div>
    </div>
  );
}
```

### 3. EssayDetector.tsx (Novo)

```typescript
interface EssayDetectorProps {
  text: string;
  onSubmitEssay: () => void;
  onContinueChat: () => void;
}

export function EssayDetector({ text, onSubmitEssay, onContinueChat }: EssayDetectorProps) {
  const wordCount = text.split(/\s+/).length;
  const hasStructure = detectEssayStructure(text);

  return (
    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 m-4">
      <div className="flex items-start space-x-3">
        <AlertTriangle className="h-5 w-5 text-yellow-600 mt-0.5" />
        <div className="flex-1">
          <h4 className="font-medium text-yellow-800">
            Redação detectada!
          </h4>
          <p className="text-sm text-yellow-700 mt-1">
            Identifiquei um texto com {wordCount} palavras que parece ser uma redação.
            {hasStructure && " Detectei estrutura de introdução, desenvolvimento e conclusão."}
          </p>
          
          <div className="flex space-x-3 mt-3">
            <Button 
              onClick={onSubmitEssay}
              className="bg-blue-600 hover:bg-blue-700 text-white"
              size="sm"
            >
              <FileText className="h-4 w-4 mr-1" />
              Enviar para Correção
            </Button>
            <Button 
              onClick={onContinueChat}
              variant="outline"
              size="sm"
            >
              Continuar no Chat
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
```

## 📚 Componentes de Gestão RAG

### 1. RAGManagement.tsx (Novo)

**Arquivo:** `frontend/src/pages/admin/RAGManagement.tsx`

```typescript
export function RAGManagement() {
  const [documents, setDocuments] = useState<RAGDocument[]>([]);
  const [analytics, setAnalytics] = useState<RAGAnalytics | null>(null);
  const [uploadProgress, setUploadProgress] = useState<UploadProgress[]>([]);
  const [filters, setFilters] = useState<DocumentFilters>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    try {
      const [docsResponse, analyticsResponse] = await Promise.all([
        fetch('/api/manage-rag-documents?action=list'),
        fetch('/api/rag-analytics')
      ]);

      setDocuments(await docsResponse.json());
      setAnalytics(await analyticsResponse.json());
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async (file: File, metadata: DocumentMetadata) => {
    const uploadId = generateId();
    
    // Adiciona progresso inicial
    setUploadProgress(prev => [...prev, {
      id: uploadId,
      filename: file.name,
      status: 'uploading',
      progress: 0
    }]);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('metadata', JSON.stringify(metadata));

      const response = await fetch('/api/upload-rag-document', {
        method: 'POST',
        body: formData
      });

      const result = await response.json();

      if (result.success) {
        // Atualiza progresso para sucesso
        setUploadProgress(prev => prev.map(item => 
          item.id === uploadId 
            ? { ...item, status: 'completed', progress: 100 }
            : item
        ));

        // Recarrega documentos
        await loadInitialData();
        
        // Remove progresso após 3s
        setTimeout(() => {
          setUploadProgress(prev => prev.filter(item => item.id !== uploadId));
        }, 3000);

      } else {
        throw new Error(result.error);
      }

    } catch (error) {
      setUploadProgress(prev => prev.map(item => 
        item.id === uploadId 
          ? { ...item, status: 'failed', error: error.message }
          : item
      ));
    }
  };

  if (loading) return <RAGManagementSkeleton />;

  return (
    <div className="space-y-6">
      {/* Header com métricas resumidas */}
      <RAGHeader analytics={analytics} />

      {/* Seção de Upload */}
      <UploadSection 
        onUpload={handleUpload}
        progress={uploadProgress}
      />

      {/* Tabela de Documentos */}
      <DocumentsTable 
        documents={documents}
        filters={filters}
        onFiltersChange={setFilters}
        onAction={handleDocumentAction}
      />

      {/* Analytics Detalhadas */}
      <AnalyticsSection data={analytics} />
    </div>
  );
}
```

### 2. UploadSection.tsx (Novo)

```typescript
interface UploadSectionProps {
  onUpload: (file: File, metadata: DocumentMetadata) => void;
  progress: UploadProgress[];
}

export function UploadSection({ onUpload, progress }: UploadSectionProps) {
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [metadata, setMetadata] = useState<DocumentMetadata>({
    title: '',
    content_type: 'cartilha',
    competencia: 'geral',
    tags: []
  });

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      setSelectedFile(files[0]);
      setMetadata(prev => ({
        ...prev,
        title: files[0].name.replace(/\.[^/.]+$/, '')
      }));
    }
  };

  const handleSubmit = () => {
    if (selectedFile && metadata.title) {
      onUpload(selectedFile, metadata);
      setSelectedFile(null);
      setMetadata({
        title: '',
        content_type: 'cartilha',
        competencia: 'geral',
        tags: []
      });
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Upload className="h-5 w-5" />
          <span>Upload de Documentos</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Área de Drop */}
          <div
            className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
              dragActive 
                ? 'border-blue-400 bg-blue-50' 
                : 'border-gray-300 hover:border-gray-400'
            }`}
            onDrop={handleDrop}
            onDragOver={(e) => e.preventDefault()}
            onDragEnter={() => setDragActive(true)}
            onDragLeave={() => setDragActive(false)}
          >
            {selectedFile ? (
              <div className="space-y-2">
                <FileText className="h-12 w-12 mx-auto text-green-500" />
                <p className="font-medium">{selectedFile.name}</p>
                <p className="text-sm text-gray-500">
                  {formatFileSize(selectedFile.size)}
                </p>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => setSelectedFile(null)}
                >
                  Remover
                </Button>
              </div>
            ) : (
              <div className="space-y-2">
                <Upload className="h-12 w-12 mx-auto text-gray-400" />
                <p className="text-lg font-medium">
                  Arraste arquivos aqui
                </p>
                <p className="text-sm text-gray-500">
                  ou clique para selecionar
                </p>
                <p className="text-xs text-gray-400">
                  Suporta: PDF, DOCX, TXT, MD (máx. 10MB)
                </p>
              </div>
            )}
          </div>

          {/* Formulário de Metadados */}
          <div className="space-y-4">
            <div>
              <Label htmlFor="title">Título do Documento</Label>
              <Input
                id="title"
                value={metadata.title}
                onChange={(e) => setMetadata(prev => ({
                  ...prev,
                  title: e.target.value
                }))}
                placeholder="Ex: Cartilha ENEM 2024"
              />
            </div>

            <div>
              <Label htmlFor="content_type">Tipo de Conteúdo</Label>
              <Select
                value={metadata.content_type}
                onValueChange={(value) => setMetadata(prev => ({
                  ...prev,
                  content_type: value as any
                }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cartilha">Cartilha Oficial</SelectItem>
                  <SelectItem value="redacao_modelo">Redação Modelo</SelectItem>
                  <SelectItem value="guia_gramatical">Guia Gramatical</SelectItem>
                  <SelectItem value="repertorio">Repertório</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="competencia">Competência</Label>
              <Select
                value={metadata.competencia}
                onValueChange={(value) => setMetadata(prev => ({
                  ...prev,
                  competencia: value
                }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="geral">Geral</SelectItem>
                  <SelectItem value="C1">C1 - Norma Padrão</SelectItem>
                  <SelectItem value="C2">C2 - Compreensão do Tema</SelectItem>
                  <SelectItem value="C3">C3 - Argumentação</SelectItem>
                  <SelectItem value="C4">C4 - Coesão e Coerência</SelectItem>
                  <SelectItem value="C5">C5 - Proposta de Intervenção</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button 
              onClick={handleSubmit}
              disabled={!selectedFile || !metadata.title}
              className="w-full"
            >
              <Upload className="h-4 w-4 mr-2" />
              Processar Documento
            </Button>
          </div>
        </div>

        {/* Indicadores de Progresso */}
        {progress.length > 0 && (
          <div className="mt-6 space-y-3">
            <h4 className="font-medium">Processamento</h4>
            {progress.map(item => (
              <ProgressIndicator key={item.id} {...item} />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
```

## 📊 Componentes de Visualização

### 1. StudyPlan.tsx (Evolução)

```typescript
interface StudyPlanProps {
  userId: string;
}

export function StudyPlan({ userId }: StudyPlanProps) {
  const [activities, setActivities] = useState<StudyActivity[]>([]);
  const [newActivities, setNewActivities] = useState<StudyActivity[]>([]);

  // Escuta atualizações em tempo real
  useEffect(() => {
    const subscription = supabase
      .channel('study_plan_updates')
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'plan_activities',
        filter: `user_id=eq.${userId}`
      }, (payload) => {
        const newActivity = payload.new as StudyActivity;
        
        // Destaca atividades adicionadas pelo Tutor Virtual
        if (newActivity.source === 'tutor_virtual') {
          setNewActivities(prev => [...prev, newActivity]);
          
          // Remove destaque após 5s
          setTimeout(() => {
            setNewActivities(prev => 
              prev.filter(a => a.id !== newActivity.id)
            );
          }, 5000);
        }
        
        setActivities(prev => [...prev, newActivity]);
      })
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, [userId]);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Plano de Estudos</h2>
        <Badge variant="secondary">
          {activities.filter(a => !a.completed).length} pendentes
        </Badge>
      </div>

      {/* Atividades Novas (destacadas) */}
      {newActivities.length > 0 && (
        <div className="space-y-3">
          <h3 className="font-medium text-green-600">
            ✨ Adicionadas pelo Tutor Virtual
          </h3>
          {newActivities.map(activity => (
            <ActivityCard 
              key={activity.id}
              activity={activity}
              highlighted={true}
              onComplete={handleComplete}
            />
          ))}
        </div>
      )}

      {/* Atividades Regulares */}
      <div className="space-y-3">
        {activities
          .filter(a => !newActivities.find(na => na.id === a.id))
          .map(activity => (
            <ActivityCard 
              key={activity.id}
              activity={activity}
              onComplete={handleComplete}
            />
          ))}
      </div>
    </div>
  );
}
```

## 🔄 Estados e Carregamento

### 1. LoadingStates.tsx (Novo)

```typescript
export function ChatLoadingSkeleton() {
  return (
    <div className="space-y-4 p-4">
      {[1, 2, 3].map(i => (
        <div key={i} className="flex space-x-3">
          <Skeleton className="h-8 w-8 rounded-full" />
          <div className="space-y-2 flex-1">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function RAGManagementSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map(i => (
          <Card key={i}>
            <CardContent className="p-6">
              <Skeleton className="h-8 w-16 mb-2" />
              <Skeleton className="h-6 w-24" />
            </CardContent>
          </Card>
        ))}
      </div>
      
      <Card>
        <CardContent className="p-6">
          <Skeleton className="h-64 w-full" />
        </CardContent>
      </Card>
    </div>
  );
}
```

## 🚀 Plano de Implementação Frontend

### Sprint 1: Chat Evoluído
- [ ] Implementar TutorChat.tsx com detecção de redação
- [ ] Criar MessageBubble.tsx com indicadores de contexto
- [ ] Desenvolver EssayDetector.tsx
- [ ] Adicionar ActionButtons.tsx para sugestões

### Sprint 2: Gestão RAG
- [ ] Criar página RAGManagement.tsx
- [ ] Implementar UploadSection.tsx com drag & drop
- [ ] Desenvolver DocumentsTable.tsx com filtros
- [ ] Adicionar AnalyticsSection.tsx

### Sprint 3: Integrações
- [ ] Conectar frontend com novas Edge Functions
- [ ] Implementar Supabase Realtime para updates
- [ ] Adicionar tratamento de erros robusto
- [ ] Criar testes de componentes

### Sprint 4: Polimento
- [ ] Otimizar performance e carregamento
- [ ] Adicionar animações e transições
- [ ] Implementar temas e acessibilidade
- [ ] Testes end-to-end completos

## 📱 Responsividade

### Breakpoints
- **Mobile**: 320px - 768px
- **Tablet**: 768px - 1024px  
- **Desktop**: 1024px+

### Adaptações Mobile
- Chat em tela cheia
- Upload simplificado
- Tabelas com scroll horizontal
- Navegação por tabs

## 🎨 Design System

### Cores
- **Primary**: Blue 500 (#3B82F6)
- **Success**: Green 500 (#10B981)
- **Warning**: Yellow 500 (#F59E0B)
- **Error**: Red 500 (#EF4444)

### Componentes Base
- Usando Radix UI + Tailwind
- Consistência com design atual
- Acessibilidade WCAG 2.1 AA