import { describe, it, expect, beforeAll, afterAll, beforeEach, afterEach } from 'vitest';
import { supabase } from '../../services/api';

// Teste end-to-end real com Supabase
// ATENÇÃO: Este teste requer conexão real com Supabase e pode modificar dados

describe('Chat Session E2E Tests', () => {
  const testUserId = `e2e-test-user-${Date.now()}`;
  let createdSessions: string[] = [];
  let createdMessages: string[] = [];

  beforeAll(async () => {
    // Verificar se temos conexão com Supabase
    try {
      const { data, error } = await supabase
        .from('chat_sessions')
        .select('count')
        .limit(1);
      
      if (error) {
        console.warn('Supabase não disponível para testes E2E:', error.message);
        return;
      }
    } catch (error) {
      console.warn('Pulando testes E2E - Supabase não disponível');
      return;
    }
  });

  afterAll(async () => {
    // Limpeza: remover dados de teste criados
    try {
      if (createdMessages.length > 0) {
        await supabase
          .from('chat_messages')
          .delete()
          .in('id', createdMessages);
      }

      if (createdSessions.length > 0) {
        await supabase
          .from('chat_sessions')
          .delete()
          .in('id', createdSessions);
      }

      // Remover usuário de teste se foi criado
      await supabase
        .from('users')
        .delete()
        .eq('id', testUserId);
    } catch (error) {
      console.warn('Erro na limpeza dos testes E2E:', error);
    }
  });

  beforeEach(() => {
    createdSessions = [];
    createdMessages = [];
  });

  // Implementação da função para teste E2E
  async function getOrCreateChatSessionE2E(userId: string): Promise<string> {
    try {
      // Buscar sessão ativa existente
      const { data: existingSession, error: searchError } = await supabase
        .from('chat_sessions')
        .select('id, message_count, last_activity')
        .eq('user_id', userId)
        .eq('status', 'active')
        .order('last_activity', { ascending: false })
        .limit(1)
        .single();

      if (searchError && searchError.code !== 'PGRST116') {
        console.error('Erro ao buscar sessão:', searchError);
      }

      // Se existe sessão ativa e tem menos de 50 mensagens, usar ela
      if (existingSession && existingSession.message_count < 50) {
        return existingSession.id;
      }

      // Se sessão existe mas tem muitas mensagens, arquivar ela
      if (existingSession && existingSession.message_count >= 50) {
        await supabase
          .from('chat_sessions')
          .update({ status: 'archived' })
          .eq('id', existingSession.id);
      }

      // Criar nova sessão
      const { data: newSession, error: createError } = await supabase
        .from('chat_sessions')
        .insert({
          user_id: userId,
          title: `Conversa E2E ${new Date().toLocaleDateString('pt-BR')}`,
          message_count: 0,
          status: 'active',
          last_activity: new Date().toISOString()
        })
        .select('id')
        .single();

      if (createError) {
        console.error('Erro ao criar sessão:', createError);
        return userId;
      }

      return newSession.id;

    } catch (error) {
      console.error('Erro na gestão de sessões:', error);
      return userId;
    }
  }

  it('deve criar nova sessão quando não existe sessão ativa', async () => {
    const sessionId = await getOrCreateChatSessionE2E(testUserId);
    
    expect(sessionId).toBeTruthy();
    expect(sessionId).not.toBe(testUserId); // Deve ser um ID de sessão real
    
    createdSessions.push(sessionId);

    // Verificar se a sessão foi criada no banco
    const { data: session, error } = await supabase
      .from('chat_sessions')
      .select('*')
      .eq('id', sessionId)
      .single();

    expect(error).toBeNull();
    expect(session).toBeTruthy();
    expect(session.user_id).toBe(testUserId);
    expect(session.status).toBe('active');
    expect(session.message_count).toBe(0);
  });

  it('deve reutilizar sessão existente com poucas mensagens', async () => {
    // Criar sessão inicial
    const { data: initialSession, error: createError } = await supabase
      .from('chat_sessions')
      .insert({
        user_id: testUserId,
        title: 'Sessão de Teste Reutilização',
        message_count: 10,
        status: 'active',
        last_activity: new Date().toISOString()
      })
      .select('id')
      .single();

    expect(createError).toBeNull();
    expect(initialSession).toBeTruthy();
    
    createdSessions.push(initialSession.id);

    // Tentar obter sessão - deve reutilizar a existente
    const sessionId = await getOrCreateChatSessionE2E(testUserId);
    
    expect(sessionId).toBe(initialSession.id);
  });

  it('deve arquivar sessão cheia e criar nova', async () => {
    // Criar sessão com muitas mensagens
    const { data: fullSession, error: createError } = await supabase
      .from('chat_sessions')
      .insert({
        user_id: testUserId,
        title: 'Sessão Cheia para Arquivar',
        message_count: 55,
        status: 'active',
        last_activity: new Date().toISOString()
      })
      .select('id')
      .single();

    expect(createError).toBeNull();
    expect(fullSession).toBeTruthy();
    
    createdSessions.push(fullSession.id);

    // Obter sessão - deve arquivar a antiga e criar nova
    const newSessionId = await getOrCreateChatSessionE2E(testUserId);
    
    expect(newSessionId).toBeTruthy();
    expect(newSessionId).not.toBe(fullSession.id);
    
    createdSessions.push(newSessionId);

    // Verificar se a sessão antiga foi arquivada
    const { data: archivedSession, error: archiveError } = await supabase
      .from('chat_sessions')
      .select('status')
      .eq('id', fullSession.id)
      .single();

    expect(archiveError).toBeNull();
    expect(archivedSession.status).toBe('archived');

    // Verificar se a nova sessão foi criada
    const { data: newSession, error: newError } = await supabase
      .from('chat_sessions')
      .select('*')
      .eq('id', newSessionId)
      .single();

    expect(newError).toBeNull();
    expect(newSession.status).toBe('active');
    expect(newSession.message_count).toBe(0);
  });

  it('deve funcionar com fluxo completo de chat', async () => {
    // 1. Obter sessão (deve criar nova)
    const sessionId = await getOrCreateChatSessionE2E(testUserId);
    expect(sessionId).toBeTruthy();
    createdSessions.push(sessionId);

    // 2. Simular adição de mensagens
    const messages = [
      { role: 'user', content: 'Olá, preciso de ajuda com redação' },
      { role: 'assistant', content: 'Olá! Como posso ajudar você?' },
      { role: 'user', content: 'Como escrever uma boa introdução?' },
      { role: 'assistant', content: 'Para uma boa introdução, você deve...' }
    ];

    for (const message of messages) {
      const { data: insertedMessage, error } = await supabase
        .from('chat_messages')
        .insert({
          user_id: testUserId,
          session_id: sessionId,
          role: message.role,
          mensagem: message.content,
          created_at: new Date().toISOString()
        })
        .select('id')
        .single();

      expect(error).toBeNull();
      expect(insertedMessage).toBeTruthy();
      createdMessages.push(insertedMessage.id);
    }

    // 3. Atualizar contador de mensagens na sessão
    await supabase
      .from('chat_sessions')
      .update({ 
        message_count: messages.length,
        last_activity: new Date().toISOString()
      })
      .eq('id', sessionId);

    // 4. Obter sessão novamente - deve reutilizar a mesma
    const reuseSessionId = await getOrCreateChatSessionE2E(testUserId);
    expect(reuseSessionId).toBe(sessionId);

    // 5. Verificar se as mensagens estão lá
    const { data: retrievedMessages, error: messagesError } = await supabase
      .from('chat_messages')
      .select('*')
      .eq('session_id', sessionId)
      .order('created_at', { ascending: true });

    expect(messagesError).toBeNull();
    expect(retrievedMessages).toHaveLength(messages.length);
    expect(retrievedMessages[0].mensagem).toBe('Olá, preciso de ajuda com redação');
    expect(retrievedMessages[1].role).toBe('assistant');
  });

  it('deve lidar com múltiplos usuários simultaneamente', async () => {
    const user1 = `${testUserId}-multi-1`;
    const user2 = `${testUserId}-multi-2`;
    const user3 = `${testUserId}-multi-3`;

    // Criar sessões para múltiplos usuários simultaneamente
    const [session1, session2, session3] = await Promise.all([
      getOrCreateChatSessionE2E(user1),
      getOrCreateChatSessionE2E(user2),
      getOrCreateChatSessionE2E(user3)
    ]);

    expect(session1).toBeTruthy();
    expect(session2).toBeTruthy();
    expect(session3).toBeTruthy();

    // Todos devem ser diferentes
    expect(session1).not.toBe(session2);
    expect(session2).not.toBe(session3);
    expect(session1).not.toBe(session3);

    createdSessions.push(session1, session2, session3);

    // Verificar se todas as sessões foram criadas corretamente
    const { data: sessions, error } = await supabase
      .from('chat_sessions')
      .select('*')
      .in('id', [session1, session2, session3]);

    expect(error).toBeNull();
    expect(sessions).toHaveLength(3);
    
    const userIds = sessions.map(s => s.user_id).sort();
    expect(userIds).toEqual([user1, user2, user3].sort());
  });

  it('deve manter performance adequada com muitas operações', async () => {
    const startTime = Date.now();
    const operations = [];

    // Executar 10 operações de criação/reutilização de sessão
    for (let i = 0; i < 10; i++) {
      operations.push(getOrCreateChatSessionE2E(`${testUserId}-perf-${i}`));
    }

    const results = await Promise.all(operations);
    const endTime = Date.now();
    const duration = endTime - startTime;

    // Todas as operações devem ter sucesso
    expect(results).toHaveLength(10);
    results.forEach(result => {
      expect(result).toBeTruthy();
      createdSessions.push(result);
    });

    // Performance deve ser razoável (menos de 5 segundos para 10 operações)
    expect(duration).toBeLessThan(5000);
    
    console.log(`Performance test: ${operations.length} operações em ${duration}ms`);
  });

  it('deve manter integridade dos dados sob concorrência', async () => {
    const concurrentUser = `${testUserId}-concurrent`;
    
    // Executar múltiplas operações simultâneas para o mesmo usuário
    const concurrentOperations = Array(5).fill(null).map(() => 
      getOrCreateChatSessionE2E(concurrentUser)
    );

    const results = await Promise.all(concurrentOperations);

    // Todas devem retornar o mesmo session_id (primeira criada, outras reutilizadas)
    const uniqueResults = [...new Set(results)];
    expect(uniqueResults).toHaveLength(1);
    
    createdSessions.push(uniqueResults[0]);

    // Verificar se apenas uma sessão foi criada no banco
    const { data: sessions, error } = await supabase
      .from('chat_sessions')
      .select('*')
      .eq('user_id', concurrentUser)
      .eq('status', 'active');

    expect(error).toBeNull();
    expect(sessions).toHaveLength(1);
  });
});