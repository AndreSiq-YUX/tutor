// Edge Function: test-chat-table
// Função de teste para verificar problemas com a tabela chat_messages

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Credentials': 'true',
  'Access-Control-Max-Age': '86400'
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  try {
    console.log('=== TESTE DA TABELA CHAT_MESSAGES ===');

    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error('Supabase URL or Service Role Key not set');
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    const { user_id } = await req.json();

    const results = {
      user_id_received: user_id,
      user_id_type: typeof user_id,
      tests: {}
    };

    // Teste 1: Verificar se a tabela existe
    console.log('Teste 1: Verificando se a tabela existe...');
    try {
      const { count: totalCount, error: countError } = await supabase
        .from('chat_messages')
        .select('*', { count: 'exact', head: true });
      
      results.tests.table_exists = {
        success: !countError,
        total_messages: totalCount,
        error: countError?.message
      };
      console.log('Tabela existe:', !countError, 'Total:', totalCount);
    } catch (error) {
      results.tests.table_exists = {
        success: false,
        error: error.message
      };
    }

    // Teste 2: Buscar todas as mensagens (sem filtro)
    console.log('Teste 2: Buscando todas as mensagens...');
    try {
      const { data: allMessages, error: allError } = await supabase
        .from('chat_messages')
        .select('*')
        .limit(10);
      
      results.tests.all_messages = {
        success: !allError,
        count: allMessages?.length || 0,
        sample: allMessages?.slice(0, 2),
        error: allError?.message
      };
      console.log('Todas as mensagens:', allMessages?.length || 0);
    } catch (error) {
      results.tests.all_messages = {
        success: false,
        error: error.message
      };
    }

    // Teste 3: Buscar mensagens do usuário específico
    if (user_id) {
      console.log(`Teste 3: Buscando mensagens do usuário ${user_id}...`);
      try {
        const { data: userMessages, error: userError } = await supabase
          .from('chat_messages')
          .select('*')
          .eq('user_id', user_id);
        
        results.tests.user_messages = {
          success: !userError,
          count: userMessages?.length || 0,
          messages: userMessages,
          error: userError?.message
        };
        console.log('Mensagens do usuário:', userMessages?.length || 0);
      } catch (error) {
        results.tests.user_messages = {
          success: false,
          error: error.message
        };
      }
    }

    // Teste 4: Verificar estrutura da tabela
    console.log('Teste 4: Verificando estrutura da tabela...');
    try {
      const { data: structure, error: structError } = await supabase
        .rpc('get_table_structure', { table_name: 'chat_messages' })
        .single();
      
      results.tests.table_structure = {
        success: !structError,
        structure: structure,
        error: structError?.message
      };
    } catch (error) {
      // Se a função RPC não existir, tentar uma query simples
      try {
        const { data: sample, error: sampleError } = await supabase
          .from('chat_messages')
          .select('*')
          .limit(1)
          .single();
        
        results.tests.table_structure = {
          success: !sampleError,
          sample_columns: sample ? Object.keys(sample) : [],
          error: sampleError?.message
        };
      } catch (innerError) {
        results.tests.table_structure = {
          success: false,
          error: innerError.message
        };
      }
    }

    // Teste 5: Inserir e buscar uma mensagem de teste
    console.log('Teste 5: Inserindo mensagem de teste...');
    const testUserId = `test-${Date.now()}`;
    try {
      const { data: insertData, error: insertError } = await supabase
        .from('chat_messages')
        .insert({
          user_id: testUserId,
          session_id: 'test-session',
          role: 'user',
          mensagem: 'Mensagem de teste',
          modelo_usado: 'test',
          created_at: new Date().toISOString(),
          created_at: new Date().toISOString()
        })
        .select()
        .single();

      if (!insertError) {
        // Tentar buscar a mensagem inserida
        const { data: retrievedData, error: retrieveError } = await supabase
          .from('chat_messages')
          .select('*')
          .eq('user_id', testUserId);

        results.tests.insert_and_retrieve = {
          success: !retrieveError,
          inserted: insertData,
          retrieved: retrievedData,
          error: retrieveError?.message
        };

        // Limpar a mensagem de teste
        await supabase
          .from('chat_messages')
          .delete()
          .eq('user_id', testUserId);
      } else {
        results.tests.insert_and_retrieve = {
          success: false,
          error: insertError.message
        };
      }
    } catch (error) {
      results.tests.insert_and_retrieve = {
        success: false,
        error: error.message
      };
    }

    console.log('=== RESULTADOS DOS TESTES ===');
    console.log(JSON.stringify(results, null, 2));

    return new Response(
      JSON.stringify(results),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Erro geral nos testes:', error);
    return new Response(
      JSON.stringify({ 
        error: error.message,
        stack: error.stack 
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});