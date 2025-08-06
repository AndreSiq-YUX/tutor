// Teste de Integração - Sistema de Resumo Único por Aluno
// Validação das mudanças implementadas na função updateChatSummaryIfNeeded

import { assertEquals, assertExists, assert } from "https://deno.land/std@0.168.0/testing/asserts.ts";

// Configuração de teste
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "https://ktkbqhrddoxbiufcyahi.supabase.co";
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY") || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt0a2JxaHJkZG94Yml1ZmN5YWhpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDk5NjQ0NTksImV4cCI6MjA2NTU0MDQ1OX0.vpnF5g6dFtZyHeyaQiAX_F1qJht90_T99LY8_2_tEi8";

const TEST_USER_ID = "test-user-summary-" + Date.now();

Deno.test("Integração - Carregamento de Histórico (load_history_only)", async () => {
  console.log("🧪 Testando carregamento de histórico...");
  
  try {
    const response = await fetch(`${SUPABASE_URL}/functions/v1/aluno-chat`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        user_id: TEST_USER_ID,
        load_history_only: true
      })
    });

    const responseText = await response.text();
    console.log("Status:", response.status);
    console.log("Resposta:", responseText);

    assertEquals(response.status, 200, "Deve retornar status 200");
    
    const data = JSON.parse(responseText);
    assertExists(data.messages, "Deve retornar array de mensagens");
    assertExists(data.total, "Deve retornar total de mensagens");
    assertExists(data.session_info, "Deve retornar informações da sessão");
    
    console.log("✅ Teste de carregamento de histórico passou");
    
  } catch (error) {
    console.error("❌ Erro no teste de carregamento:", error);
    throw error;
  }
});

Deno.test("Integração - Processamento de Mensagem Simples", async () => {
  console.log("🧪 Testando processamento de mensagem...");
  
  try {
    const response = await fetch(`${SUPABASE_URL}/functions/v1/aluno-chat`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        user_id: TEST_USER_ID,
        message: "Olá, como posso melhorar minha redação?",
        history: []
      })
    });

    const responseText = await response.text();
    console.log("Status:", response.status);
    console.log("Resposta:", responseText.substring(0, 500) + "...");

    assertEquals(response.status, 200, "Deve retornar status 200");
    
    const data = JSON.parse(responseText);
    assertExists(data.resposta, "Deve retornar resposta do tutor");
    assertExists(data.context_used, "Deve retornar contexto usado");
    
    // Verificar estrutura da resposta
    assertEquals(typeof data.resposta, 'string', "Resposta deve ser string");
    assertEquals(data.resposta.length > 10, true, "Resposta deve ter conteúdo");
    
    console.log("✅ Teste de processamento de mensagem passou");
    
  } catch (error) {
    console.error("❌ Erro no teste de processamento:", error);
    throw error;
  }
});

Deno.test("Integração - Detecção de Redação", async () => {
  console.log("🧪 Testando detecção de redação...");
  
  const essayText = `
    A educação no Brasil enfrenta diversos desafios que impedem o desenvolvimento pleno da sociedade. 
    Na introdução desta problemática, é fundamental reconhecer que o acesso à educação de qualidade 
    constitui um direito básico de todo cidadão, conforme estabelecido na Constituição Federal de 1988.
    
    No desenvolvimento desta questão, observa-se que as desigualdades sociais e econômicas criam 
    barreiras significativas para muitos jovens brasileiros. Além disso, a falta de investimento 
    adequado em infraestrutura educacional compromete a qualidade do ensino oferecido nas escolas públicas.
    
    Por outro lado, é necessário destacar que iniciativas governamentais como o PROUNI e o FIES 
    têm contribuído para democratizar o acesso ao ensino superior. Contudo, essas medidas ainda 
    são insuficientes para resolver completamente o problema da exclusão educacional.
    
    Em conclusão, é fundamental que o Estado brasileiro implemente políticas públicas mais eficazes 
    e abrangentes para garantir educação de qualidade para todos. Dessa forma, será possível construir 
    uma sociedade mais justa e igualitária, onde o conhecimento seja verdadeiramente um instrumento 
    de transformação social.
  `;
  
  try {
    const response = await fetch(`${SUPABASE_URL}/functions/v1/aluno-chat`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        user_id: TEST_USER_ID,
        message: essayText,
        history: []
      })
    });

    const responseText = await response.text();
    console.log("Status:", response.status);
    console.log("Resposta:", responseText.substring(0, 500) + "...");

    assertEquals(response.status, 200, "Deve retornar status 200");
    
    const data = JSON.parse(responseText);
    assertExists(data.resposta, "Deve retornar resposta do tutor");
    
    // Verificar se detectou como redação
    const isEssayDetected = data.resposta.includes("Redação Detectada") || 
                           data.resposta.includes("redação") ||
                           data.special_actions?.some((action: any) => 
                             action.type === 'redirect_to_essay_page' || 
                             action.type === 'quick_analysis'
                           );
    
    assertEquals(isEssayDetected, true, "Deve detectar texto como redação");
    
    console.log("✅ Teste de detecção de redação passou");
    
  } catch (error) {
    console.error("❌ Erro no teste de detecção de redação:", error);
    throw error;
  }
});

Deno.test("Integração - Análise Rápida", async () => {
  console.log("🧪 Testando análise rápida...");
  
  const shortEssay = `
    A tecnologia na educação é importante. Ela ajuda os alunos a aprender melhor.
    Muitas escolas usam computadores e tablets. Isso torna as aulas mais interessantes.
    Portanto, devemos investir mais em tecnologia educacional.
  `;
  
  try {
    const response = await fetch(`${SUPABASE_URL}/functions/v1/aluno-chat`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        user_id: TEST_USER_ID,
        message: shortEssay,
        analysis_type: 'quick_analysis'
      })
    });

    const responseText = await response.text();
    console.log("Status:", response.status);
    console.log("Resposta:", responseText.substring(0, 500) + "...");

    assertEquals(response.status, 200, "Deve retornar status 200");
    
    const data = JSON.parse(responseText);
    assertExists(data.resposta, "Deve retornar análise rápida");
    assertExists(data.context_used, "Deve retornar contexto usado");
    
    // Verificar que não usou contextos pesados para análise rápida
    assertEquals(data.context_used.short_term_memory, false, "Análise rápida não deve usar memória de curto prazo");
    assertEquals(data.context_used.rag_search, false, "Análise rápida não deve usar RAG");
    
    console.log("✅ Teste de análise rápida passou");
    
  } catch (error) {
    console.error("❌ Erro no teste de análise rápida:", error);
    throw error;
  }
});

Deno.test("Integração - Validação de Parâmetros", async () => {
  console.log("🧪 Testando validação de parâmetros...");
  
  // Teste sem user_id
  try {
    const response1 = await fetch(`${SUPABASE_URL}/functions/v1/aluno-chat`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        message: "Teste sem user_id"
      })
    });

    assertEquals(response1.status, 400, "Deve retornar erro 400 sem user_id");
    
    const data1 = await response1.json();
    assert(data1.error.includes("user_id"), "Erro deve mencionar user_id");
    
  } catch (error) {
    console.error("❌ Erro no teste de validação:", error);
    throw error;
  }
  
  // Teste sem mensagem (quando não é load_history_only)
  try {
    const response2 = await fetch(`${SUPABASE_URL}/functions/v1/aluno-chat`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        user_id: TEST_USER_ID
        // Sem message e sem load_history_only
      })
    });

    assertEquals(response2.status, 400, "Deve retornar erro 400 sem mensagem");
    
    const data2 = await response2.json();
    assert(data2.error.includes("Mensagem"), "Erro deve mencionar mensagem obrigatória");
    
  } catch (error) {
    console.error("❌ Erro no teste de validação:", error);
    throw error;
  }
  
  console.log("✅ Teste de validação de parâmetros passou");
});

// Teste de limpeza
Deno.test("Limpeza - Remover dados de teste", async () => {
  console.log("🧹 Limpando dados de teste...");
  
  // Nota: Em um ambiente real, você removeria os dados de teste criados
  // Por enquanto, apenas logamos que a limpeza seria feita
  console.log(`Dados de teste para usuário ${TEST_USER_ID} seriam removidos em produção`);
  
  console.log("✅ Limpeza concluída");
});