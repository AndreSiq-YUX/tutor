import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { createAICostTracker, CostCalculator } from '../_shared/ai-cost-tracker.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Credentials': 'true',
  'Access-Control-Max-Age': '86400'
};

interface ChatRequest {
  message?: string;
  session_id?: string;
  user_id: string;
  history?: Array<{ role: string; content: string }>;
  analysis_type?: 'quick_analysis';
  load_history_only?: boolean;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  try {
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error('Supabase URL or Service Role Key not set');
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    const tracker = createAICostTracker(); // ← NOVO: Criar tracker
    const { message, history = [], user_id, analysis_type, load_history_only }: ChatRequest = await req.json();

    if (!user_id) {
      return new Response(
        JSON.stringify({ error: 'user_id é obrigatório' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // CARREGAMENTO DE HISTÓRICO - sem mudanças
    if (load_history_only || !message) {
      return await handleHistoryLoad(user_id, supabase);
    }

    if (!message) {
      return new Response(
        JSON.stringify({ error: 'Mensagem é obrigatória' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // ← NOVO: Verificar limites do usuário ANTES de processar
    const limits = await tracker.checkUserLimits(user_id);
    if (limits && !limits.within_limits) {
      console.log(`🚫 [CHAT-TRACKING] Limite de mensagens excedido para usuário ${user_id}`);
      return new Response(
        JSON.stringify({ 
          error: 'Limite de mensagens de chat excedido para seu plano',
          limits: limits,
          upgrade_required: true
        }),
        { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`✅ [CHAT-TRACKING] Usuário dentro dos limites: ${limits?.chat_messages_used || 0}/${limits?.chat_messages_limit || 0}`);

    // Detectar necessidade de RAG
    const needsRAG = detectRAGNeed(message);
    let ragContext = '';

    if (needsRAG) {
      console.log('🔍 Buscando contexto RAG...');
      ragContext = await searchRAGContext(message, supabase);
      console.log(`✅ Contexto RAG obtido: ${ragContext.length} caracteres`);
    }

    // Gerar resposta com LLM usando configuração do banco
    console.log('🤖 Gerando resposta com LLM...');
    const { response: llmResponse, usage, sessionId } = await generateResponseWithLLM(
      message, 
      history, 
      ragContext, 
      supabase,
      tracker, // ← NOVO: Passar tracker
      user_id  // ← NOVO: Passar user_id
    );
    console.log(`✅ Resposta gerada: ${llmResponse.length} caracteres`);

    return new Response(
      JSON.stringify({
        resposta: llmResponse,
        response: llmResponse,
        context_used: {
          short_term_memory: false,
          long_term_search: false,
          essay_history: false,
          study_plan: false,
          rag_search: needsRAG && !!ragContext
        },
        actions_taken: [],
        special_actions: [],
        suggested_actions: [],
        usage_info: { // ← NOVO: Informações de uso
          tokens_used: usage?.total_tokens || 0,
          cost_usd: usage?.cost_usd || 0,
          model_used: usage?.model_used || 'unknown',
          response_time_ms: usage?.response_time_ms || 0
        }
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('❌ Erro no chat:', error);
    return new Response(
      JSON.stringify({ error: error.message || 'Erro interno' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

// CARREGAMENTO DE HISTÓRICO - sem mudanças
async function handleHistoryLoad(user_id: string, supabase: any) {
  console.log(`=== CARREGANDO HISTÓRICO PARA USUÁRIO ${user_id} ===`);

  const { data: activeSession, error: sessionError } = await supabase
    .from('chat_sessions')
    .select('id, message_count, title')
    .eq('user_id', user_id)
    .eq('status', 'active')
    .order('last_activity', { ascending: false })
    .limit(1)
    .single();

  if (sessionError && sessionError.code !== 'PGRST116') {
    console.error('Erro ao buscar sessão ativa:', sessionError);
  }

  let sessionId = activeSession?.id;
  let query = supabase
    .from('chat_messages')
    .select('id, user_id, role, mensagem, session_id, created_at')
    .eq('user_id', user_id)
    .order('created_at', { ascending: true })
    .limit(50);

  if (sessionId) {
    query = query.eq('session_id', sessionId);
  }

  const { data: messages, error } = await query;

  if (error) {
    console.error('Erro ao carregar histórico:', error);
    return new Response(
      JSON.stringify({ error: 'Erro ao carregar histórico', details: error }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  const formattedMessages = (messages || []).map(msg => ({
    id: msg.id,
    role: msg.role,
    content: msg.mensagem,
    message: msg.mensagem,
    created_at: msg.created_at,
    session_id: msg.session_id
  }));

  console.log(`✅ Histórico carregado: ${formattedMessages.length} mensagens em ordem cronológica`);

  return new Response(
    JSON.stringify({
      messages: formattedMessages,
      total: formattedMessages.length,
      session_info: {
        session_id: sessionId,
        message_count: activeSession?.message_count || 0,
        title: activeSession?.title || 'Nova Conversa'
      }
    }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

// DETECÇÃO DE NECESSIDADE DE RAG
function detectRAGNeed(message: string): boolean {
  const ragKeywords = [
    'competência', 'c1', 'c2', 'c3', 'c4', 'c5',
    'como', 'o que é', 'explique', 'exemplo',
    'norma culta', 'tema', 'repertório', 'coesão', 'proposta',
    'introdução', 'desenvolvimento', 'conclusão',
    'argumentação', 'tese', 'antítese', 'síntese'
  ];

  return ragKeywords.some(keyword => 
    message.toLowerCase().includes(keyword.toLowerCase())
  );
}

// BUSCA DE CONTEXTO RAG
async function searchRAGContext(query: string, supabase: any): Promise<string> {
  try {
    const { data, error } = await supabase.rpc('rag_search', {
      query_text: query,
      match_threshold: 0.7,
      match_count: 3
    });

    if (error) {
      console.error('Erro na busca RAG:', error);
      return '';
    }

    if (!data || data.length === 0) {
      return '';
    }

    return data.map((item: any) => item.texto).join('\n\n');
  } catch (error) {
    console.error('Erro na busca RAG:', error);
    return '';
  }
}

// GERAÇÃO DE RESPOSTA COM LLM - COM TRACKING DE CUSTOS
async function generateResponseWithLLM(
  message: string, 
  history: Array<any>, 
  ragContext: string, 
  supabase: any,
  tracker: any, // ← NOVO
  userId: string // ← NOVO
): Promise<{ response: string; usage: any; sessionId: string }> {
  const startTime = Date.now();
  let modelUsed = 'gpt-4'; // Default
  let sessionId = '';

  try {
    // 1. Buscar configuração do chat (prompt e modelo) do banco de dados
    const { data: promptData, error: promptError } = await supabase
      .from('llm_prompts')
      .select('prompt_template')
      .eq('task_id', 'ia_chat')
      .single();

    if (promptError) throw new Error(`Erro ao buscar prompt: ${promptError.message}`);

    const { data: routingData, error: routingError } = await supabase
      .from('llm_routing_profiles')
      .select('model_id')
      .eq('task_id', 'ia_chat')
      .eq('ativo', true)
      .single();

    if (routingError) throw new Error(`Erro ao buscar modelo: ${routingError.message}`);

    modelUsed = routingData.model_id; // ← NOVO: Capturar modelo usado

    // 2. Buscar chave da API
    const { data: apiKeyData, error: apiKeyError } = await supabase
      .from('api_keys_config')
      .select('api_key')
      .eq('servico', 'openrouter')
      .eq('ativo', true)
      .single();

    if (apiKeyError) throw new Error(`Erro ao buscar API key: ${apiKeyError.message}`);

    // 3. Construir prompt do sistema
    let systemPrompt = promptData.prompt_template || `Você é um tutor virtual especializado em redação ENEM. Seja didático, motivador e preciso.

SUAS CARACTERÍSTICAS:
- Especialista em todas as 5 competências do ENEM
- Linguagem clara e acessível para estudantes
- Sempre positivo e encorajador
- Foca em soluções práticas

COMO RESPONDER:
- Seja direto e objetivo
- Use exemplos quando necessário
- Mantenha tom conversacional
- Ofereça dicas práticas`;

    if (ragContext) {
      systemPrompt += `\n\nCONTEXTO DA BASE DE CONHECIMENTO:\n${ragContext}`;
    }

    // 4. Construir mensagens para o LLM
    const messages = [
      { role: 'system', content: systemPrompt },
      ...history.slice(-5), // Últimas 5 mensagens do histórico
      { role: 'user', content: message }
    ];

    console.log(`📝 [CHAT-TRACKING] Enviando para LLM: ${messages.length} mensagens`);

    // ← NOVO: Preparar dados para tracking
    const requestId = `chat-${userId}-${Date.now()}`;

    // 5. Chamar OpenRouter
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKeyData.api_key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: modelUsed,
        messages: messages,
        max_tokens: 1000,
        temperature: 0.7
      })
    });

    const responseTime = Date.now() - startTime;

    if (!response.ok) {
      const errorText = await response.text();
      const error = `OpenRouter API error: ${response.status} - ${errorText}`;
      
      // ← NOVO: Registrar erro
      await tracker.logTutorChatUsage(
        userId, 
        'session-temp', 
        modelUsed, 
        0, 0, 0, 
        !!ragContext, false, [], 
        undefined, false, error
      );
      
      throw new Error(error);
    }

    const data = await response.json();
    
    if (!data.choices || !data.choices[0] || !data.choices[0].message) {
      const error = 'Resposta inválida da API';
      
      // ← NOVO: Registrar erro
      await tracker.logTutorChatUsage(
        userId, 
        'session-temp', 
        modelUsed, 
        0, 0, 0, 
        !!ragContext, false, [], 
        undefined, false, error
      );
      
      throw new Error(error);
    }

    const aiResponse = data.choices[0].message.content;

    // ← NOVO: Extrair dados de uso
    const usage = data.usage || {};
    const inputTokens = usage.prompt_tokens || 0;
    const outputTokens = usage.completion_tokens || 0;
    const cost = CostCalculator.calculateCost(inputTokens, outputTokens, modelUsed);

    // Salvar mensagens e obter session_id
    sessionId = await saveMessages(userId, message, aiResponse, supabase);

    // ← NOVO: Registrar uso bem-sucedido
    await tracker.logTutorChatUsage(
      userId,
      sessionId,
      modelUsed,
      inputTokens,
      outputTokens,
      aiResponse.length,
      !!ragContext,
      false, // memory_used - implementar se necessário
      [], // function_calls - implementar se necessário
      undefined, // message_id - pode ser obtido do saveMessages se necessário
      true,
      undefined
    );

    console.log(`💰 [CHAT-TRACKING] Custo registrado: $${cost} (${inputTokens}+${outputTokens} tokens)`);

    return {
      response: aiResponse,
      usage: {
        prompt_tokens: inputTokens,
        completion_tokens: outputTokens,
        total_tokens: inputTokens + outputTokens,
        cost_usd: cost,
        model_used: modelUsed,
        response_time_ms: responseTime
      },
      sessionId
    };

  } catch (error) {
    console.error('Erro ao gerar resposta:', error);
    
    // ← NOVO: Registrar erro se ainda não foi registrado
    if (!error.message.includes('OpenRouter API error') && !error.message.includes('Resposta inválida')) {
      await tracker.logTutorChatUsage(
        userId, 
        sessionId || 'session-error', 
        modelUsed, 
        0, 0, 0, 
        !!ragContext, false, [], 
        undefined, false, error.message
      );
    }

    // Retornar resposta de fallback
    const fallbackResponse = `Desculpe, tive um problema técnico. Mas posso te ajudar! 

Sobre o que você gostaria de conversar? Posso ajudar com:
- Dúvidas sobre as competências do ENEM
- Técnicas de redação
- Análise de temas
- Dicas de estudo

Tente reformular sua pergunta que eu respondo! 😊`;

    return {
      response: fallbackResponse,
      usage: {
        prompt_tokens: 0,
        completion_tokens: 0,
        total_tokens: 0,
        cost_usd: 0,
        model_used: modelUsed,
        response_time_ms: Date.now() - startTime
      },
      sessionId: sessionId || 'session-fallback'
    };
  }
}

// SALVAR MENSAGENS - COM RETORNO DO SESSION_ID
async function saveMessages(
  userId: string, 
  userMessage: string, 
  aiResponse: string, 
  supabase: any
): Promise<string> {
  try {
    // Buscar ou criar sessão ativa
    let { data: activeSession, error: sessionError } = await supabase
      .from('chat_sessions')
      .select('id, message_count')
      .eq('user_id', userId)
      .eq('status', 'active')
      .order('last_activity', { ascending: false })
      .limit(1)
      .single();

    let sessionId: string;

    if (sessionError && sessionError.code === 'PGRST116') {
      // Criar nova sessão
      const { data: newSession, error: createError } = await supabase
        .from('chat_sessions')
        .insert({
          user_id: userId,
          title: userMessage.substring(0, 50) + '...',
          message_count: 0,
          status: 'active'
        })
        .select('id')
        .single();

      if (createError) throw createError;
      sessionId = newSession.id;
    } else if (sessionError) {
      throw sessionError;
    } else {
      sessionId = activeSession.id;
    }

    // Salvar mensagem do usuário
    const { data: userMsg, error: userError } = await supabase
      .from('chat_messages')
      .insert({
        user_id: userId,
        session_id: sessionId,
        role: 'user',
        mensagem: userMessage,
        modelo_usado: 'user'
      })
      .select('id')
      .single();

    if (userError) throw userError;

    // Salvar resposta da IA
    const { data: aiMsg, error: aiError } = await supabase
      .from('chat_messages')
      .insert({
        user_id: userId,
        session_id: sessionId,
        role: 'assistant',
        mensagem: aiResponse,
        modelo_usado: 'tutor_virtual'
      })
      .select('id')
      .single();

    if (aiError) throw aiError;

    // Atualizar contadores da sessão
    await supabase
      .from('chat_sessions')
      .update({
        message_count: (activeSession?.message_count || 0) + 2,
        last_activity: new Date().toISOString()
      })
      .eq('id', sessionId);

    return sessionId;

  } catch (error) {
    console.error('Erro ao salvar mensagens:', error);
    throw error;
  }
}