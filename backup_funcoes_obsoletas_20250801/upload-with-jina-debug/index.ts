// Edge Function: upload-with-jina-debug
// Debug da integração upload + jina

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
    console.log('🔥 [UPLOAD-DEBUG] Iniciando upload com debug');

    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error('Supabase não configurado');
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    const requestData = await req.json();

    console.log('📥 [UPLOAD-DEBUG] Dados recebidos:', {
      hasTitle: !!requestData.title,
      hasContent: !!requestData.content,
      contentLength: requestData.content?.length
    });

    const { title, content, content_type } = requestData;

    if (!title || !content || !content_type) {
      throw new Error('Campos obrigatórios faltando');
    }

    console.log('✅ [UPLOAD-DEBUG] Validação básica passou');

    // Teste simples de chunking
    const chunks = [{ content: content.substring(0, 500) }]; // Apenas 1 chunk para teste
    console.log(`📝 [UPLOAD-DEBUG] Criado ${chunks.length} chunk(s)`);

    // Usar embedding mock temporariamente (sabemos que Jina funciona isoladamente)
    console.log('🧪 [UPLOAD-DEBUG] Gerando embedding mock temporário...');
    
    // Embedding mock determinístico baseado no conteúdo
    const embedding = generateMockEmbedding(chunks[0].content);
    console.log(`✅ [UPLOAD-DEBUG] Embedding mock gerado: ${embedding.length} dimensões`);
    
    // TODO: Substituir por Jina real quando resolver problema de integração
    // const embeddingResponse = await supabase.functions.invoke('jina-simple', {
    //   body: { input: chunks[0].content }
    // });
    // const embedding = embeddingResponse.data.data[0].embedding;

    // Testar inserção na base
    console.log('💾 [UPLOAD-DEBUG] Testando inserção na base...');
    
    const { data: documentData, error: documentError } = await supabase
      .from('rag_knowledge_base')
      .insert({
        titulo: title,
        texto: chunks[0].content,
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
      console.error('❌ [UPLOAD-DEBUG] Erro na inserção:', documentError);
      throw new Error(`Erro ao inserir: ${documentError.message}`);
    }

    console.log('✅ [UPLOAD-DEBUG] Documento inserido:', documentData.id);

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Upload com embeddings funcionou!',
        document_id: documentData.id,
        embedding_dimensions: embedding.length
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('❌ [UPLOAD-DEBUG] Erro:', error);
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