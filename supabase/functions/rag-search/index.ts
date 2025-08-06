/// <reference types="https://deno.land/x/service_worker@0.1.0/lib.d.ts" />
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0"
import { corsHeaders } from "../_shared/cors.ts"
import { createAICostTracker, CostCalculator } from '../_shared/ai-cost-tracker.ts'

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
    const tracker = createAICostTracker(); // ← NOVO: Criar tracker

    console.log('🔍 [RAG-TRACKING] RAG-Search iniciado:', { message, query, user_id, chat_history_length: chat_history.length });

    // Aceitar tanto 'message' quanto 'query' para compatibilidade
    const searchQuery = message || query;

    if (!searchQuery || !user_id) {
      console.error('❌ Parâmetros obrigatórios ausentes:', { searchQuery: !!searchQuery, user_id: !!user_id });
      return new Response(
        JSON.stringify({ error: '`message` ou `query` e `user_id` são obrigatórios' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('✅ [RAG-TRACKING] Parâmetros validados, query:', searchQuery.substring(0, 100));

    // 1. Obter configurações dinâmicas do banco de dados
    console.log('📋 [RAG-TRACKING] Buscando configurações do banco...');
    const { systemPromptTemplate, model } = await getChatConfig();
    console.log('✅ [RAG-TRACKING] Configurações obtidas:', { model });

    console.log('🔑 [RAG-TRACKING] Buscando chaves de API...');
    const openRouterApiKey = await getApiKey('openrouter');
    const jinaApiKey = await getApiKey('jina');
    console.log('✅ [RAG-TRACKING] Chaves de API obtidas');

    // 2. Gerar embedding para a mensagem do usuário
    console.log('🧠 [RAG-TRACKING] Gerando embedding...');
    const { embedding: queryEmbedding, usage: embeddingUsage } = await generateQueryEmbedding(
      searchQuery, 
      jinaApiKey,
      tracker, // ← NOVO: Passar tracker
      user_id  // ← NOVO: Passar user_id
    );
    console.log('✅ [RAG-TRACKING] Embedding gerado:', queryEmbedding.length, 'dimensões');

    // 3. Buscar documentos similares (apenas documentos com embeddings processados)
    console.log('🔍 [RAG-TRACKING] Buscando documentos similares...');
    const relevantDocs = await searchSimilarDocuments(searchQuery, queryEmbedding);
    console.log('✅ [RAG-TRACKING] Documentos encontrados:', relevantDocs.length);

    // 4. Construir contexto RAG
    const ragContext = buildRAGContext(relevantDocs);
    console.log('📝 [RAG-TRACKING] Contexto RAG construído:', ragContext.length, 'caracteres');

    // 5. Montar mensagens finais
    const finalMessages = buildFinalMessages(systemPromptTemplate, ragContext, searchQuery, chat_history);
    console.log('✅ [RAG-TRACKING] Prompt montado:', finalMessages.length, 'mensagens');

    // 6. Chamar o modelo de linguagem via OpenRouter com config dinâmica
    console.log('🤖 [RAG-TRACKING] Chamando LLM...');
    const { response: aiResponse, usage: llmUsage } = await callLLM(
      finalMessages, 
      model, 
      openRouterApiKey,
      tracker, // ← NOVO: Passar tracker
      user_id, // ← NOVO: Passar user_id
      searchQuery // ← NOVO: Passar query para contexto
    );
    console.log('✅ [RAG-TRACKING] Resposta do LLM obtida:', aiResponse.length, 'caracteres');

    // 7. Registrar query no log para analytics
    await logRAGQuery(searchQuery, user_id, relevantDocs.length);

    // ← NOVO: Calcular custos totais
    const totalCost = (embeddingUsage?.cost_usd || 0) + (llmUsage?.cost_usd || 0);
    const totalTokens = (embeddingUsage?.total_tokens || 0) + (llmUsage?.total_tokens || 0);

    console.log(`💰 [RAG-TRACKING] Custo total: $${totalCost} (${totalTokens} tokens)`);

    return new Response(
      JSON.stringify({
        response: aiResponse,
        context_used: ragContext.length > 0,
        documents_found: relevantDocs.length,
        usage_info: { // ← NOVO: Informações de uso
          total_cost_usd: totalCost,
          total_tokens: totalTokens,
          embedding_cost: embeddingUsage?.cost_usd || 0,
          llm_cost: llmUsage?.cost_usd || 0,
          model_used: model,
          operations: ['embedding_generation', 'rag_search', 'llm_generation']
        }
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('❌ [RAG-TRACKING] Erro no RAG-Search:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

// Função para obter configurações do chat
async function getChatConfig() {
  try {
    // Buscar prompt do sistema
    const { data: promptData, error: promptError } = await supabaseAdmin
      .from('llm_prompts')
      .select('prompt_template')
      .eq('task_id', 'rag_chat')
      .eq('status', 'ativo')
      .single();

    // Buscar modelo configurado
    const { data: routingData, error: routingError } = await supabaseAdmin
      .from('llm_routing_profiles')
      .select('model_id')
      .eq('task_id', 'rag_chat')
      .eq('ativo', true)
      .single();

    const systemPromptTemplate = promptData?.prompt_template || `Você é um tutor especializado em redação ENEM. Use o contexto fornecido para responder de forma precisa e didática.

CONTEXTO DA BASE DE CONHECIMENTO:
{context}

Responda de forma clara, didática e motivadora. Se o contexto não contém informações suficientes, diga que precisa de mais detalhes.`;

    const model = routingData?.model_id || 'gpt-3.5-turbo';

    return { systemPromptTemplate, model };
  } catch (error) {
    console.error('Erro ao buscar configurações:', error);
    // Retornar configurações padrão
    return {
      systemPromptTemplate: `Você é um tutor especializado em redação ENEM. Use o contexto fornecido para responder de forma precisa e didática.

CONTEXTO DA BASE DE CONHECIMENTO:
{context}

Responda de forma clara, didática e motivadora.`,
      model: 'gpt-3.5-turbo'
    };
  }
}

// Função para obter chave da API
async function getApiKey(service: string): Promise<string> {
  const { data, error } = await supabaseAdmin
    .from('api_keys_config')
    .select('api_key')
    .eq('servico', service)
    .eq('ativo', true)
    .single();

  if (error || !data) {
    throw new Error(`Chave da API para ${service} não encontrada`);
  }

  return data.api_key;
}

// Função para gerar embedding da query - COM TRACKING
async function generateQueryEmbedding(
  query: string, 
  apiKey: string,
  tracker: any, // ← NOVO
  userId: string // ← NOVO
): Promise<{ embedding: number[]; usage: any }> {
  try {
    // Chamar função de embeddings com tracking
    const { data: embeddingData, error: embeddingError } = await supabaseAdmin.functions.invoke('jina-embeddings', {
      body: { 
        input: [query],
        user_id: userId // ← NOVO: Passar user_id para tracking
      }
    });

    if (embeddingError) {
      console.error('❌ [RAG-TRACKING] Erro no embedding:', embeddingError);
      throw new Error(`Erro ao gerar embedding: ${embeddingError.message}`);
    }

    if (!embeddingData?.data?.[0]?.embedding) {
      throw new Error('Embedding não foi gerado corretamente');
    }

    return {
      embedding: embeddingData.data[0].embedding,
      usage: embeddingData.usage_info || {}
    };

  } catch (error) {
    console.error('❌ [RAG-TRACKING] Erro ao gerar embedding:', error);
    throw new Error(`Falha ao gerar embedding: ${error.message}`);
  }
}

// Função para buscar documentos similares (apenas documentos com embeddings processados)
async function searchSimilarDocuments(query: string, embedding: number[]) {
  try {
    const { data, error } = await supabaseAdmin.rpc('rag_search', {
      query_embedding: embedding,
      similarity_threshold: 0.7,
      match_count: 5,
      content_types: [],
      competencias: [],
      include_metadata: true
    });

    if (error) {
      console.error('❌ [RAG-TRACKING] Erro na busca:', error);
      throw new Error(`Erro na busca de documentos: ${error.message}`);
    }

    // Filtrar apenas documentos com embeddings válidos
    const validDocs = (data || []).filter(doc => doc.similarity > 0.7);
    
    return validDocs;
  } catch (error) {
    console.error('❌ [RAG-TRACKING] Erro ao buscar documentos:', error);
    return [];
  }
}

// Função para construir contexto RAG
function buildRAGContext(documents: any[]): string {
  if (!documents || documents.length === 0) {
    return 'Nenhum documento relevante encontrado na base de conhecimento.';
  }

  return documents
    .map((doc, index) => `[${index + 1}] ${doc.titulo}: ${doc.texto}`)
    .join('\n\n');
}

// Função para montar mensagens finais
function buildFinalMessages(
  systemPromptTemplate: string,
  ragContext: string,
  query: string,
  chatHistory: any[]
) {
  const systemPrompt = systemPromptTemplate.replace('{context}', ragContext);
  
  const messages = [
    { role: 'system', content: systemPrompt }
  ];

  // Adicionar histórico recente (últimas 3 mensagens)
  const recentHistory = chatHistory.slice(-3);
  messages.push(...recentHistory);

  // Adicionar pergunta atual
  messages.push({ role: 'user', content: query });

  return messages;
}

// Chama o modelo de linguagem via OpenRouter - COM TRACKING
async function callLLM(
  messages: any[], 
  model: string, 
  apiKey: string,
  tracker: any, // ← NOVO
  userId: string, // ← NOVO
  query: string // ← NOVO
): Promise<{ response: string; usage: any }> {
  if (!apiKey) {
    throw new Error("A chave da API do OpenRouter não foi encontrada ou fornecida.");
  }
  if (!model) {
    throw new Error("Modelo não especificado.");
  }

  const startTime = Date.now();
  const requestId = `rag-${userId}-${Date.now()}`;

  try {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://tutor1000.com',
        'X-Title': 'Tutor1000 RAG Search'
      },
      body: JSON.stringify({
        model: model,
        messages: messages,
        temperature: 0.7,
        max_tokens: 1000
      })
    });

    const responseTime = Date.now() - startTime;

    if (!response.ok) {
      const errorData = await response.text();
      const error = `Erro na API do OpenRouter: ${response.status} - ${errorData}`;
      
      // ← NOVO: Registrar erro
      await tracker.logAPIUsage({
        user_id: userId,
        service_type: 'rag_search',
        function_name: 'rag-search',
        model_used: model,
        input_tokens: 0,
        output_tokens: 0,
        cost_usd: 0,
        request_id: requestId,
        response_time_ms: responseTime,
        success: false,
        error_message: error,
        api_provider: 'openrouter',
        model_config: {
          temperature: 0.7,
          max_tokens: 1000
        },
        request_metadata: {
          query_length: query.length,
          messages_count: messages.length
        }
      });
      
      throw new Error(error);
    }

    const data = await response.json();
    if (!data.choices || data.choices.length === 0 || !data.choices[0].message) {
      const error = "Resposta inválida da API do OpenRouter.";
      
      // ← NOVO: Registrar erro
      await tracker.logAPIUsage({
        user_id: userId,
        service_type: 'rag_search',
        function_name: 'rag-search',
        model_used: model,
        input_tokens: data.usage?.prompt_tokens || 0,
        output_tokens: data.usage?.completion_tokens || 0,
        cost_usd: 0,
        request_id: requestId,
        response_time_ms: responseTime,
        success: false,
        error_message: error,
        api_provider: 'openrouter'
      });
      
      throw new Error(error);
    }

    const aiResponse = data.choices[0].message.content;

    // ← NOVO: Extrair dados de uso e calcular custo
    const usage = data.usage || {};
    const inputTokens = usage.prompt_tokens || 0;
    const outputTokens = usage.completion_tokens || 0;
    const cost = CostCalculator.calculateCost(inputTokens, outputTokens, model);

    // ← NOVO: Registrar uso bem-sucedido
    await tracker.logAPIUsage({
      user_id: userId,
      service_type: 'rag_search',
      function_name: 'rag-search',
      model_used: model,
      input_tokens: inputTokens,
      output_tokens: outputTokens,
      cost_usd: cost,
      request_id: requestId,
      response_time_ms: responseTime,
      success: true,
      api_provider: 'openrouter',
      model_config: {
        temperature: 0.7,
        max_tokens: 1000
      },
      request_metadata: {
        query_length: query.length,
        messages_count: messages.length,
        response_length: aiResponse.length
      }
    });

    console.log(`💰 [RAG-TRACKING] LLM custo: $${cost} (${inputTokens}+${outputTokens} tokens)`);

    return {
      response: aiResponse,
      usage: {
        prompt_tokens: inputTokens,
        completion_tokens: outputTokens,
        total_tokens: inputTokens + outputTokens,
        cost_usd: cost,
        model_used: model,
        response_time_ms: responseTime
      }
    };

  } catch (error) {
    // ← NOVO: Registrar erro se ainda não foi registrado
    if (!error.message.includes('Erro na API do OpenRouter') && !error.message.includes('Resposta inválida')) {
      await tracker.logAPIUsage({
        user_id: userId,
        service_type: 'rag_search',
        function_name: 'rag-search',
        model_used: model,
        input_tokens: 0,
        output_tokens: 0,
        cost_usd: 0,
        request_id: requestId,
        response_time_ms: Date.now() - startTime,
        success: false,
        error_message: error.message,
        api_provider: 'openrouter'
      });
    }
    
    console.error("❌ [RAG-TRACKING] Erro ao chamar a API do OpenRouter:", error);
    throw new Error("Não foi possível obter uma resposta da IA.");
  }
}

// Função para registrar query no log
async function logRAGQuery(query: string, userId: string, resultsCount: number) {
  try {
    await supabaseAdmin
      .from('rag_queries')
      .insert({
        query_text: query,
        user_id: userId,
        results_count: resultsCount,
        response_time_ms: 0 // Será atualizado se necessário
      });
  } catch (error) {
    console.error('❌ [RAG-TRACKING] Erro ao registrar query:', error);
    // Não falhar a requisição por causa do log
  }
}
