-- Migração para Sistema de Pagamentos - Mercado Pago
-- Data: 2025-01-15

-- Tabela para registrar tentativas de pagamento
CREATE TABLE IF NOT EXISTS payment_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_id UUID NOT NULL REFERENCES subscription_plans(id) ON DELETE RESTRICT,
  
  -- Dados do pagamento
  amount DECIMAL(10,2) NOT NULL,
  currency VARCHAR(3) DEFAULT 'BRL',
  external_reference VARCHAR(255) NOT NULL UNIQUE,
  
  -- Status da tentativa
  status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'cancelled', 'refunded')),
  
  -- IDs do Mercado Pago
  preference_id VARCHAR(255),
  payment_id VARCHAR(255),
  
  -- Metadados
  metadata JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela para logs de transações
CREATE TABLE IF NOT EXISTS payment_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_attempt_id UUID NOT NULL REFERENCES payment_attempts(id) ON DELETE CASCADE,
  
  -- Dados da transação
  mp_payment_id VARCHAR(255) NOT NULL,
  mp_payment_type VARCHAR(50),
  mp_payment_method VARCHAR(50),
  mp_status VARCHAR(50),
  mp_status_detail VARCHAR(100),
  
  -- Valores
  transaction_amount DECIMAL(10,2),
  net_amount DECIMAL(10,2),
  fee_amount DECIMAL(10,2),
  
  -- Dados do pagador
  payer_id VARCHAR(255),
  payer_email VARCHAR(255),
  payer_name VARCHAR(255),
  
  -- Dados temporais
  date_created TIMESTAMP WITH TIME ZONE,
  date_approved TIMESTAMP WITH TIME ZONE,
  date_last_updated TIMESTAMP WITH TIME ZONE,
  
  -- Dados completos do MP
  raw_data JSONB,
  
  -- Metadados
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela para logs de webhooks
CREATE TABLE IF NOT EXISTS webhook_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source VARCHAR(50) NOT NULL,
  type VARCHAR(100) NOT NULL,
  data JSONB NOT NULL,
  processed BOOLEAN DEFAULT FALSE,
  processed_at TIMESTAMP WITH TIME ZONE,
  error_message TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Extensão da tabela user_subscriptions para incluir dados de pagamento
ALTER TABLE user_subscriptions ADD COLUMN IF NOT EXISTS payment_attempt_id UUID REFERENCES payment_attempts(id);
ALTER TABLE user_subscriptions ADD COLUMN IF NOT EXISTS mp_subscription_id VARCHAR(255);
ALTER TABLE user_subscriptions ADD COLUMN IF NOT EXISTS mp_preapproval_id VARCHAR(255);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_payment_attempts_user_id ON payment_attempts(user_id);
CREATE INDEX IF NOT EXISTS idx_payment_attempts_plan_id ON payment_attempts(plan_id);
CREATE INDEX IF NOT EXISTS idx_payment_attempts_external_reference ON payment_attempts(external_reference);
CREATE INDEX IF NOT EXISTS idx_payment_attempts_status ON payment_attempts(status);
CREATE INDEX IF NOT EXISTS idx_payment_attempts_created_at ON payment_attempts(created_at);

CREATE INDEX IF NOT EXISTS idx_payment_transactions_payment_attempt_id ON payment_transactions(payment_attempt_id);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_mp_payment_id ON payment_transactions(mp_payment_id);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_mp_status ON payment_transactions(mp_status);

CREATE INDEX IF NOT EXISTS idx_webhook_logs_source ON webhook_logs(source);
CREATE INDEX IF NOT EXISTS idx_webhook_logs_type ON webhook_logs(type);
CREATE INDEX IF NOT EXISTS idx_webhook_logs_processed ON webhook_logs(processed);
CREATE INDEX IF NOT EXISTS idx_webhook_logs_created_at ON webhook_logs(created_at);

-- Trigger para atualizar updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS update_payment_attempts_updated_at ON payment_attempts;
CREATE TRIGGER update_payment_attempts_updated_at BEFORE UPDATE ON payment_attempts FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
DROP TRIGGER IF EXISTS update_payment_transactions_updated_at ON payment_transactions;
CREATE TRIGGER update_payment_transactions_updated_at BEFORE UPDATE ON payment_transactions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- RLS Policies
ALTER TABLE payment_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE webhook_logs ENABLE ROW LEVEL SECURITY;

-- Políticas para payment_attempts
DROP POLICY IF EXISTS "Users can view their own payment attempts" ON payment_attempts;
CREATE POLICY "Users can view their own payment attempts" ON payment_attempts FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can insert their own payment attempts" ON payment_attempts;
CREATE POLICY "Users can insert their own payment attempts" ON payment_attempts FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Admins can view all payment attempts" ON payment_attempts;
CREATE POLICY "Admins can view all payment attempts" ON payment_attempts FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM users 
    WHERE id = auth.uid() AND role = 'admin'
  )
);
DROP POLICY IF EXISTS "Admins can update payment attempts" ON payment_attempts;
CREATE POLICY "Admins can update payment attempts" ON payment_attempts FOR UPDATE USING (
  EXISTS (
    SELECT 1 FROM users 
    WHERE id = auth.uid() AND role = 'admin'
  )
);

-- Políticas para payment_transactions
DROP POLICY IF EXISTS "Users can view their own payment transactions" ON payment_transactions;
CREATE POLICY "Users can view their own payment transactions" ON payment_transactions FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM payment_attempts 
    WHERE id = payment_attempt_id AND user_id = auth.uid()
  )
);
DROP POLICY IF EXISTS "Admins can view all payment transactions" ON payment_transactions;
CREATE POLICY "Admins can view all payment transactions" ON payment_transactions FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM users 
    WHERE id = auth.uid() AND role = 'admin'
  )
);
DROP POLICY IF EXISTS "System can insert payment transactions" ON payment_transactions;
CREATE POLICY "System can insert payment transactions" ON payment_transactions FOR INSERT WITH CHECK (true);
DROP POLICY IF EXISTS "System can update payment transactions" ON payment_transactions;
CREATE POLICY "System can update payment transactions" ON payment_transactions FOR UPDATE USING (true);

-- Políticas para webhook_logs
DROP POLICY IF EXISTS "Only admins can view webhook logs" ON webhook_logs;
CREATE POLICY "Only admins can view webhook logs" ON webhook_logs FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM users 
    WHERE id = auth.uid() AND role = 'admin'
  )
);
DROP POLICY IF EXISTS "System can insert webhook logs" ON webhook_logs;
CREATE POLICY "System can insert webhook logs" ON webhook_logs FOR INSERT WITH CHECK (true);
DROP POLICY IF EXISTS "System can update webhook logs" ON webhook_logs;
CREATE POLICY "System can update webhook logs" ON webhook_logs FOR UPDATE USING (true);

-- Função para processar webhook de pagamento
CREATE OR REPLACE FUNCTION process_payment_webhook(
  webhook_data JSONB
) RETURNS VOID AS $$
DECLARE
  payment_id VARCHAR(255);
  attempt_record RECORD;
BEGIN
  -- Extrair payment_id do webhook
  payment_id := webhook_data->>'id';
  
  -- Buscar tentativa de pagamento pelo external_reference
  SELECT * INTO attempt_record 
  FROM payment_attempts 
  WHERE external_reference = webhook_data->>'external_reference'
  LIMIT 1;
  
  IF attempt_record IS NOT NULL THEN
    -- Inserir transação
    INSERT INTO payment_transactions (
      payment_attempt_id,
      mp_payment_id,
      mp_payment_type,
      mp_payment_method,
      mp_status,
      mp_status_detail,
      transaction_amount,
      raw_data
    ) VALUES (
      attempt_record.id,
      payment_id,
      webhook_data->>'payment_type',
      webhook_data->>'payment_method',
      webhook_data->>'status',
      webhook_data->>'status_detail',
      (webhook_data->>'transaction_amount')::DECIMAL,
      webhook_data
    );
    
    -- Atualizar status da tentativa
    UPDATE payment_attempts 
    SET 
      status = webhook_data->>'status',
      payment_id = payment_id,
      updated_at = NOW()
    WHERE id = attempt_record.id;
    
    -- Se aprovado, criar/atualizar assinatura
    IF webhook_data->>'status' = 'approved' THEN
      -- Aqui você pode implementar a lógica para criar a assinatura
      -- Por ora, apenas logar
      RAISE NOTICE 'Pagamento aprovado para tentativa %', attempt_record.id;
    END IF;
  END IF;
END;
$$ LANGUAGE plpgsql;

-- Comentários para documentação
COMMENT ON TABLE payment_attempts IS 'Registra tentativas de pagamento dos usuários';
COMMENT ON TABLE payment_transactions IS 'Armazena detalhes das transações do Mercado Pago';
COMMENT ON TABLE webhook_logs IS 'Logs de webhooks recebidos do Mercado Pago';
COMMENT ON FUNCTION process_payment_webhook(jsonb) IS 'Processa webhooks de pagamento do Mercado Pago';

-- Dados de exemplo para teste (apenas em ambiente de desenvolvimento)
-- INSERT INTO payment_attempts (user_id, plan_id, amount, external_reference, status, preference_id) 
-- VALUES ('user-test-id', 'plan-test-id', 19.90, 'test-ref-001', 'pending', 'test-preference-id');