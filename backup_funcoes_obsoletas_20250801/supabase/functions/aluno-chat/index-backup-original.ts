import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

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
    const { message, history = [], user_id, analysis_type, load_history_only }: ChatRequest = await req.json();

    if (!user_id) {
      return new Response(
        JSON.stringify({ error: 'user_id é obrigatório' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // CARREGAMENTO DE HISTÓRICO - CORRIGIDO A ORDEM
    if (load_history_only || !message) {
      return await handleHistoryLoad(user_id, supabase);
    }

    if (!message) {
      return new Response(
        JSON.stringify({ error: 'Mensagem é obrigatória' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`🔍 Iniciando processamento com RAG...`);
    console.log(`📝 Mensagem: ${message.substring(0, 100)}...`);

    // Detectar se precisa de RAG
    const needsRAG = detectRAGNeed(message);
    console.log(`🎯 Precisa de RAG: ${needsRAG}`);

    let ragContext = '';
    if (needsRAG) {
      console.log('📚 Buscando contexto RAG...');
      
      try {
        const ragResponse = await supabase.functions.invoke('rag-search', {
          body: {
            message: message,
            user_id: user_id,
            chat_history: history.slice(-5)
          }
        });

        console.log('📊 Resposta RAG:', {
          error: ragResponse.error,
          hasData: !!ragResponse.data
        });

        if (ragResponse.data && !ragResponse.error) {
          // A função rag-search retorna { success: true, response: "..." }
          ragContext = ragResponse.data.response || '';
          console.log(`✅ Contexto RAG obtido: ${ragContext.length} caracteres`);
        } else {
          console.log('⚠️ RAG não retornou contexto válido, continuando sem RAG');
        }
      } catch (ragError) {
        console.error('❌ Erro na busca RAG:', ragError);
        console.log('⚠️ Continuando sem contexto RAG');
      }
    }

    // Gerar resposta com LLM usando configuração do banco
    console.log('🤖 Gerando resposta com LLM...');
    const llmResponse = await generateResponseWithLLM(message, history, ragContext, supabase);
    console.log(`✅ Resposta gerada: ${llmResponse.length} caracteres`);

    // Salvar mensagens
    console.log('💾 Salvando mensagens...');
    const sessionId = await saveMessages(user_id, message, llmResponse, supabase);
    console.log(`✅ Mensagens salvas na sessão: ${sessionId}`);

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
        suggested_actions: []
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

// CARREGAMENTO DE HISTÓRICO - CORRIGIDO A ORDEM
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
    .order('created_at', { ascending: true }) // MANTIDO: true para ordem cronológica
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
    'redação', 'enem', 'técnica', 'dica'
  ];
  
  const lowerMessage = message.toLowerCase();
  
  return ragKeywords.some(keyword => lowerMessage.includes(keyword)) || 
         message.includes('?');
}

// GERAÇÃO DE RESPOSTA COM LLM - USANDO CONFIGURAÇÃO DO BANCO
async function generateResponseWithLLM(message: string, history: Array<any>, ragContext: string, supabase: any): Promise<string> {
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

    console.log(`📝 Enviando para LLM: ${messages.length} mensagens`);

    // 5. Chamar OpenRouter
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKeyData.api_key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: routingData.model_id,
        messages: messages,
        max_tokens: 1000,
        temperature: 0.7
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`OpenRouter API error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    
    if (!data.choices || !data.choices[0] || !data.choices[0].message) {
      throw new Error('Resposta inválida da API');
    }

    return data.choices[0].message.content;

  } catch (error) {
    console.error('Erro ao gerar resposta:', error);
    return `Desculpe, tive um problema técnico. Mas posso te ajudar! 

Sobre o que você gostaria de conversar? Posso ajudar com:
- Dúvidas sobre as competências do ENEM
- Técnicas de redação
- Análise de temas
- Dicas de estudo

Tente reformular sua pergunta que eu respondo! 😊`;
  }
}

// SALVAR MENSAGENS
async function saveMessages(userId: string, userMessage: string, aiResponse: string, supabase: any): Promise<string> {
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
    let currentMessageCount = 0;

    if (sessionError && sessionError.code === 'PGRST116') {
      // Criar nova sessão
      const { data: newSession, error: createError } = await supabase
        .from('chat_sessions')
        .insert({
          user_id: userId,
          title: userMessage.substring(0, 50) + '...',
          status: 'active',
          message_count: 0,
          last_activity: new Date().toISOString()
        })
        .select('id')
        .single();

      if (createError) throw createError;
      sessionId = newSession.id;
    } else if (sessionError) {
      throw sessionError;
    } else {
      sessionId = activeSession.id;
      currentMessageCount = activeSession.message_count || 0;
    }

    // Salvar mensagem do usuário
    const { error: userMsgError } = await supabase
      .from('chat_messages')
      .insert({
        user_id: userId,
        session_id: sessionId,
        role: 'user',
        mensagem: userMessage,
        created_at: new Date().toISOString()
      });

    if (userMsgError) throw userMsgError;

    // Salvar resposta da IA
    const { error: aiMsgError } = await supabase
      .from('chat_messages')
      .insert({
        user_id: userId,
        session_id: sessionId,
        role: 'assistant',
        mensagem: aiResponse,
        created_at: new Date().toISOString()
      });

    if (aiMsgError) throw aiMsgError;

    // Atualizar contador da sessão (CORRIGIDO - sem supabase.raw)
    const newMessageCount = currentMessageCount + 2;
    const { error: updateError } = await supabase
      .from('chat_sessions')
      .update({
        message_count: newMessageCount,
        last_activity: new Date().toISOString()
      })
      .eq('id', sessionId);

    if (updateError) throw updateError;

    return sessionId;

  } catch (error) {
    console.error('Erro ao salvar mensagens:', error);
    throw error;
  }
}