import { assertEquals } from "https://deno.land/std@0.177.0/testing/asserts.ts"

// Função extraída do código principal para teste
function extrairNota(content: string): number {
  try {
    // Padrões para extrair nota (em ordem de prioridade)
    const patterns = [
      /(?:nota|score|pontuação)[:\s]*(\d{1,3})(?:\/200)?/i,
      /(\d{1,3})\/200/i,
      /(\d{1,3})\s*pontos/i,
      /(\d{1,3})\s*\/\s*200/i,
      /nota[:\s]*(\d{1,3})/i,
      /(\d{1,3})/  // Último recurso: primeiro número encontrado
    ]

    for (const pattern of patterns) {
      const match = content.match(pattern)
      if (match) {
        const nota = parseInt(match[1])
        if (nota >= 0 && nota <= 200) {
          return nota
        }
      }
    }

    // Se não encontrou nada, retorna nota padrão baseada no tamanho do feedback
    if (content.length > 500) return 140
    if (content.length > 200) return 120
    return 100

  } catch (error) {
    console.error('Erro ao extrair nota:', error)
    return 100
  }
}

Deno.test("extrairNota: deve extrair nota com formato 'Nota: X'", () => {
  const content = "Nota: 185\nEsta redação demonstra excelente domínio da norma culta."
  const nota = extrairNota(content)
  assertEquals(nota, 185)
})

Deno.test("extrairNota: deve extrair nota com formato 'X/200'", () => {
  const content = "A redação recebe 175/200 pontos nesta competência."
  const nota = extrairNota(content)
  assertEquals(nota, 175)
})

Deno.test("extrairNota: deve extrair nota com formato 'X pontos'", () => {
  const content = "Esta análise resulta em 160 pontos para a competência."
  const nota = extrairNota(content)
  assertEquals(nota, 160)
})

Deno.test("extrairNota: deve extrair nota com formato 'Score: X'", () => {
  const content = "Score: 190 - Excelente desempenho na competência analisada."
  const nota = extrairNota(content)
  assertEquals(nota, 190)
})

Deno.test("extrairNota: deve extrair nota com formato 'Pontuação: X/200'", () => {
  const content = "Pontuação: 145/200 para esta competência específica."
  const nota = extrairNota(content)
  assertEquals(nota, 145)
})

Deno.test("extrairNota: deve usar primeiro número válido como fallback", () => {
  const content = "A análise indica que o texto merece 170 considerando os critérios."
  const nota = extrairNota(content)
  assertEquals(nota, 170)
})

Deno.test("extrairNota: deve ignorar números fora do range 0-200", () => {
  const content = "O texto tem 1500 palavras e merece nota 180."
  const nota = extrairNota(content)
  assertEquals(nota, 180) // Deve pegar 180, não 1500
})

Deno.test("extrairNota: deve retornar nota baseada no tamanho para texto longo sem número", () => {
  const content = "Esta é uma análise muito detalhada da redação que não contém números específicos mas tem conteúdo suficiente para indicar uma análise completa e bem fundamentada. O texto demonstra conhecimento profundo dos critérios de avaliação e fornece feedback construtivo para o estudante. A análise aborda aspectos importantes da competência avaliada e oferece sugestões específicas para melhoria. Este tipo de feedback detalhado é essencial para o desenvolvimento do estudante e para sua preparação adequada para o ENEM."
  const nota = extrairNota(content)
  assertEquals(nota, 140) // Texto > 500 caracteres
})

Deno.test("extrairNota: deve retornar nota baseada no tamanho para texto médio sem número", () => {
  const content = "Esta é uma análise da redação que fornece feedback adequado mas não contém números específicos. O texto tem tamanho médio e oferece algumas orientações."
  const nota = extrairNota(content)
  assertEquals(nota, 120) // Texto > 200 caracteres
})

Deno.test("extrairNota: deve retornar nota mínima para texto curto sem número", () => {
  const content = "Análise breve."
  const nota = extrairNota(content)
  assertEquals(nota, 100) // Texto curto
})

Deno.test("extrairNota: deve lidar com texto vazio", () => {
  const content = ""
  const nota = extrairNota(content)
  assertEquals(nota, 100)
})

Deno.test("extrairNota: deve lidar com múltiplos números e escolher o primeiro válido", () => {
  const content = "O texto tem 25 erros mas merece nota 150 na competência."
  const nota = extrairNota(content)
  assertEquals(nota, 150) // Deve ignorar 25 (fora do contexto de nota) e pegar 150
})

Deno.test("extrairNota: deve ser case-insensitive", () => {
  const content = "NOTA: 165 - Análise em maiúsculas."
  const nota = extrairNota(content)
  assertEquals(nota, 165)
})

Deno.test("extrairNota: deve lidar com espaços extras", () => {
  const content = "Nota   :   180   /   200"
  const nota = extrairNota(content)
  assertEquals(nota, 180)
})

Deno.test("extrairNota: deve validar range de notas", () => {
  // Teste com nota no limite superior
  const content1 = "Nota: 200 - Perfeita!"
  assertEquals(extrairNota(content1), 200)
  
  // Teste com nota no limite inferior
  const content2 = "Nota: 0 - Muito fraca."
  assertEquals(extrairNota(content2), 0)
  
  // Teste com nota acima do limite (deve ser ignorada)
  const content3 = "Nota: 250 - Inválida, deve usar fallback 180."
  assertEquals(extrairNota(content3), 180) // Deve pegar o 180
})

Deno.test("extrairNota: deve lidar com erro na função", () => {
  // Simular erro passando null (que causaria erro no match)
  const content = null as any
  const nota = extrairNota(content)
  assertEquals(nota, 100) // Deve retornar nota padrão em caso de erro
})

Deno.test("extrairNota: deve priorizar padrões mais específicos", () => {
  const content = "O texto tem 25 palavras. Nota: 180. Total de 200 pontos possíveis."
  const nota = extrairNota(content)
  assertEquals(nota, 180) // Deve priorizar "Nota: 180" sobre outros números
})

Deno.test("extrairNota: deve funcionar com texto em português", () => {
  const content = "A redação demonstra boa compreensão do tema. Pontuação: 175/200."
  const nota = extrairNota(content)
  assertEquals(nota, 175)
})

Deno.test("extrairNota: deve funcionar com feedback típico de IA", () => {
  const content = `
  Análise da Competência 1 - Norma Culta:
  
  A redação apresenta bom domínio da modalidade escrita formal da língua portuguesa.
  
  Pontos positivos:
  - Uso adequado da pontuação
  - Vocabulário apropriado
  
  Pontos a melhorar:
  - Algumas concordâncias verbais
  
  Nota: 165/200
  `
  const nota = extrairNota(content)
  assertEquals(nota, 165)
})