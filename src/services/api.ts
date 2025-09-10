import axios, { AxiosInstance, AxiosRequestConfig } from 'axios';

interface User {
  _id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'admin' | 'distributor' | 'beneficiary';
  phone?: string;
  address?: {
    street: string;
    city: string;
    state: string;
    pincode: string;
    coordinates?: {
      latitude: number;
      longitude: number;
    };
  };
}

interface AuthResponse {
  success: boolean;
  message: string;
  data: {
    user: User;
    accessToken: string;
    refreshToken: string;
  };
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
  count?: number;
}

class ApiClient {
  private client: AxiosInstance;
  private accessToken: string | null = null;
  private refreshToken: string | null = null;

  constructor() {
    this.client = axios.create({
      baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Load tokens from localStorage
    this.loadTokensFromStorage();

    // Request interceptor to add auth token
    this.client.interceptors.request.use(
      (config) => {
        if (this.accessToken) {
          config.headers.Authorization = `Bearer ${this.accessToken}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor to handle token refresh
    this.client.interceptors.response.use(
      (response) => response,
      async (error) => {
        const originalRequest = error.config;

        if (error.response?.status === 401 && !originalRequest._retry) {
          originalRequest._retry = true;

          try {
            if (this.refreshToken) {
              const response = await this.refreshAccessToken();
              originalRequest.headers.Authorization = `Bearer ${response.data.accessToken}`;
              return this.client(originalRequest);
            }
          } catch (refreshError) {
            this.logout();
            window.location.href = '/auth';
          }
        }

        return Promise.reject(error);
      }
    );
  }

  private loadTokensFromStorage(): void {
    this.accessToken = localStorage.getItem('accessToken');
    this.refreshToken = localStorage.getItem('refreshToken');
  }

  private saveTokensToStorage(accessToken: string, refreshToken: string): void {
    this.accessToken = accessToken;
    this.refreshToken = refreshToken;
    localStorage.setItem('accessToken', accessToken);
    localStorage.setItem('refreshToken', refreshToken);
  }

  private clearTokensFromStorage(): void {
    this.accessToken = null;
    this.refreshToken = null;
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
  }

  // Authentication methods
  async register(userData: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    role: string;
    phone?: string;
    address?: any;
  }): Promise<AuthResponse> {
    const response = await this.client.post<AuthResponse>('/auth/register', userData);
    
    if (response.data.success) {
      this.saveTokensToStorage(response.data.data.accessToken, response.data.data.refreshToken);
      localStorage.setItem('user', JSON.stringify(response.data.data.user));
    }
    
    return response.data;
  }

  async login(email: string, password: string): Promise<AuthResponse> {
    const response = await this.client.post<AuthResponse>('/auth/login', { email, password });
    
    if (response.data.success) {
      this.saveTokensToStorage(response.data.data.accessToken, response.data.data.refreshToken);
      localStorage.setItem('user', JSON.stringify(response.data.data.user));
    }
    
    return response.data;
  }

  async refreshAccessToken(): Promise<{ data: { accessToken: string; refreshToken: string } }> {
    const response = await this.client.post('/auth/refresh', {
      refreshToken: this.refreshToken,
    });
    
    this.saveTokensToStorage(response.data.data.accessToken, response.data.data.refreshToken);
    return response.data;
  }

  async getCurrentUser(): Promise<ApiResponse<{ user: User }>> {
    const response = await this.client.get<ApiResponse<{ user: User }>>('/auth/me');
    return response.data;
  }

  logout(): void {
    this.clearTokensFromStorage();
  }

  // Shop methods
  async getShops(params?: { latitude?: number; longitude?: number; radius?: number }): Promise<ApiResponse<any[]>> {
    const response = await this.client.get<ApiResponse<any[]>>('/shops', { params });
    return response.data;
  }

  async getShop(id: string): Promise<ApiResponse<any>> {
    const response = await this.client.get<ApiResponse<any>>(`/shops/${id}`);
    return response.data;
  }

  async createShop(shopData: any): Promise<ApiResponse<any>> {
    const response = await this.client.post<ApiResponse<any>>('/shops', shopData);
    return response.data;
  }

  async updateShopStatus(id: string, isOpen: boolean): Promise<ApiResponse<any>> {
    const response = await this.client.put<ApiResponse<any>>(`/shops/${id}/status`, { isOpen });
    return response.data;
  }

  async updateShopInventory(id: string, inventory: any): Promise<ApiResponse<any>> {
    const response = await this.client.put<ApiResponse<any>>(`/shops/${id}/inventory`, { inventory });
    return response.data;
  }

  // Booking methods
  async getBookings(params?: any): Promise<ApiResponse<any[]>> {
    const response = await this.client.get<ApiResponse<any[]>>('/bookings', { params });
    return response.data;
  }

  async createBooking(bookingData: any): Promise<ApiResponse<any>> {
    const response = await this.client.post<ApiResponse<any>>('/bookings', bookingData);
    return response.data;
  }

  async updateBookingStatus(id: string, status: string): Promise<ApiResponse<any>> {
    const response = await this.client.put<ApiResponse<any>>(`/bookings/${id}/status`, { status });
    return response.data;
  }

  // Notification methods
  async getNotifications(): Promise<ApiResponse<any[]>> {
    const response = await this.client.get<ApiResponse<any[]>>('/notifications');
    return response.data;
  }

  async markNotificationAsRead(id: string): Promise<ApiResponse<any>> {
    const response = await this.client.put<ApiResponse<any>>(`/notifications/${id}/read`);
    return response.data;
  }

  // Analytics methods
  async getAnalytics(type?: string): Promise<ApiResponse<any>> {
    const response = await this.client.get<ApiResponse<any>>('/analytics', { params: { type } });
    return response.data;
  }

  // Utility methods
  isAuthenticated(): boolean {
    return !!this.accessToken;
  }

  getCurrentUserFromStorage(): User | null {
    const userStr = localStorage.getItem('user');
    return userStr ? JSON.parse(userStr) : null;
  }
}

export const apiClient = new ApiClient();
export type { User, AuthResponse, ApiResponse };
