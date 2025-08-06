/// <reference types="https://deno.land/x/service_worker@0.1.0/lib.d.ts" />
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0"
import { corsHeaders } from "../_shared/cors.ts"

const supabaseAdmin = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
)

interface ChatRequest {
  message?: string;
  query?: string;  // Aceitar também 'query' para compatibilidade
  user_id: string;
  chat_history?: Array<{ role: string; content: string }>;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { message, query, user_id, chat_history = [] }: ChatRequest = await req.json();

    console.log('🔍 RAG-Search iniciado:', { message, query, user_id, chat_history_length: chat_history.length });

    // Aceitar tanto 'message' quanto 'query' para compatibilidade
    const searchQuery = message || query;

    if (!searchQuery || !user_id) {
      console.error('❌ Parâmetros obrigatórios ausentes:', { searchQuery: !!searchQuery, user_id: !!user_id });
      return new Response(
        JSON.stringify({ error: '`message` ou `query` e `user_id` são obrigatórios' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('✅ Parâmetros validados, query:', searchQuery.substring(0, 100));

    // 1. Obter configurações dinâmicas do banco de dados
    console.log('📋 Buscando configurações do banco...');
    const { systemPromptTemplate, model } = await getChatConfig();
    console.log('✅ Configurações obtidas:', { model });

    console.log('🔑 Buscando chaves de API...');
    const openRouterApiKey = await getApiKey('openrouter');
    const jinaApiKey = await getApiKey('jina');
    console.log('✅ Chaves de API obtidas');

    // 2. Gerar embedding para a mensagem do usuário
    console.log('🧠 Gerando embedding...');
    const queryEmbedding = await generateQueryEmbedding(searchQuery, jinaApiKey);
    console.log('✅ Embedding gerado:', queryEmbedding.length, 'dimensões');

    // 3. Buscar contexto RAG (documentos similares)
    console.log('📚 Buscando documentos similares...');
    const ragContext = await searchSimilarDocuments(queryEmbedding, { limit: 5, similarity_threshold: 0.7 });
    console.log('✅ Documentos encontrados:', ragContext.length);
    
    // 4. Buscar perfil do aluno (últimas redações e notas)
    console.log('👤 Buscando perfil do aluno...');
    const studentProfile = await getStudentProfile(user_id);
    console.log('✅ Perfil obtido:', studentProfile.recent_essays?.length || 0, 'redações');

    // 5. Montar o prompt final para o LLM usando o template do DB
    console.log('🔧 Montando prompt final...');
    const finalMessages = buildFinalPrompt(systemPromptTemplate, searchQuery, chat_history, ragContext, studentProfile);
    console.log('✅ Prompt montado:', finalMessages.length, 'mensagens');

    // 6. Chamar o modelo de linguagem via OpenRouter com config dinâmica
    console.log('🤖 Chamando LLM...');
    const aiResponse = await callLLM(finalMessages, model, openRouterApiKey);
    console.log('✅ Resposta do LLM obtida:', aiResponse.length, 'caracteres');

    // 7. Retornar a resposta da IA para o frontend
    return new Response(
      JSON.stringify({ success: true, response: aiResponse }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Erro na função aluno-chat:', error);
    return new Response(
      JSON.stringify({ 
        error: error.message || 'Erro interno do servidor',
        details: error.stack 
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});

// 🧠 FUNÇÕES AUXILIARES

// Busca a configuração do chat (prompt e modelo) do banco de dados
async function getChatConfig(): Promise<{ systemPromptTemplate: string; model: string }> {
  try {
    const { data: promptData, error: promptError } = await supabaseAdmin
      .from('llm_prompts')
      .select('prompt_template')
      .eq('task_id', 'ia_chat')
      .single();

    if (promptError) throw new Error(`Erro ao buscar prompt para 'ia_chat': ${promptError.message}`);
    if (!promptData) throw new Error("Prompt para 'ia_chat' não encontrado no banco de dados.");

    const { data: routingData, error: routingError } = await supabaseAdmin
      .from('llm_routing_profiles')
      .select('model_id')
      .eq('task_id', 'ia_chat')
      .eq('ativo', true)
      .single();

    if (routingError) throw new Error(`Erro ao buscar perfil de roteamento para 'ia_chat': ${routingError.message}`);
    if (!routingData) throw new Error("Perfil de roteamento ativo para 'ia_chat' não encontrado.");

    return {
      systemPromptTemplate: promptData.prompt_template,
      model: routingData.model_id,
    };
  } catch (error) {
    console.error("Erro em getChatConfig:", error);
    throw error;
  }
}

// Busca uma chave de API do banco de dados
async function getApiKey(service: string): Promise<string> {
  try {
    const { data, error } = await supabaseAdmin
      .from('api_keys_config')
      .select('api_key')
      .eq('servico', service)
      .eq('ativo', true)
      .single();

    if (error) throw new Error(`Erro ao buscar a chave de API para '${service}': ${error.message}`);
    if (!data) throw new Error(`Chave de API para o serviço '${service}' não encontrada ou inativa.`);

    return data.api_key;
  } catch (error) {
    console.error(`Erro em getApiKey('${service}'):`, error);
    throw error;
  }
}

// Gera o embedding para a consulta do usuário
async function generateQueryEmbedding(query: string, apiKey: string): Promise<number[]> {
  try {
      const { data: embeddingData, error: embeddingError } = await supabaseAdmin.functions.invoke('jina-embeddings', {
      body: { 
        input: [query],
        api_key: apiKey // Passando a chave de API
      }
    });

    if (embeddingError) {
      throw new Error(`Erro na API de embedding: ${embeddingError.message}`);
    }

    if (!embeddingData || !embeddingData.data || !embeddingData.data[0] || !embeddingData.data[0].embedding) {
      throw new Error("Resposta inválida da função de embedding.");
    }

    return embeddingData.data[0].embedding;
  } catch(error) {
    console.error("Erro ao gerar embedding:", error);
    throw error;
  }
}

// Busca documentos similares na base de conhecimento (RAG)
async function searchSimilarDocuments(
  queryEmbedding: number[],
  options: {
    limit: number;
    similarity_threshold: number;
  }
): Promise<any[]> {
  try {
    console.log('🔍 Chamando search_rag_knowledge com embedding de', queryEmbedding.length, 'dimensões');
    
    // CORREÇÃO: Usar a função correta que existe no banco
    const { data, error } = await supabaseAdmin.rpc('search_rag_knowledge', {
      query_embedding: queryEmbedding,
      similarity_threshold: options.similarity_threshold,
      match_count: options.limit
    });

    if (error) {
      console.error('❌ Erro na função search_rag_knowledge:', error);
      throw error;
    }
    
    console.log('✅ Busca RAG concluída:', data?.length || 0, 'documentos encontrados');
    return data || [];
  } catch (error) {
    console.error('Erro na busca por documentos similares:', error);
    // Se não há embeddings na base, retornar array vazio sem erro
    return [];
  }
}

// Busca o perfil e histórico recente do aluno
async function getStudentProfile(userId: string): Promise<any> {
    try {
        const { data, error } = await supabaseAdmin
            .from('essays')
            .select('tema, nota_geral, corrections(competencia, nota)')
            .eq('user_id', userId)
            .order('created_at', { ascending: false })
            .limit(3);

        if (error) throw error;
        if (!data) return { recent_essays: [] };

        const profile = {
            recent_essays: data.map(essay => ({
                theme: essay.tema,
                final_grade: essay.nota_geral,
                grades_by_competence: (essay.corrections as any[]).reduce((acc, corr) => {
                    acc[corr.competencia] = corr.nota;
                    return acc;
                }, {})
            }))
        };
        return profile;

    } catch (error) {
        console.error('Erro ao buscar perfil do aluno:', error);
        return { recent_essays: [] }; // Retorna perfil vazio em caso de erro
    }
}

// Constrói o prompt final a ser enviado para o modelo de linguagem
function buildFinalPrompt(
    systemPromptTemplate: string,
    userMessage: string,
    chatHistory: any[],
    ragContext: any[],
    studentProfile: any
): any[] {

    const ragString = ragContext.length > 0
        ? ragContext.map(doc => `- Título: ${doc.titulo || doc.title}\n- Conteúdo: ${doc.texto || doc.content}`).join('\n\n')
        : "Nenhum documento de apoio encontrado na base de conhecimento.";
    
    const profileString = studentProfile.recent_essays.length > 0
        ? JSON.stringify(studentProfile.recent_essays, null, 2)
        : "O aluno ainda não possui redações corrigidas.";

    const finalSystemPrompt = systemPromptTemplate
        .replace('{{rag_context}}', ragString)
        .replace('{{student_profile}}', profileString)
        .replace('{{chat_history}}', chatHistory.map(m => `${m.role}: ${m.content}`).join('\n'));
    
    const messages = [
        {
            role: 'system',
            content: finalSystemPrompt
        },
        ...chatHistory,
        {
            role: 'user',
            content: userMessage
        }
    ];

    return messages;
}

// Chama o modelo de linguagem via OpenRouter
async function callLLM(messages: any[], model: string, apiKey: string): Promise<string> {
  if (!apiKey) {
    throw new Error("A chave da API do OpenRouter não foi encontrada ou fornecida.");
  }
  if (!model) {
    throw new Error("O modelo de IA não foi especificado.");
  }

  try {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: model,
        messages: messages,
      })
    });

    if (!response.ok) {
      const errorData = await response.text();
      throw new Error(`Erro na API do OpenRouter: ${response.status} - ${errorData}`);
    }

    const data = await response.json();
    if (!data.choices || data.choices.length === 0 || !data.choices[0].message) {
      throw new Error("Resposta inválida da API do OpenRouter.");
    }
    return data.choices[0].message.content;

  } catch (error) {
    console.error("Erro ao chamar a API do OpenRouter:", error);
    throw new Error("Não foi possível obter uma resposta da IA.");
  }
} 