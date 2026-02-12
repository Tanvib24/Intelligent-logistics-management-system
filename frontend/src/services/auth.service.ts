import api from './api';

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  email: string;
  password: string;
  name: string;
  role: string;
}

export interface AuthResponse {
  user: {
    id: string;
    email: string;
    name: string;
    role: string;
    msmeId?: string;
  };
  session: {
    access_token: string;
    refresh_token: string;
    expires_at: number;
  };
}

export const authService = {
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    const response = await api.post('/auth/login', credentials);
    // Backend wraps response in { success: true, data: {...}, timestamp: ... }
    const authData = response.data.data || response.data;
    
    if (authData.session?.access_token) {
      // Save to both localStorage and sessionStorage for redundancy
      const token = authData.session.access_token;
      const userStr = JSON.stringify(authData.user);
      
      localStorage.setItem('token', token);
      localStorage.setItem('user', userStr);
      sessionStorage.setItem('token', token);
      sessionStorage.setItem('user', userStr);
    }
    return authData;
  },

  async register(data: RegisterData): Promise<AuthResponse> {
    const response = await api.post('/auth/register', data);
    // Backend wraps response in { success: true, data: {...}, timestamp: ... }
    const authData = response.data.data || response.data;
    if (authData.session?.access_token) {
      localStorage.setItem('token', authData.session.access_token);
      localStorage.setItem('user', JSON.stringify(authData.user));
    }
    return authData;
  },

  logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('user');
  },

  getCurrentUser() {
    const userStr = localStorage.getItem('user') || sessionStorage.getItem('user');
    return userStr ? JSON.parse(userStr) : null;
  },

  isAuthenticated(): boolean {
    return !!(localStorage.getItem('token') || sessionStorage.getItem('token'));
  },
};
