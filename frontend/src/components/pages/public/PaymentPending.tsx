import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card';
import { Button } from '../../ui/button';
import { Alert, AlertDescription } from '../../ui/alert';
import { Clock, CreditCard, ArrowRight, RefreshCw } from 'lucide-react';
import { useApp } from '../../../contexts/AppContext';

export function PaymentPending() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useApp();
  const [paymentData, setPaymentData] = useState<any>(null);

  useEffect(() => {
    const paymentId = searchParams.get('payment_id');
    const status = searchParams.get('status');
    const statusDetail = searchParams.get('status_detail');
    const externalReference = searchParams.get('external_reference');

    setPaymentData({
      paymentId,
      status,
      statusDetail,
      externalReference,
    });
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

  const handleCheckStatus = () => {
    // Aqui você pode implementar a lógica para verificar o status do pagamento
    window.location.reload();
  };

  const getPendingMessage = (statusDetail: string) => {
    const messages: { [key: string]: string } = {
      'pending_contingency': 'Aguardando confirmação do banco',
      'pending_review_manual': 'Pagamento em análise manual',
      'pending_waiting_transfer': 'Aguardando transferência bancária',
      'pending_waiting_payment': 'Aguardando pagamento',
      'pending_capture': 'Aguardando captura do pagamento',
      'pending_cancel': 'Pagamento sendo cancelado',
    };

    return messages[statusDetail] || 'Pagamento em processamento';
  };

  const getInstructions = (statusDetail: string) => {
    const instructions: { [key: string]: string } = {
      'pending_contingency': 'Seu pagamento está sendo processado pelo banco. Isso pode levar alguns minutos.',
      'pending_review_manual': 'Seu pagamento está sendo analisado por nossa equipe. Você receberá uma confirmação em breve.',
      'pending_waiting_transfer': 'Se você escolheu transferência bancária, realize o pagamento conforme as instruções recebidas.',
      'pending_waiting_payment': 'Complete o pagamento seguindo as instruções do método escolhido.',
      'pending_capture': 'Seu pagamento foi autorizado e está sendo finalizado.',
      'pending_cancel': 'Seu pagamento está sendo cancelado. Isso pode levar alguns minutos.',
    };

    return instructions[statusDetail] || 'Seu pagamento está sendo processado. Aguarde a confirmação.';
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4">
            <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center">
              <Clock className="h-8 w-8 text-yellow-600" />
            </div>
          </div>
          <CardTitle className="text-2xl font-bold text-yellow-600">
            Pagamento Pendente
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="text-center">
            <p className="text-gray-600 mb-4">
              Seu pagamento está sendo processado. Assim que for confirmado, 
              você receberá uma notificação e sua assinatura será ativada.
            </p>
            
            {paymentData?.statusDetail && (
              <Alert className="mb-4">
                <AlertDescription>
                  <strong>Status:</strong> {getPendingMessage(paymentData.statusDetail)}
                </AlertDescription>
              </Alert>
            )}
            
            {paymentData && (
              <div className="bg-gray-50 p-4 rounded-lg space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">ID do Pagamento:</span>
                  <span className="font-mono font-medium">{paymentData.paymentId || 'N/A'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Status:</span>
                  <span className="font-medium text-yellow-600 capitalize">{paymentData.status || 'Pendente'}</span>
                </div>
              </div>
            )}
            
            <div className="bg-blue-50 p-4 rounded-lg mt-4">
              <p className="text-sm text-blue-800">
                <strong>Instruções:</strong><br />
                {getInstructions(paymentData?.statusDetail || '')}
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <Button onClick={handleCheckStatus} className="w-full" size="lg">
              <RefreshCw className="h-5 w-5 mr-2" />
              Verificar Status
            </Button>
            
            <Button onClick={handleGoToDashboard} variant="outline" className="w-full">
              <ArrowRight className="h-5 w-5 mr-2" />
              Ir para Dashboard
            </Button>
            
            <Button onClick={handleGoToPlans} variant="outline" className="w-full">
              <CreditCard className="h-5 w-5 mr-2" />
              Ver Planos
            </Button>
          </div>

          <div className="text-xs text-gray-500 text-center space-y-2">
            <p>
              <strong>Tempo estimado de processamento:</strong>
            </p>
            <ul className="text-left space-y-1">
              <li>• PIX: Aprovação instantânea</li>
              <li>• Cartão de Crédito: até 5 minutos</li>
              <li>• Cartão de Débito: até 10 minutos</li>
              <li>• Transferência: 1-2 dias úteis</li>
            </ul>
            <p className="mt-4">
              Você receberá uma notificação por email assim que o pagamento for confirmado.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
} 
