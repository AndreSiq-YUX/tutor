const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

interface ApiResponse<T> {
  data: T;
  success: boolean;
  message?: string;
}

class ApiService {
  private async request<T>(endpoint: string, options?: RequestInit): Promise<ApiResponse<T>> {
    const token = localStorage.getItem('auth_token');
    
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
        ...options?.headers,
      },
      ...options,
    });

    if (!response.ok) {
      throw new Error(`API Error: ${response.statusText}`);
    }

    return response.json();
  }

  // Autenticação
  async login(email: string, password: string) {
    return this.request<{ token: string; user: any }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  }

  async register(userData: any) {
    return this.request<{ token: string; user: any }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
  }

  async logout() {
    return this.request('/auth/logout', { method: 'POST' });
  }

  // Redações
  async getRedacoes() {
    return this.request<any[]>('/redacoes');
  }

  async submitRedacao(redacao: FormData) {
    const token = localStorage.getItem('auth_token');
    const response = await fetch(`${API_BASE_URL}/redacoes`, {
      method: 'POST',
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: redacao,
    });
    return response.json();
  }

  async getCorrecao(redacaoId: string) {
    return this.request<any>(`/redacoes/${redacaoId}/correcao`);
  }

  // Chat IA
  async sendMessage(message: string, context?: string) {
    return this.request<{ response: string }>('/ia/chat', {
      method: 'POST',
      body: JSON.stringify({ message, context }),
    });
  }

  // Dashboard
  async getDashboardData(perfil: string) {
    return this.request<any>(`/dashboard/${perfil}`);
  }

  // Planos
  async getPlanos() {
    return this.request<any[]>('/planos');
  }

  async subscribePlano(planoId: string) {
    return this.request<any>('/assinatura', {
      method: 'POST',
      body: JSON.stringify({ planoId }),
    });
  }
}

export const api = new ApiService();