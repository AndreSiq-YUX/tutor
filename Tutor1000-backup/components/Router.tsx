import { useApp } from '../contexts/AppContext';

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
import { Planos } from './pages/aluno/Planos';
import { Temas } from './pages/aluno/Temas';

// Páginas do Professor
import { Dashboard as ProfessorDashboard } from './pages/professor/Dashboard';
import { Turmas } from './pages/professor/Turmas';
import { Correcoes } from './pages/professor/Correcoes';
import { Comentarios } from './pages/professor/Comentarios';

// Páginas do Admin
import { Dashboard as AdminDashboard } from './pages/admin/Dashboard';
import { Usuarios } from './pages/admin/Usuarios';

// Páginas Públicas
import { LandingPage } from './pages/public/LandingPage';
import { LoginPage } from './pages/public/LoginPage';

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
      case '/cadastro':
        return <PlaceholderPage title="Cadastro" description="Crie sua conta na plataforma" />;
      default:
        return <LandingPage />;
    }
  }

  // Páginas do Aluno
  if (user.profile === 'aluno') {
    switch (currentRoute) {
      case '/aluno/dashboard':
        return <Dashboard />;
      case '/aluno/enviar':
      case '/aluno/enviar-redacao':
        return <EnviarRedacao />;
      case '/aluno/historico':
        return <Historico />;
      case '/aluno/plano':
        return <PlanoEstudos />;
      case '/aluno/chat':
      case '/aluno/chat-ia':
        return <ChatIA />;

      case '/aluno/biblioteca':
        return <Biblioteca />;
      case '/aluno/estatisticas':
        return <Estatisticas />;
      case '/aluno/perfil':
        return <Perfil />;
      case '/aluno/planos':
        return <Planos />;
      case '/aluno/temas':
        return <Temas />;
      default:
        if (currentRoute.startsWith('/aluno/historico/')) {
          return <DetalhesCorrecao />;
        }
        return <Dashboard />;
    }
  }

  // Páginas do Professor
  if (user.profile === 'professor') {
    switch (currentRoute) {
      case '/professor/dashboard':
        return <ProfessorDashboard />;
      case '/professor/turmas':
        return <Turmas />;
      case '/professor/correcoes':
        return <Correcoes />;
      case '/professor/comentarios':
        return <Comentarios />;
      case '/professor/estatisticas':
        return <PlaceholderPage title="Estatísticas" description="Métricas das suas turmas" />;
      case '/professor/perfil':
        return <PlaceholderPage title="Perfil Professor" description="Gerencie suas informações" />;
      default:
        return <ProfessorDashboard />;
    }
  }

  // Páginas do Admin
  if (user.profile === 'admin') {
    switch (currentRoute) {
      case '/admin/dashboard':
        return <AdminDashboard />;
      case '/admin/usuarios':
        return <Usuarios />;
      case '/admin/instituicoes':
        return <PlaceholderPage title="Instituições" description="Gerencie escolas vinculadas" />;
      case '/admin/ia':
        return <PlaceholderPage title="Gestão IA" description="Configure modelos e prompts" />;
      case '/admin/logs':
        return <PlaceholderPage title="Logs" description="Monitore execuções da pipeline" />;
      case '/admin/moderacao':
        return <PlaceholderPage title="Moderação" description="Revise conteúdo sinalizado" />;
      case '/admin/planos':
        return <PlaceholderPage title="Planos Admin" description="Gerencie planos e limites" />;
      case '/admin/metricas':
        return <PlaceholderPage title="Métricas" description="Indicadores de produto e receita" />;
      default:
        return <AdminDashboard />;
    }
  }

  return <PlaceholderPage title="Página não encontrada" description="A página solicitada não existe" />;
}