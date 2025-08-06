import React from 'react';
import { useApp } from '../contexts/AppContext';
import { ProtectedRoute } from './ProtectedRoute';

// Páginas do Aluno
import { Dashboard } from './pages/aluno/Dashboard';
import { EnviarRedacao } from './pages/aluno/EnviarRedacao';
import { Historico } from './pages/aluno/Historico';
import { DetalhesCorrecao } from './pages/aluno/DetalhesCorrecao';
import { PlanoEstudos } from './pages/aluno/PlanoEstudos';
import { ChatIA } from './pages/aluno/ChatIA';

import { Biblioteca } from './pages/aluno/Biblioteca';
import { Estatisticas } from './pages/aluno/Estatisticas';
import { Perfil } from './pages/aluno/Perfil';
import { ConfiguracoesAvancadas } from './pages/aluno/ConfiguracoesAvancadas';
import { Gamificacao } from './pages/aluno/Gamificacao';
// import { Planos } from './pages/aluno/Planos'; // Componente não existe ainda
import { Temas } from './pages/aluno/Temas';

// Páginas do Professor
import { Dashboard as ProfessorDashboard } from './pages/professor/Dashboard';
import { Turmas } from './pages/professor/Turmas';
import { Correcoes } from './pages/professor/Correcoes';
import { Comentarios } from './pages/professor/Comentarios';

// Páginas do Admin
import { Dashboard as AdminDashboard } from './pages/admin/Dashboard';
import { Usuarios } from './pages/admin/Usuarios';
import { UsuarioDetalhes } from './pages/admin/UsuarioDetalhes';
import { Planejamento } from './pages/admin/Planejamento';
import { ControlIA } from './pages/admin/ControlIA';
import { CustosIA } from './pages/admin/CustosIA';
import { OtimizacoesIA } from './pages/admin/OtimizacoesIA';
import { EditorPrompts } from './pages/admin/EditorPrompts';
import { Logs } from './pages/admin/Logs';
import ModelosPage from './pages/admin/Modelos';
import { Moderacao } from './pages/admin/Moderacao';
import { Planos } from './pages/admin/Planos';
import RAGManagement from './RAGManagement';

// Páginas do Professor
import { FerramentasAvancadas } from './pages/professor/FerramentasAvancadas';

// Páginas Públicas
import { LandingPage } from './pages/public/LandingPage';
import { LoginPage } from './pages/public/LoginPage';
import { ResetPasswordPage } from './pages/public/ResetPasswordPage';
import { PaymentSuccess } from './pages/public/PaymentSuccess';
import { PaymentFailure } from './pages/public/PaymentFailure';
import { PaymentPending } from './pages/public/PaymentPending';

// Páginas de Checkout
import { Checkout } from './pages/aluno/Checkout';
import { Planos as AlunoPlanos } from './pages/aluno/Planos';

// Placeholder para outras páginas
function PlaceholderPage({ title, description }: { title: string; description: string }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-96 text-center space-y-4">
      <h2>{title}</h2>
      <p className="text-muted-foreground max-w-md">{description}</p>
      <div className="text-xs text-muted-foreground bg-muted px-3 py-1 rounded">
        Esta página será implementada em breve
      </div>
    </div>
  );
}

export function Router() {
  const { user, currentRoute } = useApp();

  // Páginas públicas
  if (!user) {
    switch (currentRoute) {
      case '/':
        return <LandingPage />;
      case '/login':
        return <LoginPage />;
      case '/reset-password':
        return <ResetPasswordPage />;
      case '/cadastro':
        return <PlaceholderPage title="Cadastro" description="Crie sua conta na plataforma" />;
      case '/payment/success':
        return <PaymentSuccess />;
      case '/payment/failure':
        return <PaymentFailure />;
      case '/payment/pending':
        return <PaymentPending />;
      default:
        return <LandingPage />;
    }
  }

  // Páginas do Aluno
  if (user.profile === 'aluno') {
    switch (currentRoute) {
      case '/aluno/dashboard':
        return (
          <ProtectedRoute requiredProfile="aluno">
            <Dashboard />
          </ProtectedRoute>
        );
      case '/aluno/enviar':
      case '/aluno/enviar-redacao':
        return (
          <ProtectedRoute requiredProfile="aluno">
            <EnviarRedacao />
          </ProtectedRoute>
        );
      case '/aluno/historico':
        return (
          <ProtectedRoute requiredProfile="aluno">
            <Historico />
          </ProtectedRoute>
        );
      case '/aluno/plano':
        return (
          <ProtectedRoute requiredProfile="aluno">
            <PlanoEstudos />
          </ProtectedRoute>
        );
      case '/aluno/chat':
      case '/aluno/chat-ia':
        return (
          <ProtectedRoute requiredProfile="aluno">
            <ChatIA />
          </ProtectedRoute>
        );
      case '/aluno/biblioteca':
        return (
          <ProtectedRoute requiredProfile="aluno">
            <Biblioteca />
          </ProtectedRoute>
        );
      case '/aluno/estatisticas':
        return (
          <ProtectedRoute requiredProfile="aluno">
            <Estatisticas />
          </ProtectedRoute>
        );
      case '/aluno/perfil':
        return (
          <ProtectedRoute requiredProfile="aluno">
            <Perfil />
          </ProtectedRoute>
        );
      case '/aluno/configuracoes':
        return (
          <ProtectedRoute requiredProfile="aluno">
            <ConfiguracoesAvancadas />
          </ProtectedRoute>
        );
      case '/aluno/gamificacao':
        return (
          <ProtectedRoute requiredProfile="aluno">
            <Gamificacao />
          </ProtectedRoute>
        );
      case '/aluno/planos':
        return (
          <ProtectedRoute requiredProfile="aluno">
            <AlunoPlanos />
          </ProtectedRoute>
        );
      case '/aluno/temas':
        return (
          <ProtectedRoute requiredProfile="aluno">
            <Temas />
          </ProtectedRoute>
        );
      default:
        // Ajuste para lidar com a rota de checkout com parâmetros
        if (currentRoute.startsWith('/aluno/checkout')) {
          return (
            <ProtectedRoute requiredProfile="aluno">
              <Checkout />
            </ProtectedRoute>
          );
        }
        if (currentRoute.startsWith('/aluno/historico/')) {
          return (
            <ProtectedRoute requiredProfile="aluno">
              <DetalhesCorrecao />
            </ProtectedRoute>
          );
        }
        return (
          <ProtectedRoute requiredProfile="aluno">
            <Dashboard />
          </ProtectedRoute>
        );
    }
  }

  // Páginas do Professor
  if (user.profile === 'professor') {
    switch (currentRoute) {
      case '/professor/dashboard':
        return (
          <ProtectedRoute requiredProfile="professor">
            <ProfessorDashboard />
          </ProtectedRoute>
        );
      case '/professor/ferramentas':
        return (
          <ProtectedRoute requiredProfile="professor">
            <FerramentasAvancadas />
          </ProtectedRoute>
        );
      case '/professor/turmas':
        return (
          <ProtectedRoute requiredProfile="professor">
            <Turmas />
          </ProtectedRoute>
        );
      case '/professor/correcoes':
        return (
          <ProtectedRoute requiredProfile="professor">
            <Correcoes />
          </ProtectedRoute>
        );
      case '/professor/comentarios':
        return (
          <ProtectedRoute requiredProfile="professor">
            <Comentarios />
          </ProtectedRoute>
        );
      case '/professor/estatisticas':
        return (
          <ProtectedRoute requiredProfile="professor">
            <PlaceholderPage title="Estatísticas" description="Métricas das suas turmas" />
          </ProtectedRoute>
        );
      case '/professor/perfil':
        return (
          <ProtectedRoute requiredProfile="professor">
            <PlaceholderPage title="Perfil Professor" description="Gerencie suas informações" />
          </ProtectedRoute>
        );
      default:
        return (
          <ProtectedRoute requiredProfile="professor">
            <ProfessorDashboard />
          </ProtectedRoute>
        );
    }
  }

  // Páginas do Admin
  if (user.profile === 'admin') {
    switch (currentRoute) {
      case '/admin/dashboard':
        return (
          <ProtectedRoute requiredProfile="admin">
            <AdminDashboard />
          </ProtectedRoute>
        );
      case '/admin/usuarios':
        return (
          <ProtectedRoute requiredProfile="admin">
            <Usuarios />
          </ProtectedRoute>
        );
      case '/admin/planejamento':
        return (
          <ProtectedRoute requiredProfile="admin">
            <Planejamento />
          </ProtectedRoute>
        );
      case '/admin/controle-ia':
        return (
          <ProtectedRoute requiredProfile="admin">
            <ControlIA />
          </ProtectedRoute>
        );
      case '/admin/custos-ia':
        return (
          <ProtectedRoute requiredProfile="admin">
            <CustosIA />
          </ProtectedRoute>
        );
      case '/admin/otimizacoes-ia':
        return (
          <ProtectedRoute requiredProfile="admin">
            <OtimizacoesIA />
          </ProtectedRoute>
        );
      case '/admin/editor-prompts':
        return (
          <ProtectedRoute requiredProfile="admin">
            <EditorPrompts />
          </ProtectedRoute>
        );
      case '/admin/logs':
        return (
          <ProtectedRoute requiredProfile="admin">
            <Logs />
          </ProtectedRoute>
        );
              case '/admin/modelos':
          return (
            <ProtectedRoute requiredProfile="admin">
              <ModelosPage />
            </ProtectedRoute>
          );
      case '/admin/moderacao':
        return (
          <ProtectedRoute requiredProfile="admin">
            <Moderacao />
          </ProtectedRoute>
        );
      case '/admin/planos':
        return (
          <ProtectedRoute requiredProfile="admin">
            <Planos />
          </ProtectedRoute>
        );
      case '/admin/rag-management':
      case '/admin/gestao-rag':
        return (
          <ProtectedRoute requiredProfile="admin">
            <RAGManagement />
          </ProtectedRoute>
        );
      default:
        if (currentRoute.startsWith('/admin/usuarios/')) {
          return (
            <ProtectedRoute requiredProfile="admin">
              <UsuarioDetalhes />
            </ProtectedRoute>
          );
        }
        return (
          <ProtectedRoute requiredProfile="admin">
            <AdminDashboard />
          </ProtectedRoute>
        );
    }
  }

  return <PlaceholderPage title="Página não encontrada" description="A página solicitada não existe" />;
}
