import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiClient, User } from '../services/api';
import { webSocketService } from '../services/websocket-client';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; message?: string }>;
  register: (userData: any) => Promise<{ success: boolean; message?: string }>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check if user is already logged in
    const checkAuth = async () => {
      try {
        if (apiClient.isAuthenticated()) {
          const storedUser = apiClient.getCurrentUserFromStorage();
          if (storedUser) {
            setUser(storedUser);
            // Connect to WebSocket
            webSocketService.connect();
            
            // Request notification permission
            await webSocketService.requestNotificationPermission();
          } else {
            // Verify token with server
            const response = await apiClient.getCurrentUser();
            if (response.success && response.data) {
              setUser(response.data.user);
              webSocketService.connect();
              await webSocketService.requestNotificationPermission();
            }
          }
        }
      } catch (error) {
        console.error('Auth check failed:', error);
        // Clear invalid tokens
        apiClient.logout();
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, []);

  const login = async (email: string, password: string) => {
    try {
      const response = await apiClient.login(email, password);
      if (response.success) {
        setUser(response.data.user);
        webSocketService.connect();
        await webSocketService.requestNotificationPermission();
        return { success: true };
      }
      return { success: false, message: response.message };
    } catch (error: any) {
      console.error('Login error:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Login failed'
      };
    }
  };

  const register = async (userData: any) => {
    try {
      const response = await apiClient.register(userData);
      if (response.success) {
        setUser(response.data.user);
        webSocketService.connect();
        await webSocketService.requestNotificationPermission();
        return { success: true };
      }
      return { success: false, message: response.message };
    } catch (error: any) {
      console.error('Registration error:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Registration failed'
      };
    }
  };

  const logout = () => {
    apiClient.logout();
    webSocketService.disconnect();
    setUser(null);
  };

  const value = {
    user,
    loading,
    isAuthenticated: !!user,
    login,
    register,
    logout
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
