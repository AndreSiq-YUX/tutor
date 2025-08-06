
# 📦 Adendo Técnico – Integração com Jina Embeddings v4 (API)

## 📌 Finalidade

Este adendo descreve a adoção da API **Jina Embeddings v4** como o serviço oficial de geração de embeddings multimodais da plataforma. A integração permite:

- Geração de **embeddings unificados** de texto e imagens.
- Suporte a **late chunking** e contexto extenso (até 32.768 tokens).
- Uso em RAG, cache semântico, plano de estudo, sugestões, correções e chat.

---

## ✅ Vantagens do Jina v4

- **Multimodalidade nativa**: processa texto e imagens sem OCR.
- **Alta performance** em recuperação semântica (state-of-the-art).
- **Contexto longo** com até 32k tokens por chamada.
- **Modelo open-source + API pública com preços acessíveis**.
- **Sem necessidade de gerenciar infraestrutura (via API)**.

---

## 🔐 Autenticação

A API da Jina requer uma **API key**, obtida em:  
🔗 [https://jina.ai/embeddings](https://jina.ai/embeddings)

**Cabeçalho:**
```
Authorization: Bearer <SUA_JINA_API_KEY>
```

---

## 🔧 Endpoint

- **URL:** `https://api.jina.ai/v1/embeddings`
- **Método:** `POST`

### Exemplo de requisição

```json
POST /v1/embeddings
Authorization: Bearer YOUR_API_KEY
Content-Type: application/json

{
  "input": [
    "Texto de exemplo para embedding",
    "Outro parágrafo relevante",
    "https://url-da-imagem.com/banner.jpg"
  ],
  "model": "jina-embeddings-v4-base",
  "encoding_format": "float",
  "truncate": true,
  "input_type": "auto",
  "use_late_chunking": true
}
```

---

## 📥 Aplicações na Plataforma

### 1. Ingestão de Conteúdo (Admin)

- Upload de PDFs, imagens, redações modelo e exercícios.
- Chunking com `use_late_chunking: true`.
- Armazenamento dos vetores na tabela `rag_knowledge_base` (Supabase).

### 2. Correção de Redação (RAG)

- Redação é embutida e comparada com conteúdos da base RAG.
- Contexto recuperado alimenta o prompt do LLM (GPT-4.1).

### 3. Cache Semântico

- Correções anteriores são embutidas.
- Redações futuras podem herdar correções se similaridade ≥ 85%.

### 4. Chat Tutor

- Embeddings são usados para recuperar trechos relevantes do histórico ou da base.
- Mantém coerência e continuidade na conversa.

### 5. Plano de Estudos e Repertório

- Embeddings do aluno são usados para recomendar atividades e leituras.
- Resultados são ranqueados com pgvector via similaridade semântica.

---

## 🗄️ Estrutura sugerida – `rag_knowledge_base`

```sql
CREATE TABLE rag_knowledge_base (
  id UUID PRIMARY KEY,
  title TEXT,
  content TEXT,
  source TEXT,
  type TEXT, -- 'text', 'image', 'pdf', etc
  embedding VECTOR(2048),
  created_at TIMESTAMP DEFAULT now()
);
```

---

## 💰 Estimativa de Custos

**API Pricing:**  
- **10 milhões de tokens grátis**
- **US$ 50 por 1 bilhão de tokens**

### Estimativas mensais (alunos ativos)

| Alunos  | Tokens/mês | Custo Estimado |
|---------|------------|----------------|
| 10      | 120 mil    | US$ 0.006      |
| 100     | 1,2 milhão | US$ 0.06       |
| 1.000   | 12 milhões | US$ 0.60       |

> **Nota:** RAG inicial (base de 6k documentos) consome ~2 milhões de tokens ≈ US$ 0.10

---

## 🔁 Estratégia de Fallback

- Se a API da Jina estiver indisponível:
  - Usar `text-embedding-3-small` da OpenAI (apenas texto).
  - Reutilizar embeddings já salvos (cache).
  - Usar instância spot com Jina v4 auto-hospedado (RunPod ou AWS).

---

## 🧪 Validações Recomendadas

- Comparar qualidade RAG com embeddings OpenAI vs Jina.
- Avaliar recall de similaridade em redações parecidas.
- Benchmark de resposta no chat com contexto recuperado.

---

## 🧱 Exemplo de uso em código (Node.js)

```ts
import axios from 'axios'

const response = await axios.post('https://api.jina.ai/v1/embeddings', {
  input: ["Texto exemplo..."],
  model: 'jina-embeddings-v4-base',
  input_type: 'auto',
  use_late_chunking: true
}, {
  headers: { Authorization: `Bearer ${process.env.JINA_API_KEY}` }
})
```

---

## ✅ Conclusão

- Jina Embeddings v4 substitui múltiplos serviços com um único modelo eficiente.
- Melhora a qualidade da recuperação semântica e permite multimodalidade real.
- É barato, rápido e fácil de integrar com Supabase + pgvector.

### Próximos passos sugeridos:
- Adicionar suporte ao campo de embeddings nas tabelas `rag_knowledge_base`, `redacoes_corrigidas`, `atividades_recomendadas`
- Configurar chamada da API no backend (Node.js / Edge Function)
- Monitorar o uso de tokens mensal e implementar cache local se necessário
