# 🔑 CONFIGURAÇÃO MERCADO PAGO - CREDENCIAIS

## 1. Acessar Painel do Desenvolvedor

1. Acesse: https://www.mercadopago.com.br/developers/
2. Faça login com sua conta
3. Vá em "Suas integrações"
4. Clique em "Criar aplicação"

## 2. Criar Aplicação

**Dados da aplicação:**
- Nome: "Tutor1000 - Sistema de Assinaturas"
- Modelo de negócio: "Marketplace/E-commerce"
- Produtos: "Pagos online", "Suscripciones"

## 3. Obter Credenciais

Após criar a aplicação, você terá:

### **SANDBOX (Testes)**
- Public Key: `APP_USR-xxxxx-sandbox`
- Access Token: `APP_USR-xxxxx-sandbox`

### **PRODUÇÃO**
- Public Key: `APP_USR-xxxxx-production`
- Access Token: `APP_USR-xxxxx-production`

## 4. Configurar no Projeto

Vou criar o arquivo `.env` com as variáveis necessárias:

```env
# Mercado Pago - Sandbox
MP_ACCESS_TOKEN_SANDBOX=APP_USR-xxxxx-sandbox
MP_PUBLIC_KEY_SANDBOX=APP_USR-xxxxx-sandbox

# Mercado Pago - Produção
MP_ACCESS_TOKEN_PRODUCTION=APP_USR-xxxxx-production
MP_PUBLIC_KEY_PRODUCTION=APP_USR-xxxxx-production

# Ambiente atual
MP_ENVIRONMENT=sandbox
```

## 5. Próximos Passos

Depois de obter as credenciais:
1. Adicione-as ao arquivo `.env`
2. Confirme para eu continuar a implementação
3. Vou instalar o SDK e configurar os serviços

---

**📋 CHECKLIST:**
- [ ] Acessar painel do desenvolvedor
- [ ] Criar aplicação "Tutor1000"
- [ ] Copiar credenciais de sandbox
- [ ] Configurar arquivo `.env`
- [ ] Confirmar para continuar implementação 