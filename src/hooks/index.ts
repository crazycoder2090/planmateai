// Hooks index - Export all custom hooks
export * from './useAPI';
export * from './useBackendStatus';
export * from './useProjectNotifications';
export * from './useDemoNotifications';

// Re-export auth hook from context
export { useAuth } from '../contexts/AuthContext';

// Re-export notifications hook from context
export { useNotifications } from '../contexts/NotificationContext';
