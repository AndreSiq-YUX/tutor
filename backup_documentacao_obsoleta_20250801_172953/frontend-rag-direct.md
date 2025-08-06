# 🌐 RAG Direto no Frontend - Alternativa Imediata

## 🎯 Conceito
Processar embeddings diretamente no browser, salvando apenas o resultado final no Supabase.

## 🛠️ Implementação

### **1. Frontend com Jina Direto**
```javascript
// services/ragDirect.js
export class RAGDirectService {
  constructor() {
    this.jinaApiKey = import.meta.env.VITE_JINA_API_KEY;
    this.supabase = createClient(/* ... */);
  }

  async uploadWithRealEmbeddings(file, metadata) {
    try {
      // 1. Extrair texto do arquivo
      const text = await this.extractText(file);
      
      // 2. Gerar embedding real com Jina (direto do browser)
      const embedding = await this.generateJinaEmbedding(text);
      
      // 3. Salvar direto no Supabase (sem Edge Function)
      const result = await this.supabase
        .from('rag_knowledge_base')
        .insert({
          titulo: metadata.title,
          texto: text,
          embedding: `[${embedding.join(',')}]`,
          content_type: metadata.content_type,
          competencia: metadata.competencia,
          // ... outros campos
        });
      
      return result;
    } catch (error) {
      console.error('Erro no RAG direto:', error);
      throw error;
    }
  }

  async generateJinaEmbedding(text) {
    const response = await fetch('https://api.jina.ai/v1/embeddings', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.jinaApiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'jina-embeddings-v3',
        input: [text.substring(0, 8000)], // Limitar tamanho
        task: 'retrieval.passage',
        dimensions: 1024
      })
    });

    if (!response.ok) {
      throw new Error(`Jina API error: ${response.status}`);
    }

    const result = await response.json();
    return result.data[0].embedding;
  }

  async extractText(file) {
    // Implementar extração de texto para diferentes tipos
    if (file.type === 'text/plain') {
      return await file.text();
    }
    // Para DOCX/PDF, usar bibliotecas browser-compatible
    // ou enviar para serviço de conversão
  }
}
```

### **2. Uso no Componente**
```javascript
// UploadSection.tsx
import { RAGDirectService } from '../services/ragDirect';

const ragService = new RAGDirectService();

const processFile = async (file) => {
  try {
    setStatus('Gerando embeddings reais...');
    
    const result = await ragService.uploadWithRealEmbeddings(file, {
      title: file.name,
      content_type: formData.content_type,
      competencia: formData.competencia
    });
    
    setStatus('Upload concluído com embeddings reais!');
    return result;
  } catch (error) {
    console.error('Erro:', error);
    throw error;
  }
};
```

## ✅ Vantagens
- ⚡ **Implementação imediata** (30 minutos)
- ✅ **Embeddings Jina reais**
- ✅ **Sem servidor adicional**
- ✅ **Controle total** do processo

## ⚠️ Considerações
- 🔑 **API Key exposta** (usar proxy se necessário)
- 📱 **Limitações mobile** (processamento pesado)
- 🌐 **Dependente de conexão** estável