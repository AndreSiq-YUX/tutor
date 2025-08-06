const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

class ApiService {
  private async request<T>(endpoint: string, options?: RequestInit): Promise<T> {
    const token = localStorage.getItem('token');
    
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

  // Redações
  async getRedacoes() {
    return this.request<any[]>('/redacoes');
  }

  async submitRedacao(redacao: FormData) {
    return this.request<any>('/redacoes', {
      method: 'POST',
      body: redacao,
      headers: {}, // Remove Content-Type para FormData
    });
  }

  // IA Chat
  async sendMessage(message: string) {
    return this.request<{ response: string }>('/ia/chat', {
      method: 'POST',
      body: JSON.stringify({ message }),
    });
  }
}

export const api = new ApiService();