import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { apiClient, User } from '@/services/api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  updateUser: (userData: Partial<User>) => Promise<void>;
  isLoading: boolean;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('authToken'));
  const [isLoading, setIsLoading] = useState(true);

  const isAuthenticated = !!user && !!token;

  // Check if user is logged in on app start
  useEffect(() => {
    const checkAuth = async () => {
      const savedToken = localStorage.getItem('authToken');
      if (savedToken) {
        try {
          // Set the token in API client
          apiClient.setToken(savedToken);
          
          // Verify token with backend
          const response = await apiClient.getCurrentUser();
          
          if (response.success && response.data.user) {
            setUser(response.data.user);
            setToken(savedToken);
          } else {
            // Token is invalid, remove it
            localStorage.removeItem('authToken');
            apiClient.setToken(null);
            setToken(null);
          }
        } catch (error) {
          console.error('Auth check failed:', error);
          localStorage.removeItem('authToken');
          apiClient.setToken(null);
          setToken(null);
        }
      }
      setIsLoading(false);
    };

    checkAuth();
  }, []);

  const login = async (email: string, password: string) => {
    try {
      const response = await apiClient.login({ email, password });
      
      if (response.success && response.data) {
        const { user: userData, token: userToken } = response.data;
        
        setUser(userData);
        setToken(userToken);
        // Token is automatically set in apiClient by the login method
      } else {
        throw new Error('Login failed: Invalid response');
      }
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    }
  };

  const register = async (name: string, email: string, password: string) => {
    try {
      const response = await apiClient.register({ name, email, password });
      
      if (response.success && response.data) {
        const { user: userData, token: userToken } = response.data;
        
        setUser(userData);
        setToken(userToken);
        // Token is automatically set in apiClient by the register method
      } else {
        throw new Error('Registration failed: Invalid response');
      }
    } catch (error) {
      console.error('Registration error:', error);
      throw error;
    }
  };

  const updateUser = async (userData: Partial<User>) => {
    if (user) {
      try {
        // Update locally immediately for better UX
        const updatedUser = { ...user, ...userData };
        setUser(updatedUser);
        
        // Sync with backend if profile data changed
        if (userData.name || userData.email) {
          await apiClient.updateUserProfile({
            name: userData.name,
            email: userData.email,
          });
        }
      } catch (error) {
        console.error('Failed to update user profile on server:', error);
        // Keep local changes even if server update fails
        // Settings will handle the error display
      }
    }
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    apiClient.logout(); // This clears the token from apiClient and localStorage
  };

  return (
    <AuthContext.Provider value={{
      user,
      token,
      login,
      register,
      logout,
      updateUser,
      isLoading,
      isAuthenticated
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
