import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { createIntelligentCache } from '../_shared/intelligent-cache.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface CacheManagerRequest {
  action: 'cleanup' | 'stats' | 'optimize' | 'config' | 'test';
  data?: any;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Verificar autenticação
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Missing authorization header' }),
        { 
          status: 401, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Criar cliente Supabase
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: authHeader },
        },
      }
    )

    // Verificar usuário
    const { data: { user }, error: userError } = await supabase.auth.getUser()
    if (userError || !user) {
      return new Response(
        JSON.stringify({ error: 'Invalid authentication' }),
        { 
          status: 401, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Verificar se é admin
    const { data: userData, error: profileError } = await supabase
      .from('users')
      .select('profile')
      .eq('id', user.id)
      .single()

    if (profileError || userData?.profile !== 'admin') {
      return new Response(
        JSON.stringify({ error: 'Admin access required' }),
        { 
          status: 403, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Parse request body
    const { action, data }: CacheManagerRequest = await req.json()

    // Criar instância do cache
    const cache = createIntelligentCache()

    let result: any = {}

    switch (action) {
      case 'cleanup':
        result = await performCleanup(cache, data)
        break

      case 'stats':
        result = await getCacheStatistics(cache)
        break

      case 'optimize':
        result = await optimizeCache(cache, data)
        break

      case 'config':
        result = await manageConfig(supabase, data)
        break

      case 'test':
        result = await testCacheSystem(cache)
        break

      default:
        return new Response(
          JSON.stringify({ error: 'Invalid action' }),
          { 
            status: 400, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
          }
        )
    }

    return new Response(
      JSON.stringify({
        success: true,
        action,
        result,
        timestamp: new Date().toISOString()
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )

  } catch (error) {
    console.error('Cache Manager Error:', error)
    
    return new Response(
      JSON.stringify({ 
        error: 'Internal server error',
        details: error.message 
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})

/**
 * Realizar limpeza do cache
 */
async function performCleanup(cache: any, options: any = {}) {
  const results = {
    expired_deleted: 0,
    least_used_deleted: 0,
    total_deleted: 0,
    cleanup_type: options.type || 'expired'
  }

  try {
    // Limpeza de cache expirado
    if (options.type === 'expired' || !options.type) {
      const expiredResult = await cache.cleanExpiredCache()
      results.expired_deleted = expiredResult.deleted
    }

    // Limpeza de cache menos usado
    if (options.type === 'least_used' || options.force_cleanup) {
      const limit = options.limit || 1000
      const leastUsedResult = await cache.cleanLeastUsedCache(limit)
      results.least_used_deleted = leastUsedResult.deleted
    }

    results.total_deleted = results.expired_deleted + results.least_used_deleted

    return results
  } catch (error) {
    console.error('Cleanup error:', error)
    throw error
  }
}

/**
 * Obter estatísticas do cache
 */
async function getCacheStatistics(cache: any) {
  try {
    const stats = await cache.getCacheStats()
    
    // Adicionar métricas calculadas
    const enhancedStats = {
      ...stats,
      efficiency_score: calculateEfficiencyScore(stats),
      recommendations: generateRecommendations(stats),
      health_status: assessCacheHealth(stats)
    }

    return enhancedStats
  } catch (error) {
    console.error('Stats error:', error)
    throw error
  }
}

/**
 * Otimizar configurações do cache
 */
async function optimizeCache(cache: any, options: any = {}) {
  try {
    const stats = await cache.getCacheStats()
    const currentConfig = cache.getConfig()
    
    const optimizations = {
      current_config: currentConfig,
      suggested_changes: [],
      performance_impact: {},
      implementation_priority: []
    }

    // Analisar hit rate por tipo
    for (const [cacheType, count] of Object.entries(stats.cache_by_type)) {
      const hitRate = stats.hit_rate // Simplificado - em produção seria por tipo
      
      if (hitRate < 30) {
        optimizations.suggested_changes.push({
          type: 'increase_ttl',
          cache_type: cacheType,
          current_ttl: currentConfig.default_ttl,
          suggested_ttl: currentConfig.default_ttl * 1.5,
          reason: 'Low hit rate suggests TTL is too short'
        })
      }

      if (hitRate > 80) {
        optimizations.suggested_changes.push({
          type: 'increase_capacity',
          cache_type: cacheType,
          current_max: currentConfig.max_entries,
          suggested_max: currentConfig.max_entries * 1.2,
          reason: 'High hit rate suggests cache is effective, increase capacity'
        })
      }
    }

    // Aplicar otimizações se solicitado
    if (options.apply_optimizations) {
      for (const change of optimizations.suggested_changes) {
        if (change.type === 'increase_ttl') {
          cache.updateConfig({ default_ttl: change.suggested_ttl })
        }
        if (change.type === 'increase_capacity') {
          cache.updateConfig({ max_entries: change.suggested_max })
        }
      }
      optimizations.applied = true
    }

    return optimizations
  } catch (error) {
    console.error('Optimization error:', error)
    throw error
  }
}

/**
 * Gerenciar configurações
 */
async function manageConfig(supabase: any, options: any = {}) {
  try {
    if (options.action === 'get') {
      const { data, error } = await supabase
        .from('cache_config')
        .select('*')
        .eq('is_active', true)

      if (error) throw error
      return { configs: data }
    }

    if (options.action === 'update') {
      const { config_name, config_value } = options
      
      const { data, error } = await supabase
        .from('cache_config')
        .update({ 
          config_value,
          updated_at: new Date().toISOString()
        })
        .eq('config_name', config_name)
        .select()

      if (error) throw error
      return { updated: data }
    }

    return { error: 'Invalid config action' }
  } catch (error) {
    console.error('Config management error:', error)
    throw error
  }
}

/**
 * Testar sistema de cache
 */
async function testCacheSystem(cache: any) {
  const testResults = {
    tests_run: 0,
    tests_passed: 0,
    tests_failed: 0,
    details: []
  }

  try {
    // Teste 1: Cache de embedding
    testResults.tests_run++
    try {
      const testText = "Este é um texto de teste para embedding"
      const testEmbedding = [0.1, 0.2, 0.3, 0.4, 0.5]
      
      await cache.cacheEmbedding(testText, testEmbedding)
      const retrieved = await cache.getEmbedding(testText)
      
      if (JSON.stringify(retrieved) === JSON.stringify(testEmbedding)) {
        testResults.tests_passed++
        testResults.details.push({ test: 'embedding_cache', status: 'passed' })
      } else {
        throw new Error('Retrieved embedding does not match')
      }
    } catch (error) {
      testResults.tests_failed++
      testResults.details.push({ test: 'embedding_cache', status: 'failed', error: error.message })
    }

    // Teste 2: Cache de chat
    testResults.tests_run++
    try {
      const testQuery = "Como fazer uma boa introdução?"
      const testResponse = "Para fazer uma boa introdução, você deve..."
      
      await cache.cacheChatResponse(testQuery, testResponse)
      const retrieved = await cache.getSimilarChatResponse(testQuery)
      
      if (retrieved === testResponse) {
        testResults.tests_passed++
        testResults.details.push({ test: 'chat_cache', status: 'passed' })
      } else {
        throw new Error('Retrieved chat response does not match')
      }
    } catch (error) {
      testResults.tests_failed++
      testResults.details.push({ test: 'chat_cache', status: 'failed', error: error.message })
    }

    // Teste 3: Estatísticas
    testResults.tests_run++
    try {
      const stats = await cache.getCacheStats()
      if (stats && typeof stats.total_entries === 'number') {
        testResults.tests_passed++
        testResults.details.push({ test: 'cache_stats', status: 'passed' })
      } else {
        throw new Error('Invalid stats format')
      }
    } catch (error) {
      testResults.tests_failed++
      testResults.details.push({ test: 'cache_stats', status: 'failed', error: error.message })
    }

    testResults.success_rate = (testResults.tests_passed / testResults.tests_run) * 100

    return testResults
  } catch (error) {
    console.error('Test system error:', error)
    throw error
  }
}

/**
 * Utilitários para análise
 */
function calculateEfficiencyScore(stats: any): number {
  const hitRateScore = Math.min(stats.hit_rate / 50, 1) * 40 // Max 40 pontos
  const storageScore = stats.storage_usage < 1000000 ? 30 : 20 // 30 ou 20 pontos
  const entriesScore = stats.total_entries > 100 ? 30 : 20 // 30 ou 20 pontos
  
  return Math.round(hitRateScore + storageScore + entriesScore)
}

function generateRecommendations(stats: any): string[] {
  const recommendations = []
  
  if (stats.hit_rate < 30) {
    recommendations.push("Considere aumentar o TTL do cache para melhorar o hit rate")
  }
  
  if (stats.storage_usage > 5000000) { // 5MB
    recommendations.push("Cache está usando muito espaço, considere limpeza mais frequente")
  }
  
  if (stats.total_entries < 50) {
    recommendations.push("Poucos itens no cache, verifique se está sendo usado adequadamente")
  }
  
  if (stats.hit_rate > 80) {
    recommendations.push("Excelente hit rate! Considere aumentar a capacidade do cache")
  }
  
  return recommendations
}

function assessCacheHealth(stats: any): string {
  const score = calculateEfficiencyScore(stats)
  
  if (score >= 80) return 'excellent'
  if (score >= 60) return 'good'
  if (score >= 40) return 'fair'
  return 'poor'
}