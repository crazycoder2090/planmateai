// Frontend configuration for PlanMate AI Architect
// Handles environment detection and API configuration

interface Config {
  api: {
    baseUrl: string;
    timeout: number;
  };
  app: {
    name: string;
    version: string;
    environment: 'development' | 'production' | 'test';
  };
  features: {
    debugMode: boolean;
    mockData: boolean;
  };
  backend: {
    healthCheckInterval: number;
    retryAttempts: number;
    retryDelay: number;
  };
}

// Environment detection
const getEnvironment = (): 'development' | 'production' | 'test' => {
  const env = import.meta.env.MODE || import.meta.env.VITE_NODE_ENV || 'development';
  
  if (env === 'production') return 'production';
  if (env === 'test') return 'test';
  return 'development';
};

// Configuration object
export const config: Config = {
  api: {
    baseUrl: import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001/api',
    timeout: 30000, // 30 seconds
  },
  
  app: {
    name: 'PlanMate AI Architect',
    version: '2.0.0', // Backend-integrated version
    environment: getEnvironment(),
  },
  
  features: {
    debugMode: getEnvironment() === 'development',
    mockData: import.meta.env.VITE_USE_MOCK_DATA === 'true',
  },
  
  backend: {
    healthCheckInterval: 30000, // 30 seconds
    retryAttempts: 3,
    retryDelay: 1000, // 1 second
  }
};

// Environment-specific settings
const environmentConfig = {
  development: {
    apiBaseUrl: 'http://localhost:3001/api',
    backendUrl: 'http://localhost:3001',
    frontendUrl: 'http://localhost:5173',
    logLevel: 'debug'
  },
  production: {
    apiBaseUrl: import.meta.env.VITE_API_BASE_URL || '/api',
    backendUrl: import.meta.env.VITE_BACKEND_URL || '',
    frontendUrl: import.meta.env.VITE_FRONTEND_URL || '',
    logLevel: 'error'
  },
  test: {
    apiBaseUrl: 'http://localhost:3001/api',
    backendUrl: 'http://localhost:3001',
    frontendUrl: 'http://localhost:5173',
    logLevel: 'warn'
  }
};

// Get current environment config
export const envConfig = environmentConfig[config.app.environment];

// Helper functions
export const getApiUrl = (endpoint: string = ''): string => {
  const baseUrl = config.api.baseUrl.endsWith('/') 
    ? config.api.baseUrl.slice(0, -1) 
    : config.api.baseUrl;
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  return `${baseUrl}${cleanEndpoint}`;
};

export const getBackendUrl = (endpoint: string = ''): string => {
  const baseUrl = envConfig.backendUrl.endsWith('/') 
    ? envConfig.backendUrl.slice(0, -1) 
    : envConfig.backendUrl;
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  return `${baseUrl}${cleanEndpoint}`;
};

// Backend health check
export const checkBackendHealth = async (): Promise<boolean> => {
  try {
    const response = await fetch(getBackendUrl('/health'), {
      method: 'GET',
      timeout: 5000,
    } as RequestInit);
    return response.ok;
  } catch (error) {
    console.error('Backend health check failed:', error);
    return false;
  }
};

// Validate environment configuration
const validateConfig = (): { valid: boolean; errors: string[] } => {
  const errors: string[] = [];

  // Check required environment variables
  if (!config.api.baseUrl) {
    errors.push('VITE_API_BASE_URL is not configured');
  }

  // Validate API URL format
  try {
    new URL(config.api.baseUrl);
  } catch {
    errors.push('VITE_API_BASE_URL is not a valid URL');
  }

  // Environment-specific checks
  if (config.app.environment === 'production') {
    if (config.api.baseUrl.includes('localhost')) {
      errors.push('Production environment should not use localhost URLs');
    }
    
    if (config.features.debugMode) {
      errors.push('Debug mode should be disabled in production');
    }
  }

  return {
    valid: errors.length === 0,
    errors
  };
};

// Log configuration info
const logConfigInfo = () => {
  if (config.features.debugMode) {
    console.group('🔧 PlanMate Configuration');
    console.log('Environment:', config.app.environment);
    console.log('API Base URL:', config.api.baseUrl);
    console.log('Backend URL:', envConfig.backendUrl);
    console.log('Debug Mode:', config.features.debugMode);
    console.log('Mock Data:', config.features.mockData);
    console.groupEnd();

    // Validate configuration
    const validation = validateConfig();
    if (!validation.valid) {
      console.group('⚠️ Configuration Issues');
      validation.errors.forEach(error => console.warn(error));
      console.groupEnd();
    }
  }
};

// Initialize configuration
logConfigInfo();

// Legacy configuration (for backward compatibility during migration)
export const legacyConfig = {
  openai: {
    apiKey: '', // Removed - now handled by backend
    apiUrl: getBackendUrl('/api/openai'), // Proxied through backend
  },
  claude: {
    apiKey: '', // Removed - now handled by backend  
    apiUrl: getBackendUrl('/api/claude'), // Proxied through backend
  },
  anythingllm: {
    apiUrl: getBackendUrl('/api/anythingllm'), // Proxied through backend
  },
  ollama: {
    apiUrl: getBackendUrl('/api/ollama'), // Proxied through backend
  }
};

// Export environment check function
export const isProduction = (): boolean => config.app.environment === 'production';
export const isDevelopment = (): boolean => config.app.environment === 'development';
export const isTest = (): boolean => config.app.environment === 'test';

// Configuration summary for debugging
export const getConfigSummary = () => ({
  environment: config.app.environment,
  apiBaseUrl: config.api.baseUrl,
  debugMode: config.features.debugMode,
  version: config.app.version,
  validation: validateConfig()
});

export default config;
