import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../ui/card';
import { Button } from '../../ui/button';
import { Badge } from '../../ui/badge';
import { Alert, AlertDescription } from '../../ui/alert';
import { Separator } from '../../ui/separator';
import { CheckCircle, CreditCard, Star, Users, BookOpen, MessageSquare, Upload, Shield } from 'lucide-react';
import { useApp } from '../../../contexts/AppContext';
import { getAllPlans, getUserActiveSubscription } from '../../../services/api';
import type { SubscriptionPlan, UserSubscription } from '../../../services/api';

export function Planos() {
  const { user, navigateTo } = useApp();
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [currentSubscription, setCurrentSubscription] = useState<UserSubscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        setError(null);
        
        // Carregar planos e assinatura atual
        const [plansData, subscriptionData] = await Promise.all([
          getAllPlans(),
          getUserActiveSubscription()
        ]);
        
        setPlans(plansData.filter(p => p.is_ativo));
        setCurrentSubscription(subscriptionData);
      } catch (err) {
        console.error('Erro ao carregar dados:', err);
        setError('Erro ao carregar planos. Tente novamente.');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  const handleChoosePlan = (planId: string) => {
    navigateTo(`/aluno/checkout?plan=${planId}`);
  };

  const formatLimit = (limit: number | null | undefined) => {
    return limit ? limit.toString() : 'Ilimitado';
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(price);
  };

  const isCurrentPlan = (planId: string) => {
    return currentSubscription?.plan_id === planId && currentSubscription?.status === 'ativa';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-4">
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
        <Button onClick={() => window.location.reload()}>
          Tentar novamente
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold">Escolha seu Plano</h1>
        <p className="text-muted-foreground">
          Selecione o plano que melhor se adequa às suas necessidades
        </p>
      </div>

      {currentSubscription && (
        <Alert>
          <Shield className="h-4 w-4" />
          <AlertDescription>
            Você possui uma assinatura ativa do plano <strong>{currentSubscription.plan?.nome}</strong>
          </AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {plans.map((plan) => (
          <Card 
            key={plan.id} 
            className={`relative ${plan.is_destacado ? 'border-blue-500 shadow-lg' : ''} ${isCurrentPlan(plan.id) ? 'border-green-500 bg-green-50/50' : ''}`}
          >
            {plan.is_destacado && (
              <Badge className="absolute -top-2 left-1/2 transform -translate-x-1/2 bg-blue-500">
                Mais Popular
              </Badge>
            )}
            
            {isCurrentPlan(plan.id) && (
              <Badge className="absolute -top-2 right-4 bg-green-500">
                Plano Atual
              </Badge>
            )}
            
            <CardHeader className="text-center">
              <CardTitle className="flex items-center justify-center gap-2">
                <Star className="w-5 h-5 text-yellow-500" />
                {plan.nome}
              </CardTitle>
              <CardDescription>{plan.descricao}</CardDescription>
              <div className="text-center">
                <span className="text-3xl font-bold">
                  {plan.preco_mensal === 0 ? 'Grátis' : formatPrice(plan.preco_mensal)}
                </span>
                {plan.preco_mensal > 0 && (
                  <span className="text-muted-foreground">/mês</span>
                )}
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-blue-500" />
                  <span className="text-sm">
                    {formatLimit(plan.limite_chats_mes)} chats/mês
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-green-500" />
                  <span className="text-sm">
                    {formatLimit(plan.limite_correcoes_mes)} correções/mês
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Upload className="w-4 h-4 text-purple-500" />
                  <span className="text-sm">
                    {formatLimit(plan.limite_uploads_mes)} uploads/mês
                  </span>
                </div>
              </div>

              <Separator />

              <div className="space-y-2">
                {plan.acesso_premium && (
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-green-500" />
                    <span className="text-sm">Acesso Premium</span>
                  </div>
                )}
                {plan.acesso_modelos_avancados && (
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-green-500" />
                    <span className="text-sm">Modelos Avançados</span>
                  </div>
                )}
                {plan.acesso_estatisticas_avancadas && (
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-green-500" />
                    <span className="text-sm">Estatísticas Avançadas</span>
                  </div>
                )}
                {plan.suporte_prioritario && (
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-green-500" />
                    <span className="text-sm">Suporte Prioritário</span>
                  </div>
                )}
              </div>

              <Button 
                className="w-full" 
                onClick={() => handleChoosePlan(plan.id)}
                variant={plan.is_destacado ? "default" : "outline"}
                disabled={isCurrentPlan(plan.id)}
              >
                <CreditCard className="w-4 h-4 mr-2" />
                {isCurrentPlan(plan.id) ? 'Plano Atual' : 'Escolher Plano'}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      {plans.length === 0 && (
        <div className="text-center py-12">
          <p className="text-muted-foreground">Nenhum plano disponível no momento.</p>
        </div>
      )}
    </div>
  );
}
