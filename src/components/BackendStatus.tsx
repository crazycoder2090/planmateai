import React from 'react';
import { AlertCircle, CheckCircle, Loader2, Wifi, WifiOff } from 'lucide-react';
import { useBackendStatus } from '@/hooks';
import { config, isDevelopment } from '@/config';

interface BackendStatusProps {
  showInProduction?: boolean;
  className?: string;
}

export const BackendStatus: React.FC<BackendStatusProps> = ({ 
  showInProduction = false, 
  className = '' 
}) => {
  const { isConnected, lastChecked, checkConnection } = useBackendStatus();

  // Don't show in production unless explicitly requested
  if (!isDevelopment() && !showInProduction) {
    return null;
  }

  if (isConnected === null) {
    return (
      <div className={`flex items-center gap-2 text-slate-500 ${className}`}>
        <Loader2 className="w-4 h-4 animate-spin" />
        <span className="text-xs">Checking backend...</span>
      </div>
    );
  }

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {isConnected ? (
        <>
          <CheckCircle className="w-4 h-4 text-green-500" />
          <span className="text-xs text-green-600">Backend Connected</span>
        </>
      ) : (
        <>
          <AlertCircle className="w-4 h-4 text-red-500" />
          <span className="text-xs text-red-600">Backend Disconnected</span>
        </>
      )}
      
      {lastChecked && (
        <span className="text-xs text-slate-400">
          • {lastChecked.toLocaleTimeString()}
        </span>
      )}
      
      <button
        onClick={checkConnection}
        className="text-xs text-blue-500 hover:text-blue-600 underline"
      >
        Retry
      </button>
    </div>
  );
};

// Floating status indicator for development
export const FloatingBackendStatus: React.FC = () => {
  const { isConnected } = useBackendStatus();

  if (!isDevelopment()) {
    return null;
  }

  return (
    <div className="fixed bottom-20 right-4 z-40 bg-white rounded-lg shadow-lg border p-3">
      <div className="flex items-center gap-2">
        {isConnected ? (
          <Wifi className="w-4 h-4 text-green-500" />
        ) : (
          <WifiOff className="w-4 h-4 text-red-500" />
        )}
        <span className="text-xs font-medium">
          {isConnected ? 'Connected' : 'Disconnected'}
        </span>
      </div>
      <div className="text-xs text-slate-500 mt-1">
        Backend: {config.api.baseUrl}
      </div>
    </div>
  );
};

// Status indicator for header/toolbar
export const HeaderBackendStatus: React.FC = () => {
  const { isConnected } = useBackendStatus();

  if (!isDevelopment()) {
    return null;
  }

  return (
    <div className="flex items-center gap-1">
      <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-400' : 'bg-red-400'}`} />
      <span className="text-xs text-slate-500">API</span>
    </div>
  );
};
