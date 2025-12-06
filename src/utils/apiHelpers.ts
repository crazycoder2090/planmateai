// API Utilities and Helpers

import { apiClient } from '@/services/api';
import { toast } from 'sonner';
import { ExtendedMaterial } from '@/contexts/ProjectContext';
import { Material } from '@/services/api';

// Error handling utilities
export class APIError extends Error {
  constructor(message: string, public status?: number, public code?: string) {
    super(message);
    this.name = 'APIError';
  }
}

// Handle API errors with user-friendly messages
export const handleAPIError = (error: any, defaultMessage = 'An error occurred') => {
  console.error('API Error:', error);
  
  let message = defaultMessage;
  
  if (error instanceof APIError) {
    message = error.message;
  } else if (error?.message) {
    message = error.message;
  } else if (typeof error === 'string') {
    message = error;
  }
  
  // Show user-friendly messages for common errors
  if (message.includes('Network Error') || message.includes('fetch')) {
    message = 'Unable to connect to server. Please check your connection.';
  } else if (message.includes('401') || message.includes('Unauthorized')) {
    message = 'Session expired. Please log in again.';
  } else if (message.includes('403') || message.includes('Forbidden')) {
    message = 'You do not have permission to perform this action.';
  } else if (message.includes('404') || message.includes('Not Found')) {
    message = 'The requested resource was not found.';
  } else if (message.includes('500') || message.includes('Internal Server Error')) {
    message = 'Server error. Please try again later.';
  }
  
  toast.error(message);
  return message;
};

// Loading state manager
export class LoadingManager {
  private loadingStates = new Map<string, boolean>();
  private callbacks = new Map<string, Set<(loading: boolean) => void>>();

  setLoading(key: string, loading: boolean) {
    this.loadingStates.set(key, loading);
    const callbacks = this.callbacks.get(key);
    if (callbacks) {
      callbacks.forEach(callback => callback(loading));
    }
  }

  isLoading(key: string): boolean {
    return this.loadingStates.get(key) || false;
  }

  subscribe(key: string, callback: (loading: boolean) => void) {
    if (!this.callbacks.has(key)) {
      this.callbacks.set(key, new Set());
    }
    this.callbacks.get(key)!.add(callback);

    // Return unsubscribe function
    return () => {
      const callbacks = this.callbacks.get(key);
      if (callbacks) {
        callbacks.delete(callback);
        if (callbacks.size === 0) {
          this.callbacks.delete(key);
        }
      }
    };
  }
}

export const loadingManager = new LoadingManager();

// Retry utility for failed requests
export const retryRequest = async <T>(
  request: () => Promise<T>,
  retries = 3,
  delay = 1000
): Promise<T> => {
  try {
    return await request();
  } catch (error) {
    if (retries > 0) {
      console.warn(`Request failed, retrying in ${delay}ms... (${retries} retries left)`);
      await new Promise(resolve => setTimeout(resolve, delay));
      return retryRequest(request, retries - 1, delay * 2);
    }
    throw error;
  }
};

// File upload utilities
export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

export const validateFileType = (file: File, allowedTypes: string[]): boolean => {
  return allowedTypes.includes(file.type);
};

export const validateFileSize = (file: File, maxSizeBytes: number): boolean => {
  return file.size <= maxSizeBytes;
};

// Common file validation for plans
export const validatePlanFile = (file: File): { valid: boolean; error?: string } => {
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'application/pdf'];
  const maxSize = 50 * 1024 * 1024; // 50MB

  if (!validateFileType(file, allowedTypes)) {
    return {
      valid: false,
      error: 'Invalid file type. Please upload JPEG, PNG, WebP, or PDF files.'
    };
  }

  if (!validateFileSize(file, maxSize)) {
    return {
      valid: false,
      error: `File too large. Maximum size is ${formatFileSize(maxSize)}.`
    };
  }

  return { valid: true };
};

// Backend health check utility
export const checkBackendHealth = async (): Promise<boolean> => {
  try {
    return await apiClient.healthCheck();
  } catch (error) {
    console.error('Backend health check failed:', error);
    return false;
  }
};

// Auto-retry wrapper for API calls
export const withRetry = <T extends any[], R>(
  fn: (...args: T) => Promise<R>,
  retries = 2
) => {
  return async (...args: T): Promise<R> => {
    return retryRequest(() => fn(...args), retries);
  };
};

// API call wrapper with loading and error handling
export const withLoadingAndError = <T extends any[], R>(
  fn: (...args: T) => Promise<R>,
  loadingKey: string,
  errorMessage?: string
) => {
  return async (...args: T): Promise<R> => {
    try {
      loadingManager.setLoading(loadingKey, true);
      const result = await fn(...args);
      return result;
    } catch (error) {
      handleAPIError(error, errorMessage);
      throw error;
    } finally {
      loadingManager.setLoading(loadingKey, false);
    }
  };
};

// Currency formatting utility
export const formatCurrency = (amount: number, currency = 'USD'): string => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency
  }).format(amount);
};

// Date formatting utility
export const formatDate = (date: string | Date): string => {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
};

export const formatDateTime = (date: string | Date): string => {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

// URL utilities
export const getFileUrl = (filePath: string | undefined | null): string => {
  if (!filePath) return '';
  return apiClient.getFileUrl(filePath);
};

// Local storage utilities with error handling
export const safeGetLocalStorage = (key: string, defaultValue: any = null) => {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultValue;
  } catch (error) {
    console.warn(`Failed to get localStorage item ${key}:`, error);
    return defaultValue;
  }
};

export const safeSetLocalStorage = (key: string, value: any): boolean => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.warn(`Failed to set localStorage item ${key}:`, error);
    return false;
  }
};

// Debounce utility
export const debounce = <T extends (...args: any[]) => any>(
  func: T,
  wait: number
): ((...args: Parameters<T>) => void) => {
  let timeout: NodeJS.Timeout;
  
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
};

// Throttle utility  
export const throttle = <T extends (...args: any[]) => any>(
  func: T,
  limit: number
): ((...args: Parameters<T>) => void) => {
  let inThrottle: boolean;
  
  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      func(...args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
};

export const convertFrontendMaterialToBackend = (
  frontendMaterial: Partial<Omit<ExtendedMaterial, 'id' | 'project_id' | 'created_at' | 'updated_at' | 'totalCost'>>
): Partial<Omit<Material, 'id' | 'project_id' | 'created_at' | 'updated_at'>> => {
  const backendMaterial: Partial<Omit<Material, 'id' | 'project_id' | 'created_at' | 'updated_at'>> = {};

  if (frontendMaterial.name !== undefined) {
    backendMaterial.name = frontendMaterial.name;
  }
  if (frontendMaterial.category !== undefined) {
    backendMaterial.category = frontendMaterial.category;
  }
  if (frontendMaterial.unit !== undefined) {
    backendMaterial.unit = frontendMaterial.unit;
  }
  if (frontendMaterial.quantity !== undefined) {
    backendMaterial.quantity = frontendMaterial.quantity;
  }
  if (frontendMaterial.unitCost !== undefined) {
    backendMaterial.unit_cost = frontendMaterial.unitCost;
  }

  return backendMaterial;
};
