import { useState, useEffect, useCallback } from 'react';
import { config, isDevelopment } from '@/config';
import { useNotifications } from '@/contexts/NotificationContext';

interface BackendStatusHook {
  isConnected: boolean | null;
  lastChecked: Date | null;
  checkConnection: () => Promise<void>;
  connectionHistory: Array<{ timestamp: Date; connected: boolean }>;
}

export const useBackendStatus = (): BackendStatusHook => {
  const [isConnected, setIsConnected] = useState<boolean | null>(null);
  const [lastChecked, setLastChecked] = useState<Date | null>(null);
  const [connectionHistory, setConnectionHistory] = useState<Array<{ timestamp: Date; connected: boolean }>>([]);
  const { addNotification } = useNotifications();

  const checkConnection = useCallback(async () => {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout

      const response = await fetch(`${config.api.baseUrl}/health`, {
        method: 'GET',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
        },
      });

      clearTimeout(timeoutId);
      const now = new Date();
      const connected = response.ok;

      // Update state
      setIsConnected(connected);
      setLastChecked(now);
      setConnectionHistory(prev => [{
        timestamp: now,
        connected
      }, ...prev.slice(0, 9)]); // Keep last 10 status checks

      // Handle connection status changes with notifications
      if (connected && isConnected === false) {
        // Reconnected
        addNotification({
          type: 'success',
          title: isDevelopment() ? 'Backend Reconnected' : 'Service Restored',
          message: isDevelopment() 
            ? 'Connection to the development server has been restored.'
            : 'Connection to our services has been restored.',
          persistent: false,
          category: 'backend',
          iconName: 'wifi',
          actionLabel: isDevelopment() ? 'View API' : 'Refresh',
          onAction: () => {
            if (isDevelopment()) {
              window.open(config.api.baseUrl, '_blank');
            } else {
              window.location.reload();
            }
          }
        });
      } else if (!connected && isConnected === true) {
        // Disconnected
        addNotification({
          type: 'error',
          title: isDevelopment() ? 'Backend Disconnected' : 'Service Unavailable',
          message: isDevelopment()
            ? 'Lost connection to the development server. Please check if the backend is running.'
            : "We're experiencing connectivity issues. Your work is saved locally.",
          persistent: true, // Keep important error notifications
          category: 'backend',
          iconName: 'wifi-off',
          actionLabel: 'Retry',
          onAction: checkConnection
        });
      }

    } catch (error) {
      const now = new Date();
      setIsConnected(false);
      setLastChecked(now);
      setConnectionHistory(prev => [{
        timestamp: now,
        connected: false
      }, ...prev.slice(0, 9)]);

      // Only notify on first connection failure or after a successful connection
      if (isConnected !== false) {
        addNotification({
          type: 'error',
          title: isDevelopment() ? 'Backend Connection Failed' : 'Connection Error',
          message: isDevelopment()
            ? 'Unable to connect to the development server. Please ensure it\'s running on port 3001.'
            : 'Unable to connect to our services. Please check your internet connection.',
          persistent: true, // Keep important error notifications
          category: 'backend',
          iconName: 'wifi-off',
          actionLabel: 'Retry',
          onAction: checkConnection
        });
      }
    }
  }, [isConnected, addNotification]);

  // Initial connection check
  useEffect(() => {
    checkConnection();
  }, []);

  // Periodic health checks
  useEffect(() => {
    const interval = setInterval(checkConnection, 30000); // Check every 30 seconds
    return () => clearInterval(interval);
  }, [checkConnection]);

  // Check connection when window regains focus
  useEffect(() => {
    const handleFocus = () => {
      if (document.visibilityState === 'visible') {
        checkConnection();
      }
    };

    document.addEventListener('visibilitychange', handleFocus);
    window.addEventListener('focus', handleFocus);

    return () => {
      document.removeEventListener('visibilitychange', handleFocus);
      window.removeEventListener('focus', handleFocus);
    };
  }, [checkConnection]);

  return {
    isConnected,
    lastChecked,
    checkConnection,
    connectionHistory,
  };
};
