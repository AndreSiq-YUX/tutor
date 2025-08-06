import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card';
import { Button } from '../../ui/button';
import { Alert, AlertDescription } from '../../ui/alert';
import { CheckCircle, CreditCard, ArrowRight, Loader2 } from 'lucide-react';
import { useApp } from '../../../contexts/AppContext';

export function PaymentSuccess() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useApp();
  const [processing, setProcessing] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [paymentData, setPaymentData] = useState<any>(null);

  useEffect(() => {
    const processPayment = async () => {
      try {
        const paymentId = searchParams.get('payment_id');
        const status = searchParams.get('status');
        const externalReference = searchParams.get('external_reference');

        if (!paymentId || !status) {
          setError('Informações de pagamento incompletas');
          return;
        }

        // Aqui você pode implementar a lógica para verificar o pagamento
        // e atualizar o banco de dados
        
        setPaymentData({
          paymentId,
          status,
          externalReference,
        });

        // Simular processamento
        await new Promise(resolve => setTimeout(resolve, 2000));

      } catch (err) {
        console.error('Erro ao processar pagamento:', err);
        setError('Erro ao processar pagamento');
      } finally {
        setProcessing(false);
      }
    };

    processPayment();
  }, [searchParams]);

  const handleGoToDashboard = () => {
    if (user) {
      navigate(`/${user.profile}/dashboard`);
    } else {
      navigate('/login');
    }
  };

  const handleGoToPlans = () => {
    if (user) {
      navigate(`/${user.profile}/planos`);
    } else {
      navigate('/login');
    }
  };

  if (processing) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Card className="w-full max-w-md">
          <CardContent className="pt-8">
            <div className="text-center">
              <Loader2 className="h-12 w-12 animate-spin mx-auto mb-4 text-blue-600" />
              <h2 className="text-xl font-semibold mb-2">Processando pagamento...</h2>
              <p className="text-gray-600">
                Aguarde enquanto confirmamos seu pagamento
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Card className="w-full max-w-md">
          <CardContent className="pt-8">
            <div className="text-center">
              <Alert className="mb-6">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
              <Button onClick={handleGoToPlans} className="w-full">
                Tentar Novamente
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
              <CheckCircle className="h-8 w-8 text-green-600" />
            </div>
          </div>
          <CardTitle className="text-2xl font-bold text-green-600">
            Pagamento Aprovado!
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="text-center">
            <p className="text-gray-600 mb-4">
              Seu pagamento foi processado com sucesso. Sua assinatura foi ativada e você já pode 
              aproveitar todos os recursos do seu plano.
            </p>
            
            {paymentData && (
              <div className="bg-gray-50 p-4 rounded-lg space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">ID do Pagamento:</span>
                  <span className="font-mono font-medium">{paymentData.paymentId}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Status:</span>
                  <span className="font-medium text-green-600 capitalize">{paymentData.status}</span>
                </div>
              </div>
            )}
          </div>

          <div className="space-y-3">
            <Button onClick={handleGoToDashboard} className="w-full" size="lg">
              <ArrowRight className="h-5 w-5 mr-2" />
              Ir para Dashboard
            </Button>
            
            <Button onClick={handleGoToPlans} variant="outline" className="w-full">
              <CreditCard className="h-5 w-5 mr-2" />
              Ver Meus Planos
            </Button>
          </div>

          <div className="text-xs text-gray-500 text-center">
            <p>
              Se você tiver alguma dúvida sobre sua assinatura, entre em contato com nosso suporte.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
} 
