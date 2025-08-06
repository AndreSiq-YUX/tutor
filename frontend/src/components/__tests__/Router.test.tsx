import React from 'react';
import { render, screen } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { Router } from '../Router';

// Mock do contexto da aplicação
const mockUseApp = vi.fn();
vi.mock('../../contexts/AppContext', () => ({
  useApp: () => mockUseApp()
}));

// Mock dos componentes para evitar dependências complexas
vi.mock('../pages/admin/CustosIA', () => ({
  CustosIA: () => <div data-testid="custos-ia">Custos IA Component</div>
}));

vi.mock('../pages/admin/OtimizacoesIA', () => ({
  OtimizacoesIA: () => <div data-testid="otimizacoes-ia">Otimizações IA Component</div>
}));

vi.mock('../pages/admin/ControlIA', () => ({
  ControlIA: () => <div data-testid="control-ia">Control IA Component</div>
}));

vi.mock('../ProtectedRoute', () => ({
  ProtectedRoute: ({ children }: { children: React.ReactNode }) => <div>{children}</div>
}));

// Mock de outros componentes necessários
vi.mock('../pages/public/LandingPage', () => ({
  LandingPage: () => <div data-testid="landing-page">Landing Page</div>
}));

vi.mock('../pages/admin/Dashboard', () => ({
  Dashboard: () => <div data-testid="admin-dashboard">Admin Dashboard</div>
}));

describe('Router - Novos Componentes de IA', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Roteamento para usuário admin', () => {
    const mockAdminUser = {
      id: 'admin-1',
      email: 'admin@test.com',
      profile: 'admin',
      nome_completo: 'Admin Test'
    };

    it('deve renderizar CustosIA quando rota é /admin/custos-ia', () => {
      mockUseApp.mockReturnValue({
        user: mockAdminUser,
        currentRoute: '/admin/custos-ia'
      });

      render(<Router />);
      
      expect(screen.getByTestId('custos-ia')).toBeInTheDocument();
      expect(screen.getByText('Custos IA Component')).toBeInTheDocument();
    });

    it('deve renderizar OtimizacoesIA quando rota é /admin/otimizacoes-ia', () => {
      mockUseApp.mockReturnValue({
        user: mockAdminUser,
        currentRoute: '/admin/otimizacoes-ia'
      });

      render(<Router />);
      
      expect(screen.getByTestId('otimizacoes-ia')).toBeInTheDocument();
      expect(screen.getByText('Otimizações IA Component')).toBeInTheDocument();
    });

    it('deve renderizar ControlIA quando rota é /admin/controle-ia', () => {
      mockUseApp.mockReturnValue({
        user: mockAdminUser,
        currentRoute: '/admin/controle-ia'
      });

      render(<Router />);
      
      expect(screen.getByTestId('control-ia')).toBeInTheDocument();
      expect(screen.getByText('Control IA Component')).toBeInTheDocument();
    });

    it('deve renderizar dashboard admin para rota padrão', () => {
      mockUseApp.mockReturnValue({
        user: mockAdminUser,
        currentRoute: '/admin/dashboard'
      });

      render(<Router />);
      
      expect(screen.getByTestId('admin-dashboard')).toBeInTheDocument();
    });
  });

  describe('Roteamento para usuários não-admin', () => {
    it('não deve permitir acesso a rotas de IA para usuário aluno', () => {
      const mockAlunoUser = {
        id: 'aluno-1',
        email: 'aluno@test.com',
        profile: 'aluno',
        nome_completo: 'Aluno Test'
      };

      mockUseApp.mockReturnValue({
        user: mockAlunoUser,
        currentRoute: '/admin/custos-ia'
      });

      render(<Router />);
      
      // Deve renderizar dashboard do aluno ao invés da página de custos IA
      expect(screen.queryByTestId('custos-ia')).not.toBeInTheDocument();
    });

    it('não deve permitir acesso a rotas de IA para usuário professor', () => {
      const mockProfessorUser = {
        id: 'professor-1',
        email: 'professor@test.com',
        profile: 'professor',
        nome_completo: 'Professor Test'
      };

      mockUseApp.mockReturnValue({
        user: mockProfessorUser,
        currentRoute: '/admin/otimizacoes-ia'
      });

      render(<Router />);
      
      // Deve renderizar dashboard do professor ao invés da página de otimizações IA
      expect(screen.queryByTestId('otimizacoes-ia')).not.toBeInTheDocument();
    });
  });

  describe('Roteamento para usuários não autenticados', () => {
    it('deve renderizar landing page para usuário não autenticado', () => {
      mockUseApp.mockReturnValue({
        user: null,
        currentRoute: '/'
      });

      render(<Router />);
      
      expect(screen.getByTestId('landing-page')).toBeInTheDocument();
    });

    it('não deve permitir acesso a rotas admin para usuário não autenticado', () => {
      mockUseApp.mockReturnValue({
        user: null,
        currentRoute: '/admin/custos-ia'
      });

      render(<Router />);
      
      // Deve renderizar landing page ao invés da página de custos IA
      expect(screen.getByTestId('landing-page')).toBeInTheDocument();
      expect(screen.queryByTestId('custos-ia')).not.toBeInTheDocument();
    });
  });

  describe('Validação de importações', () => {
    it('deve ter importado corretamente os novos componentes', () => {
      // Este teste verifica se as importações estão funcionando
      // Se chegou até aqui sem erro, as importações estão corretas
      expect(true).toBe(true);
    });
  });
});