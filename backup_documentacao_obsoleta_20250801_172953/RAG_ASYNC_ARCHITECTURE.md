# 🏗️ Arquitetura RAG Assíncrona - Solução para Limitações das Edge Functions

## 📋 Problema Identificado

As **Edge Functions do Supabase têm limitações fundamentais** que impedem operações de longa duração ou que combinam I/O de rede e processamento pesado, como a geração de embeddings a partir de arquivos.

## 🎯 Solução Implementada: Arquitetura Assíncrona

Implementamos uma **arquitetura assíncrona** que separa a ingestão do documento do seu processamento, garantindo uma experiência de usuário fluida e um backend robusto.

### 🔄 Fluxo de Processamento

```mermaid
graph TD
    A[Upload de Arquivo (PDF/DOCX)] --> B{Extração de Texto no Cliente};
    B --> C[Chamada para upload-rag-async com Texto Puro];
    C --> D[Salvar Conteúdo Bruto com Status 'pending'];
    D --> E[Retornar Sucesso Imediato ao Usuário];
    E --> F{Automação de Processamento};
    F --> G[pg_cron (a cada 5 min)];
    G --> H[Chama process-rag-embeddings];
    H --> I[Busca Documentos 'pending'];
    I --> J[Gera Embeddings com Jina API];
    J --> K[Atualiza Documento para 'completed'];
    K --> L[Documento Pronto para RAG];
```

### 📦 Componentes do Sistema

#### 1. **Frontend (Painel de Admin - `UploadSection.tsx`)**
*   **Responsabilidade:** Lidar com a interação do usuário, ler arquivos e extrair texto.
*   **Bibliotecas:** `mammoth.js` para `.docx`, `pdfjs-dist` para `.pdf`.
*   **Fluxo:** Ao selecionar um arquivo, o texto é extraído no navegador e enviado como uma string para a função de upload.

#### 2. **`upload-rag-async` (Edge Function)**
*   **Responsabilidade:** Receber o texto puro, validar os metadados e salvar o documento na tabela `rag_knowledge_base` com o status `pending`.
*   **Vantagem:** Resposta de API extremamente rápida (<100ms).

#### 3. **`process-rag-embeddings` (Edge Function)**
*   **Responsabilidade:** Buscar documentos com status `pending`, chamar a API da Jina para gerar os embeddings e atualizar o status do documento para `completed` ou `failed`.
*   **Ativação:** Projetada para ser chamada por um processo automatizado.

#### 4. **`pg_cron` (Agendador do Supabase)**
*   **Responsabilidade:** Garantir a execução automática e periódica da função `process-rag-embeddings`.
*   **Configuração:** Agendado para rodar a cada 5 minutos, chamando o endpoint da função via `net.http_post`.

## 🛠️ HISTÓRICO DE CORREÇÕES (31/07/2025)

*   **Extração de Texto no Cliente:** Adicionada para converter arquivos em texto antes do upload.
*   **Correção de Endpoint de API:** Ajustada a chamada no frontend para o endpoint correto.
*   **Flexibilização do Banco de Dados:** Removidas `CHECK constraints` que impediam a inserção de dados válidos.
*   **Robustez da Função de Processamento:** Corrigido bug de escopo (`document is not defined`) para garantir o tratamento de erros.

## 🎉 STATUS ATUAL E PRÓXIMOS PASSOS

*   **Status**: ✅ **ARQUITETURA VALIDADA, AUTOMAÇÃO EM AJUSTE FINAL**
*   **Problema Atual**: O job agendado com `pg_cron` não está sendo executado como esperado, mantendo os novos documentos no estado `pending`.
*   **Próximo Passo**: Diagnosticar e corrigir a falha na execução do `pg_cron`. As causas prováveis são permissões de rede no banco de dados ou um erro na sintaxe da chamada `net.http_post`.