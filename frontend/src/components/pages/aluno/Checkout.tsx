import React, { useState, useEffect } from 'react';
// Removido: useSearchParams, useNavigate from 'react-router-dom'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../ui/card';
import { Button } from '../../ui/button';
import { Alert, AlertDescription } from '../../ui/alert';
import { Badge } from '../../ui/badge';
import { Separator } from '../../ui/separator';
import { CheckCircle, CreditCard, Shield, Clock, ArrowLeft, Loader2 } from 'lucide-react';
import { useApp } from '../../../contexts/AppContext';
import { createSubscription, getReturnUrls, isMercadoPagoConfigured } from '../../../services/mercadopago';
import { getPlanById, createPaymentAttempt, updatePaymentAttempt } from '../../../services/api';
import type { SubscriptionPlan, PaymentAttempt } from '../../../services/api';

export function Checkout() {
  const { user, navigateTo, routeParams } = useApp(); // Adicionado routeParams
  const [plan, setPlan] = useState<SubscriptionPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const [processingPayment, setProcessingPayment] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Lendo o parâmetro do contexto, não mais da URL
  const planId = routeParams.plan;

  useEffect(() => {
    if (!planId) {
      setError('Plano não especificado');
      setLoading(false);
      return;
    }

    if (!user) {
      setError('Usuário não autenticado');
      setLoading(false);
      return;
    }

    // Verificar se o Mercado Pago está configurado
    if (!isMercadoPagoConfigured()) {
      setError('Sistema de pagamento não configurado');
      setLoading(false);
      return;
    }

    loadPlan();
  }, [planId, user]);

  const loadPlan = async () => {
    try {
      if (!planId) return;

      const planData = await getPlanById(planId);
      if (!planData) {
        setError('Plano não encontrado');
        return;
      }

      setPlan(planData);
    } catch (err) {
      console.error('Erro ao carregar plano:', err);
      setError('Erro ao carregar informações do plano');
    } finally {
      setLoading(false);
    }
  };

  const handlePayment = async () => {
    if (!plan || !user) return;

    setProcessingPayment(true);
    setError(null);

    try {
      // Criar tentativa de pagamento no banco
      const paymentAttempt = await createPaymentAttempt(
        plan.id,
        plan.preco_mensal,
        plan.moeda
      );

      const returnUrls = getReturnUrls();
      
      const subscriptionData = {
        planId: plan.id,
        userId: user.id,
        userName: (user as any).user_metadata?.full_name || user.email || 'Usuário Anônimo',
        userEmail: user.email,
        amount: plan.preco_mensal,
        planName: plan.nome,
        planDescription: plan.descricao || `Assinatura ${plan.nome}`,
        successUrl: returnUrls.success,
        failureUrl: returnUrls.failure,
        pendingUrl: returnUrls.pending,
        externalReference: paymentAttempt.external_reference,
      };

      const result = await createSubscription(subscriptionData);
      
      // Atualizar tentativa de pagamento com o ID da assinatura (preapproval_id)
      await updatePaymentAttempt(paymentAttempt.id, {
        preference_id: result.id // A API de assinaturas retorna o ID em `id`
      });
      
      // Redirecionar para o checkout do Mercado Pago
      // A URL agora pode estar em sandbox_init_point (teste) ou init_point (produção)
      const checkoutUrl = result.sandbox_init_point || result.init_point;

      if (checkoutUrl) {
        window.location.href = checkoutUrl;
      } else {
        throw new Error('URL de checkout não recebida');
      }
    } catch (err) {
      console.error('Erro ao processar pagamento:', err);
      setError('Erro ao processar pagamento. Tente novamente.');
    } finally {
      setProcessingPayment(false);
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(price);
  };

  const formatLimit = (limit: number | null | undefined) => {
    return limit ? limit.toString() : 'Ilimitado';
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center min-h-64">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Alert className="mb-6">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
        <Button onClick={() => navigateTo('/aluno/planos')} variant="outline">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Voltar aos Planos
        </Button>
      </div>
    );
  }

  if (!plan) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Alert className="mb-6">
          <AlertDescription>Plano não encontrado</AlertDescription>
        </Alert>
        <Button onClick={() => navigateTo('/aluno/planos')} variant="outline">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Voltar aos Planos
        </Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <Button 
            onClick={() => navigateTo('/aluno/planos')} 
            variant="ghost" 
            className="mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Voltar aos Planos
          </Button>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Checkout
          </h1>
          <p className="text-gray-600">
            Finalize sua assinatura do plano {plan.nome}
          </p>
        </div>

        {/* Resumo do Plano */}
        <Card className="mb-8">
          <CardHeader>
            <div className="flex justify-between items-start">
              <div>
                <CardTitle className="text-xl">{plan.nome}</CardTitle>
                <CardDescription>{plan.descricao}</CardDescription>
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold text-blue-600">
                  {formatPrice(plan.preco_mensal)}
                </div>
                <div className="text-sm text-gray-500">por mês</div>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-600">Correções por mês</span>
                <span className="font-medium">{formatLimit(plan.limite_correcoes_mes)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Chats com IA por mês</span>
                <span className="font-medium">{formatLimit(plan.limite_chats_mes)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Uploads por mês</span>
                <span className="font-medium">{formatLimit(plan.limite_uploads_mes)}</span>
              </div>
              
              <Separator />
              
              <div className="space-y-2">
                <h4 className="font-medium text-gray-900">Recursos Inclusos</h4>
                <div className="space-y-1">
                  {plan.acesso_premium && (
                    <div className="flex items-center text-sm text-gray-600">
                      <CheckCircle className="h-4 w-4 text-green-500 mr-2" />
                      Acesso Premium
                    </div>
                  )}
                  {plan.acesso_modelos_avancados && (
                    <div className="flex items-center text-sm text-gray-600">
                      <CheckCircle className="h-4 w-4 text-green-500 mr-2" />
                      Modelos Avançados de IA
                    </div>
                  )}
                  {plan.acesso_estatisticas_avancadas && (
                    <div className="flex items-center text-sm text-gray-600">
                      <CheckCircle className="h-4 w-4 text-green-500 mr-2" />
                      Estatísticas Avançadas
                    </div>
                  )}
                  {plan.acesso_export_dados && (
                    <div className="flex items-center text-sm text-gray-600">
                      <CheckCircle className="h-4 w-4 text-green-500 mr-2" />
                      Exportação de Dados
                    </div>
                  )}
                  {plan.suporte_prioritario && (
                    <div className="flex items-center text-sm text-gray-600">
                      <CheckCircle className="h-4 w-4 text-green-500 mr-2" />
                      Suporte Prioritário
                    </div>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Informações de Segurança */}
        <div className="flex items-center text-sm text-gray-500 mb-8 p-4 bg-gray-50 rounded-lg">
          <Shield className="h-5 w-5 mr-3 text-green-600" />
          <span>
            Ambiente de pagamento 100% seguro. Seus dados estão protegidos.
          </span>
        </div>
        
        {/* Botão de Pagamento */}
        <div className="mt-8">
          <Button 
            className="w-full text-lg" 
            onClick={handlePayment}
            disabled={processingPayment}
            size="lg"
          >
            {processingPayment ? (
              <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Processando...
              </>
            ) : (
              <>
                <CreditCard className="mr-2 h-5 w-5" />
                Pagar com Mercado Pago
              </>
            )}
          </Button>
          <p className="text-center text-xs text-gray-500 mt-2">
            Você será redirecionado para o ambiente seguro do Mercado Pago para finalizar.
          </p>
        </div>
      </div>
    </div>
  );
} 
