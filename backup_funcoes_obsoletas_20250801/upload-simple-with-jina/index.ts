// Edge Function: upload-simple-with-jina
// Upload simplificado com Jina embeddings (sem chunking complexo)

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    console.log('🚀 [UPLOAD-SIMPLE-JINA] Iniciando upload simplificado com Jina');

    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    const requestData = await req.json();

    const { title, content, content_type } = requestData;

    if (!title || !content || !content_type) {
      throw new Error('Campos obrigatórios: title, content, content_type');
    }

    console.log(`📄 [UPLOAD-SIMPLE-JINA] Processando: ${title}`);

    // 1. Buscar API key do Jina
    console.log('🔑 [UPLOAD-SIMPLE-JINA] Buscando API key...');
    const { data: apiKeyData, error: apiKeyError } = await supabase
      .from('api_keys_config')
      .select('api_key')
      .eq('servico', 'jina')
      .eq('ativo', true)
      .single();

    if (apiKeyError || !apiKeyData) {
      throw new Error(`API key não encontrada: ${apiKeyError?.message}`);
    }

    const JINA_API_KEY = apiKeyData.api_key;
    console.log('✅ [UPLOAD-SIMPLE-JINA] API key encontrada');

    // 2. Gerar embedding (sem chunking - documento inteiro)
    console.log('🧠 [UPLOAD-SIMPLE-JINA] Gerando embedding...');
    
    // Limitar conteúdo para evitar problemas de tamanho
    const contentForEmbedding = content.substring(0, 2000);
    
    const response = await fetch('https://api.jina.ai/v1/embeddings', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${JINA_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'jina-embeddings-v3',
        input: [contentForEmbedding],
        dimensions: 1024
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Jina API error: ${response.status} - ${errorText}`);
    }

    const result = await response.json();
    const embedding = result.data[0].embedding;

    console.log(`✅ [UPLOAD-SIMPLE-JINA] Embedding gerado: ${embedding.length} dimensões`);

    // 3. Salvar na base de dados
    console.log('💾 [UPLOAD-SIMPLE-JINA] Salvando na base...');
    
    const { data: documentData, error: documentError } = await supabase
      .from('rag_knowledge_base')
      .insert({
        titulo: title,
        texto: content,
        content_type,
        embedding: `[${embedding.join(',')}]`,
        uploaded_by: '9c53efb7-cbb6-4ada-a199-53e9b6a884a7',
        processing_status: 'active',
        upload_date: new Date().toISOString(),
        access_count: 0,
        is_active: true
      })
      .select('id')
      .single();

    if (documentError) {
      console.error('❌ [UPLOAD-SIMPLE-JINA] Erro na inserção:', documentError);
      throw new Error(`Erro ao salvar: ${documentError.message}`);
    }

    console.log(`🎉 [UPLOAD-SIMPLE-JINA] Documento salvo: ${documentData.id}`);

    return new Response(
      JSON.stringify({
        success: true,
        document_id: documentData.id,
        embedding_dimensions: embedding.length,
        message: 'Upload com Jina embeddings funcionou!'
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('❌ [UPLOAD-SIMPLE-JINA] Erro:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message,
        stack: error.stack
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});