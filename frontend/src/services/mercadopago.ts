// frontend/src/services/mercadopago.ts

// AVISO: Solução temporária e insegura. O Access Token está no frontend.
const accessToken = (import.meta as any).env.VITE_MERCADO_PAGO_ACCESS_TOKEN;
const MERCADO_PAGO_API_URL = 'https://api.mercadopago.com/preapproval';

/**
 * Cria uma assinatura no Mercado Pago.
 * @param subscriptionData - Dados da assinatura.
 * @returns O resultado da criação da assinatura.
 */
export async function createSubscription(subscriptionData: any): Promise<any> {
  if (!accessToken) {
    throw new Error('Access Token do Mercado Pago não configurado no .env');
  }

  const subscriptionPayload = {
    reason: `Assinatura ${subscriptionData.planName}`,
    auto_recurring: {
      frequency: 1,
      frequency_type: 'months', // Assinatura mensal
      transaction_amount: subscriptionData.amount,
      currency_id: 'BRL',
    },
    back_url: subscriptionData.successUrl, // URL de retorno para sucesso
    payer_email: subscriptionData.userEmail,
    external_reference: subscriptionData.externalReference,
    // Adicionado para maior compatibilidade, mesmo que o back_url principal já esteja definido
    // A API de assinaturas usa `back_url` como principal, mas vamos manter os outros por segurança
    // Em alguns fluxos, o Mercado Pago pode tentar usar estes.
    back_urls: {
        success: subscriptionData.successUrl,
        failure: subscriptionData.failureUrl,
        pending: subscriptionData.pendingUrl,
    },
    status: 'authorized', // Inicia a assinatura imediatamente após o pagamento
  };

  try {
    // DEBUG: Logar o payload exato que será enviado
    console.log("Enviando este payload de assinatura para o Mercado Pago:", JSON.stringify(subscriptionPayload, null, 2));

    const response = await fetch(MERCADO_PAGO_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
      },
      body: JSON.stringify(subscriptionPayload),
    });

    if (!response.ok) {
      const errorBody = await response.json();
      console.error('Erro retornado pelo Mercado Pago:', errorBody);
      throw new Error(`O Mercado Pago retornou um erro: ${errorBody.message || response.statusText}`);
    }

    const result = await response.json();
    return result;

  } catch (error) {
    console.error('Erro ao criar assinatura (fetch):', error);
    throw new Error('Falha ao comunicar com o serviço de pagamento.');
  }
}

// Interfaces para o sistema de pagamentos
// Renomeando para refletir que são dados da assinatura
export interface SubscriptionData {
  planId: string;
  userId: string;
  userName: string;
  userEmail: string;
  amount: number;
  planName: string;
  planDescription: string;
  successUrl: string;
  failureUrl: string;
  pendingUrl: string;
  externalReference: string;
}

export interface PaymentResult {
  id: string;
  init_point: string;
  sandbox_init_point: string;
  status: string;
}

export interface WebhookData {
  id: string;
  live_mode: boolean;
  type: string;
  date_created: string;
  application_id: string;
  user_id: string;
  version: string;
  api_version: string;
  action: string;
  data: {
    id: string;
  };
}


// Buscar status de pagamento
export async function getPaymentStatus(paymentId: string): Promise<any> {
  try {
    // Aqui você pode implementar a consulta de status
    // Por ora, vamos retornar um placeholder
    return {
      id: paymentId,
      status: 'pending',
    };
  } catch (error) {
    console.error('Erro ao buscar status de pagamento:', error);
    throw error;
  }
}

// Processar webhook do Mercado Pago
export async function processWebhook(webhookData: WebhookData): Promise<void> {
  try {
    console.log('Processando webhook do Mercado Pago:', webhookData);
    
    // Aqui você implementará a lógica de processamento do webhook
    // Por ora, apenas logar
    
    // Salvar webhook no banco para auditoria
    // const { error } = await supabase // This line was removed as per the new_code
    //   .from('webhook_logs')
    //   .insert([
    //     {
    //       source: 'mercadopago',
    //       type: webhookData.type,
    //       data: webhookData,
    //       processed_at: new Date().toISOString(),
    //     },
    //   ]);

    // if (error) {
    //   console.error('Erro ao salvar webhook:', error);
    // }
  } catch (error) {
    console.error('Erro ao processar webhook:', error);
    throw error;
  }
}

// Verificar configuração do MP
export function isMercadoPagoConfigured(): boolean {
  const publicKey = (import.meta as any).env.VITE_MERCADO_PAGO_PUBLIC_KEY;
  const accessToken = (import.meta as any).env.VITE_MERCADO_PAGO_ACCESS_TOKEN;
  return !!publicKey && !!accessToken;
}

// Obter URLs de retorno baseadas no ambiente
export function getReturnUrls() {
  const baseUrl = window.location.origin;
  
  return {
    success: `${baseUrl}/pagamento/sucesso`,
    failure: `${baseUrl}/pagamento/falha`,
    pending: `${baseUrl}/pagamento/pendente`,
  };
} 