// Teste específico para sistema de cache do RAG Analytics
// Sprint 1: Infraestrutura Backend - Testes de Cache

import { assertEquals, assertExists } from "https://deno.land/std@0.168.0/testing/asserts.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";

Deno.test("Cache - Verificar tabela rag_analytics_cache", async () => {
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

  // Verificar se a tabela existe
  const { data, error } = await supabase
    .from('rag_analytics_cache')
    .select('*')
    .limit(1);

  console.log('Cache table check:', { data, error });

  assertEquals(error, null);
  // Data pode ser vazio se não há cache ainda
});

Deno.test("Cache - Limpeza de cache expirado", async () => {
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

  // Inserir entrada de cache expirada para teste
  const expiredTime = new Date(Date.now() - 24 * 60 * 60 * 1000); // 24h atrás
  
  const { error: insertError } = await supabase
    .from('rag_analytics_cache')
    .insert({
      cache_key: 'test_expired_entry',
      analytics_type: 'overview',
      data: { test: true },
      expires_at: expiredTime.toISOString()
    });

  console.log('Insert expired cache:', insertError);

  // Verificar se entrada foi inserida
  const { data: beforeCleanup } = await supabase
    .from('rag_analytics_cache')
    .select('*')
    .eq('cache_key', 'test_expired_entry');

  console.log('Before cleanup:', beforeCleanup);

  // Executar limpeza (seria feita automaticamente pela função)
  const { error: deleteError } = await supabase
    .from('rag_analytics_cache')
    .delete()
    .lt('expires_at', new Date().toISOString());

  assertEquals(deleteError, null);

  // Verificar se entrada expirada foi removida
  const { data: afterCleanup } = await supabase
    .from('rag_analytics_cache')
    .select('*')
    .eq('cache_key', 'test_expired_entry');

  assertEquals(afterCleanup?.length, 0);
});

Deno.test("Cache - Performance com múltiplas chamadas", async () => {
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

  const startTime = Date.now();

  // Primeira chamada - sem cache
  const { data: firstCall } = await supabase.functions.invoke('rag-analytics', {
    body: {
      type: 'overview',
      days_back: 7
    }
  });

  const firstCallTime = Date.now() - startTime;

  // Segunda chamada - com cache
  const secondStartTime = Date.now();
  const { data: secondCall } = await supabase.functions.invoke('rag-analytics', {
    body: {
      type: 'overview',
      days_back: 7
    }
  });

  const secondCallTime = Date.now() - secondStartTime;

  console.log('First call time:', firstCallTime, 'ms');
  console.log('Second call time:', secondCallTime, 'ms');
  console.log('First call cached:', firstCall?.cached);
  console.log('Second call cached:', secondCall?.cached);

  // Segunda chamada deve ser mais rápida (cache)
  assertEquals(secondCall?.cached, true);
  
  // Verificar se dados são consistentes
  assertEquals(firstCall?.data, secondCall?.data);
});

Deno.test("Cache - Diferentes chaves para diferentes parâmetros", async () => {
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

  // Chamada com parâmetros diferentes deve gerar cache separado
  const { data: call1 } = await supabase.functions.invoke('rag-analytics', {
    body: {
      type: 'overview',
      days_back: 7
    }
  });

  const { data: call2 } = await supabase.functions.invoke('rag-analytics', {
    body: {
      type: 'overview',
      days_back: 30
    }
  });

  const { data: call3 } = await supabase.functions.invoke('rag-analytics', {
    body: {
      type: 'performance',
      days_back: 7
    }
  });

  // Verificar que são caches diferentes
  console.log('Call 1 cached:', call1?.cached);
  console.log('Call 2 cached:', call2?.cached);
  console.log('Call 3 cached:', call3?.cached);

  // Primeira chamada de cada tipo não deve estar em cache
  assertEquals(call1?.cached, false);
  assertEquals(call2?.cached, false);
  assertEquals(call3?.cached, false);

  // Verificar se entradas foram criadas no cache
  const { data: cacheEntries } = await supabase
    .from('rag_analytics_cache')
    .select('cache_key, analytics_type')
    .gt('expires_at', new Date().toISOString());

  console.log('Cache entries:', cacheEntries);
  
  assertExists(cacheEntries);
  assertEquals(cacheEntries.length >= 3, true);
});