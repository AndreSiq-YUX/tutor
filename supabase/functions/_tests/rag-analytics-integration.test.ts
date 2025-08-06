// Teste de integração para rag-analytics Edge Function
// Sprint 1: Infraestrutura Backend - Testes

import { assertEquals, assertExists } from "https://deno.land/std@0.168.0/testing/asserts.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";

Deno.test("RAG Analytics - Overview", async () => {
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

  const { data, error } = await supabase.functions.invoke('rag-analytics', {
    body: {
      type: 'overview',
      days_back: 30
    }
  });

  console.log('Response:', data);
  console.log('Error:', error);

  assertEquals(error, null);
  assertExists(data);
  assertEquals(data.success, true);
  assertExists(data.data);
  assertExists(data.period);
  assertEquals(data.period.days_back, 30);
});

Deno.test("RAG Analytics - Performance", async () => {
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

  const { data, error } = await supabase.functions.invoke('rag-analytics', {
    body: {
      type: 'performance',
      days_back: 7
    }
  });

  console.log('Performance Response:', data);

  assertEquals(error, null);
  assertExists(data);
  assertEquals(data.success, true);
  assertExists(data.data);
  assertEquals(data.period.days_back, 7);
});

Deno.test("RAG Analytics - Usage with filters", async () => {
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

  const { data, error } = await supabase.functions.invoke('rag-analytics', {
    body: {
      type: 'usage',
      days_back: 30,
      content_type: 'cartilha',
      competencia: 'C1'
    }
  });

  console.log('Usage Response:', data);

  assertEquals(error, null);
  assertExists(data);
  assertEquals(data.success, true);
  assertExists(data.data);
});

Deno.test("RAG Analytics - Quality", async () => {
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

  const { data, error } = await supabase.functions.invoke('rag-analytics', {
    body: {
      type: 'quality',
      days_back: 30
    }
  });

  console.log('Quality Response:', data);

  assertEquals(error, null);
  assertExists(data);
  assertEquals(data.success, true);
  assertExists(data.data);
});

Deno.test("RAG Analytics - Trends", async () => {
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

  const { data, error } = await supabase.functions.invoke('rag-analytics', {
    body: {
      type: 'trends',
      days_back: 30
    }
  });

  console.log('Trends Response:', data);

  assertEquals(error, null);
  assertExists(data);
  assertEquals(data.success, true);
  assertExists(data.data);
});

Deno.test("RAG Analytics - Cache functionality", async () => {
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

  // Primeira chamada - deve gerar dados
  const { data: firstCall, error: firstError } = await supabase.functions.invoke('rag-analytics', {
    body: {
      type: 'overview',
      days_back: 30
    }
  });

  assertEquals(firstError, null);
  assertEquals(firstCall.cached, false);

  // Segunda chamada - deve usar cache
  const { data: secondCall, error: secondError } = await supabase.functions.invoke('rag-analytics', {
    body: {
      type: 'overview',
      days_back: 30
    }
  });

  assertEquals(secondError, null);
  assertEquals(secondCall.cached, true);
  assertEquals(firstCall.data, secondCall.data);
});

Deno.test("RAG Analytics - Invalid type", async () => {
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

  const { data, error } = await supabase.functions.invoke('rag-analytics', {
    body: {
      type: 'invalid_type',
      days_back: 30
    }
  });

  console.log('Invalid type response:', data);

  // Deve retornar erro
  assertEquals(data.success, false);
  assertExists(data.error);
});