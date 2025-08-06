// Detecção inteligente de redações ENEM
import { EssayDetectionResult } from './types.ts';

export function detectEssaySubmission(message: string): EssayDetectionResult {
  const wordCount = message.trim().split(/\s+/).length;
  const sentences = message.split(/[.!?]+/).filter(s => s.trim().length > 10);
  const paragraphs = message.split('\n').filter(p => p.trim().length > 50);

  // Critérios rigorosos para detecção
  const hasMinimumLength = wordCount >= 200; // Mínimo 200 palavras
  const hasMultipleSentences = sentences.length >= 8; // Pelo menos 8 frases
  const hasMultipleParagraphs = paragraphs.length >= 3; // Pelo menos 3 parágrafos

  // Estrutura típica de redação ENEM
  const hasEssayStructure = /\b(introdução|desenvolvimento|conclusão|tema|problema|sociedade|proposta|brasil|brasileiro|governo|estado|país|população|social|educação|saúde|violência|desigualdade|direitos|constituição|portanto|dessa forma|diante disso|nesse sentido|é necessário|é fundamental)\b/i.test(message);

  // Conectivos típicos de redação
  const hasConnectives = /\b(além disso|por outro lado|dessa forma|portanto|contudo|entretanto|assim|logo|por conseguinte|nesse sentido|diante disso|é possível|é necessário|é fundamental|pode-se|deve-se)\b/i.test(message);

  // Estrutura argumentativa
  const hasArgumentativeStructure = /\b(primeiro|segundo|terceiro|primeiramente|em primeiro lugar|em segundo lugar|por fim|finalmente|para concluir|em suma|em síntese)\b/i.test(message);

  // Evitar falsos positivos
  const isNotSimpleMessage = !(/^.{1,50}$/.test(message.trim()));
  const isNotQuestion = !(message.includes('?') && wordCount < 100);
  const isNotGreeting = !(/^(oi|olá|bom dia|boa tarde|boa noite|tchau|obrigado|valeu).{0,20}$/i.test(message.trim()));

  // Sistema de pontuação
  let score = 0;
  if (hasMinimumLength) score += 3;
  if (hasMultipleSentences) score += 2;
  if (hasMultipleParagraphs) score += 2;
  if (hasEssayStructure) score += 2;
  if (hasConnectives) score += 1;
  if (hasArgumentativeStructure) score += 1;
  if (isNotSimpleMessage) score += 1;
  if (isNotQuestion) score += 1;
  if (isNotGreeting) score += 1;

  const isEssay = score >= 6; // Precisa de pelo menos 6 pontos
  const confidence = Math.min(score / 10, 1.0); // Normalizar para 0-1

  return {
    isEssay,
    confidence,
    wordCount,
    metadata: {
      hasStructure: hasEssayStructure,
      hasConnectives,
      hasArgumentativeStructure
    }
  };
}

export function generateEssayDetectionResponse(detection: EssayDetectionResult): string {
  return `🎯 **Redação Detectada!**

Identifiquei que você enviou uma redação com **${detection.wordCount} palavras**. Excelente!

✨ **Correção Formal Completa** (Recomendado)
• ✅ Avaliação detalhada nas 5 competências do ENEM
• 📊 Nota oficial (0-1000 pontos)
• 🎓 Feedback pedagógico personalizado
• 💡 Sugestões específicas de melhoria

🔥 **Vantagem Exclusiva:** Após a correção formal, podemos debater sua redação aqui no chat!

📝 **Análise Rápida no Chat**
• Dicas gerais sobre estrutura
• Identificação de pontos fortes
• Sugestões básicas

**Como deseja proceder?**`;
}