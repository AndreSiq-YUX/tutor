import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

export interface CacheEntry {
  id: string;
  cache_key: string;
  cache_type: 'embeddings' | 'chat' | 'corrections' | 'rag_results';
  content: any;
  hit_count: number;
  last_accessed: string;
  expires_at: string;
  created_at: string;
}

export interface CacheStats {
  total_entries: number;
  hit_rate: number;
  storage_usage: number;
  most_accessed: CacheEntry[];
  cache_by_type: { [key: string]: number };
  performance_metrics: {
    avg_retrieval_time: number;
    cache_efficiency: number;
    storage_efficiency: number;
  };
}

export interface CacheConfig {
  default_ttl: number; // em segundos
  max_entries: number;
  cleanup_interval: number;
  similarity_threshold: number; // para cache de chat
}

export class IntelligentCache {
  private supabase: any;
  private config: CacheConfig;

  constructor(supabaseUrl?: string, supabaseKey?: string) {
    this.supabase = createClient(
      supabaseUrl || Deno.env.get('SUPABASE_URL')!,
      supabaseKey || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    this.config = {
      default_ttl: 3600, // 1 hora
      max_entries: 10000,
      cleanup_interval: 300, // 5 minutos
      similarity_threshold: 0.85
    };
  }

  /**
   * Cache de embeddings com TTL inteligente
   */
  async cacheEmbedding(text: string, embedding: number[], userId?: string): Promise<void> {
    const cacheKey = this.generateEmbeddingKey(text);
    const ttl = this.calculateTTL('embeddings', text.length);
    
    await this.setCache({
      cache_key: cacheKey,
      cache_type: 'embeddings',
      content: {
        text,
        embedding,
        user_id: userId,
        text_length: text.length
      },
      ttl
    });
  }

  async getEmbedding(text: string): Promise<number[] | null> {
    const cacheKey = this.generateEmbeddingKey(text);
    const cached = await this.getCache(cacheKey, 'embeddings');
    
    if (cached) {
      return cached.content.embedding;
    }
    
    return null;
  }

  /**
   * Cache de respostas de chat com similaridade semântica
   */
  async cacheChatResponse(query: string, response: string, context?: any): Promise<void> {
    const cacheKey = this.generateChatKey(query);
    const ttl = this.calculateTTL('chat', query.length + response.length);
    
    await this.setCache({
      cache_key: cacheKey,
      cache_type: 'chat',
      content: {
        query,
        response,
        context,
        query_length: query.length,
        response_length: response.length,
        semantic_hash: this.generateSemanticHash(query)
      },
      ttl
    });
  }

  async getSimilarChatResponse(query: string, threshold: number = this.config.similarity_threshold): Promise<string | null> {
    try {
      // Buscar respostas de chat similares
      const { data: chatEntries, error } = await this.supabase
        .from('intelligent_cache')
        .select('*')
        .eq('cache_type', 'chat')
        .gt('expires_at', new Date().toISOString());

      if (error) throw error;

      // Calcular similaridade semântica
      const queryHash = this.generateSemanticHash(query);
      let bestMatch: CacheEntry | null = null;
      let bestSimilarity = 0;

      for (const entry of chatEntries || []) {
        const similarity = this.calculateSimilarity(queryHash, entry.content.semantic_hash);
        if (similarity > bestSimilarity && similarity >= threshold) {
          bestSimilarity = similarity;
          bestMatch = entry;
        }
      }

      if (bestMatch) {
        // Atualizar hit count
        await this.incrementHitCount(bestMatch.id);
        return bestMatch.content.response;
      }

      return null;
    } catch (error) {
      console.error('Erro ao buscar resposta similar:', error);
      return null;
    }
  }

  /**
   * Cache de correções baseado em hash de conteúdo
   */
  async cacheCorrection(essayText: string, correction: any): Promise<void> {
    const essayHash = this.generateContentHash(essayText);
    const cacheKey = `correction_${essayHash}`;
    const ttl = this.calculateTTL('corrections', essayText.length);
    
    await this.setCache({
      cache_key: cacheKey,
      cache_type: 'corrections',
      content: {
        essay_hash: essayHash,
        essay_length: essayText.length,
        correction,
        competencies: correction.competencies || [],
        total_score: correction.total_score || 0
      },
      ttl
    });
  }

  async getCachedCorrection(essayText: string): Promise<any | null> {
    const essayHash = this.generateContentHash(essayText);
    const cacheKey = `correction_${essayHash}`;
    const cached = await this.getCache(cacheKey, 'corrections');
    
    if (cached) {
      return cached.content.correction;
    }
    
    return null;
  }

  /**
   * Cache de resultados RAG
   */
  async cacheRAGResult(query: string, results: any[], context?: any): Promise<void> {
    const cacheKey = this.generateRAGKey(query);
    const ttl = this.calculateTTL('rag_results', query.length);
    
    await this.setCache({
      cache_key: cacheKey,
      cache_type: 'rag_results',
      content: {
        query,
        results,
        context,
        result_count: results.length,
        query_hash: this.generateSemanticHash(query)
      },
      ttl
    });
  }

  async getCachedRAGResult(query: string, threshold: number = 0.9): Promise<any[] | null> {
    try {
      const queryHash = this.generateSemanticHash(query);
      
      const { data: ragEntries, error } = await this.supabase
        .from('intelligent_cache')
        .select('*')
        .eq('cache_type', 'rag_results')
        .gt('expires_at', new Date().toISOString());

      if (error) throw error;

      // Encontrar query mais similar
      let bestMatch: CacheEntry | null = null;
      let bestSimilarity = 0;

      for (const entry of ragEntries || []) {
        const similarity = this.calculateSimilarity(queryHash, entry.content.query_hash);
        if (similarity > bestSimilarity && similarity >= threshold) {
          bestSimilarity = similarity;
          bestMatch = entry;
        }
      }

      if (bestMatch) {
        await this.incrementHitCount(bestMatch.id);
        return bestMatch.content.results;
      }

      return null;
    } catch (error) {
      console.error('Erro ao buscar resultado RAG:', error);
      return null;
    }
  }

  /**
   * Operações básicas de cache
   */
  private async setCache(params: {
    cache_key: string;
    cache_type: string;
    content: any;
    ttl: number;
  }): Promise<void> {
    const expiresAt = new Date(Date.now() + params.ttl * 1000);
    
    const { error } = await this.supabase
      .from('intelligent_cache')
      .upsert({
        cache_key: params.cache_key,
        cache_type: params.cache_type,
        content: params.content,
        expires_at: expiresAt.toISOString(),
        hit_count: 0,
        last_accessed: new Date().toISOString()
      });

    if (error) {
      console.error('Erro ao salvar cache:', error);
      throw error;
    }
  }

  private async getCache(cacheKey: string, cacheType: string): Promise<CacheEntry | null> {
    try {
      const { data, error } = await this.supabase
        .from('intelligent_cache')
        .select('*')
        .eq('cache_key', cacheKey)
        .eq('cache_type', cacheType)
        .gt('expires_at', new Date().toISOString())
        .single();

      if (error && error.code !== 'PGRST116') { // PGRST116 = no rows returned
        throw error;
      }

      if (data) {
        // Atualizar último acesso e hit count
        await this.incrementHitCount(data.id);
        return data;
      }

      return null;
    } catch (error) {
      console.error('Erro ao buscar cache:', error);
      return null;
    }
  }

  private async incrementHitCount(cacheId: string): Promise<void> {
    await this.supabase
      .from('intelligent_cache')
      .update({
        hit_count: this.supabase.raw('hit_count + 1'),
        last_accessed: new Date().toISOString()
      })
      .eq('id', cacheId);
  }

  /**
   * Limpeza automática e manutenção
   */
  async cleanExpiredCache(): Promise<{ deleted: number }> {
    const { data, error } = await this.supabase
      .from('intelligent_cache')
      .delete()
      .lt('expires_at', new Date().toISOString());

    if (error) throw error;

    return { deleted: data?.length || 0 };
  }

  async cleanLeastUsedCache(limit: number = 1000): Promise<{ deleted: number }> {
    // Remover entradas menos usadas quando atingir limite
    const { data, error } = await this.supabase
      .from('intelligent_cache')
      .delete()
      .in('id', 
        this.supabase
          .from('intelligent_cache')
          .select('id')
          .order('hit_count', { ascending: true })
          .order('last_accessed', { ascending: true })
          .limit(limit)
      );

    if (error) throw error;

    return { deleted: data?.length || 0 };
  }

  /**
   * Estatísticas e monitoramento
   */
  async getCacheStats(): Promise<CacheStats> {
    try {
      // Estatísticas gerais
      const { data: totalData, error: totalError } = await this.supabase
        .from('intelligent_cache')
        .select('cache_type, hit_count, content')
        .gt('expires_at', new Date().toISOString());

      if (totalError) throw totalError;

      const totalEntries = totalData?.length || 0;
      const totalHits = totalData?.reduce((sum, entry) => sum + entry.hit_count, 0) || 0;
      const totalRequests = totalHits + totalEntries; // Aproximação

      // Estatísticas por tipo
      const cacheByType = totalData?.reduce((acc, entry) => {
        acc[entry.cache_type] = (acc[entry.cache_type] || 0) + 1;
        return acc;
      }, {} as { [key: string]: number }) || {};

      // Entradas mais acessadas
      const mostAccessed = totalData
        ?.sort((a, b) => b.hit_count - a.hit_count)
        .slice(0, 10) || [];

      // Calcular uso de storage (aproximado)
      const storageUsage = totalData?.reduce((sum, entry) => {
        return sum + JSON.stringify(entry.content).length;
      }, 0) || 0;

      return {
        total_entries: totalEntries,
        hit_rate: totalRequests > 0 ? (totalHits / totalRequests) * 100 : 0,
        storage_usage: storageUsage,
        most_accessed: mostAccessed,
        cache_by_type: cacheByType,
        performance_metrics: {
          avg_retrieval_time: 50, // ms - seria medido em produção
          cache_efficiency: totalHits > 0 ? (totalHits / totalEntries) * 100 : 0,
          storage_efficiency: storageUsage > 0 ? (totalHits / storageUsage) * 1000 : 0
        }
      };
    } catch (error) {
      console.error('Erro ao calcular estatísticas:', error);
      throw error;
    }
  }

  /**
   * Utilitários privados
   */
  private generateEmbeddingKey(text: string): string {
    return `embedding_${this.generateContentHash(text)}`;
  }

  private generateChatKey(query: string): string {
    return `chat_${this.generateContentHash(query)}`;
  }

  private generateRAGKey(query: string): string {
    return `rag_${this.generateContentHash(query)}`;
  }

  private generateContentHash(content: string): string {
    // Hash simples para demonstração - em produção usar crypto
    let hash = 0;
    for (let i = 0; i < content.length; i++) {
      const char = content.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash).toString(36);
  }

  private generateSemanticHash(text: string): string {
    // Hash semântico simplificado - em produção usar embeddings
    const words = text.toLowerCase()
      .replace(/[^\w\s]/g, '')
      .split(/\s+/)
      .filter(word => word.length > 2)
      .sort()
      .slice(0, 10); // Top 10 palavras

    return this.generateContentHash(words.join(' '));
  }

  private calculateSimilarity(hash1: string, hash2: string): number {
    if (hash1 === hash2) return 1.0;
    
    // Similaridade baseada em caracteres comuns (simplificado)
    const set1 = new Set(hash1.split(''));
    const set2 = new Set(hash2.split(''));
    const intersection = new Set([...set1].filter(x => set2.has(x)));
    const union = new Set([...set1, ...set2]);
    
    return intersection.size / union.size;
  }

  private calculateTTL(cacheType: string, contentSize: number): number {
    // TTL inteligente baseado no tipo e tamanho do conteúdo
    const baseTTL = this.config.default_ttl;
    
    switch (cacheType) {
      case 'embeddings':
        // Embeddings podem ser cached por mais tempo
        return baseTTL * 2;
      case 'chat':
        // Respostas de chat têm TTL menor para manter relevância
        return baseTTL * 0.5;
      case 'corrections':
        // Correções podem ser cached por muito tempo
        return baseTTL * 4;
      case 'rag_results':
        // Resultados RAG têm TTL médio
        return baseTTL;
      default:
        return baseTTL;
    }
  }

  /**
   * Configuração dinâmica
   */
  updateConfig(newConfig: Partial<CacheConfig>): void {
    this.config = { ...this.config, ...newConfig };
  }

  getConfig(): CacheConfig {
    return { ...this.config };
  }
}

// Factory function para facilitar uso
export function createIntelligentCache(supabaseUrl?: string, supabaseKey?: string): IntelligentCache {
  return new IntelligentCache(supabaseUrl, supabaseKey);
}