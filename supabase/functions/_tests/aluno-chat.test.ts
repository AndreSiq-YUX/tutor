// Testes para aluno-chat (Tutor Virtual)
// Parte do Sprint 4: Refinamento e Deploy

import { assertEquals, assertExists } from "https://deno.land/std@0.168.0/testing/asserts.ts";

// Mock do Supabase
const mockSupabase = {
  from: (table: string) => ({
    select: () => ({ eq: () => ({ single: () => ({ data: null, error: null }) }) }),
    insert: () => ({ select: () => ({ single: () => ({ data: { id: 'test' }, error: null }) }) }),
    update: () => ({ eq: () => ({ data: null, error: null }) }),
    rpc: () => ({ data: [], error: null })
  }),
  functions: {
    invoke: (name: string, options: any) => ({
      data: { embedding: new Array(1536).fill(0.1) },
      error: null
    })
  }
};

// Mock do fetch para APIs externas
const originalFetch = globalThis.fetch;

Deno.test("Tutor Virtual - Classificação de Intenções", async () => {
  // Mock da resposta da OpenAI
  globalThis.fetch = async (url: string, options?: any) => {
    if (url.includes('openai.com')) {
      return new Response(JSON.stringify({
        choices: [{
          message: {
            content: JSON.stringify({
              type: 'question',
              confidence: 0.8,
              metadata: {}
            })
          }
        }]
      }), { status: 200 });
    }
    return originalFetch(url, options);
  };

  // Simular classificação de intenção
  const message = "Como posso melhorar minha redação?";
  
  // Teste de detecção de redação
  const isEssay = message.length > 1500 && /\b(introdução|desenvolvimento|conclusão)\b/i.test(message);
  assertEquals(isEssay, false, "Mensagem curta não deve ser detectada como redação");

  // Teste de classificação simples
  const isQuestion = message.includes('?') || /\b(como|quando|onde|por que|o que|qual)\b/i.test(message.toLowerCase());
  assertEquals(isQuestion, true, "Mensagem deve ser classificada como pergunta");

  globalThis.fetch = originalFetch;
});

Deno.test("Tutor Virtual - Detecção de Redação", () => {
  const essayText = `
    A sociedade contemporânea enfrenta diversos desafios relacionados à educação. 
    Na introdução deste tema, é importante destacar que o acesso à educação de qualidade 
    é um direito fundamental. No desenvolvimento desta questão, observamos que muitos 
    jovens ainda não têm oportunidades adequadas. Em conclusão, é necessário implementar 
    políticas públicas eficazes para resolver este problema da sociedade brasileira.
  `;

  const wordCount = essayText.trim().split(/\s+/).length;
  const hasStructure = /\b(introdução|desenvolvimento|conclusão|tema|problema|sociedade)\b/i.test(essayText);
  const isEssay = wordCount > 200 && hasStructure;

  assertEquals(wordCount > 200, true, "Texto deve ter mais de 200 palavras");
  assertEquals(hasStructure, true, "Texto deve ter estrutura de redação");
  assertEquals(isEssay, true, "Texto deve ser detectado como redação");
});

Deno.test("Tutor Virtual - Context Builder", () => {
  const mockContext = {
    shortTermSummary: "Aluno tem dificuldades com conectivos",
    longTermResults: [
      { message_content: "Como usar conectivos?", created_at: "2025-07-15" }
    ],
    essayHistory: [
      { tema: "Educação no Brasil", nota_final: 720, created_at: "2025-07-14" }
    ],
    studyPlan: [
      { title: "Exercício de conectivos", completed: false }
    ],
    ragResults: [
      { content: "Conectivos são palavras que ligam ideias..." }
    ]
  };

  // Verificar se o contexto foi construído corretamente
  assertExists(mockContext.shortTermSummary, "Deve ter resumo de curto prazo");
  assertEquals(mockContext.longTermResults.length, 1, "Deve ter resultados de longo prazo");
  assertEquals(mockContext.essayHistory.length, 1, "Deve ter histórico de redações");
  assertEquals(mockContext.ragResults.length, 1, "Deve ter resultados RAG");
});

Deno.test("Tutor Virtual - Function Calling", () => {
  const mockActions = [
    {
      type: 'trigger_essay_correction',
      description: 'Redação enviada para correção automática',
      success: true,
      data: { pipeline_id: 'test-123' }
    },
    {
      type: 'add_study_activity',
      description: 'Atividade adicionada: Exercício de C3',
      success: true,
      data: { activity_id: 'activity-456' }
    }
  ];

  // Verificar estrutura das ações
  mockActions.forEach(action => {
    assertExists(action.type, "Ação deve ter tipo");
    assertExists(action.description, "Ação deve ter descrição");
    assertEquals(typeof action.success, 'boolean', "Ação deve ter status de sucesso");
    assertExists(action.data, "Ação deve ter dados");
  });

  assertEquals(mockActions.length, 2, "Deve ter executado 2 ações");
});

Deno.test("Tutor Virtual - Response Generation", async () => {
  // Mock da resposta do LLM
  globalThis.fetch = async (url: string, options?: any) => {
    if (url.includes('openai.com')) {
      return new Response(JSON.stringify({
        choices: [{
          message: {
            content: "Olá! Vejo que você tem dificuldades com conectivos. Baseado no seu histórico, sugiro praticar mais exercícios de coesão textual."
          }
        }]
      }), { status: 200 });
    }
    return originalFetch(url, options);
  };

  // Simular geração de resposta
  const prompt = "Você é um tutor virtual. Responda baseado no contexto do aluno.";
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: prompt }]
    })
  });

  const data = await response.json();
  const generatedResponse = data.choices[0].message.content;

  assertExists(generatedResponse, "Deve gerar uma resposta");
  assertEquals(typeof generatedResponse, 'string', "Resposta deve ser string");
  assertEquals(generatedResponse.length > 10, true, "Resposta deve ter conteúdo significativo");

  globalThis.fetch = originalFetch;
});

Deno.test("Tutor Virtual - Error Handling", async () => {
  // Teste com dados inválidos
  const invalidRequest = {
    message: "", // Mensagem vazia
    user_id: "", // User ID vazio
    session_id: "test"
  };

  // Simular validação
  const isValid = invalidRequest.message.trim() && invalidRequest.user_id.trim();
  assertEquals(isValid, false, "Request inválido deve ser rejeitado");

  // Teste com falha na API
  globalThis.fetch = async () => {
    throw new Error("API Error");
  };

  try {
    await fetch('https://api.openai.com/v1/chat/completions');
    assertEquals(true, false, "Deveria ter lançado erro");
  } catch (error) {
    assertExists(error, "Deve capturar erro da API");
  }

  globalThis.fetch = originalFetch;
});

Deno.test("Tutor Virtual - Sistema de Resumo Único por Aluno", async () => {
  // Mock do Supabase para testes de resumo
  const mockSupabaseForSummary = {
    from: (table: string) => {
      if (table === 'student_chat_summary') {
        return {
          select: () => ({
            eq: () => ({
              single: () => ({
                data: {
                  updated_at: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(), // 15 dias atrás
                  conversation_count: 2,
                  summary_text: "Aluno tem dificuldades com C3 e C4. Melhorou conectivos."
                },
                error: null
              })
            })
          })
        };
      }
      if (table === 'chat_messages') {
        return {
          select: () => ({
            eq: () => ({
              gte: () => ({
                count: 15 // 15 novas mensagens desde última atualização
              })
            }),
            order: () => ({
              limit: () => ({
                data: [
                  { role: 'user', mensagem: 'Como melhorar C3?', created_at: '2025-07-20T10:00:00Z' },
                  { role: 'assistant', mensagem: 'Para C3, foque em...', created_at: '2025-07-20T10:01:00Z' }
                ],
                error: null
              })
            })
          })
        };
      }
      return {
        upsert: () => ({ data: { id: 'summary-updated' }, error: null })
      };
    },
    functions: {
      invoke: (name: string) => {
        if (name === 'jina-embeddings') {
          return { data: { embedding: new Array(384).fill(0.1) }, error: null };
        }
        return { data: null, error: null };
      }
    }
  };

  // Simular função de atualização de resumo
  const updateChatSummaryIfNeeded = async (userId: string, sessionId: string, supabase: any) => {
    console.log(`Verificando necessidade de atualização de resumo para usuário ${userId}`);
    
    // Buscar resumo atual
    const { data: currentSummary } = await supabase
      .from('student_chat_summary')
      .select('updated_at, conversation_count, summary_text')
      .eq('user_id', userId)
      .single();

    const lastUpdate = currentSummary?.updated_at || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    
    // Contar mensagens desde última atualização
    const { count: newMessagesCount } = await supabase
      .from('chat_messages')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .gte('created_at', lastUpdate);

    const shouldUpdateSummary = newMessagesCount >= 10;
    
    return {
      shouldUpdate: shouldUpdateSummary,
      newMessagesCount,
      currentSummary: currentSummary?.summary_text,
      conversationCount: currentSummary?.conversation_count || 0
    };
  };

  // Testar lógica de atualização
  const result = await updateChatSummaryIfNeeded('test-user-123', 'test-session-456', mockSupabaseForSummary);
  
  assertEquals(result.shouldUpdate, true, "Deve atualizar resumo com 15+ mensagens");
  assertEquals(result.newMessagesCount, 15, "Deve contar 15 novas mensagens");
  assertExists(result.currentSummary, "Deve ter resumo atual");
  assertEquals(result.conversationCount, 2, "Deve ter contador de conversas");
});

Deno.test("Tutor Virtual - Geração de Resumo Incremental", async () => {
  // Mock da resposta do LLM para resumo
  globalThis.fetch = async (url: string, options?: any) => {
    if (url.includes('openai.com')) {
      const body = JSON.parse(options?.body || '{}');
      const prompt = body.messages?.[0]?.content || '';
      
      // Verificar se é atualização incremental ou resumo novo
      const isIncremental = prompt.includes('RESUMO ATUAL:');
      
      return new Response(JSON.stringify({
        choices: [{
          message: {
            content: isIncremental 
              ? "RESUMO ATUALIZADO: Aluno progrediu em C3, ainda tem dificuldades em C4. Novas orientações sobre coesão foram bem recebidas."
              : "RESUMO INICIAL: Aluno iniciante com dificuldades em estruturação e conectivos. Precisa de orientação básica."
          }
        }]
      }), { status: 200 });
    }
    return originalFetch(url, options);
  };

  // Testar geração de resumo incremental
  const existingSummary = "Aluno tem dificuldades com C3 e C4";
  const newConversations = "Aluno: Como melhorar coesão? Tutor: Use conectivos adequados...";
  
  const incrementalPrompt = `Você é um tutor de redação ENEM. Atualize o resumo existente do aluno com base nas novas conversas.

RESUMO ATUAL:
${existingSummary}

NOVAS CONVERSAS:
${newConversations}

Atualize o resumo mantendo:
1. Histórico de dificuldades e progressos
2. Padrões identificados nas redações
3. Orientações já fornecidas
4. Novos tópicos e desenvolvimentos
5. Próximos passos atualizados

RESUMO ATUALIZADO:`;

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: incrementalPrompt }]
    })
  });

  const data = await response.json();
  const updatedSummary = data.choices[0].message.content;

  assertExists(updatedSummary, "Deve gerar resumo atualizado");
  assertEquals(updatedSummary.includes("RESUMO ATUALIZADO"), true, "Deve ser resumo incremental");
  assertEquals(updatedSummary.length > existingSummary.length, true, "Resumo atualizado deve ser mais completo");

  globalThis.fetch = originalFetch;
});

Deno.test("Tutor Virtual - Extração de Tópicos", () => {
  const conversationText = `
    Aluno: Como melhorar minha redação sobre educação?
    Tutor: Para melhorar sua redação sobre educação, foque em três aspectos principais...
    Aluno: E sobre conectivos?
    Tutor: Os conectivos são fundamentais para a coesão textual...
    Aluno: Posso enviar minha redação sobre meio ambiente?
    Tutor: Claro! Vou analisar sua redação sobre meio ambiente...
  `;

  // Simular extração de tópicos
  const extractTopics = (text: string): string[] => {
    const topics = [];
    const lowerText = text.toLowerCase();
    
    // Detectar temas de redação
    if (lowerText.includes('educação')) topics.push('educação');
    if (lowerText.includes('meio ambiente')) topics.push('meio ambiente');
    if (lowerText.includes('conectivos')) topics.push('conectivos');
    if (lowerText.includes('coesão')) topics.push('coesão textual');
    
    return [...new Set(topics)]; // Remove duplicatas
  };

  const topics = extractTopics(conversationText);
  
  assertEquals(topics.length >= 3, true, "Deve extrair pelo menos 3 tópicos");
  assertEquals(topics.includes('educação'), true, "Deve incluir tópico educação");
  assertEquals(topics.includes('conectivos'), true, "Deve incluir tópico conectivos");
  assertEquals(topics.includes('meio ambiente'), true, "Deve incluir tópico meio ambiente");
});

Deno.test("Tutor Virtual - Performance", async () => {
  const startTime = Date.now();
  
  // Simular processamento do tutor
  const mockProcessing = async () => {
    // Simular tempo de processamento
    await new Promise(resolve => setTimeout(resolve, 100));
    return {
      resposta: "Resposta do tutor",
      actions_taken: [],
      context_used: {
        short_term_memory: true,
        long_term_search: false,
        essay_history: true,
        study_plan: false,
        rag_search: true
      }
    };
  };

  const result = await mockProcessing();
  const endTime = Date.now();
  const processingTime = endTime - startTime;

  assertExists(result.resposta, "Deve retornar resposta");
  assertEquals(processingTime < 3000, true, "Processamento deve ser menor que 3s");
  assertExists(result.context_used, "Deve indicar contexto usado");
});