import { createClient, AuthError, PostgrestError } from '@supabase/supabase-js'

/**
 * Configuração do Supabase - produção NÃO deve ter fallbacks.
 * Falha explícita se variáveis não estiverem definidas.
 */
/**
 * Nota: este arquivo roda no frontend Vite; para tipar import.meta.env fora de src/,
 * usamos acesso via (globalThis as any).import?.meta?.env para evitar erro de TS.
 */
const VITE_ENV = (globalThis as any)?.import?.meta?.env as Record<string, string | undefined> | undefined
const supabaseUrl = VITE_ENV?.VITE_SUPABASE_URL
const supabaseKey = VITE_ENV?.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl) {
  throw new Error('VITE_SUPABASE_URL não configurada. Defina nas variáveis do projeto (Vercel) ou no .env local.')
}
if (!supabaseKey) {
  throw new Error('VITE_SUPABASE_ANON_KEY não configurada. Defina nas variáveis do projeto (Vercel) ou no .env local.')
}

const supabase = createClient(supabaseUrl, supabaseKey)

// Tipos do banco de dados
export interface User {
  id: string
  email: string
  nome_completo: string
  role: string
  instituicao_id: string | null
  status: string
  created_at: string | null
  atualizado_em: string | null
}

export interface Essay {
  id: string
  user_id: string | null
  texto: string
  tema: string
  imagem_url: string | null
  status: 'pendente' | 'corrigida' | 'erro'
  nota_geral: number | null
  created_at: string | null
  atualizado_em: string | null
}

export interface Correction {
  id: string
  essay_id: string | null
  competencia: 'C1' | 'C2' | 'C3' | 'C4' | 'C5'
  nota: number
  feedback: string | null
  modelo_usado: string | null
  created_at: string | null
  feedback_extra: string | null
  repertory_suggestions: string | null
}

export interface ChatSession {
  id: string
  user_id: string | null
  created_at: string | null
}

export interface ChatMessage {
  id: string
  session_id: string | null
  role: string | null
  mensagem: string
  modelo_usado: string | null
  created_at: string | null
}

// Interfaces para Temas
export interface Tema {
  id: string;
  titulo: string;
  descricao: string;
  categoria: 'sociedade' | 'tecnologia' | 'educacao' | 'saude' | 'meio-ambiente' | 'politica';
  dificuldade: 'fácil' | 'médio' | 'difícil';
  ideias: string[];
  dicasEspecificas: string[];
  repertorioSugerido: string[];
  estatisticas: {
    mediaNotas: number;
    totalRedacoes: number;
    aproveitamento: number;
  };
  fonte?: string;
  created_at: string;
}

class ApiService {
  private handleError(error: AuthError | PostgrestError | Error | null): never {
    console.error('API Error:', error)
    throw new Error(error?.message || 'Erro desconhecido')
  }

  // 🔐 AUTENTICAÇÃO
  async login(email: string, password: string) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    })
    
    if (error) this.handleError(error)
    
    // Buscar dados do usuário na tabela users
    if (data.user) {
      const { data: userData, error: userError } = await supabase
        .from('users')
        .select('*')
        .eq('id', data.user.id)
        .single()
      
      if (userError) this.handleError(userError)
      
      return {
        token: data.session?.access_token || '',
        user: userData
      }
    }
    
    throw new Error('Falha no login')
  }

  async register(email: string, password: string, nomeCompleto: string, role: string = 'aluno') {
    const { data, error } = await supabase.auth.signUp({
      email,
      password
    })
    
    if (error) this.handleError(error)
    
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
        .single()
      
      if (userError) this.handleError(userError)
      
      return {
        token: data.session?.access_token || '',
        user: userData
      }
    }
    
    throw new Error('Falha no registro')
  }

  async logout() {
    const { error } = await supabase.auth.signOut()
    if (error) this.handleError(error)
  }

  async getCurrentUser() {
    const { data: { user }, error } = await supabase.auth.getUser()
    if (error) this.handleError(error)
    
    if (user) {
      const { data: userData, error: userError } = await supabase
        .from('users')
        .select('*')
        .eq('id', user.id)
        .single()
      
      if (userError) this.handleError(userError)
      return userData
    }
    
    return null
  }

  // 📝 REDAÇÕES
  async getRedacoes(userId?: string): Promise<Essay[]> {
    let query = supabase
      .from('essays')
      .select('*')
      .order('created_at', { ascending: false })
    
    if (userId) {
      query = query.eq('user_id', userId)
    }
    
    const { data, error } = await query
    
    if (error) this.handleError(error)
    return data || []
  }

  async getRedacao(id: string): Promise<Essay | null> {
    const { data, error } = await supabase
      .from('essays')
      .select('*')
      .eq('id', id)
      .single()
    
    if (error && error.code !== 'PGRST116') this.handleError(error)
    return data
  }

  async submitRedacao(texto: string, tema: string, imagemBase64?: string): Promise<Essay> {
    const user = await this.getCurrentUser()
    if (!user) throw new Error('Usuário não autenticado')
    
    // Se há imagem, primeiro processar via OCR
    let textoFinal = texto
    if (imagemBase64) {
      try {
        const { data: ocrData, error: ocrError } = await supabase.functions.invoke('ocr', {
          body: { base64Image: imagemBase64 }
        })
        
        if (ocrError) {
          console.error('Erro no OCR:', ocrError)
        } else if (ocrData?.text) {
          textoFinal = ocrData.text
        }
      } catch (ocrError) {
        console.error('Falha no OCR:', ocrError)
        // Continua com o texto original se OCR falhar
      }
    }
    
    // Inserir redação no banco
    const { data, error } = await supabase
      .from('essays')
      .insert([{
        user_id: user.id,
        texto: textoFinal,
        tema,
        status: 'pendente'
      }])
      .select()
      .single()
    
    if (error) this.handleError(error)
    
    // Chamar Edge Function para correção
    try {
      const { data: correcaoData, error: correcaoError } = await supabase.functions.invoke('corrigir-redacao', {
        body: { 
          texto: textoFinal, 
          tema, 
          userId: user.id,
          essayId: data.id 
        }
      })
      
      if (correcaoError) {
        console.error('Erro na correção:', correcaoError)
      } else {
        console.log('Correção iniciada:', correcaoData)
      }
    } catch (correcaoError) {
      console.error('Falha na correção:', correcaoError)
    }
    
    return data
  }

  // 📊 CORREÇÕES
  async getCorrecoes(essayId: string): Promise<Correction[]> {
    const { data, error } = await supabase
      .from('corrections')
      .select('*')
      .eq('essay_id', essayId)
      .order('competencia')
    
    if (error) this.handleError(error)
    return data || []
  }

  // 💬 CHAT IA
  async sendMessage(message: string, sessionId?: string): Promise<{ response: string; sessionId: string }> {
    const user = await this.getCurrentUser()
    if (!user) throw new Error('Usuário não autenticado')
    
    // Criar ou usar sessão existente
    let currentSessionId = sessionId
    if (!currentSessionId) {
      const { data: sessionData, error: sessionError } = await supabase
        .from('chat_sessions')
        .insert([{ user_id: user.id }])
        .select()
        .single()
      
      if (sessionError) this.handleError(sessionError)
      currentSessionId = sessionData.id
    }
    
    // Buscar histórico da conversa
    const { data: historyData, error: historyError } = await supabase
      .from('chat_messages')
      .select('role, mensagem')
      .eq('session_id', currentSessionId)
      .order('created_at', { ascending: true })
    
    if (historyError) this.handleError(historyError)
    
    // Salvar mensagem do usuário
    await supabase
      .from('chat_messages')
      .insert([{
        session_id: currentSessionId,
        role: 'user',
        mensagem: message
      }])
    
    // Chamar Edge Function do chat
    const { data: chatData, error: chatError } = await supabase.functions.invoke('aluno-chat', {
      body: { 
        message,
        history: historyData || []
      }
    })
    
    if (chatError) this.handleError(chatError)
    
    const response = chatData?.resposta || 'Desculpe, houve um erro na resposta.'
    
    // Salvar resposta da IA
    await supabase
      .from('chat_messages')
      .insert([{
        session_id: currentSessionId,
        role: 'assistant',
        mensagem: response,
        modelo_usado: 'gpt-4o-mini'
      }])
    
         return {
       response,
       sessionId: currentSessionId!
     }
  }

  async getChatHistory(sessionId: string): Promise<ChatMessage[]> {
    const { data, error } = await supabase
      .from('chat_messages')
      .select('*')
      .eq('session_id', sessionId)
      .order('created_at', { ascending: true })
    
    if (error) this.handleError(error)
    return data || []
  }

  async getChatSessions(userId?: string): Promise<ChatSession[]> {
    const user = userId ? { id: userId } : await this.getCurrentUser()
    if (!user) throw new Error('Usuário não autenticado')
    
    const { data, error } = await supabase
      .from('chat_sessions')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
    
    if (error) this.handleError(error)
    return data || []
  }

  // Funções para Temas
  async buscarTemas(): Promise<Tema[]> {
    try {
      // Buscar temas da base de conhecimento RAG
      const { data: ragData, error: ragError } = await supabase
        .from('rag_knowledge_base')
        .select('*')
        .eq('content_type', 'tema')
        .eq('ativo', true)
        .order('created_at', { ascending: false });

      if (ragError) throw ragError;

      // Transformar dados da base RAG para o formato esperado
      const temasRAG = (ragData || []).map(item => ({
        id: item.id,
        titulo: item.title,
        descricao: item.content.slice(0, 200) + '...',
        categoria: item.metadata?.categoria || 'sociedade',
        dificuldade: item.metadata?.dificuldade || 'médio',
        ideias: item.metadata?.ideias || [],
        dicasEspecificas: item.metadata?.dicasEspecificas || [],
        repertorioSugerido: item.metadata?.repertorioSugerido || [],
        estatisticas: {
          mediaNotas: item.metadata?.estatisticas?.mediaNotas || 800,
          totalRedacoes: item.metadata?.estatisticas?.totalRedacoes || 100,
          aproveitamento: item.metadata?.estatisticas?.aproveitamento || 75
        },
        fonte: item.source_url,
        created_at: item.created_at
      }));

      // Se não há temas na base RAG, buscar estatísticas reais das redações
      if (temasRAG.length === 0) {
        const { data: essaysData, error: essaysError } = await supabase
          .from('essays')
          .select('tema, nota_geral, status')
          .eq('status', 'corrigida');

        if (essaysError) throw essaysError;

        // Agrupar por tema e calcular estatísticas
        const temasMap = new Map<string, {
          count: number;
          totalNotas: number;
          aproveitamento: number;
        }>();

        (essaysData || []).forEach(essay => {
          const tema = essay.tema;
          if (tema && essay.nota_geral) {
            const current = temasMap.get(tema) || { count: 0, totalNotas: 0, aproveitamento: 0 };
            current.count++;
            current.totalNotas += essay.nota_geral;
            current.aproveitamento += essay.nota_geral >= 700 ? 1 : 0;
            temasMap.set(tema, current);
          }
        });

        // Criar temas baseados nas redações reais
        const temasReais: Tema[] = Array.from(temasMap.entries())
          .filter(([_, stats]) => stats.count >= 3) // Só temas com pelo menos 3 redações
          .map(([tema, stats]) => ({
            id: `tema_${tema.replace(/[^a-zA-Z0-9]/g, '_')}`,
            titulo: tema,
            descricao: `Tema baseado em ${stats.count} redações corrigidas na plataforma`,
            categoria: this.categorizarTema(tema),
            dificuldade: this.avaliarDificuldade(stats.totalNotas / stats.count),
            ideias: [],
            dicasEspecificas: [],
            repertorioSugerido: [],
            estatisticas: {
              mediaNotas: Math.round(stats.totalNotas / stats.count),
              totalRedacoes: stats.count,
              aproveitamento: Math.round((stats.aproveitamento / stats.count) * 100)
            },
            created_at: new Date().toISOString()
          }));

        return temasReais;
      }

      return temasRAG;
    } catch (error) {
      console.error('Erro ao buscar temas:', error);
      return [];
    }
  }

  async buscarTema(id: string): Promise<Tema | null> {
    try {
      const { data, error } = await supabase
        .from('rag_knowledge_base')
        .select('*')
        .eq('id', id)
        .eq('content_type', 'tema')
        .eq('ativo', true)
        .single();

      if (error) throw error;

      return {
        id: data.id,
        titulo: data.title,
        descricao: data.content,
        categoria: data.metadata?.categoria || 'sociedade',
        dificuldade: data.metadata?.dificuldade || 'médio',
        ideias: data.metadata?.ideias || [],
        dicasEspecificas: data.metadata?.dicasEspecificas || [],
        repertorioSugerido: data.metadata?.repertorioSugerido || [],
        estatisticas: {
          mediaNotas: data.metadata?.estatisticas?.mediaNotas || 800,
          totalRedacoes: data.metadata?.estatisticas?.totalRedacoes || 100,
          aproveitamento: data.metadata?.estatisticas?.aproveitamento || 75
        },
        fonte: data.source_url,
        created_at: data.created_at
      };
    } catch (error) {
      console.error('Erro ao buscar tema:', error);
      return null;
    }
  }

  categorizarTema(tema: string): 'sociedade' | 'tecnologia' | 'educacao' | 'saude' | 'meio-ambiente' | 'politica' {
    const palavrasChave = {
      sociedade: ['sociedade', 'social', 'violência', 'família', 'juventude', 'idoso', 'mulher', 'criança'],
      tecnologia: ['tecnologia', 'internet', 'digital', 'rede', 'artificial', 'inteligência', 'robô', 'automação'],
      educacao: ['educação', 'ensino', 'escola', 'universidade', 'professor', 'aluno', 'aprendizagem'],
      saude: ['saúde', 'doença', 'medicina', 'hospital', 'mental', 'física', 'bem-estar', 'sus'],
      'meio-ambiente': ['ambiente', 'sustentabilidade', 'natureza', 'poluição', 'clima', 'verde', 'energia'],
      politica: ['política', 'governo', 'democracia', 'eleição', 'público', 'estado', 'lei', 'direito']
    };

    const temaLower = tema.toLowerCase();
    
    for (const [categoria, palavras] of Object.entries(palavrasChave)) {
      if (palavras.some(palavra => temaLower.includes(palavra))) {
        return categoria as any;
      }
    }
    
    return 'sociedade';
  }

  // 🧠 JINA EMBEDDINGS V4 INTEGRATION
  async generateEmbeddings(
    input: string | string[] | { text: string } | { image: string },
    options?: {
      model?: 'jina-embeddings-v3' | 'jina-clip-v2';
      task?: 'retrieval.query' | 'retrieval.passage' | 'text-matching' | 'classification' | 'separation';
      dimensions?: number;
      late_chunking?: boolean;
      normalized?: boolean;
      truncate?: boolean;
    }
  ): Promise<{ data: Array<{ embedding: number[]; index: number }> }> {
    try {
      // Determinar modelo baseado no tipo de input
      const isImageInput = typeof input === 'object' && 'image' in input;
      const defaultModel = isImageInput ? 'jina-clip-v2' : 'jina-embeddings-v3';
      
      const response = await fetch('https://api.jina.ai/v1/embeddings', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${(() => {
            const key = ((globalThis as any)?.import?.meta?.env as Record<string, string | undefined> | undefined)?.VITE_JINA_API_KEY
            if (!key) {
              throw new Error('VITE_JINA_API_KEY não configurada. Defina nas variáveis do projeto (Vercel) ou no .env local.')
            }
            return key
          })()}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          model: options?.model || defaultModel,
          input: Array.isArray(input) ? input : [input],
          task: options?.task || 'retrieval.passage',
          dimensions: options?.dimensions || 1024,
          late_chunking: options?.late_chunking || true,
          normalized: options?.normalized || false,
          truncate: options?.truncate || true
        })
      });

      if (!response.ok) {
        throw new Error(`Jina API error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Erro ao gerar embeddings com Jina:', error);
      throw new Error('Falha ao gerar embeddings. Tente novamente.');
    }
  }

  // 🔍 RAG SEARCH COM JINA EMBEDDINGS (usando Edge Function)
  async searchRAG(
    query: string,
    options?: {
      content_types?: string[];
      competencias?: string[];
      limit?: number;
      similarity_threshold?: number;
      use_late_chunking?: boolean;
      include_metadata?: boolean;
      rerank?: boolean;
    }
  ): Promise<Array<{
    id: string;
    title: string;
    content: string;
    content_type: string;
    competencia: string;
    similarity: number;
    metadata: any;
    enhanced_metadata?: any;
    rerank_score?: number;
  }>> {
    try {
      const { data, error } = await supabase.functions.invoke('rag-search', {
        body: {
          query,
          options: {
            content_types: options?.content_types || [],
            competencias: options?.competencias || [],
            limit: options?.limit || 10,
            similarity_threshold: options?.similarity_threshold || 0.7,
            use_late_chunking: options?.use_late_chunking !== false,
            include_metadata: options?.include_metadata !== false,
            rerank: options?.rerank || false
          }
        }
      });

      if (error) throw error;

      return data.results || [];
    } catch (error) {
      console.error('Erro na busca RAG:', error);
      throw new Error('Falha na busca por conhecimento. Tente novamente.');
    }
  }

  // 🔄 PROCESSAR CONTEÚDO PARA RAG (usando Edge Function)
  async processContentForRAGFunction(
    content: string,
    metadata: {
      title: string;
      content_type: 'cartilha' | 'redacao_modelo' | 'guia_gramatical' | 'repertorio' | 'tema';
      competencia?: string;
      tema?: string;
      source_url?: string;
    },
    options?: {
      chunk_size?: number;
      use_late_chunking?: boolean;
      auto_categorize?: boolean;
      dimensions?: number;
    }
  ): Promise<{
    success: boolean;
    documents_created: number;
    chunks_processed: number;
    embeddings_generated: number;
    metadata: any;
    processing_details: any;
  }> {
    try {
      const { data, error } = await supabase.functions.invoke('jina-embeddings', {
        body: {
          content,
          metadata,
          options: {
            chunk_size: options?.chunk_size || 1000,
            use_late_chunking: options?.use_late_chunking !== false,
            auto_categorize: options?.auto_categorize || false,
            dimensions: options?.dimensions || 1024
          }
        }
      });

      if (error) throw error;

      return data;
    } catch (error) {
      console.error('Erro ao processar conteúdo para RAG:', error);
      throw new Error('Falha ao processar conteúdo. Tente novamente.');
    }
  }

  // 📊 BUSCA HÍBRIDA RAG (texto + embeddings)
  async hybridSearchRAG(
    query: string,
    options?: {
      content_types?: string[];
      competencias?: string[];
      limit?: number;
      similarity_threshold?: number;
      text_search_weight?: number;
      embedding_search_weight?: number;
    }
  ): Promise<Array<{
    id: string;
    title: string;
    content: string;
    content_type: string;
    competencia: string;
    similarity: number;
    text_score: number;
    embedding_score: number;
    hybrid_score: number;
    metadata: any;
  }>> {
    try {
      // Gerar embedding da query
      const embeddingResponse = await this.generateEmbeddings(query, {
        task: 'retrieval.query',
        late_chunking: true,
        dimensions: 1024
      });

      const queryEmbedding = embeddingResponse.data[0].embedding;

      // Buscar usando função híbrida
      const { data, error } = await supabase.rpc('hybrid_search_rag_documents', {
        query_text: query,
        query_embedding: queryEmbedding,
        similarity_threshold: options?.similarity_threshold || 0.7,
        text_search_weight: options?.text_search_weight || 0.3,
        embedding_search_weight: options?.embedding_search_weight || 0.7,
        match_count: options?.limit || 10,
        content_types: options?.content_types || [],
        competencias: options?.competencias || []
      });

      if (error) throw error;

      return data || [];
    } catch (error) {
      console.error('Erro na busca híbrida RAG:', error);
      throw new Error('Falha na busca híbrida. Tente novamente.');
    }
  }

  // 📋 ESTATÍSTICAS DE EMBEDDINGS
  async getEmbeddingStatistics(): Promise<Array<{
    embedding_model: string;
    embedding_dimensions: number;
    total_documents: number;
    total_chunks: number;
    avg_chunks_per_document: number;
    content_types: string[];
    competencias: string[];
  }>> {
    try {
      const { data, error } = await supabase.rpc('get_embedding_statistics');

      if (error) throw error;

      return data || [];
    } catch (error) {
      console.error('Erro ao obter estatísticas de embeddings:', error);
      throw new Error('Falha ao obter estatísticas. Tente novamente.');
    }
  }

  // 🧹 LIMPEZA DE EMBEDDINGS ANTIGOS
  async cleanupOldEmbeddings(
    olderThanDays: number = 30,
    keepModels: string[] = ['jina-embeddings-v3']
  ): Promise<number> {
    try {
      const { data, error } = await supabase.rpc('cleanup_old_embeddings', {
        older_than_days: olderThanDays,
        keep_embedding_models: keepModels
      });

      if (error) throw error;

      return data || 0;
    } catch (error) {
      console.error('Erro ao limpar embeddings antigos:', error);
      throw new Error('Falha na limpeza de embeddings. Tente novamente.');
    }
  }

  // 📑 AGRUPAR CHUNKS DE DOCUMENTO
  async groupDocumentChunks(
    documentTitle: string,
    contentType: string
  ): Promise<{
    id: string;
    title: string;
    full_content: string;
    content_type: string;
    competencia: string;
    tema: string;
    chunks: Array<{
      index: number;
      content: string;
      embedding_model: string;
      embedding_dimensions: number;
    }>;
    total_chunks: number;
    metadata: any;
  } | null> {
    try {
      const { data, error } = await supabase.rpc('group_document_chunks', {
        document_title: documentTitle,
        content_type: contentType
      });

      if (error) throw error;

      return data?.[0] || null;
    } catch (error) {
      console.error('Erro ao agrupar chunks do documento:', error);
      throw new Error('Falha ao agrupar chunks. Tente novamente.');
    }
  }

  // 📝 PROCESSAR CONTEÚDO PARA RAG
  async processContentForRAG(
    content: string,
    metadata: {
      title: string;
      content_type: 'cartilha' | 'redacao_modelo' | 'guia_gramatical' | 'repertorio' | 'tema';
      competencia?: string;
      tema?: string;
      source_url?: string;
      categoria?: string;
      dificuldade?: string;
      estatisticas?: any;
    },
    options?: {
      chunk_size?: number;
      use_late_chunking?: boolean;
      auto_categorize?: boolean;
    }
  ): Promise<{
    chunks: Array<{
      content: string;
      embedding: number[];
      chunk_index: number;
    }>;
    metadata: any;
  }> {
    try {
      // Processar conteúdo em chunks se necessário
      const chunks = this.createChunks(content, options?.chunk_size || 1000);
      
      // Gerar embeddings para cada chunk
      const embeddings = await this.generateEmbeddings(
        chunks.map(chunk => chunk.content),
        {
          task: 'retrieval.passage',
          late_chunking: options?.use_late_chunking || true,
          dimensions: 1024
        }
      );

      // Combinar chunks com embeddings
      const processedChunks = chunks.map((chunk, index) => ({
        content: chunk.content,
        embedding: embeddings.data[index].embedding,
        chunk_index: index
      }));

      // Enriquecer metadata com categorização automática se solicitado
      let enhancedMetadata = { ...metadata };
      if (options?.auto_categorize && metadata.content_type === 'tema') {
        enhancedMetadata = {
          ...enhancedMetadata,
          categoria: this.categorizarTema(metadata.title),
          dificuldade: this.estimarDificuldade(content),
          estatisticas: this.calcularEstatisticas(content)
        };
      }

      return {
        chunks: processedChunks,
        metadata: enhancedMetadata
      };
    } catch (error) {
      console.error('Erro ao processar conteúdo para RAG:', error);
      throw new Error('Falha ao processar conteúdo. Tente novamente.');
    }
  }

  // 🔧 FUNÇÕES AUXILIARES
  private createChunks(text: string, chunkSize: number): Array<{ content: string; start: number; end: number }> {
    const chunks: Array<{ content: string; start: number; end: number }> = [];
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
    
    let currentChunk = '';
    let currentStart = 0;
    
    for (let i = 0; i < sentences.length; i++) {
      const sentence = sentences[i].trim() + '.';
      
      if (currentChunk.length + sentence.length > chunkSize && currentChunk.length > 0) {
        chunks.push({
          content: currentChunk.trim(),
          start: currentStart,
          end: currentStart + currentChunk.length
        });
        currentChunk = sentence;
        currentStart = currentStart + currentChunk.length;
      } else {
        currentChunk += (currentChunk.length > 0 ? ' ' : '') + sentence;
      }
    }
    
    if (currentChunk.trim().length > 0) {
      chunks.push({
        content: currentChunk.trim(),
        start: currentStart,
        end: currentStart + currentChunk.length
      });
    }
    
    return chunks;
  }

  private estimarDificuldade(content: string): 'fácil' | 'médio' | 'difícil' {
    const palavrasComplexas = (content.match(/\b\w{10,}\b/g) || []).length;
    const totalPalavras = content.split(/\s+/).length;
    const complexidadeRatio = palavrasComplexas / totalPalavras;
    
    if (complexidadeRatio < 0.1) return 'fácil';
    if (complexidadeRatio < 0.2) return 'médio';
    return 'difícil';
  }

  private calcularEstatisticas(content: string): {
    mediaNotas: number;
    totalRedacoes: number;
    aproveitamento: number;
  } {
    // Estatísticas mock baseadas na complexidade do conteúdo
    const palavras = content.split(/\s+/).length;
    const complexidade = this.estimarDificuldade(content);
    
    let mediaNotas = 750;
    let aproveitamento = 70;
    
    if (complexidade === 'fácil') {
      mediaNotas = 820;
      aproveitamento = 85;
    } else if (complexidade === 'difícil') {
      mediaNotas = 680;
      aproveitamento = 55;
    }
    
    return {
      mediaNotas,
      totalRedacoes: Math.floor(palavras / 10) + 50,
      aproveitamento
    };
  }

  avaliarDificuldade(mediaNotas: number): 'fácil' | 'médio' | 'difícil' {
    if (mediaNotas >= 850) return 'fácil';
    if (mediaNotas >= 750) return 'médio';
    return 'difícil';
  }
}

export const api = new ApiService()

// Export do cliente Supabase para uso direto quando necessário
export { supabase }
