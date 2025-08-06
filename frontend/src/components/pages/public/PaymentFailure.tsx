import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card';
import { Button } from '../../ui/button';
import { Alert, AlertDescription } from '../../ui/alert';
import { XCircle, CreditCard, ArrowLeft, RefreshCw } from 'lucide-react';
import { useApp } from '../../../contexts/AppContext';

export function PaymentFailure() {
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

  const handleGoToPlans = () => {
    if (user) {
      navigate(`/${user.profile}/planos`);
    } else {
      navigate('/login');
    }
  };

  const handleTryAgain = () => {
    // Extrair plan_id do external_reference se possível
    const externalRef = paymentData?.externalReference || '';
    const planId = externalRef.split('-')[0];
    
    if (planId && user) {
      navigate(`/${user.profile}/checkout?plano=${planId}`);
    } else {
      handleGoToPlans();
    }
  };

  const getFailureMessage = (statusDetail: string) => {
    const messages: { [key: string]: string } = {
      'cc_rejected_insufficient_amount': 'Saldo insuficiente no cartão',
      'cc_rejected_bad_filled_card_number': 'Número do cartão inválido',
      'cc_rejected_bad_filled_date': 'Data de vencimento inválida',
      'cc_rejected_bad_filled_security_code': 'Código de segurança inválido',
      'cc_rejected_bad_filled_other': 'Dados do cartão incompletos',
      'cc_rejected_call_for_authorize': 'Cartão bloqueado, entre em contato com seu banco',
      'cc_rejected_card_disabled': 'Cartão desabilitado',
      'cc_rejected_duplicate_payment': 'Pagamento duplicado',
      'cc_rejected_high_risk': 'Pagamento rejeitado por segurança',
      'cc_rejected_max_attempts': 'Muitas tentativas, tente novamente mais tarde',
      'cc_rejected_other_reason': 'Cartão rejeitado por razão não especificada',
    };

    return messages[statusDetail] || 'Falha no processamento do pagamento';
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center">
              <XCircle className="h-8 w-8 text-red-600" />
            </div>
          </div>
          <CardTitle className="text-2xl font-bold text-red-600">
            Pagamento Não Autorizado
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="text-center">
            <p className="text-gray-600 mb-4">
              Infelizmente, não foi possível processar seu pagamento. 
              Verifique os dados e tente novamente.
            </p>
            
            {paymentData?.statusDetail && (
              <Alert className="mb-4">
                <AlertDescription>
                  <strong>Motivo:</strong> {getFailureMessage(paymentData.statusDetail)}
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
                  <span className="font-medium text-red-600 capitalize">{paymentData.status || 'Rejeitado'}</span>
                </div>
              </div>
            )}
          </div>

          <div className="space-y-3">
            <Button onClick={handleTryAgain} className="w-full" size="lg">
              <RefreshCw className="h-5 w-5 mr-2" />
              Tentar Novamente
            </Button>
            
            <Button onClick={handleGoToPlans} variant="outline" className="w-full">
              <ArrowLeft className="h-5 w-5 mr-2" />
              Voltar aos Planos
            </Button>
          </div>

          <div className="text-xs text-gray-500 text-center space-y-2">
            <p>
              <strong>Dicas para tentar novamente:</strong>
            </p>
            <ul className="text-left space-y-1">
              <li>• Verifique se os dados do cartão estão corretos</li>
              <li>• Confirme se há saldo suficiente</li>
              <li>• Tente usar outro método de pagamento</li>
              <li>• Entre em contato com seu banco se necessário</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
} 
